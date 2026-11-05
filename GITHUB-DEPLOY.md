# GitHub → Vercel

## Intended configuration
- Private repository: `trantankhaii/pawparty` (created and connected).
- Existing Vercel project: `pawparty`, ID `prj_0Ub1WNcpmTFlnLK1FHsnfQFeiyWl`.
- Production branch: `main`.
- Root directory: repository root. Use the committed `vercel.json`.
- Native Vercel Git integration builds pushes automatically; no Vercel token in GitHub Actions is required.

## Secrets
Keep `MONGODB_URI` in Vercel Environment Variables, not in the repository. Use an application database user scoped to `readWrite` on `pawparty`. Do not reuse an organization administrator password.

## Database
`db-init.cjs` creates database `pawparty`, collections `users`, `rooms`, `registrationLimits`, and indexes without inserting demo accounts. It does not delete existing data. Run only after credentials and the selected cluster have been verified. The application also creates its indexes on initial connection.

## Verification before calling setup complete
1. Confirm repository exists and source is committed to `main`.
2. Connect that repository to the existing Vercel project.
3. Configure the MongoDB URI and verify `/api/me` returns 401 rather than database error 503 when no token is supplied.
4. Create four test players, join one room, check private cards and settlement.
5. Push a small reviewed change and confirm a new Vercel deployment references that Git commit.

Current status: Repository created and connected to the existing Vercel project. This commit verifies push-triggered deployment. MongoDB provisioning remains blocked by organization AI-client access.


