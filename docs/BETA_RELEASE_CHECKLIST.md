# Beta Release Checklist

Before inviting beta users:

- Apply migrations with `npm run prisma:deploy` against the target database.
- Confirm `project_editor_connectors` exists and has RLS enabled.
- Configure `.env.beta.example` values in the deployment secret manager.
- Deploy beta backend with `ORCHESTRA_PROFILE=mvp_beta`.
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
