# Local preview accounts

The frontend preview has individual accounts for Adhiraj (`adi`), Veer (`veer`), and Prabh (`prabh`). These are browser-only accounts while the backend is deferred. They do not provide server-enforced access control or sync between devices.

Run `node scripts/setup-local-accounts.mjs` once before starting the preview. It generates random initial passwords and writes them to `.playground/local-login-credentials.txt`. Password hashes go to `apps/beta-web/public/local-accounts.json`. Both files are excluded from Git. Running setup again preserves existing credentials.

Start the frontend with `VITE_PREVIEW_MODE=true` in `apps/beta-web/.env.local`, then run `npm --prefix apps/beta-web run dev -- --host 127.0.0.1 --port 5178 --strictPort`.

Open `/login`. Personal settings are available through the profile in the sidebar or `/settings/profile`. Each person can change their photo, display name, username, contact email, bio, appearance, time zone, and password. Current passwords are required for password changes. Photos are cropped locally; email is a profile field only.

Accounts and changes persist in localStorage. Signing out clears the current tab's session. Clearing browser site data resets accounts to the initial generated credentials and also clears local workspace records. Tasks and channels are shared between accounts in the same browser; direct-message lists show the relevant pair of teammates. This is a local UI preview, not secure private messaging.

Passwords are stored as salted PBKDF2-SHA256 hashes. The initial credentials file is not updated when a user changes their password. Keep the file private. Do not deploy this preview as production authentication; connect server-backed accounts when enabling the backend.
