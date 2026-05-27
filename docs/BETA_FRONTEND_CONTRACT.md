# Beta Frontend Contract

Frontend app location:

- `apps/beta-web`

Visible navigation:

- Back
- Memory
- Connectors
- Socrates side panel

Memory page:

- Lists uploaded project memory documents.
- Uploads PDF/DOCX only.
- Shows processing, ready, and failed states.
- Opens uploaded source document sections.
- Uses beta-safe copy only.

Connectors page:

- Shows one card: VS Code.
- Creates a pairing code.
- Shows connected/revoked/error states.
- Revokes VS Code access.

Socrates side panel:

- Always available in the shell.
- Uses `/v1/projects/:projectId/socrates/beta/ask`.
- Shows citations/openTargets for uploaded documents.

Hidden:

- provider connector cards
- communications tabs
- decisions/changes tabs
- Live Doc approval surfaces
- dashboard intelligence
- settings overreach
