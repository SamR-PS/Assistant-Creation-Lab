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
