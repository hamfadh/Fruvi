-- Status baca pesan + realtime.
alter table public.messages add column if not exists read_at timestamptz;
create index if not exists messages_unread on public.messages(recipient_id) where read_at is null;

create or replace function public.mark_chat_read(p_with uuid) returns void language sql security definer set search_path='' as $$
  update public.messages set read_at=now() where recipient_id=auth.uid() and sender_id=p_with and read_at is null $$;
revoke execute on function public.mark_chat_read(uuid) from public, anon;
grant execute on function public.mark_chat_read(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['demands','deposits','withdrawals','messages','notifications','profiles','settings'] loop
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t)
      then execute format('alter publication supabase_realtime add table public.%I', t); end if;
  end loop;
end $$;
