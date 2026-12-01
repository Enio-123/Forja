-- O Supabase dá por padrão todos os privilégios de tabela para anon e
-- authenticated (inclusive TRUNCATE, que ignora RLS). Deixa só o necessário.
revoke all on public.profiles, public.subscriptions, public.routines, public.sessions, public.body_entries from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.routines, public.sessions, public.body_entries to authenticated;
revoke all on function public.handle_new_user() from authenticated;
