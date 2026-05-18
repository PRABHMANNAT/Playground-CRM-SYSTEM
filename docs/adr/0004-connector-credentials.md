# ADR-0004: Connector Credentials

## Status
Accepted.

## Context
Slack, Google, Microsoft, WhatsApp, Fireflies.ai, and calendar integrations need OAuth/API/webhook credentials, but Prisma rows and API DTOs must not contain raw secrets.

## Decision
Provider credentials enter only through provider adapters and `CredentialVault`. Production requires `CONNECTOR_CREDENTIAL_VAULT_MODE=managed_reference`, where Prisma stores only external managed-secret references. `memory` and `encrypted_file` modes are dev/pilot-only.

## Consequences
Production connector proof depends on the platform owner wiring managed secret storage/KMS. Local dry-runs can verify no raw credentials are stored or returned, but they cannot prove managed secret resolution.
