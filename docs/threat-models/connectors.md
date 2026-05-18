# Connectors Threat Model

## Assets
- OAuth/API credentials, webhook secrets, provider event payloads, communication evidence, sync cursors, connector status.

## Trust Boundaries
- Provider OAuth callbacks and webhooks to backend.
- CredentialVault/managed secret references to Prisma connector rows.
- Provider data to normalized communication tables.

## Attacker-Controlled Inputs
- OAuth state/code, webhook bodies/headers, connector metadata patches, provider messages/transcripts, provider errors.

## Required Controls
- Signed one-time OAuth state.
- Provider webhook signature verification where supported.
- Connector config patches reject token/secret/API-key/authorization material.
- Production `managed_reference` credential vault mode.
- Cursor advancement only after persistence and idempotent import/sync keys.

## Residual Risks
- Live provider account settings, webhook subscriptions, and managed secret resolution require staging proof with real credentials.
