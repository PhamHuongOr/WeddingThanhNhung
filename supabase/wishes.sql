begin;

create table if not exists public.wishes (
    id uuid primary key,
    name text not null check (char_length(btrim(name)) between 1 and 80),
    message text not null check (char_length(btrim(message)) between 1 and 1000),
    created_at timestamptz not null default now(),
    sender_key text not null check (sender_key ~ '^[0-9a-f]{64}$' or sender_key = 'unknown')
);

create index if not exists wishes_recent_idx on public.wishes (created_at desc, id desc);
create index if not exists wishes_sender_recent_idx on public.wishes (sender_key, created_at desc);

alter table public.wishes enable row level security;
revoke all on public.wishes from public, anon, authenticated, service_role;
grant select, insert on public.wishes to service_role;

create or replace function public.save_wedding_wish(
    p_id uuid, p_name text, p_message text, p_sender_key text
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
    saved public.wishes%rowtype;
begin
    -- Serialize submissions from the same sender so concurrent writes respect the limit.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('wedding-wishes:' || p_sender_key, 0));
    select * into saved from public.wishes where id = p_id;
    if not found then
        if (select count(*) from public.wishes
            where sender_key = p_sender_key and created_at > now() - interval '10 minutes') >= 10 then
            return jsonb_build_object('rate_limited', true);
        end if;

        insert into public.wishes (id, name, message, sender_key)
        values (p_id, p_name, p_message, p_sender_key)
        on conflict (id) do nothing
        returning * into saved;
        if not found then
            select * into strict saved from public.wishes where id = p_id;
        end if;
    end if;

    if saved.name <> p_name or saved.message <> p_message then
        return jsonb_build_object('conflict', true);
    end if;
    return jsonb_build_object('id', saved.id, 'name', saved.name, 'message', saved.message, 'createdAt', saved.created_at);
end;
$$;

revoke all on function public.save_wedding_wish(uuid, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.save_wedding_wish(uuid, text, text, text) to service_role;

commit;
