// Email through Wael's own Gmail (SMTP + app password): messages come from his address and show
// up in his Sent folder. Needs the secrets ADMIN_EMAIL and GMAIL_APP_PASSWORD; without them,
// sendMail() does nothing and returns false (the admin page then offers manual sending).
import { WorkerMailer } from 'worker-mailer';

const SITE = 'https://waelghazel.github.io/WaelGhazel/';
const GROUP_EN = { cv: 'CV & cover letters', academic: 'academic records', letters: 'recommendation letters' };
const GROUP_FR = { cv: 'CV et lettres de motivation', academic: 'dossier académique', letters: 'lettres de recommandation' };

export const mailReady = env => Boolean(env.ADMIN_EMAIL && env.GMAIL_APP_PASSWORD);

/** Send a plain-text email. Returns true when Gmail accepted it. */
export async function sendMail(env, { to, subject, text, replyTo }) {
  if (!mailReady(env)) return false;
  try {
    await WorkerMailer.send(
      {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        authType: 'plain',
        credentials: { username: env.ADMIN_EMAIL, password: String(env.GMAIL_APP_PASSWORD).replace(/\s+/g, '') },
        socketTimeoutMs: 15000,
        responseTimeoutMs: 15000,
      },
      {
        from: { name: 'Wael Ghazel', email: env.ADMIN_EMAIL },
        to,
        ...(replyTo ? { reply: replyTo } : {}),
        subject,
        text,
      },
    );
    return true;
  } catch (err) {
    console.error('sendMail failed:', err?.message || err);
    return false;
  }
}

/** The message a visitor receives when their request is granted. */
export function grantEmail(lang, groups, passcode) {
  if (lang === 'fr') {
    const what = groups.map(g => GROUP_FR[g]).join(', ');
    return {
      subject: 'Accès à mes documents',
      text: `Bonjour,\n\nComme demandé, voici l’accès à mes documents (${what}) :\n${SITE}fr/vault/\n\nCode d’accès : ${passcode}\n\n${
        groups.includes('cv') ? 'Le même code fonctionne aussi sur les boutons « Télécharger mon CV » de mon portfolio.\n\n' : ''
      }Bien cordialement,\nWael Ghazel`,
    };
  }
  const what = groups.map(g => GROUP_EN[g]).join(', ');
  return {
    subject: 'Access to my documents',
    text: `Hello,\n\nAs requested, here is access to my documents (${what}):\n${SITE}vault/\n\nPasscode: ${passcode}\n\n${
      groups.includes('cv') ? 'The same passcode also works on the "Download CV" buttons of my portfolio.\n\n' : ''
    }Best regards,\nWael Ghazel`,
  };
}

/** The notification Wael receives for each new request. Replying goes straight to the visitor. */
export function requestNotice(r, adminUrl) {
  return {
    subject: `Access request: ${r.name}${r.org ? ` (${r.org})` : ''}`,
    text: `New request for your private documents.\n\nName: ${r.name}\nEmail: ${r.email}\nOrganization: ${r.org || '-'}\nWants: ${r.groups
      .map(g => GROUP_EN[g])
      .join(', ')}\nLanguage: ${r.lang.toUpperCase()}\n\n${r.message ? `Message:\n${r.message}\n\n` : ''}${
      adminUrl ? `Grant or refuse: ${adminUrl}\n` : 'Grant or refuse it on your admin page.\n'
    }`,
  };
}
