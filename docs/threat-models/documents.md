# Documents Threat Model

## Assets
- Uploaded files, parsed text, chunks, embeddings, document visibility, storage object keys.

## Trust Boundaries
- Manager document upload route to object storage and parser workers.
- Parsed document chunks to retrieval and client-safe document projections.

## Attacker-Controlled Inputs
- File content, file name, multipart metadata, pasted text, document search query, anchor IDs.

## Required Controls
- Manager-only upload/reprocess.
- File-size limits and upload rate limits.
- Storage keys use document version/checksum/safe extension, not raw file names.
- Client-safe document routes only expose `shared_with_client` content allowed by share config.

## Residual Risks
- Malware scanning/content disarm is not implemented in this backend and should be handled by storage/gateway policy before broad public uploads.
