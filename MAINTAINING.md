# Maintaining the portfolio site

Live at https://waelghazel.github.io/WaelGhazel/ (English) and `/WaelGhazel/fr/` (French).
Vite + React + react-router. Every page is pre-rendered to static HTML at build time, so links
previews, search engines and visitors without JavaScript all get the full content.

## Everyday commands

```sh
npm install
npm run dev        # local site with hot reload
npm run lint       # type check
npm run build      # client build + server build + pre-render into dist/
npm run preview    # serve dist/ on http://localhost:4173/WaelGhazel/
```

## Editing content

All text is in `src/data/en.json` and `src/data/fr.json`. Keep both files in step: the build
fails if a French field is missing or empty.

- **Experience**: each job has `start` and `end` as `"YYYY-MM"` (`end: ""` means "present").
  Dates on the page and the "years of experience" number are computed from these.
- **Projects**: each project has a `slug`, which becomes its page `/projects/<slug>/`.
  Adding a project to the list adds its page, sitemap entry and French URL automatically.
- **Links, email, analytics**: `src/data/site.json`.
- **CVs**: not public. They live in the Vault (`private/files/cv-en.pdf`, `cv-fr.pdf`, items
  with `"id": "cv-en"` / `"cv-fr"`). Every "Download CV" button has a key: it asks for a passcode,
  then downloads. To update a CV, replace the file in `private/files/` and run `npm run vault:upload`.

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes the site.
This needs **Settings → Pages → Source: GitHub Actions** once.

Manual fallback (publishes `dist/` to the `gh-pages` branch, needs Source: "Deploy from a branch"):

```sh
npm run build
npx gh-pages -d dist -r https://WaelGhazel@github.com/WaelGhazel/WaelGhazel.git
```

## Private area (Vault)

`/vault/` (not linked anywhere: share the URL yourself) holds three separately locked groups:
`cv` (CV & cover letters), `academic` (diplomas, transcripts, translations) and `letters`
(recommendation letters). A passcode opens only its groups; visitors can request the others
through a form.

The documents are served by a Cloudflare Worker (`vault-worker/`), never by this repository:

- **`wael-vault`** (public): checks passcodes, serves documents, receives access requests.
- **`wael-vault-admin`**: your admin page, behind Cloudflare Access (sign-in with your email and a
  one-time code). From any phone or computer: see requests, **Grant** (creates a passcode and a
  ready-to-send message) or **Refuse**, create passcodes, **Revoke** / restore / delete them.
  Revoking works instantly, even for someone already on the page.

Passcodes are random UUIDs (e.g. `3f2a…-…`), stored only as a hash. Wrong passcodes are rate-limited.

```sh
npm run vault:upload      # after changing private/ (documents or vault.json)
npm run vault:deploy      # after changing vault-worker/ code
npm run vault:dev         # local public Worker on :8787 (add -- --local to vault:upload for test data)
```

One-time setup (already done once; repeat only on a new Cloudflare account):

1. `cd vault-worker && npx wrangler login`
2. `npx wrangler secret put SIGNING_KEY` (any long random string)
3. Your Gmail address and a Gmail **app password** (Google Account → Security → 2-Step
   Verification → App passwords), on both Workers:
   `npx wrangler secret put ADMIN_EMAIL`, `npx wrangler secret put GMAIL_APP_PASSWORD`, and the
   same two with `--env admin`.
4. `npm run vault:upload`, then `npm run vault:deploy`
5. Cloudflare dashboard → Zero Trust → Access → Applications → add a self-hosted app for the
   `wael-vault-admin` workers.dev address, policy "Emails: your email", login method "One-time PIN".
   Copy the team domain (`<team>.cloudflareaccess.com`) and the application's AUD tag into
   `vault-worker/wrangler.jsonc` → `env.admin.vars`, then `npm run vault:deploy` again.
6. Put the public Worker URL in `src/data/site.json` → `vaultApi`.

Notes:
- PDFs get a small footer: "Shared for recruitment purposes only, Wael Ghazel".
- Email: every new request is emailed to you (Reply-To is the visitor), and **Grant** emails the
  passcode to the visitor from your Gmail; it appears in your Sent folder. If sending fails, the
  admin page says so and gives you the message to send yourself. Refusals are not emailed
  automatically ("Email a reply" opens a polite template).
- `ADMIN_URL` (var on the public Worker): admin page link included in the request emails.
- Set `NTFY_TOPIC` (a var on the public Worker) to also get a phone push notification.
- Keep a backup of `private/` somewhere safe (it is not in git).
- Anyone with a passcode can download and forward the documents. Give expiry dates and revoke
  passcodes once a process is over.

## Analytics and Search Console

In `src/data/site.json`:

- `googleAnalytics`: the Google Analytics measurement ID (`G-...`). Empty = no analytics, no banner.
  Google's script loads only after a visitor accepts the cookie banner, and only on the live site.
  Page changes are counted by GA's "Enhanced measurement" (keep it on). Events counted: CV downloads, paper DOI clicks, project pages, contact and social clicks,
  vault unlocks as `vault_unlocked_<groups>`, access requests as `vault_request_<groups>`.
- `googleSiteVerification`: the content of Google Search Console's HTML-tag verification.

Then submit `https://waelghazel.github.io/WaelGhazel/sitemap.xml` in Search Console.
Note: `robots.txt` is only read at a domain root, so it has no effect under `/WaelGhazel/`;
the sitemap and the `noindex` tag on the vault pages still work.
