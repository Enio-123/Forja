-- Testes de permissão: cada pessoa só vê e altera o que é seu.
\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@x.com', '{"name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@x.com', '{"name":"Beto"}');

do $$ begin
  assert (select count(*) from public.profiles) = 2, 'perfil criado no cadastro';
  assert (select count(*) from public.subscriptions where tier = 'free') = 2, 'assinatura gratuita criada';
  assert (select name from public.profiles where id = '00000000-0000-0000-0000-00000000000a') = 'Ana', 'nome vem do cadastro';
end $$;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into public.sessions (id, started_at, data) values ('10000000-0000-0000-0000-000000000001', now(), '{"x":1}');
insert into public.routines (id, data) values ('20000000-0000-0000-0000-000000000001', '{"days":[]}');
insert into public.body_entries (id, date, weight_kg) values ('30000000-0000-0000-0000-000000000001', current_date, 70);
update public.profiles set goal = 'forca', onboarded = true where id = auth.uid();
do $$ begin
  assert (select count(*) from public.profiles) = 1, 'A vê só o próprio perfil';
  assert (select count(*) from public.sessions) = 1, 'A vê o próprio treino';
end $$;
-- A não pode virar premium sozinha
do $$ begin
  begin update public.subscriptions set tier = 'premium'; raise exception 'deveria falhar'; exception when insufficient_privilege then null; end;
end $$;
-- teste de 7 dias, uma vez só
do $$ declare r public.subscriptions; begin
  r := public.start_trial();
  assert r.trial_used and r.trial_ends_at > now() + interval '6 days', 'teste ativado';
  begin perform public.start_trial(); raise exception 'deveria falhar'; exception when others then assert sqlerrm like '%already%', sqlerrm; end;
end $$;
-- A não consegue gravar treino em nome de B
do $$ begin
  begin insert into public.sessions (id, user_id, started_at, data) values ('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-00000000000b', now(), '{}'); raise exception 'deveria falhar';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  assert (select count(*) from public.sessions) = 0, 'B não vê treinos de A';
  assert (select count(*) from public.routines) = 0, 'B não vê rotina de A';
  assert (select count(*) from public.body_entries) = 0, 'B não vê peso de A';
  assert (select count(*) from public.subscriptions) = 1, 'B vê só a própria assinatura';
end $$;
update public.sessions set data = '{"hack":1}';
delete from public.sessions;
reset role;
do $$ begin assert (select data->>'x' from public.sessions) = '1', 'B não alterou nem apagou treino de A'; end $$;

set role anon;
do $$ begin
  begin perform * from public.profiles; raise exception 'deveria falhar'; exception when insufficient_privilege then null; end;
  begin perform public.start_trial(); raise exception 'deveria falhar'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Excluir conta apaga tudo de A
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select public.delete_my_account();
reset role;
do $$ begin
  assert not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000a'), 'usuário removido';
  assert (select count(*) from public.sessions) = 0 and (select count(*) from public.routines) = 0 and (select count(*) from public.body_entries) = 0, 'dados removidos';
  assert (select count(*) from public.profiles) = 1, 'B continua';
end $$;
\echo 'BANCO OK'
