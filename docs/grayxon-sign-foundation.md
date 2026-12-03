# Grayxon Sign — foundation

## Scope of this change

This foundation adds signing-specific storage and metadata without changing the existing contract generator, contract templates, contract records, authentication, roles, or SMTP configuration.

## Database objects

- `gx_contract_signing_invitations`: recipient snapshot, hashed one-time invitation token, expiry and lifecycle state. A partial unique index permits only one pending invitation per contract.
- `gx_contract_signing_otps`: one current challenge per invitation, stored as a hash with expiry, resend gate and bounded attempt counter. No authenticated or anonymous client role receives table access.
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

The OTP functions require a new Supabase secret named `GRAYXON_OTP_PEPPER`, with at least 32 random characters. It is used as an HMAC key so a database-only disclosure does not make six-digit OTP hashes directly brute-forceable. This secret is not created or deployed by this branch; it must be configured securely before the OTP functions are deployed.

## Follow-up implementation

This migration is only the data/security foundation. Invitation creation, OTP delivery/validation, public signing UI, PDF finalization, QR verification and admin UI integration must be implemented in subsequent isolated changes. Do not apply this migration to production until the complete flow and its security review are approved.
