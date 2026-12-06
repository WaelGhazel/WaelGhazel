/**
 * Private-area API for the portfolio (Cloudflare Worker).
 *
 * Storage (Workers KV):
 *   DOCS   "manifest"      → JSON list of sections and items (titles, group, file id)
 *          "doc:<id>"      → PDF bytes (already watermarked by scripts/vault/upload.mjs)
 *   CODES  "code:<sha256>" → { label, groups, created, expires, revoked, lastUsed, uses }
 *          "rl:<ip>"       → failed-attempt counter (expires after 15 minutes)
 *
 * Passcodes are stored only as SHA-256 hashes. A successful unlock returns a short-lived signed
 * token; every document request re-checks the passcode record, so revoking works instantly.
 *
 *          "req:<id>"      → access request from a visitor { name, email, org, groups, message, status }
 *
 * Two deployments of this code (wrangler.jsonc):
 *   wael-vault        ROLE=public  visitor API (/api/*)
 *   wael-vault-admin  ROLE=admin   admin page + API (/admin*), behind Cloudflare Access: only
 *                                  ADMIN_EMAIL, signed in with a one-time code sent to that email.
 *
 * Secret (wrangler secret put): SIGNING_KEY, on the public Worker.
 */
import adminPage from './admin.html';
import { sendMail, grantEmail, requestNotice, mailReady } from './mail.js';

const GROUPS = ['cv', 'academic', 'letters'];
const TOKEN_TTL = 2 * 60 * 60; // visitor token: 2 hours
const MAX_FAILS = 8; // wrong passcodes per IP per 15 minutes
const MAX_REQUESTS = 5; // access requests per IP per hour

const enc = new TextEncoder();
const b64url = bytes =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function sha256(text) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text.trim().toLowerCase())))]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacKey(env) {
  return crypto.subtle.importKey('raw', enc.encode(env.SIGNING_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(env, payload) {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body));
  return `${body}.${b64url(sig)}`;
}

async function verify(env, token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(env), fromB64url(sig), enc.encode(body));
  if (!ok) return null;
  const payload = JSON.parse(new TextDecoder().decode(fromB64url(body)));
  return payload.exp > Date.now() / 1000 ? payload : null;
}

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
  return allowed.includes(origin)
    ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      }
    : { Vary: 'Origin' };
}

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

async function tooManyFails(env, key, max) {
  return Number((await env.CODES.get(key)) || 0) >= max;
}
async function addFail(env, key, ttl = 15 * 60) {
  const n = Number((await env.CODES.get(key)) || 0) + 1;
  await env.CODES.put(key, String(n), { expirationTtl: ttl });
}

const randomId = () => b64url(crypto.getRandomValues(new Uint8Array(9)));
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

function codeIsLive(rec) {
  return rec && !rec.revoked && (!rec.expires || rec.expires > Date.now());
}

async function getManifest(env) {
  return (await env.DOCS.get('manifest', 'json')) || { sections: [] };
}

/** Sections a set of groups may see, without file ids of other groups. */
function visibleSections(manifest, groups) {
  return manifest.sections.filter(s => groups.includes(s.group));
}

/** A random UUID (122 random bits): unguessable, meant to be copied and pasted. */
function newPasscode() {
  return crypto.randomUUID();
}

// ---------- visitor API ----------

async function unlock(req, env, h) {
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  const rlKey = `rl:${ip}`;
  if (await tooManyFails(env, rlKey, MAX_FAILS)) return json({ error: 'too_many_attempts' }, 429, h);

  const { passcode = '' } = await req.json().catch(() => ({}));
  const hash = await sha256(String(passcode));
  const rec = await env.CODES.get(`code:${hash}`, 'json');
  if (!codeIsLive(rec)) {
    await addFail(env, rlKey);
    return json({ error: 'wrong_passcode' }, 401, h);
  }
  rec.lastUsed = Date.now();
  rec.uses = (rec.uses || 0) + 1;
  await env.CODES.put(`code:${hash}`, JSON.stringify(rec));

  const token = await sign(env, { h: hash, g: rec.groups, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL });
  const manifest = await getManifest(env);
  return json({ token, groups: rec.groups, sections: visibleSections(manifest, rec.groups) }, 200, h);
}

