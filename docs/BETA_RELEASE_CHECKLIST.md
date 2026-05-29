# Beta Release Checklist

Before inviting beta users:

- Apply migrations with `npm run prisma:deploy` against the target database.
- Confirm `project_editor_connectors` exists and has RLS enabled.
- Configure `.env.beta.staging.example` or `.env.beta.production.example` values in the deployment secret manager.
- Confirm communication review flags are set: `BETA_COMMUNICATION_CHANGE_DETECTION_ENABLED=true`, `BETA_COMMUNICATION_AUTO_CLASSIFY_ENABLED=true`, `BETA_COMMUNICATION_AUTO_CANDIDATES_ENABLED=false`, `BETA_COMMUNICATION_AUTO_PROPOSALS_ENABLED=false`, `BETA_COMMUNICATION_AUTO_APPLY_ENABLED=false`, `BETA_PRODUCT_BRAIN_MUTATION_FROM_COMMUNICATIONS=false`.
- Run `npm run ops:beta-env:check` against the real hosted env without printing secrets.
- Deploy beta backend with `ORCHESTRA_PROFILE=mvp_beta`, `MVP_BETA_MODE=true`, `NODE_ENV=production`, and `DEPLOYMENT_ENV=staging` or `DEPLOYMENT_ENV=production`.
- Use durable object storage (`STORAGE_DRIVER=s3`). Do not run beta uploads on temporary local storage.
- Deploy `apps/beta-web`.
- Package/install the VS Code VSIX.
- Run dry-run and mock beta smoke.
- Run live HTTP beta smoke only after deployed API, DB, storage, worker, auth, and AI are configured.

Manual smoke:

1. Sign in.
2. Open Memory.
3. Upload one PDF and one DOCX.
4. Confirm both documents appear.
5. Ask Socrates a document-backed question.
6. Open a citation.
7. Open Connectors.
8. Create VS Code pairing.
9. Exchange pairing in VS Code.
10. Ask Socrates from VS Code.
11. Revoke connector.
12. Confirm revoked token is denied.

Dry-run/mock smoke is diagnostic only. Live deployed HTTP smoke is launch proof.
