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
