# Security

CASTORIA has no database, no visitor accounts and no uploads. What needs
protecting is the admin panel, the content it publishes, and the deploy keys.

## Admin

- `npm run admin:setup` adds an admin or changes their password and
  authenticator. `npm run admin:setup -- --remove NAME` removes one.
- Signing in takes a name, a password (12+ characters, stored as an scrypt hash)
  and a code from an authenticator app. Without accounts, nobody gets in.
- Roles: `admin` can publish, `viewer` can only look. The role is read from
  `ADMIN_USERS` on every action, never from the browser.
- Sessions end after 30 minutes without activity and after 8 hours in any case.
- **End every session of one person:** run the setup for them again.
  **Of everybody:** change `ADMIN_SESSION_SECRET`. Then deploy.
- Five wrong tries block that address for 15 minutes.

Every action in `src/app/admin/actions.ts` must start with `authorize(...)`.
The tests fail when an action is added without a check.

## Where things are

| What | File |
|---|---|
| Passwords, codes, signatures | `src/lib/adminCrypto.ts` |
| Sessions and permissions | `src/lib/adminSession.ts` |
| What pages may load (CSP) | `src/lib/csp.ts` |
| Other security headers | `next.config.ts` |
| Security log and alerts | `src/lib/securityLog.ts` |
| Tests | `tests/security` |

A new outside service (script, font, image host) must be added to
`src/lib/csp.ts`, or browsers block it.

## Log

Search the Vercel logs for `"security":`. It records sign-ins, blocks, refused
actions and publishes, and never passwords, codes or cookies.

## Backups

Published content is in `content/` with its last 20 versions in
`content/history`. Commit that folder: Git is the backup, and an old version can
be restored from the editor or with Git.

## Found a problem?

Tell the owner privately through their GitHub profile, not in a public issue.
