# Auth Threat Model

## Assets
- User accounts, org membership, refresh tokens, JWT signing secrets, signup policy, manager-only permissions.

## Trust Boundaries
- Public `/v1/auth/*` routes to backend.
- JWT claims to database-current user state.
- Signup policy and allowed-domain env to org creation.

## Attacker-Controlled Inputs
- Signup/login/refresh payloads, email casing/whitespace, passwords, stale JWTs, malformed refresh tokens.

## Required Controls
- Rate limits and security headers on auth routes.
- Production `SIGNUP_MODE=invite_only|disabled`.
- Current active user rehydration before internal route dispatch.
- Refresh-token rotation and revocation.
- No secrets or tokens in logs/audit payloads.

## Residual Risks
- Live email verification/captcha/admin approval is environment/product-policy dependent and must be proven before broad public signup.
