-- Integration assertions for the Grayxon Sign migration.
DO $$
DECLARE
  v_contract uuid;
  v_invitation uuid;
  v_hash text;
  v_old_hash text := repeat('a', 64);
  v_new_hash text := repeat('b', 64);
  v_attempt record;
  v_result boolean;
  v_status text;
  v_base timestamptz := now();
  i integer;
BEGIN
  -- OTP resend cooldown, stale-code isolation and cumulative lockout.
  INSERT INTO public.gx_contracts (
    template_name, contract_number, party_name, party_document, party_email, rendered_body
  ) VALUES (
    'Integration', 'GX-TEST-OTP-001', 'Signer OTP', 'TEST-OTP-001',
    'otp@example.test', 'Contrato de prueba'
  ) RETURNING id INTO v_contract;

  INSERT INTO public.gx_contract_signing_invitations (
    contract_id, recipient_name, recipient_email, token_hash, expires_at
  ) VALUES (
    v_contract, 'Signer OTP', 'otp@example.test', repeat('1', 64), v_base + interval '7 days'
  ) RETURNING id INTO v_invitation;

  v_result := public.gx_store_sign_otp(
    v_invitation, v_old_hash, v_base + interval '5 minutes', v_base, v_base + interval '60 seconds'
  );
  IF NOT v_result THEN RAISE EXCEPTION 'Initial OTP storage should succeed'; END IF;

  v_result := public.gx_store_sign_otp(
    v_invitation, v_new_hash, v_base + interval '5 minutes', v_base + interval '30 seconds',
    v_base + interval '90 seconds'
  );
  IF v_result THEN RAISE EXCEPTION 'OTP resend cooldown was not enforced'; END IF;

  v_result := public.gx_store_sign_otp(
    v_invitation, v_new_hash, v_base + interval '6 minutes', v_base + interval '61 seconds',
    v_base + interval '121 seconds'
  );
  IF NOT v_result THEN RAISE EXCEPTION 'OTP resend after cooldown should succeed'; END IF;

  SELECT * INTO v_attempt
    FROM public.gx_increment_sign_otp_attempt(v_invitation, v_old_hash);
  IF FOUND THEN RAISE EXCEPTION 'A stale OTP hash must not consume a failed attempt'; END IF;

  FOR i IN 1..5 LOOP
    SELECT * INTO v_attempt
      FROM public.gx_increment_sign_otp_attempt(v_invitation, v_new_hash);
    IF NOT FOUND THEN RAISE EXCEPTION 'Expected failed-attempt row for attempt %', i; END IF;
    IF v_attempt.total_attempts <> i THEN
      RAISE EXCEPTION 'Expected cumulative attempt %, received %', i, v_attempt.total_attempts;
    END IF;
    IF v_attempt.invitation_locked <> (i = 5) THEN
      RAISE EXCEPTION 'Invitation lock state incorrect at attempt %', i;
    END IF;
  END LOOP;

  SELECT status INTO v_status
    FROM public.gx_contract_signing_invitations WHERE id = v_invitation;
  IF v_status <> 'revoked' THEN RAISE EXCEPTION 'Fifth failed OTP attempt must revoke invitation'; END IF;

  -- Ten sends in a rolling 24-hour window; the eleventh is rejected.
  INSERT INTO public.gx_contracts (
    template_name, contract_number, party_name, party_document, party_email, rendered_body
  ) VALUES (
    'Integration', 'GX-TEST-LIMIT-001', 'Signer Limit', 'TEST-LIMIT-001',
    'limit@example.test', 'Contrato de prueba'
  ) RETURNING id INTO v_contract;

  INSERT INTO public.gx_contract_signing_invitations (
    contract_id, recipient_name, recipient_email, token_hash, expires_at
  ) VALUES (
    v_contract, 'Signer Limit', 'limit@example.test', repeat('2', 64), v_base + interval '7 days'
  ) RETURNING id INTO v_invitation;

  FOR i IN 0..9 LOOP
    v_result := public.gx_store_sign_otp(
      v_invitation, lpad(to_hex(i + 1), 64, '0'),
      v_base + (i * interval '61 seconds') + interval '5 minutes',
      v_base + (i * interval '61 seconds'),
      v_base + (i * interval '61 seconds') + interval '60 seconds'
    );
    IF NOT v_result THEN RAISE EXCEPTION 'OTP send % should be allowed', i + 1; END IF;
  END LOOP;

  v_result := public.gx_store_sign_otp(
    v_invitation, repeat('f', 64), v_base + interval '16 minutes',
    v_base + interval '610 seconds', v_base + interval '670 seconds'
  );
  IF v_result THEN RAISE EXCEPTION 'Eleventh OTP send inside 24 hours must be rejected'; END IF;

  -- Successful OTP consumption and signed-contract commit are atomic and single-use.
  INSERT INTO public.gx_contracts (
    template_name, contract_number, party_name, party_document, party_email, rendered_body
  ) VALUES (
    'Integration', 'GX-TEST-SIGNED-001', 'Signer Complete', 'TEST-SIGNED-001',
    'signed@example.test', 'Contrato de prueba'
  ) RETURNING id INTO v_contract;

  INSERT INTO public.gx_contract_signing_invitations (
    contract_id, recipient_name, recipient_email, token_hash, expires_at
  ) VALUES (
    v_contract, 'Signer Complete', 'signed@example.test', repeat('3', 64), v_base + interval '7 days'
  ) RETURNING id INTO v_invitation;

  v_hash := repeat('c', 64);
  v_result := public.gx_store_sign_otp(
    v_invitation, v_hash, v_base + interval '5 minutes', v_base, v_base + interval '60 seconds'
  );
  IF NOT v_result THEN RAISE EXCEPTION 'OTP storage for signing flow should succeed'; END IF;

  v_result := public.gx_consume_sign_otp(
    v_invitation, v_hash, v_base + interval '1 second', v_base + interval '16 minutes'
  );
  IF NOT v_result THEN RAISE EXCEPTION 'Correct OTP should be consumed'; END IF;

  v_result := public.gx_consume_sign_otp(
    v_invitation, v_hash, v_base + interval '2 seconds', v_base + interval '17 minutes'
  );
  IF v_result THEN RAISE EXCEPTION 'Consumed OTP must not be reusable'; END IF;

  v_result := public.gx_commit_signed_contract(
    v_contract, v_invitation, 'signed/test/document.pdf', repeat('d', 64),
    'GX-' || repeat('A', 24), 'Signer Complete', 'signed@example.test', 'typed',
    'acceptance-v1', repeat('e', 64), v_base + interval '3 seconds', NULL, 'integration-test'
  );
  IF NOT v_result THEN RAISE EXCEPTION 'Verified invitation should finalize'; END IF;

  SELECT status INTO v_status FROM public.gx_contracts WHERE id = v_contract;
  IF v_status <> 'signed' THEN RAISE EXCEPTION 'Contract status should become signed'; END IF;

  v_result := public.gx_commit_signed_contract(
    v_contract, v_invitation, 'signed/test/duplicate.pdf', repeat('f', 64),
    'GX-' || repeat('B', 24), 'Signer Complete', 'signed@example.test', 'typed',
    'acceptance-v1', repeat('e', 64), v_base + interval '4 seconds', NULL, 'integration-test'
  );
  IF v_result THEN RAISE EXCEPTION 'A second finalization must be rejected'; END IF;

  -- A stale or already-expired email-verification window cannot finalize a contract.
  INSERT INTO public.gx_contracts (
    template_name, contract_number, party_name, party_document, party_email, rendered_body
  ) VALUES (
    'Integration', 'GX-TEST-EXPIRED-001', 'Signer Expired', 'TEST-EXPIRED-001',
    'expired@example.test', 'Contrato de prueba'
  ) RETURNING id INTO v_contract;

  INSERT INTO public.gx_contract_signing_invitations (
    contract_id, recipient_name, recipient_email, token_hash, expires_at
  ) VALUES (
    v_contract, 'Signer Expired', 'expired@example.test', repeat('4', 64), v_base + interval '7 days'
  ) RETURNING id INTO v_invitation;

  v_hash := repeat('9', 64);
  PERFORM public.gx_store_sign_otp(
    v_invitation, v_hash, v_base + interval '5 minutes', v_base, v_base + interval '60 seconds'
  );
  PERFORM public.gx_consume_sign_otp(
    v_invitation, v_hash, v_base + interval '1 second', v_base + interval '1 second'
  );

  v_result := public.gx_commit_signed_contract(
    v_contract, v_invitation, 'signed/test/expired.pdf', repeat('8', 64),
    'GX-' || repeat('C', 24), 'Signer Expired', 'expired@example.test', 'typed',
    'acceptance-v1', repeat('7', 64), v_base + interval '2 seconds', NULL, 'integration-test'
  );
  IF v_result THEN RAISE EXCEPTION 'Expired email verification must not finalize'; END IF;
