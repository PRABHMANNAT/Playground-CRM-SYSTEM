# Beta Project Memory

Supported uploads:

- PDF
- DOCX

Unsupported in beta:

- TXT, Markdown, image, audio, video
- Slack/ClickUp/Fireflies/Granola/Teams exports

Storage model:

- Original uploaded bytes remain immutable through the existing document storage pipeline.
- Parsed sections and chunks are derived evidence.
- Socrates uses `documents`, `document_versions`, `document_sections`, and `document_chunks` only in beta mode.
- Uploads are project-scoped and require active internal project access.

Failure behavior:

- Unsupported file types are rejected before ingestion.
- Parsing failures leave the document/version status as failed.
- Socrates returns a no-evidence answer when no extracted evidence exists.

## Communication Memory

Project Memory includes uploaded PDF/DOCX documents and selected Slack channel messages after a workspace member connects Slack and syncs chosen channels. Documents and Slack messages remain project-scoped evidence shared by workspace members.

