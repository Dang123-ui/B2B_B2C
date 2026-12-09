# Security, privacy & AI safety

Owner C: policy, threat model, CI scans/security tests and infrastructure controls. A implements auth/permissions/DB and API enforcement in owned files; B implements safe UI and private cache behavior. Reuse existing `require_permission` and auth, do not add competing identity system.

## 1. Threat model and controls
| Threat | Required control | Owner |
|---|---|---|
| IDOR / cross-organization | derive scope from session membership, check object scope per query/mutation/event/tool; no trust UI | A |
| Public price/draft leak | allowlist DTO, private cache no-store, test API/HTML/JSON-LD/SSE/WebMCP/AI; purge on unpublish | A+B+C test |
| Privilege escalation | role/permission deny default, separate review/publish, audit, admin MFA where supported | A+C |
| SQL injection | parameterized ORM, no model-generated arbitrary SQL, allowlisted sort/filter | A |
| XSS / stored content | sanitize content and AI Markdown, safe links, CSP compatible with actual Next app, no unsafe innerHTML | A+B+C |
| CSRF/session theft | existing secure HttpOnly/SameSite cookies or secure auth design, CSRF/origin checks for cookie writes, rotate/revoke; no token in URL/localStorage | A+B |
| SSRF / SEO crawler / webhooks | allowlisted host/scheme, DNS/IP validation incl redirect/private/link-local, outbound limits, signed webhook per provider | A+C |
| DDoS / abuse | IP/user/tenant quotas, bounded request/connection size, SSE/job/LLM concurrency, WAF where appropriate | C+A |
| Upload malware/PII | MIME+signature, size/type caps, private storage, scan/quarantine, signed short URLs, no SVG/script unsafe | A+C |
| Supply chain / secrets | lockfiles, least-privilege CI, scan deps/secrets/images, secret manager, no keys in repo/log | C |
| Prompt injection | external/content retrieved data treated untrusted, separate tool authorization, typed outputs, action confirmation, no arbitrary SQL/URL/shell | C+A |
| Cost runaway | per-user/org/run token/cost limits, atomic reserve, bounded iterations, quotas, kill switch | C+A |
| Duplicate publish/distribute | idempotency, exact revision approval, audit, reconcile unknown external outcome | A+C |

## 2. Authorization matrix (proposal, review against actual roles)
| Action | Guest | Business member | Partner assigned | Catalog/editor | Reviewer/publisher | Operator |
|---|---|---|---|---|---|---|
| Read published catalog/content | yes | yes | yes | yes | yes | yes |
| Read private org data | no | own permitted | assigned only | no default | no default | explicit audited scope |
| Create plan/request | consent-limited | own | assigned if allowed | no default | no default | explicit |
| Edit catalog/draft | no | no | no | own permission | separate permission | explicit |
| Review/publish | no | no | no | no by default | distinct actions, exact version | explicit |
| Manage integrations/AI config | no | no | no | no | no default | explicit restricted |
| Public WebMCP | public only | public only | public only | public only | public only | public only |

Brand/manufacturer: anonymized approved aggregate only, no competitor data, sparse group suppression policy TBD. Supplier: own SKU/records only. Partner: assigned points, not full customer dataset. No general superuser bypass via AI. Admin creator/reviewer separation where required by policy; if solo admin, still explicit action and audit, no AI self-approval. Approvals expire, revoke if revision changes; server checks again at execution.

## 3. Data classification
Public: published names/specs/media/approved links. Internal: drafts, audit findings, sync logs. Confidential: contacts, business plan prices, conversation, legal docs, contract price, partner policy. Secret: provider keys, tokens, signing keys. Public no private fields. Encrypt transport, DB/storage backups, secrets and sensitive fields where appropriate; least-privilege roles for migration/runtime/worker/read-only. Consent purpose for lead sharing/marketing/analytics, minimization, retention/deletion/export policy to be approved. Redact logs, avoid personal data in trace/model prompt/evals. Never use real production PII in CI fixtures. Provider transfer data policy approval required. Compliance review for applicable Vietnam/privacy rules by owner; this is technical policy, not legal opinion.

## 4. AI specific
LLM is untrusted planner, tool gateway enforces user + agent capability + object scope, input/output allowlist and rate limits. No automatic publish, external messages, index requests or money spend. Show exact content/version/channel before review. Checkpoint immutable business state separate, retention + ACL. RAG retrieval filter before ranking and after fetch; document poisoning/source provenance; sanitize external tool outputs, do not follow embedded instructions. Do not stream internal prompts/reasoning or credentials. Evals include cross-tenant retrieval, no price, fake metrics, injection, malicious URL, duplicate approval, cancellation and provider failure.

## 5. Verification
C writes threat-model checklist and security gate scripts/tests in owned dirs, A/B provide feature tests. Negative tests unauthorized role, guessed ID, cross-org list and detail, stale approval, forged webhook, replay, private SSE, token leak, XSS, SSRF redirects, upload size/mime, quota race. Scan secrets, dependency vulnerabilities, container images; critical/high unresolved block release unless explicit risk acceptance. Document NOT RUN and why, not claim security certification. Incident response: revoke keys/sessions, disable provider/publish, purge cache, preserve redacted evidence, notify owner, recovery + postmortem.
