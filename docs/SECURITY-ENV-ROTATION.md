# Security Prep: `.env` Removal & Credential Rotation Checklist

> Status: **Prep complete (untracked in git HEAD only).**
> No credentials were rotated, revoked, or printed, and git history has **not** been rewritten.

## What happened

A `.env` file containing real Libri and Cloudinary credentials was committed to this **public** repository (`FREYHOFER/schaufenster`).

This change:
1. Untracks `.env` via `git rm --cached .env` (keeping local files on disk).
2. Updates `.gitignore` to ignore `.env` and `.env.*` while allowing `.env.example`.
3. Adds `.env.example` with variable **names** and empty/placeholder values only.

**Important:** Removing `.env` from HEAD does **not** remove the old values from git history. Treat every exposed credential as compromised until rotated or revoked.

## Variable classification (names only)

### Legacy / external-tooling variables found in `.env` (server-only)
None of these are currently referenced by `src/`, `kiosk/`, `scripts/`, or `vite.config.js`:

| Variable | Kind | Action required |
|---|---|---|
| `LIBRI_PASSWORD` | Secret | **Rotate** at Libri |
| `LIBRI_COOKIE` | Session secret | **Invalidate / log out** active session and obtain a new cookie only if still needed |
| `LIBRI_USERNAME` | Credential identifier | Review whether to change if provider allows |
| `LIBRI_CUSTOMER_NUMBER` | Account identifier | Cannot be rotated casually; monitor account activity for unauthorized access |
| `CLOUDINARY_API_SECRET` | Secret | **Rotate / revoke** in Cloudinary console |
| `CLOUDINARY_API_KEY` | Key paired with secret | **Regenerate / revoke** old key pair in Cloudinary console |
| `CLOUDINARY_URL` | Combined connection URI (contains key + secret) | **Replace** after rotating Cloudinary API key/secret |
| `CLOUDINARY_CLOUD_NAME` | Public config identifier | No rotation needed |
| `CLOUDINARY_FOLDER` | Config identifier | No rotation needed |

### `VITE_`-exposed variables check
- **No `VITE_`-prefixed secret variables** were found in `.env` or in the codebase.
- The only `import.meta.env` usage in client code is Vite's built-in `import.meta.env.BASE_URL` (`src/main.js`, `src/slides.js`).
- **Risk rule:** Never prefix any Libri or Cloudinary variable with `VITE_`. Vite embeds all `VITE_*` values directly into public JavaScript bundles.

### Active runtime / build / CLI variables referenced in code (server-only)
These are not secrets and have safe defaults:
- `VERCEL` (`vite.config.js` — switches base path between `/` and `/schaufenster/`)
- `KIOSK_ROOT`, `KIOSK_ORIGIN`, `KIOSK_PORT`, `KIOSK_NO_SYNC` (`kiosk/server.mjs`, `kiosk/test-offline-assets.mjs`)
- `CHROME_PATH` (`scripts/verify-catalog.mjs`, `scripts/verify_book_renderer.cjs`)
- `WINDIR` (standard Windows OS variable read by `kiosk/supervisor.mjs`; not set in `.env`)

## Where new values belong (only if still needed)

- **Local development / external scripts:** Local `.env` file on your machine (now ignored by git).
- **Production / preview builds (only if a future server-side or build script uses them):** Vercel Project Settings → Environment Variables (do **not** expose as `VITE_*`).
- **Do not** store them in GitHub repo files, `vercel.json`, `vite.config.js`, or client `src/`.
- Because the current app does not reference Libri or Cloudinary at all, consider simply deleting unused credentials instead of keeping them around.

## Recommended order of operations

1. **Rotate / revoke at the providers first**
   - **Cloudinary:** Create a new API key/secret (or disable the old key once replaced) and revoke the exposed key. Update any external scripts using `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, or `CLOUDINARY_URL`.
   - **Libri:** Change `LIBRI_PASSWORD` and invalidate the exposed `LIBRI_COOKIE` session (sign out / revoke session). Check recent account/order activity.
2. **Update local & external environments**
   - Replace values in your local `.env` (or remove unused entries).
   - If any external tool or CI/Vercel project still uses them, update its environment variables (server/build scope only).
3. **Rewrite git history (Paul's decision — separate step)**
   - Use `git filter-repo --path .env --invert-paths` (preferred over BFG/filter-branch) on a fresh mirror clone.
   - Verify `.env` is gone from all commits/tags/branches, then coordinate a force-push (`--force-with-lease`) and re-clone any other local checkouts/worktrees.
   - Note: Anyone who already cloned or cached the repo (including GitHub/forks) may still have the old commits, so rotation in Step 1 is mandatory regardless of history rewrite.
4. **Harden against re-commits (optional follow-up)**
   - Enable GitHub Secret Scanning / Push Protection on the repo (available for public repos).
   - Optionally add a lightweight pre-commit check blocking `.env` files.

## Verification after rotation

- Confirm old Cloudinary API key/secret and old `CLOUDINARY_URL` are rejected by Cloudinary.
- Confirm old Libri password and old `LIBRI_COOKIE` session no longer authenticate.
- Confirm `git ls-files` lists `.env.example` and does **not** list `.env` or any `.env.*`.
- Confirm `git check-ignore -v .env` matches `.gitignore`.
- Confirm Vercel and GitHub Pages builds succeed with no `.env` file present (current code only needs `VERCEL`, set automatically by Vercel).
- Confirm local kiosk continues to run cleanly (it uses only `KIOSK_*` optional overrides, no Libri/Cloudinary secrets).
- After any history rewrite, verify `git log --all --full-history -- .env` returns empty on `origin`.