async function doc(req, env, h, id) {
  const auth = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const tokens = auth.split(',').map(s => s.trim()).filter(Boolean);
  const manifest = await getManifest(env);
  const section = manifest.sections.find(s => s.items.some(i => i.file === id));
  if (!section) return json({ error: 'not_found' }, 404, h);

  // The visitor may hold several tokens (one per passcode); any one that covers this group works.
  for (const t of tokens) {
    const p = await verify(env, t);
    if (!p || !p.g.includes(section.group)) continue;
    const rec = await env.CODES.get(`code:${p.h}`, 'json');
    if (!codeIsLive(rec) || !rec.groups.includes(section.group)) continue;
    const bytes = await env.DOCS.get(`doc:${id}`, 'arrayBuffer');
    if (!bytes) return json({ error: 'not_found' }, 404, h);
    return new Response(bytes, {
      headers: { ...h, 'Content-Type': 'application/pdf', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
    });
  }
  return json({ error: 'forbidden' }, 403, h);
}

// ---------- visitor access requests ----------

async function requestAccess(req, env, h, ctx) {
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  const rlKey = `rlreq:${ip}`;
  if (await tooManyFails(env, rlKey, MAX_REQUESTS)) return json({ error: 'too_many_attempts' }, 429, h);
  const body = await req.json().catch(() => ({}));
  if (body.website) return json({ ok: true }, 200, h); // honeypot field: bots fill it, people don't see it
  const r = {
    name: clean(body.name, 80),
    email: clean(body.email, 120),
    org: clean(body.org, 120),
    message: clean(body.message, 1000),
    groups: [...new Set(Array.isArray(body.groups) ? body.groups : [])].filter(g => GROUPS.includes(g)),
    lang: body.lang === 'fr' ? 'fr' : 'en',
    created: Date.now(),
    status: 'pending',
  };
  if (!r.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) || r.groups.length === 0) return json({ error: 'invalid' }, 400, h);
  await addFail(env, rlKey, 60 * 60);
  // Requests are kept 180 days, then removed automatically.
  await env.CODES.put(`req:${Date.now()}-${randomId()}`, JSON.stringify(r), { expirationTtl: 180 * 86400 });
  // Email Wael (in the background, so the visitor doesn't wait). Reply-To is the visitor.
  const notice = requestNotice(r, env.ADMIN_URL);
  ctx.waitUntil(sendMail(env, { to: env.ADMIN_EMAIL, ...notice, replyTo: { name: r.name, email: r.email } }));
  if (env.NTFY_TOPIC) {
    // Optional phone notification (ntfy app). No personal details leave Cloudflare.
    await fetch(`https://ntfy.sh/${env.NTFY_TOPIC}`, { method: 'POST', body: `New access request (${r.groups.join(', ')})` }).catch(() => {});
  }
  return json({ ok: true }, 200, h);
}

// ---------- admin API (admin Worker only, behind Cloudflare Access) ----------

let certCache = { at: 0, keys: [] };
async function accessKeys(env) {
  if (Date.now() - certCache.at < 3600_000 && certCache.keys.length) return certCache.keys;
  const res = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
  const { keys = [] } = await res.json();
  certCache = { at: Date.now(), keys };
  return keys;
}

