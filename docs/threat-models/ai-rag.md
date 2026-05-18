# AI/RAG Threat Model

## Assets
- Product Brain truth, Socrates answers, citations, open targets, prompts, retrieved evidence, AI budgets.

## Trust Boundaries
- User questions to retrieval planning and model prompts.
- Model output to validated citations/open targets.
- Internal evidence to client-view retrieval.

## Attacker-Controlled Inputs
- Socrates questions, selected viewer state, communication evidence content, document text, model responses.

## Required Controls
- Current-truth precedence: accepted Product Brain/changes before raw evidence.
- Citation and open-target validation against project ownership and final evidence.
- Client-view excludes internal communication/proposal/decision evidence.
- Prompt/evidence budgets, rate limits, degraded evidence-only mode, telemetry redaction.

## Residual Risks
- Model quality and provider outages require eval gates, fallback mode, and live staging smoke; dry-run/mock cannot prove provider behavior.
