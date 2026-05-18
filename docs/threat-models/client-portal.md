# Client Portal Threat Model

## Assets
- Client share tokens, allowed document IDs, client-safe Product Brain, safe provenance summaries.

## Trust Boundaries
- Public `/v1/client/:token/*` routes to token hash lookup.
- Internal evidence/proposal/message IDs to client-safe DTOs.

## Attacker-Controlled Inputs
- Token path segments, document IDs, anchor IDs, search queries, expired/revoked share attempts.

## Required Controls
- Strict `cs_` token path shape before hash lookup.
- Identical 404 for invalid/expired/revoked/missing tokens.
- No raw transcripts, speaker identities, provider refs, message/thread IDs, connector metadata, raw proposals, or internal decisions.
- Rate limiting on tokenized client routes.

## Residual Risks
- Frontend rendering must not rehydrate internal links from manager-only APIs into client surfaces.
