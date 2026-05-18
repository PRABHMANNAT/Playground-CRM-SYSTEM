# ADR-0001: Auth And Signup Policy

## Status
Accepted.

## Context
Orchestra has public auth routes, internal JWT-protected API routes, tokenized client portal routes, and provider webhooks. Public launch must prevent uncontrolled organization creation and stale JWT role escalation.

## Decision
Production rejects `SIGNUP_MODE=open`; use `invite_only` with allowed domains or `disabled`. Internal auth rehydrates the current active user from the database before trusting role claims. Public client access uses `cs_` share tokens only, and auth routes remain rate-limited.

## Consequences
Live launch requires an explicit signup policy and current-user database access. Dry-run/mock tests can prove route contracts, but the DB owner must still prove live auth, seed users, and HTTP smoke against the deployed database.
