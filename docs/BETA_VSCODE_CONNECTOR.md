# Beta VS Code Connector

Backend APIs:

- `POST /v1/projects/:projectId/editor-connectors/vscode/pairings`
- `GET /v1/projects/:projectId/editor-connectors/vscode/status`
- `POST /v1/editor-connectors/vscode/exchange`
- `POST /v1/editor-connectors/vscode/socrates/ask`
- `POST /v1/projects/:projectId/editor-connectors/vscode/revoke`

Security model:

- Pairing codes are short-lived, one-time, and hashed at rest.
- Connector tokens are raw only once at exchange time.
- The database stores token hashes and token prefixes only.
- Tokens are project-scoped, read-only, expiring, and revocable.
- Extension tokens are stored with VS Code `ExtensionContext.secrets`.
- Selected text, if sent, is transient question context and is not indexed as project memory.

The extension must not:

- auto-upload a workspace or codebase
- scan local repositories in the background
- run shell commands
- write files
- modify code
- create commits or pull requests

Official VS Code docs consulted:

- Extension manifest, commands, and contribution points
- `ExtensionContext.secrets` / SecretStorage
- Webview security guidance, CSP, and `localResourceRoots`
- VSIX packaging with `vsce`

Marketplace publishing is deferred. The beta target is local VSIX packaging.
