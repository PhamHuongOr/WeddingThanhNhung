-- Run only against a disposable PostgreSQL database as an administrator.
\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role bypassrls;
\ir ../supabase/wishes.sql

begin;
do $$
begin
    if has_function_privilege('anon', 'public.save_wedding_wish(uuid,text,text,text)', 'EXECUTE') or
       has_function_privilege('authenticated', 'public.save_wedding_wish(uuid,text,text,text)', 'EXECUTE') or
       has_table_privilege('anon', 'public.wishes', 'SELECT, INSERT') or
       has_table_privilege('authenticated', 'public.wishes', 'SELECT, INSERT') then
        raise exception 'Guest-facing roles can bypass the API';
    end if;
end;
$$;

set local role service_role;
do $$
declare
    wish_id uuid := gen_random_uuid();
    saved jsonb;
    retried jsonb;
    sender text := repeat('a', 64);
begin
    saved := public.save_wedding_wish(wish_id, 'May A', 'Chuc mung!', sender);
    retried := public.save_wedding_wish(wish_id, 'May A', 'Chuc mung!', sender);
    if saved is distinct from retried or (saved->>'id')::uuid is distinct from wish_id then
        raise exception 'Retry changed the saved wish';
    end if;
    if public.save_wedding_wish(wish_id, 'May A', 'Edited', sender) <> '{"conflict": true}'::jsonb then
        raise exception 'Reused ID with different content was accepted';
    end if;
    for i in 1..9 loop
        perform public.save_wedding_wish(gen_random_uuid(), 'May A', 'Chuc mung!', sender);
    end loop;
    if public.save_wedding_wish(gen_random_uuid(), 'May A', 'Chuc mung!', sender) <> '{"rate_limited": true}'::jsonb then
        raise exception 'Sender limit was not applied';
    end if;
    if (select count(*) from public.wishes) <> 10 then
        raise exception 'Unexpected stored wish count';
    end if;
end;
$$;
rollback;