END;
$$;

-- Admin-only cancellation preserves the signed-by-Grayxon evidence and revokes all signer credentials.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE
AS $$ SELECT coalesce(current_setting('test.is_admin', true) = 'true', false) $$;
DO $$
DECLARE
  v_admin uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_contract uuid;
  v_invitation uuid;
  v_status text;
  v_invitation_status text;
  v_consumed timestamptz;
  v_count integer;
BEGIN
  INSERT INTO auth.users(id) VALUES (v_admin) ON CONFLICT DO NOTHING;
  INSERT INTO public.gx_contracts (template_name,contract_number,party_name,party_document,party_email,rendered_body,status)
  VALUES ('Integration','GX-TEST-CANCEL-001','Signer Cancel','TEST-CANCEL-001','cancel@example.test','Contrato de prueba','admin_signed')
  RETURNING id INTO v_contract;
  INSERT INTO public.gx_contract_admin_signatures (contract_id,admin_user_id,signer_name,verified_email,storage_path,signature_sha256,signature_method,accepted_at,otp_verified_at)
  VALUES (v_contract,v_admin,'Grayxon Admin','admin@example.test','admin/test/signature.png',repeat('a',64),'draw',now(),now());
  INSERT INTO public.gx_contract_signing_invitations (contract_id,recipient_name,recipient_email,token_hash,expires_at)
  VALUES (v_contract,'Signer Cancel','cancel@example.test',repeat('5',64),now()+interval '7 days') RETURNING id INTO v_invitation;
  INSERT INTO public.gx_contract_signing_otps (invitation_id,code_hash,expires_at,sent_at,resend_after)
  VALUES (v_invitation,repeat('6',64),now()+interval '5 minutes',now(),now()+interval '60 seconds');
  PERFORM set_config('request.jwt.claim.sub','',true);
  PERFORM set_config('test.is_admin','false',true);
  BEGIN
    PERFORM public.gx_admin_cancel_contract(v_contract);
    RAISE EXCEPTION 'Unauthenticated/non-admin cancellation must be rejected';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub',v_admin::text,true);
  PERFORM set_config('test.is_admin','true',true);
  PERFORM public.gx_admin_cancel_contract(v_contract);
  SELECT status INTO v_status FROM public.gx_contracts WHERE id=v_contract;
  SELECT status INTO v_invitation_status FROM public.gx_contract_signing_invitations WHERE id=v_invitation;
  SELECT consumed_at INTO v_consumed FROM public.gx_contract_signing_otps WHERE invitation_id=v_invitation;
  SELECT count(*) INTO v_count FROM public.gx_contract_signing_events
   WHERE contract_id=v_contract AND event_type IN ('invitation_revoked','contract_cancelled');
  IF v_status <> 'cancelled' THEN RAISE EXCEPTION 'Contract must be cancelled'; END IF;
  IF v_invitation_status <> 'revoked' THEN RAISE EXCEPTION 'Pending invitation must be revoked'; END IF;
  IF v_consumed IS NULL THEN RAISE EXCEPTION 'Existing OTP must be invalidated'; END IF;
  IF v_count <> 2 THEN RAISE EXCEPTION 'Cancellation and revocation audit events must be retained'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gx_contract_admin_signatures WHERE contract_id = v_contract) THEN
    RAISE EXCEPTION 'Grayxon signature evidence must be preserved';
  END IF;
  BEGIN
    PERFORM public.gx_admin_cancel_contract(v_contract);
    RAISE EXCEPTION 'A cancelled contract must not be cancellable again';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN
    NULL;
  END;
END;
$$;
-- Anonymous and authenticated client roles must not read OTP data or call privileged RPCs.
DO $$
BEGIN
  IF has_table_privilege('anon', 'public.gx_contract_signing_invitations', 'SELECT') THEN
    RAISE EXCEPTION 'anon must not read signing invitations';
  END IF;
  IF has_table_privilege('authenticated', 'public.gx_contract_signing_otps', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated must not read OTP hashes';
  END IF;
  IF has_function_privilege('anon', 'public.gx_store_sign_otp(uuid,text,timestamptz,timestamptz,timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anon must not execute OTP storage RPC';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.gx_store_sign_otp(uuid,text,timestamptz,timestamptz,timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role must execute OTP storage RPC';
  END IF;
  IF (SELECT public FROM storage.buckets WHERE id = 'gx-contract-documents') THEN
    RAISE EXCEPTION 'Signing document bucket must remain private';
  END IF;
END;
$$;

SET ROLE authenticated;
DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.gx_contract_signing_invitations;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'Non-admin authenticated users must not read signing invitations';
  END IF;
END;
$$;
RESET ROLE;
