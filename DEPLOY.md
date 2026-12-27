# Reusable Deployment Procedure (Antigravity)

This document defines the repeatable deployment workflow whenever Kiki requests a release or rollback for `https://kikikiki.cloud.run`.

## Target Infrastructure (Free Starter Tier)
- **Repository**: `aa339519589-cpu/kikikiki-site`
- **Google Cloud Project**: `red-vent-0f6vf` (Starter Tier — do **not** upgrade or attach billing)
- **Cloud Run Service**: `kikikiki` (independent from `paopaopaopao`)
- **Region**: `us-east1`
- **Custom Domain**: `https://kikikiki.cloud.run`

## Standard Release / Rollback Steps
1. **Sync target ref** (default `origin/main`, or a specific commit SHA / tag requested by Kiki):
   ```bash
   git fetch origin --tags
   git checkout <ref>
   ```
2. **Install dependencies (if any were added) & verify**:
   - If `package.json` defines `dependencies` or `devDependencies`, run `npm install` (and `npm run build` if a `build` script exists, then `npm prune --omit=dev` if dev deps are unused at runtime).
   - Run `node --check server.js` and `npm test`. Stop and report errors directly to Kiki if tests fail.
3. **Deploy to Cloud Run (`kikikiki` only, never touching `paopaopaopao` or other domains)**:
   ```bash
   CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy kikikiki \
     --project=red-vent-0f6vf \
     --billing-project=red-vent-0f6vf \
     --source . --no-build --base-image=nodejs22 --run-upload \
     --region=us-east1 --allow-unauthenticated \
     --labels=managed-by=antigravity --max=1 --no-cpu-boost --quiet
   ```
   *(Omit `--billing-project` if not using access-token auth.)*
4. **Verify deployment & live HTTP access**:
   - Confirm `Ready: True` via `gcloud run services describe kikikiki --project=red-vent-0f6vf --region=us-east1 --format="yaml(status.url,status.conditions)" --quiet`.
   - Test `https://kikikiki.cloud.run/healthz`, `https://kikikiki.cloud.run/`, and any newly added paths Kiki mentioned.
5. **Report directly to Kiki**:
   - Deployed commit SHA & summary
   - Cloud Run revision name & `Ready` status
   - Live HTTP check results (or full error details if anything failed)
