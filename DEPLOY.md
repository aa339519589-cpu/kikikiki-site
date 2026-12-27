# Reusable Deployment Procedure (Antigravity)

This document defines the repeatable deployment workflow whenever Kiki requests a release or rollback for `https://kikikiki.cloud.run`.

## Target Infrastructure (Free Starter Tier)

- **Repository**: `aa339519589-cpu/kikikiki-site`
- **Google Cloud Project**: `red-vent-0f6vf` (Starter Tier — do **not** upgrade or attach billing)
- **Cloud Run Service**: `kikikiki` (independent from `paopaopaopao` and `kikiblog`)
- **Region**: `us-east1`
- **Custom Domain**: `https://kikikiki.cloud.run`

Limits of this project, verified on 2026-12-27. Do not retry them:

- The Google Cloud console buttons for editing or deploying a service are disabled on Starter Tier.
- `gcloud` run with the signed-in user's own credentials is refused (`PERMISSION_DENIED: Deployments using end-user credentials are not allowed for this account`), also inside Cloud Shell.
- Cloud Run traffic splitting is denied by an organization policy (`custom.disallowCloudRunTrafficSplitting`), so a rollback is done by redeploying the older commit as a new revision.
- Service accounts and IAM, Cloud Build, and GitHub Actions deployments are not available on Starter Tier.
- Google AI Studio cannot update this service and cannot keep this domain.

## Who does what

- **Kiki**: edits `public/`, runs `npm test`, pushes to `main`, then asks Antigravity to release.
- **Antigravity (local)**: fetches the commit, runs the checks, sends the release request to the cloud Antigravity agent, verifies the live site, and reports to Kiki.
- **Antigravity cloud agent**: runs in a Remote Agents conversation of the cloud project `Kiki Website (kikikiki.cloud.run)`, with the plugin `Google Cloud: Antigravity Apps` connected. Both site repositories are attached to that project.

## Standard Release / Rollback Steps

1. **Sync target ref** (default `origin/main`, or a specific commit SHA / tag requested by Kiki):
   ```bash
   git fetch origin --tags
   git checkout <ref>
   ```
2. **Install dependencies (if any were added) & verify**:
   - If `package.json` defines `dependencies` or `devDependencies`, run `npm install` (and `npm run build` if a `build` script exists, then `npm prune --omit=dev` if dev deps are unused at runtime).
   - Run `node --check server.js` and `npm test`. Stop and report errors directly to Kiki if tests fail.
3. **Deploy to Cloud Run (`kikikiki` only, never touching `paopaopaopao`, `kikiblog` or other domains)**:
   The deploy is executed by the cloud Antigravity agent. Send it a request that names the project, region, service, custom URL, repository and commit, and that asks for the new revision name and its serving status. The agent runs this in its cloud environment:
   ```bash
   CLOUDSDK_CORE_INTERACTIVE_UX_STYLE=OFF gcloud alpha run deploy kikikiki \
     --project=red-vent-0f6vf \
     --source . --no-build --base-image=nodejs22 --run-upload \
     --region=us-east1 --allow-unauthenticated \
     --labels=managed-by=antigravity --max=1 --no-cpu-boost --quiet
   ```
   Verified on 2026-12-27: commit `ee1932e` became revision `kikikiki-00004-f5s` (100% traffic, Ready).
4. **Verify deployment & live HTTP access**:
   Do not judge success by `/healthz` through the custom domain: that path is answered by Google's front layer with a 404 page before the request reaches the service. Check instead:
   - `/` returns HTTP 200 with the home page title.
   - Every page under `public/` returns HTTP 200 with its title.
   - A path that does not exist returns the site's own `404 — Not Found` page, not Google's `Error 404 (Not Found)!!1` page.
5. **Rollback**:
   Ask the cloud agent to redeploy the earlier commit as a new revision with the same deploy method (traffic splitting is not available). Then verify with step 4, using the page list of that commit.
   Verified on 2026-12-27: rollback to commit `2b02170` became revision `kikikiki-00005-htb` (100% traffic); `/` returned 200 and `/quilt.html` returned the site's own 404 page, as expected for that commit.
6. **Report directly to Kiki**:
   - Deployed commit SHA & summary
   - Cloud Run revision name & `Ready` status
   - Live HTTP check results (or full error details if anything failed)
