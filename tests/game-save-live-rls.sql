-- Privileged PostgreSQL smoke test for an isolated, game-only QA database.
-- Never run against the agricultural database or a live database containing real users.
-- This tests database RLS using simulated authenticated claims, not Supabase Auth,
-- email delivery, HTTP, browser sessions or game-state validity.
-- The inner block always rolls back its synthetic users and saves on success.
-- Any unexpected assertion/error propagates and rolls back the entire DO statement.
DO $qa$
DECLARE
 a uuid := gen_random_uuid();
 b uuid := gen_random_uuid();
 n integer;
BEGIN
 IF EXISTS (SELECT 1 FROM auth.users) OR EXISTS (SELECT 1 FROM public.yz_game_saves) THEN
  RAISE EXCEPTION 'Use an empty isolated game QA database';
 END IF;
 BEGIN
  INSERT INTO auth.users(id, aud, role, email) VALUES
   (a,'authenticated','authenticated',a::text||'@example.invalid'),
   (b,'authenticated','authenticated',b::text||'@example.invalid');
  INSERT INTO public.yz_game_saves(user_id,data) VALUES (b,'{"qa":true}'::jsonb);
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub',a::text,true);
  PERFORM set_config('request.jwt.claims',json_build_object('sub',a,'role','authenticated')::text,true);
  IF auth.uid() IS DISTINCT FROM a THEN RAISE EXCEPTION 'QA auth context mismatch'; END IF;
  INSERT INTO public.yz_game_saves(user_id,data) VALUES(a,'{"qa":true}'::jsonb);
  SELECT count(*) INTO n FROM public.yz_game_saves WHERE user_id IN(a,b);
  IF n <> 1 THEN RAISE EXCEPTION 'RLS select isolation failed'; END IF;
  UPDATE public.yz_game_saves SET data='{"qa":false}'::jsonb WHERE user_id=b;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>0 THEN RAISE EXCEPTION 'RLS cross-owner update allowed'; END IF;
  UPDATE public.yz_game_saves SET data='{"qa":false}'::jsonb WHERE user_id=a;
  GET DIAGNOSTICS n=ROW_COUNT;
  IF n<>1 THEN RAISE EXCEPTION 'Own save update failed'; END IF;
  BEGIN
   UPDATE public.yz_game_saves SET user_id=gen_random_uuid() WHERE user_id=a;
   RAISE EXCEPTION 'Owner reassignment accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='QA completed; rollback synthetic rows';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN
  RAISE NOTICE 'PASS: owner insert/select/update, cross-owner SELECT/UPDATE isolation, owner reassignment blocked; synthetic writes rolled back';
 END;
END
$qa$;
SELECT 'PASS' AS rls_transaction_test,(SELECT count(*) FROM auth.users) AS auth_users,(SELECT count(*) FROM public.yz_game_saves) AS saves;