/** Check the Cloudflare Access login token and that it belongs to ADMIN_EMAIL. */
async function adminAuth(req, env) {
  if (env.ROLE !== 'admin') return null;
  if (env.DEV_ADMIN === 'true') return { email: 'dev@localhost' }; // local `wrangler dev` only (.dev.vars)
  const jwt = req.headers.get('Cf-Access-Jwt-Assertion');
  if (!jwt || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAIL) return null;
  const [h64, p64, s64] = jwt.split('.');
  if (!s64) return null;
  const header = JSON.parse(new TextDecoder().decode(fromB64url(h64)));
  const jwk = (await accessKeys(env)).find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(s64), enc.encode(`${h64}.${p64}`));
  if (!ok) return null;
  const p = JSON.parse(new TextDecoder().decode(fromB64url(p64)));
  const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
  if (!aud.includes(env.ACCESS_AUD) || p.exp < Date.now() / 1000 || p.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
  if (String(p.email || '').toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return null;
  return { email: p.email };
}

async function createCode(env, label, groups, days) {
  const g = [...new Set(groups)].filter(x => GROUPS.includes(x));
  if (!String(label).trim() || g.length === 0) return null;
  const passcode = newPasscode();
  const hash = await sha256(passcode);
  const rec = {
    label: clean(label, 80),
    groups: g,
    created: Date.now(),
    expires: Number(days) > 0 ? Date.now() + Number(days) * 86400000 : 0,
    revoked: false,
    lastUsed: 0,
    uses: 0,
  };
  await env.CODES.put(`code:${hash}`, JSON.stringify(rec));
  return { passcode, id: hash.slice(0, 12), ...rec };
}

async function listRequests(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.CODES.list({ prefix: 'req:', cursor });
    for (const k of page.keys) {
      const r = await env.CODES.get(k.name, 'json');
      if (r) out.push({ id: k.name.slice(4), ...r });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => b.created - a.created);
}

async function listCodes(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.CODES.list({ prefix: 'code:', cursor });
    for (const k of page.keys) {
      const rec = await env.CODES.get(k.name, 'json');
      if (rec) out.push({ id: k.name.slice(5, 17), ...rec, live: codeIsLive(rec) });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => b.created - a.created);
}

async function findKey(env, id) {
  let cursor;
  do {
    const page = await env.CODES.list({ prefix: `code:${id}`, cursor });
    if (page.keys.length) return page.keys[0].name;
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return null;
}

async function admin(req, env, path) {
  const who = await adminAuth(req, env);
  if (!who) return json({ error: 'unauthorized' }, 401);

  if (path === '/admin/api/state' && req.method === 'GET') {
    const manifest = await getManifest(env);
    const counts = Object.fromEntries(GROUPS.map(g => [g, manifest.sections.filter(s => s.group === g).reduce((n, s) => n + s.items.length, 0)]));
    return json({ email: who.email, mail: mailReady(env), codes: await listCodes(env), requests: await listRequests(env), groups: GROUPS, counts });
  }

  if (path === '/admin/api/codes' && req.method === 'POST') {
    const { label = '', groups = [], days = 30 } = await req.json().catch(() => ({}));
    const created = await createCode(env, label, groups, days);
    return created ? json({ ...created, message: grantEmail('en', created.groups, created.passcode).text }) : json({ error: 'label_and_groups_required' }, 400);
  }

  const m = path.match(/^\/admin\/api\/codes\/([0-9a-f]{12})\/(revoke|restore|delete)$/);
  if (m && req.method === 'POST') {
    const key = await findKey(env, m[1]);
    if (!key) return json({ error: 'not_found' }, 404);
    if (m[2] === 'delete') {
      await env.CODES.delete(key);
      return json({ ok: true });
    }
    const rec = await env.CODES.get(key, 'json');
    rec.revoked = m[2] === 'revoke';
    await env.CODES.put(key, JSON.stringify(rec));
    return json({ ok: true, ...rec });
  }

  const r = path.match(/^\/admin\/api\/requests\/([0-9]+-[A-Za-z0-9_-]+)\/(grant|refuse|delete)$/);
  if (r && req.method === 'POST') {
    const key = `req:${r[1]}`;
    const rec = await env.CODES.get(key, 'json');
    if (!rec) return json({ error: 'not_found' }, 404);
    if (r[2] === 'delete') {
      await env.CODES.delete(key);
      return json({ ok: true });
    }
    const keep = { expirationTtl: 180 * 86400 };
    if (r[2] === 'refuse') {
      await env.CODES.put(key, JSON.stringify({ ...rec, status: 'refused', decided: Date.now() }), keep);
      return json({ ok: true, request: { ...rec, status: 'refused' } });
    }
    const { groups = rec.groups, days = 30 } = await req.json().catch(() => ({}));
    const created = await createCode(env, `${rec.name}${rec.org ? ` (${rec.org})` : ''}`, groups, days);
    if (!created) return json({ error: 'groups_required' }, 400);
    // Email the passcode to the visitor right away, from Wael's Gmail.
    const mail = grantEmail(rec.lang, created.groups, created.passcode);
    const emailed = await sendMail(env, { to: { name: rec.name, email: rec.email }, ...mail });
    await env.CODES.put(
      key,
      JSON.stringify({ ...rec, status: 'granted', decided: Date.now(), code: created.id, grantedGroups: created.groups, emailed }),
      keep,
    );
    return json({ ok: true, request: rec, code: created, emailed, message: mail.text, subject: mail.subject });
  }
  return json({ error: 'not_found' }, 404);
}

// ---------- router ----------

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const h = cors(req, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });

    try {
      if (env.ROLE === 'admin') {
        if (path === '/' || path === '/admin') {
          return new Response(adminPage, {
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store',
              'X-Robots-Tag': 'noindex, nofollow',
              'X-Frame-Options': 'DENY',
              'Referrer-Policy': 'no-referrer',
              'Content-Security-Policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
            },
          });
        }
        if (path.startsWith('/admin/api/')) return await admin(req, env, path);
      } else {
        if (path === '/api/unlock' && req.method === 'POST') return await unlock(req, env, h);
        if (path === '/api/request' && req.method === 'POST') return await requestAccess(req, env, h, ctx);
        const d = path.match(/^\/api\/doc\/([A-Za-z0-9_-]{1,64})$/);
        if (d && req.method === 'GET') return await doc(req, env, h, d[1]);
      }

      return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
    } catch (err) {
      console.error(err);
      return json({ error: 'server_error' }, 500, h);
    }
  },
};
