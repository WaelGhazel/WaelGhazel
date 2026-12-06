# Private area (Vault): content format

The real documents live in a `private/` folder at the repository root. It is in `.gitignore` and
must never be committed. This `private.example/` folder only shows the layout.

```
private/
  vault.json      what the Vault shows, in which order, behind which lock
  files/*.pdf     the documents (CVs, diplomas, letters, ...)
```

## vault.json

See `vault.json` in this folder.

- Section `access`: which lock opens it. `"cv"` (CV & cover letters), `"academic"` (diplomas,
  transcripts) or `"letters"` (recommendation letters). A passcode opens only the groups it was
  given.
- `title`: a string, or `{ "en": "...", "fr": "..." }` to follow the site language.
- `kind`: `"pdf"` (the only kind).
- `id` (optional): fixed name the site uses to find an item. `"cv-en"` and `"cv-fr"` are the
  files behind the "Download CV" buttons.
- `src`: path inside `private/`.
- `name` (optional): file name used by the Download button.
- `watermark` (optional): set to `false` to skip the footer
  "Shared for recruitment purposes only, Wael Ghazel". Protected (encrypted) PDFs can't be
  watermarked: save an unprotected copy first.

## Workflow

1. Copy this folder to `private/` and replace the examples with the real documents.
2. `npm run vault:upload` sends them to Cloudflare (replacing the previous upload).
3. Passcodes are created, granted and revoked on the admin page, not here.
