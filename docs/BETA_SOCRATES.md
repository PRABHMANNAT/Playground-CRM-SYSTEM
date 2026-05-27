# Beta Socrates

Socrates beta behavior:

- Project-scoped.
- Answers only from uploaded PDF/DOCX project memory chunks.
- Returns citations and document-section openTargets.
- Says `I don't have enough project memory to answer that yet.` when evidence is weak or missing.
- Does not create proposals, actions, accepted changes, Live Doc mutations, or Product Brain truth mutations.

Allowed retrieval sources:

- `document_sections`
- `document_chunks`

Disallowed retrieval sources:

- communication evidence
- provider messages
- agent evidence
- GitHub/FDE evidence
- pending proposals
- accepted-change overlays

VS Code and the web side panel call the same beta Socrates document-memory path.
