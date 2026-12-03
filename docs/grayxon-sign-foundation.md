# Grayxon Sign — foundation

## Scope of this change

This foundation adds signing-specific storage and metadata without changing the existing contract generator, contract templates, contract records, authentication, roles, or SMTP configuration.

## Database objects

- `gx_contract_signing_invitations`: recipient snapshot, hashed one-time invitation token, expiry and lifecycle state. A partial unique index permits only one pending invitation per contract.
- `gx_contract_signing_otps`: one current challenge per invitation, stored as a hash with expiry, resend gate and bounded attempt counter. No authenticated or anonymous client role receives table access.
- OTP protections are cumulative per invitation: at most five failed guesses across all codes (the fifth revokes the invitation), a 60-second resend cooldown, and at most ten sends in a 24-hour window counted from the first send. These counters are enforced atomically in PostgreSQL and cannot be reset by requesting another code. Failed guesses are bound to the exact OTP challenge, and successful consumption plus email verification are committed atomically after re-checking the current challenge hash under row locks; this prevents stale codes from consuming a replacement challenge or recording verification after revocation. All OTP RPCs also take a per-invitation transaction advisory lock, serializing the first send even before an OTP row exists.
- `gx_contract_signing_events`: append-oriented audit events with signer/verification evidence, timestamp, IP and user-agent fields. Client roles receive read-only access for administrators; no client write policy exists.
- `gx_contract_signed_documents`: final document storage path, SHA-256, verification code, signer identity, signature method and acceptance evidence. One finalized document is allowed per contract.

## Storage

The `gx-contract-documents` bucket is private. It accepts PDF, PNG and JPEG files up to 20 MiB. Authenticated administrators may read objects through the Storage API; browser clients receive no insert, update or delete policy. Trusted Edge Functions will perform writes with the service role.

## Security boundaries

- Public/anonymous users receive no direct table or bucket access.
- Authenticated users receive no write permissions on signing tables.
- OTP hashes are not readable by authenticated users, including administrators.
- Invitation tokens are stored only as SHA-256 hashes; raw tokens must be delivered once and never persisted in browser-accessible tables.
- Audit records are written by trusted server-side functions. The application must not accept client-supplied IP addresses as authoritative; Edge Functions should derive request metadata.
- Public verification must query by the verification code through a narrowly scoped server function and return only non-sensitive verification status. It must never return the document, recipient email, token, OTP, or audit metadata.

## Required Edge Function secret

The OTP functions require a new Supabase secret named `GRAYXON_OTP_PEPPER`, with at least 32 random characters. It is used as an HMAC key so a database-only disclosure does not make six-digit OTP hashes directly brute-forceable. It must be configured securely in each target project before the OTP functions are deployed. Do not copy or expose production secrets to the beta project; use a dedicated test SMTP credential there.

## Implemented in the current review branch

The current branch adds the invitation and OTP Edge Functions, the public contract review/signing page, server-side PDF finalization, QR verification, and the limited admin contract-module integration. The finalization metadata and invitation consumption are committed through a single database function to prevent duplicate concurrent signatures. The recipient reviews and signs the immutable contract snapshot captured when the invitation was created, so later edits to the draft cannot silently change the document being signed. The final PDF records the signature timestamp, email verification timestamp, signature method, express acceptance text, QR and verification code. The template must contain two separate `Firma:` lines: one for Grayxon and one for the contractor.

The admin module preserves the current contract generator and template content from `main`, while adding the signed-document history and a short-lived signed URL for an administrator to download the final PDF. Signed documents are shown with an “Abrir firmado” action instead of the ordinary delete action. If the signing migration has not yet been applied, the module gracefully loads existing contracts and simply omits signed-document download actions. After signing, the recipient can request their own copy through `grayxon-sign-download`: the function validates the original invitation token against its stored hash, requires the invitation to be signed and the recipient's email verification window to remain valid (the window is renewed for 15 minutes at finalization), and returns a private Storage URL that expires after 120 seconds. The public page never receives the storage path or service-role credentials. Public verification returns only the contract number, signed timestamp, verification code and SHA-256; it does not return the PDF or signer email.

## Deployment and validation gates

- `supabase/config.toml` explicitly disables gateway JWT verification only for the six public recipient endpoints (`get-contract`, `otp`, `verify-otp`, `finalize`, `verify-document` and `download`). The invitation-token endpoints still require the unguessable invitation token and, for finalization, a valid OTP verification window. Its `project_id` identifies the main Grayxon project; any CLI operation against beta must specify the beta project reference explicitly. Never rely on an implicit remote target.
- `grayxon-sign-invite` retains gateway JWT verification and its server-side active-admin check. Keep these per-function settings when deploying.
- Configure `GRAYXON_OTP_PEPPER` (at least 32 random characters) and a beta-only `SMTP_PASS` before testing invitations/OTP. Supabase secrets are project-specific; do not send either value in chat or copy production credentials without an explicit decision. The seven functions are already deployed to beta and will return a configuration error until the required secrets exist.
- No migration or Edge Function has been deployed to production. The two prerequisite migrations (the existing contract generator and Grayxon Sign) were applied only to the isolated `grayxon-beta` project for database integration validation; the same SQL assertions passed there and the generated test contracts, invitations, OTP rows, events and signed-document metadata were removed afterward. The beta project has zero remaining test records. Direct catalog checks confirmed RLS on all four signing tables, no client access to OTP rows, no client execution of the four privileged RPCs, `service_role`-only execution with fixed `search_path`, and a private Storage bucket. Supabase's critical-security issue check returned no findings for beta. All seven Grayxon Sign Edge Functions are now deployed and active in beta only; `grayxon-sign-invite` retains `verify_jwt=true` and the six recipient endpoints use `verify_jwt=false` with their own token/OTP checks. No function has been deployed to production.
- GitHub Actions run #66 passed using PostgreSQL 17: it bootstrapped a Supabase-compatible test database, applied the contract-generator migration followed by Grayxon Sign, and executed database assertions for OTP cooldown, the ten-send/24-hour cap, stale-code isolation, cumulative five-attempt lockout, one-time OTP consumption, single finalization, expired verification rejection, role privileges and private-bucket configuration. Deno type-check for all seven Edge Functions, both JavaScript entry-point parses, and `git diff --check origin/main...HEAD` also passed. These tests cover database logic and static code; they do not constitute an end-to-end signing test.
- The PDF is generated from the immutable `rendered_body` snapshot and now uses the Grayxon visual system: dark graphite header and footer, gold divider, original hosted Grayxon logo when it can be retrieved, corporate contact details, centered contract heading hierarchy, clause emphasis and preserved signature evidence. This is a deliberate PDF layout implementation rather than a pixel-identical browser screenshot. It remains a release blocker until compared page-by-page with approved real contract samples, including long contracts, page breaks, both signature placements and the logo fallback.
- The dedicated GitHub Actions workflow now runs the PostgreSQL integration assertions as well as type-checking all Grayxon Sign Edge Functions (including `grayxon-sign-download`) and parsing both JavaScript entry points. Run #66 validates the current admin-module integration and complete branch diff.
- The typed-name method currently uses a standard italic font, not a true handwritten font. This also requires visual review before production.
- Validate concurrency, expiration, revocation, private storage, administrator and recipient signed URL permissions, link expiry, email delivery, and full signing/recovery flows in a non-production environment before any production migration or deployment. The beta backend is ready; the remaining manual prerequisites are beta secrets and a test recipient inbox. The public HTML page remains only in the PR branch and has not been published to production.

Do not apply this migration to production until all gates above are resolved and the user explicitly approves deployment.
