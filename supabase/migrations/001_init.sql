create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from anon, authenticated;

create table public.profiles(
  id uuid primary key references auth.users on delete cascade,
  role text check (role in ('pemasok','supplier')),
  username text unique check (username ~ '^[a-z0-9_.]{4,30}$'),
  full_name text not null default '',
  phone text not null default '',
  wilayah text not null default '',
  data jsonb not null default '{}',
  bank_name text not null default '',
  bank_account text not null default '',
  bank_holder text not null default '',
  verification text not null default 'menunggu' check (verification in ('menunggu','terverifikasi','ditolak')),
  created_at timestamptz not null default now()
);
create table public.demands(
  id bigint generated always as identity primary key,
  supplier_id uuid not null references public.profiles on delete cascade,
  commodity text not null check (length(commodity) between 2 and 60),
  qty_kg int not null check (qty_kg >= 50),
  grade text not null check (grade in ('A','B','A/B')),
  price_per_kg int not null check (price_per_kg > 0),
  deadline date not null,
  status text not null default 'terbuka' check (status in ('terbuka','ditutup')),
  created_at timestamptz not null default now()
);
create sequence public.deposit_code_seq;
create table public.deposits(
  id bigint generated always as identity primary key,
  code text not null unique default 'SET-' || lpad(nextval('public.deposit_code_seq')::text,3,'0'),
  demand_id bigint not null references public.demands on delete cascade,
  farmer_id uuid not null references public.profiles on delete cascade,
  supplier_id uuid not null references public.profiles on delete cascade,
  commodity text not null, grade text not null,
  qty_kg int not null check (qty_kg > 0),
  price_per_kg int not null,
  status text not null default 'draft' check (status in ('draft','dikirim','diterima','payment','berhasil','refund')),
  proof_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.withdrawals(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  amount bigint not null check (amount > 0),
  bank text not null,
  created_at timestamptz not null default now()
);
create table public.messages(
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles on delete cascade,
  recipient_id uuid not null references public.profiles on delete cascade,
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table public.notifications(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  title text not null,
  kind text not null default 'proses' check (kind in ('sukses','proses','gagal')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.settings(key text primary key, value text not null);
create index on public.demands(supplier_id);
create index on public.deposits(farmer_id);
create index on public.deposits(supplier_id);
create index on public.deposits(demand_id);
create index on public.withdrawals(user_id);
create index on public.messages(sender_id);
create index on public.messages(recipient_id);
create index on public.notifications(user_id);

alter table public.profiles enable row level security;
alter table public.demands enable row level security;
alter table public.deposits enable row level security;
alter table public.withdrawals enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.settings enable row level security;
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;

create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy read_demands on public.demands for select to authenticated using (
  supplier_id = (select auth.uid()) or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='pemasok'));
create policy own_deposits on public.deposits for select to authenticated using ((select auth.uid()) in (farmer_id, supplier_id));
create policy own_withdrawals on public.withdrawals for select to authenticated using (user_id = (select auth.uid()));
create policy own_messages on public.messages for select to authenticated using ((select auth.uid()) in (sender_id, recipient_id));
create policy own_notifications on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy public_settings on public.settings for select to anon, authenticated using (true);

create function private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();

create function private.me(p_role text default null) returns public.profiles language plpgsql security definer set search_path='' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if p.id is null then raise exception 'Silakan masuk dulu'; end if;
  if p_role is not null and p.role is distinct from p_role then raise exception 'Aksi ini khusus %', p_role; end if;
  return p;
end $$;
create function private.notify(u uuid, t text, k text default 'proses') returns void language sql security definer set search_path='' as $$
  insert into public.notifications(user_id,title,kind) values (u,t,k) $$;
create function private.balance(u uuid) returns bigint language sql security definer set search_path='' as $$
  select (coalesce((select sum(qty_kg::bigint*price_per_kg) from public.deposits where farmer_id=u and status='berhasil'),0)
       - coalesce((select sum(amount) from public.withdrawals where user_id=u),0))::bigint $$;

create function public.directory() returns table(id uuid, role text, name text, wilayah text, verification text, data jsonb)
language sql security definer set search_path='' as $$
  select p.id, p.role, coalesce(nullif(p.data->>'nama_usaha',''), p.full_name), p.wilayah, p.verification,
         p.data - 'nib' - 'alamat' - 'dokumen' - 'akte'
  from public.profiles p, public.profiles me
  where me.id = auth.uid() and p.role is not null and p.role <> me.role $$;

create function public.save_profile(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me();
begin
  if me.role is null and coalesce(p->>'role','') not in ('pemasok','supplier') then raise exception 'Pilih peran dulu'; end if;
  update public.profiles set
    role = coalesce(role, p->>'role'),
    full_name = left(coalesce(p->>'full_name', full_name),80),
    phone = left(coalesce(p->>'phone', phone),20),
    wilayah = left(coalesce(p->>'wilayah', wilayah),60),
    data = data || coalesce(p->'data','{}'),
    bank_name = left(coalesce(p->>'bank_name', bank_name),30),
    bank_account = left(coalesce(p->>'bank_account', bank_account),30),
    bank_holder = left(coalesce(p->>'bank_holder', bank_holder),80)
  where id = me.id;
end $$;

create function public.create_demand(p_commodity text, p_qty int, p_grade text, p_price int, p_deadline date) returns bigint
language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me('supplier'); new_id bigint;
begin
  if p_deadline < current_date then raise exception 'Tenggat tidak boleh lewat'; end if;
  insert into public.demands(supplier_id,commodity,qty_kg,grade,price_per_kg,deadline)
  values (me.id,p_commodity,p_qty,p_grade,p_price,p_deadline) returning id into new_id;
  return new_id;
end $$;

create function public.create_deposit(p_demand bigint, p_qty int) returns bigint language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me('pemasok'); d public.demands; new_id bigint; used bigint;
begin
  select * into d from public.demands where id=p_demand and status='terbuka' for update;
  if d.id is null then raise exception 'Permintaan sudah ditutup'; end if;
  select coalesce(sum(qty_kg),0) into used from public.deposits where demand_id=d.id and status<>'refund';
  if p_qty <= 0 or p_qty > d.qty_kg - used then raise exception 'Jumlah harus 1 sampai % kg', d.qty_kg-used; end if;
  insert into public.deposits(demand_id,farmer_id,supplier_id,commodity,grade,qty_kg,price_per_kg)
  values (d.id,me.id,d.supplier_id,d.commodity,d.grade,p_qty,d.price_per_kg) returning id into new_id;
  return new_id;
end $$;

-- alur: draft -> dikirim -> diterima -> payment -> berhasil, atau refund
create function public.advance_deposit(p_id bigint, p_action text, p_proof text default null) returns void
language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me(); s public.deposits; nxt text;
begin
  select * into s from public.deposits where id=p_id and me.id in (farmer_id,supplier_id) for update;
  if s.id is null then raise exception 'Setoran tidak ditemukan'; end if;
  nxt := case
    when p_action='kirim' and s.status='draft' and me.id=s.farmer_id then 'dikirim'
    when p_action='terima' and s.status='dikirim' then 'diterima'
    when p_action='lolos' and s.status='diterima' and me.id=s.supplier_id then 'payment'
    when p_action='rusak' and s.status='diterima' and me.id=s.supplier_id then 'refund'
    when p_action='bayar' and s.status='payment' and me.id=s.supplier_id then 'berhasil'
  end;
  if nxt is null then raise exception 'Status setoran sudah berubah'; end if;
  update public.deposits set status=nxt, proof_name=coalesce(left(p_proof,120),proof_name), updated_at=now() where id=s.id;
  perform private.notify(case when me.id=s.farmer_id then s.supplier_id else s.farmer_id end,
    s.code || ' ' || s.commodity || ': ' || case nxt when 'dikirim' then 'sedang dikirim' when 'diterima' then 'sudah diterima, menunggu QC'
      when 'payment' then 'lolos QC, menunggu pembayaran' when 'berhasil' then 'sudah dibayar' else 'rusak di atas 40%, refund' end,
    case nxt when 'berhasil' then 'sukses' when 'refund' then 'gagal' else 'proses' end);
end $$;

create function public.withdraw(p_amount bigint) returns void language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me('pemasok');
begin
  perform 1 from public.profiles where id=me.id for update;
  if me.bank_account='' then raise exception 'Lengkapi rekening di Profil dulu'; end if;
  if p_amount < 10000 or p_amount > private.balance(me.id) then raise exception 'Jumlah minimal Rp 10.000 dan tidak melebihi saldo'; end if;
  insert into public.withdrawals(user_id,amount,bank) values (me.id,p_amount,me.bank_name);
  perform private.notify(me.id,'Tarik saldo ke '||me.bank_name||' diproses (simulasi)','sukses');
end $$;

create function public.send_message(p_to uuid, p_body text) returns void language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me();
begin
  if not exists(select 1 from public.profiles where id=p_to and role<>me.role) then raise exception 'Penerima tidak ditemukan'; end if;
  insert into public.messages(sender_id,recipient_id,body) values (me.id,p_to,trim(p_body));
end $$;

create function public.read_notifications() returns void language sql security definer set search_path='' as $$
  update public.notifications set read=true where user_id=auth.uid() $$;

create function public.delete_account() returns void language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me();
begin
  if me.username in ('pemasok01','supplier01') then raise exception 'Akun uji coba tidak bisa dihapus'; end if;
  if private.balance(me.id) <> 0 then raise exception 'Saldo harus Rp 0'; end if;
  if exists(select 1 from public.deposits where me.id in (farmer_id,supplier_id) and status in ('dikirim','diterima','payment'))
    then raise exception 'Masih ada setoran berjalan'; end if;
  delete from auth.users where id=me.id;
end $$;

-- admin
create table private.admin_config(one boolean primary key default true check(one), pin_hash text, fails int not null default 0, locked_until timestamptz);
insert into private.admin_config default values;
create table private.admin_sessions(token_hash text primary key, expires_at timestamptz not null);

create function private.set_admin_pin(p_pin text) returns text language plpgsql security definer set search_path='' as $$
begin
  if p_pin !~ '^[0-9]{6}$' then raise exception 'PIN harus 6 angka'; end if;
  update private.admin_config set pin_hash=extensions.crypt(p_pin, extensions.gen_salt('bf',10)), fails=0, locked_until=null where one;
  delete from private.admin_sessions where true;
  return 'PIN admin tersimpan';
end $$;

create function public.admin_login(p_pin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c private.admin_config; t text;
begin
  select * into c from private.admin_config where one for update;
  if c.pin_hash is null then return jsonb_build_object('error','PIN belum diatur'); end if;
  if c.locked_until > now() then return jsonb_build_object('error','Terlalu banyak percobaan. Coba lagi 15 menit lagi.'); end if;
  if extensions.crypt(coalesce(p_pin,''), c.pin_hash) <> c.pin_hash then
    update private.admin_config set fails = case when c.fails>=4 then 0 else c.fails+1 end,
      locked_until = case when c.fails>=4 then now()+interval '15 minutes' end where one;
    return jsonb_build_object('error', case when c.fails>=4 then 'PIN salah 5 kali. Dikunci 15 menit.' else 'PIN salah. Sisa '||(4-c.fails)||' percobaan.' end);
  end if;
  update private.admin_config set fails=0, locked_until=null where one;
  delete from private.admin_sessions where expires_at < now();
  t := encode(extensions.gen_random_bytes(32),'hex');
  insert into private.admin_sessions values (encode(extensions.digest(t,'sha256'),'hex'), now()+interval '2 hours');
  return jsonb_build_object('token',t);
end $$;

create function private.check_admin(t text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from private.admin_sessions where token_hash=encode(extensions.digest(coalesce(t,''),'sha256'),'hex') and expires_at>now())
    then raise exception 'SESI_HABIS'; end if;
end $$;

create function public.admin_overview(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  perform private.check_admin(p_token);
  return jsonb_build_object(
    'users', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (select id,role,username,full_name,wilayah,verification,created_at,data->>'nama_usaha' nama_usaha from public.profiles where role is not null) x),'[]'),
    'demands', coalesce((select jsonb_agg(to_jsonb(x) order by x.id desc) from (select d.*, coalesce(p.data->>'nama_usaha',p.full_name) supplier from public.demands d join public.profiles p on p.id=d.supplier_id) x),'[]'),
    'deposits', coalesce((select jsonb_agg(to_jsonb(x) order by x.id desc) from (select s.*, p.full_name farmer from public.deposits s join public.profiles p on p.id=s.farmer_id) x),'[]'));
end $$;
create function public.admin_verify(p_token text, p_user uuid, p_status text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.check_admin(p_token);
  update public.profiles set verification=p_status where id=p_user;
  perform private.notify(p_user, 'Verifikasi akun: '||p_status, case p_status when 'terverifikasi' then 'sukses' when 'ditolak' then 'gagal' else 'proses' end);
end $$;
create function public.admin_demand_status(p_token text, p_id bigint, p_status text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.check_admin(p_token);
  update public.demands set status=p_status where id=p_id;
end $$;
create function public.admin_setting(p_token text, p_key text, p_value text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.check_admin(p_token);
  if p_key not in ('flyer','kontak_wa','kontak_email') then raise exception 'Pengaturan tidak dikenal'; end if;
  if length(p_value) > 1500000 then raise exception 'Gambar terlalu besar (maks. 1 MB)'; end if;
  if p_key='flyer' and p_value<>'' and p_value !~ '^data:image/(png|jpeg|webp);base64,' then raise exception 'Format harus JPG, PNG, atau WebP'; end if;
  insert into public.settings values (p_key,p_value) on conflict (key) do update set value=excluded.value;
end $$;
create function public.admin_logout(p_token text) returns void language sql security definer set search_path='' as $$
  delete from private.admin_sessions where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.admin_login(text), public.admin_overview(text), public.admin_verify(text,uuid,text),
  public.admin_demand_status(text,bigint,text), public.admin_setting(text,text,text), public.admin_logout(text) to anon;
revoke execute on all functions in schema private from public, anon, authenticated;
