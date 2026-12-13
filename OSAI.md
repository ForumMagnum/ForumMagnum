# OSAI Defense fork

This repository runs https://forum.osaidefense.org. It is a fork of
[ForumMagnum](https://github.com/ForumMagnum/ForumMagnum), the software behind
LessWrong. This page is for whoever changes the fork or merges upstream into it.

## Where the fork differs

- Settings: `packages/lesswrong/server/settings/prodOsai.ts`, chosen by
  `ENV_NAME=prodOsai` on Vercel. Fork-only switches live in
  `packages/lesswrong/lib/instanceSettings.ts` and default to LessWrong's
  behaviour, so LessWrong code paths stay unchanged.
- LessWrong-only pages return 404 through
  `packages/lesswrong/components/layout/LessWrongOnlyLayout.tsx`, wrapped by an
  `app/<route>/layout.tsx` per route. Render `Error404` inside
  `RouteRoot delayedStatusCode`. `notFound()` in a layout leaves the status
  at 200.
- Email goes through Resend when `RESEND_API_KEY` is set
  (`packages/lesswrong/server/emails/sendEmail.ts` and
  `packages/lesswrong/server/mailgun/mailgunSend.ts`).
- Post collaboration is off when `HOCUSPOCUS_URL` is unset at build time.
  The post editor is then Lexical without collaboration
  (`packages/lesswrong/lib/editor/postCollaboration.ts`).
- CI: `.github/workflows/osaiChecks.yaml` runs lint and typecheck. Upstream's
  three workflows are disabled in the repository's Actions settings, because
  they need LessWrong's secrets and one deploys LessWrong.

Keep edits to upstream files to one or two lines, and put new code in new
files. That keeps upstream merges small.

## Dependencies

`DEPENDENCIES.md` lists every library, its role, the duplicates and the known
problems. Read it before you change a dependency or bring in code from
another project, such as `OSAIDefense/www`. Update it in the same pull
request as the dependency change.

## Merge upstream

Merge about once a month, or sooner for a security fix.

1. Fetch and branch:
   ```
   git fetch upstream
   git checkout -b merge-upstream-$(date +%F) origin/master
   git merge upstream/master
   ```
2. Resolve conflicts. They are most likely in `prodOsai.ts`,
   `instanceSettings.ts`, `vercel.json`, `next.config.ts`, the email senders
   and the files listed above. Keep both sides where you can.
3. Look for new LessWrong-only routes and new hard-coded LessWrong text:
   ```
   git diff --stat origin/master...upstream/master -- app
   git diff origin/master...upstream/master | rg '^\+.*(LessWrong|lesswrong\.com)'
   ```
4. Push and open a pull request. Wait for the checks and the Vercel preview.
5. Check for new database migrations:
   ```
   git diff --name-only origin/master...upstream/master -- packages/lesswrong/server/migrations
   ```
   If there are any, run them against production before you merge. The
   database credential is kept out of GitHub, so this step runs by hand:
   ```
   vercel env pull .env --environment production
   # In .env, set PG_URL to the value of DATABASE_URL_UNPOOLED.
   SKIP_VERCEL_CODE_PULL=1 npm run migrate -- pending prod lw
   SKIP_VERCEL_CODE_PULL=1 npm run migrate -- up prod lw
   trash .env
   ```
   Upstream migrations are written to run before the new code, so the old
   code keeps working against the new schema.
6. Merge the pull request. Vercel deploys master to production.
