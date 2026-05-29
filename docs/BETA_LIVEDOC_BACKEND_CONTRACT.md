# Beta LiveDoc Backend Contract

The beta LiveDoc backend exposes review markers before a full frontend LiveDoc UI exists.

## Marker API

`GET /v1/projects/:projectId/live-doc/change-markers`

Returns pending, accepted, and rejected proposal markers with:

- `proposalId`
- `status`
- `sectionKey`
- `documentSectionId`
- `title`
- `summary`
- `oldUnderstanding`
- `newUnderstanding`
- `acceptedBy`
- `acceptedAt`
- `sourceMessages`

## Provenance API

`GET /v1/projects/:projectId/live-doc/sections/:sectionKey/provenance`

Returns section source evidence, linked accepted/review changes, linked decisions, Slack message references, and open targets.

Uploaded source documents remain immutable. Accepted Slack-derived changes are represented as LiveDoc revisions/markers, not rewrites to the uploaded document text.
