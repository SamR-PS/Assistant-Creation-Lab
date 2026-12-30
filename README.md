# Forma · Cloudflare Worker

Deploy this branch with Workers Builds. Use the name `assistant-creation-lab`, leave
the build command empty, and use `npx wrangler deploy` as the deploy command.
Wrangler binds DB to the existing D1 database by ID and the first owner login initializes the empty
database. Keep the Worker name stable. Static assets must stay behind the Worker.
Never publish the assets directory as an independent Pages site.

Once deployment succeeds, set a **Worker runtime secret** named `OWNER_SETUP_KEY`
to a random password of 24–128 characters using your password manager. Save and
deploy. Open the workers.dev address and sign in as `owner` with that temporary
password. Change it when prompted, sign in again, and remove the setup secret.
It only initializes an empty database. There is no public registration.
Do not commit secrets or put them in build logs.

Use Account to create additional profiles. Check anonymous access in a private
window before retiring the separate public demo. The Worker does not import
any SQLite records or existing user accounts.

## Owner settings and password recovery

Under Account → Owner settings, create a username and optionally prefill an
email address. Share the generated temporary password privately once.
Each person must change it, sign back in, then verify their recovery address
in Account. The owner can verify their own address too. Keep a secure copy
of your owner password. The owner setup key cannot reset an existing user.

For email, verify a sender in Brevo. In Cloudflare Worker Settings → Production
runtime variables and secrets, add BREVO_API_KEY as a secret and MAIL_FROM as
the verified sender address. Deploy. Do not put credentials into Git.
Brevo processes delivery addresses and email content. Disable link tracking
for security emails. The reset link targets the production workers.dev domain
in cloud/recovery.js. Update it if you change domains. Until email is configured,
the owner can use Reset password beside a regular user's name.

Forgot password requires the username and verified address. Reset links expire
after 15 minutes, work once and revoke prior sessions when used.


### Phone push reminders

Daymark can send opted-in push reminders to each person's phone or browser while Daymark is closed. Generate a fresh VAPID key pair in a trusted terminal with `node cloud/generate-push-keys.mjs`. In Cloudflare Workers & Pages → assistant-creation-lab → Settings → Variables and Secrets, add the production secret `PUSH_VAPID_KEYPAIR` and paste the script's one-line JSON output into its value. Keep that output private and do not commit it. The Worker creates its push tables in D1 automatically and the cron checks schedules once per minute. Users enable Phone push in Daymark's Reminders dialog on each device. On iPhone/iPad, install Daymark from Safari with Share → Add to Home Screen, then open the installed app and allow notifications. Users can turn push off from that same dialog.

The production Worker needs the secret above; a successful asset deployment alone does not enable push delivery.

## Aegis

Open Account as the owner and select Refresh in Security center. Valid sessions include remembered logins, including idle devices. Sign-in limits apply per network address. Five failures in the current UTC hour trigger a dashboard warning. The reminder heartbeat records job completion only. Worker outages can also prevent this report from loading.

D1 stores hourly counters with no account identifiers. The scheduled Worker prunes buckets older than the 168-hour window at the top of each hour. Monitoring adds database writes. For server errors review Cloudflare logs and for unexpected sessions use the account device controls.

The owner-only GET /aegis/summary provides a versioned aggregate report. The account page refreshes every two minutes while visible unless emergency controls are open.

### Owner protection

Configure BREVO_API_KEY and MAIL_FROM first. Verify mail delivery before adding these optional Production secrets in Cloudflare Workers.

- AEGIS_ALERT_EMAIL is a trusted destination for blocked sign-ins, service errors and access changes. Each category allows one delivery attempt per hour. Delivery depends on Brevo and D1.
- OWNER_LOGIN_EMAIL requires a single-use email code after the owner password on new logins. Use a separate protected mailbox from password recovery. Existing sessions stay valid. Keep Cloudflare access available to remove this setting and redeploy if delivery fails. Never share the codes.

Emergency controls require the owner password. Both pause and resume revoke all other sessions. Pause stops member access and future scheduled push runs. It cannot recall delivered data or stop requests already in progress.

### Recovery runbook

Use Cloudflare D1 Time Travel for automatic history. Check the actual retention window in Cloudflare. Before restoring, pause access, export the current database to encrypted private storage and record its bookmark. Restrict Worker traffic and stop scheduled jobs during restoration. Restoring rewinds all accounts including passwords, recovery codes and access controls. Clear sessions, outstanding recovery and login codes, reapply account restrictions and review push subscriptions before reopening. Verify a restore on isolated data before relying on this process.

### Local commit protection

With Python 3 available, run `git config --local core.hooksPath .githooks` once in each clone after checking for existing hooks. The pre-commit hook checks staged files for common local databases, private key files and selected credential patterns. Unstage flagged files and move real secrets into runtime configuration. Rotate exposed credentials. This local check can be bypassed and does not cover GitHub web edits or historical commits.

### Aegis operations

Open Account → Open Aegis security dashboard. Only an owner with a permanent password can load /aegis or its summary. Activity is grouped by hour. No monitoring provider receives calendar data.

- For owner authenticator codes, create a random 32-character Base32 secret privately on a trusted computer. With dependencies installed, run `node -e "console.log(new (require('otpauth').Secret)({size:20}).base32)"` locally. Save a recovery copy securely. Enter the key manually in your authenticator with SHA1, six digits and a 30-second interval. Set the same key as the Cloudflare production secret OWNER_TOTP_SECRET. Check a separate browser before closing your existing session. When email verification is also enabled, enter both codes together on the final submission. Removing the secret in Cloudflare and redeploying disables this requirement. Revoke old sessions separately.
- AEGIS_REPORT_EMAIL enables Monday 09:00 UTC aggregate reports with working Brevo settings. Unrecognized browser notices go to verified addresses when mail is configured. The 30-day recognition cookie never authorizes access. Private browsing or clearing cookies can cause additional notices.
- Account → Recently deleted Daymark tasks restores regular task deletions with linked records for seven days. It excludes standalone record deletion, plan undo and account removal. Review dependencies after recovery. Hourly pruning removes expired entries.
- Run `node cloud/isolation.test.mjs` with Node 24 to check fictional account separation, task restoration, SQLite backup integrity and authenticator replay prevention. This does not exercise production D1 Time Travel.
- Weekly npm update proposals use GitHub Dependabot. Check repository settings for Dependabot availability and security alerts.
