# Socrates workspace

The Socrates page uses existing authenticated sessions, answer streaming, source citations and approval actions. It also supports private saved drafts before an AI provider is connected. Drafts never create simulated assistant messages.

## API

All routes use the `/v1/projects/:projectId/socrates` prefix and require an internal, authorised project member.

- `GET /status`: provider connection state, feature flags and real source counts. No credentials are returned.
- `GET /sessions/:sessionId/draft`: the current user’s saved draft.
- `PUT /sessions/:sessionId/draft`: `{ "content": "...", "revision": 0 }`; optionally include a title. Content is limited to 8,000 characters and titles to 120. Save responses return the next revision. Stale revisions and concurrent writes return HTTP 409. Another user’s draft returns HTTP 404.

Draft metadata is stored on the existing session’s `viewerStateJson.chat`, so this change needs no database migration. Context updates preserve that metadata. The existing session and history endpoints remain compatible.

## Connect AI later

Configure the existing server-side `OPENAI_API_KEY` and provider model settings in the deployment environment, redeploy, and refresh the CRM. Keep credentials on the server; there is no API-key input or browser-side key storage. Until configured, replies are disabled and private drafts remain usable.

Workspace edits continue through the existing approval endpoints. Web research is not connected. Source counts report stored records, not a claim that every document has completed AI indexing.

## Verification

Focused checks cover draft persistence, owner-only access, project authorization, revision conflicts, context preservation, and provider-pending status. Browser checks cover save/reload, searchable history, prompt shortcuts, sources, and phone layouts. Live AI responses require the future API connection.
