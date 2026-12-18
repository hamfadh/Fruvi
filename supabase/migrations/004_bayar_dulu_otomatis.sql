-- Alur baru: Draft -> Payment (supplier memilih metode dan membayar) -> Dikirim -> Diterima (QC) -> Berhasil / Refund.
-- Setelah supplier membayar, status maju otomatis tiap beberapa detik (simulasi). Pembayaran dan pengiriman tetap simulasi.
alter table public.deposits
  add column if not exists pay_method text check (pay_method in ('va','qris','ewallet','kartu')),
  add column if not exists payout_method text not null default 'dompet' check (payout_method in ('dompet','rekening')),
  add column if not exists paid_at timestamptz,
  add column if not exists next_at timestamptz;
update public.deposits set next_at = now() where status in ('dikirim','diterima') and next_at is null;

create or replace function private.release(s public.deposits) returns void language plpgsql security definer set search_path='' as $$
declare f public.profiles;
begin
  if s.payout_method = 'rekening' then
    select * into f from public.profiles where id = s.farmer_id;
    if f.bank_account <> '' then
      insert into public.withdrawals(user_id,amount,bank) values (f.id, s.qty_kg::bigint*s.price_per_kg, f.bank_name);
      perform private.notify(f.id, s.code || ': dana dikirim ke rekening ' || f.bank_name, 'sukses');
    end if;
  end if;
end $$;

create or replace function private.finish(p_id bigint, p_ok boolean, p_auto boolean) returns void language plpgsql security definer set search_path='' as $$
declare s public.deposits;
begin
  update public.deposits set status = case when p_ok then 'berhasil' else 'refund' end, next_at = null, updated_at = now() where id = p_id returning * into s;
  if p_ok then perform private.release(s); end if;
  perform private.notify(s.farmer_id, s.code || ' ' || s.commodity || ': ' || case when p_ok then 'lolos QC, dana sudah masuk' else 'rusak di atas 40%, refund' end, case when p_ok then 'sukses' else 'gagal' end);
  perform private.notify(s.supplier_id, s.code || ' ' || s.commodity || ': ' || case when p_ok then 'selesai' || case when p_auto then ' (QC lolos otomatis)' else '' end else 'refund dicatat' end, case when p_ok then 'sukses' else 'gagal' end);
end $$;

drop function if exists public.create_deposit(bigint, int);
create function public.create_deposit(p_demand bigint, p_qty int, p_payout text default 'dompet') returns bigint language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me('pemasok'); d public.demands; new_id bigint; used bigint;
begin
  if p_payout not in ('dompet','rekening') then raise exception 'Pilih cara menerima dana'; end if;
  if p_payout = 'rekening' and me.bank_account = '' then raise exception 'Lengkapi rekening di Profil dulu'; end if;
  select * into d from public.demands where id=p_demand and status='terbuka' for update;
  if d.id is null then raise exception 'Permintaan sudah ditutup'; end if;
  select coalesce(sum(qty_kg),0) into used from public.deposits where demand_id=d.id and status<>'refund';
  if p_qty <= 0 or p_qty > d.qty_kg - used then raise exception 'Jumlah harus 1 sampai % kg', d.qty_kg-used; end if;
  insert into public.deposits(demand_id,farmer_id,supplier_id,commodity,grade,qty_kg,price_per_kg,payout_method)
  values (d.id,me.id,d.supplier_id,d.commodity,d.grade,p_qty,d.price_per_kg,p_payout) returning id into new_id;
  return new_id;
end $$;

drop function if exists public.advance_deposit(bigint, text, text);
create function public.advance_deposit(p_id bigint, p_action text, p_method text default null) returns void
language plpgsql security definer set search_path='' as $$
declare me public.profiles := private.me(); s public.deposits;
begin
  select * into s from public.deposits where id=p_id and me.id in (farmer_id,supplier_id) for update;
  if s.id is null then raise exception 'Setoran tidak ditemukan'; end if;
  if p_action='ajukan' and s.status='draft' and me.id=s.farmer_id then
    update public.deposits set status='payment', updated_at=now() where id=s.id;
    perform private.notify(s.supplier_id, s.code||' '||s.commodity||': menunggu pembayaranmu', 'proses');
  elsif p_action='bayar' and s.status='payment' and s.paid_at is null and me.id=s.supplier_id then
    if p_method is null or p_method not in ('va','qris','ewallet','kartu') then raise exception 'Pilih metode pembayaran'; end if;
    update public.deposits set pay_method=p_method, paid_at=now(), next_at=now()+interval '4 seconds', updated_at=now() where id=s.id;
    perform private.notify(s.farmer_id, s.code||': pembayaran dari supplier diproses', 'proses');
  elsif p_action='lolos' and s.status='diterima' and me.id=s.supplier_id then perform private.finish(s.id, true, false);
  elsif p_action='rusak' and s.status='diterima' and me.id=s.supplier_id then perform private.finish(s.id, false, false);
  else raise exception 'Status setoran sudah berubah';
  end if;
end $$;

-- Dipanggil aplikasi tiap beberapa detik: memajukan setoran milik pemanggil yang sudah waktunya.
create function public.advance_due() returns int language plpgsql security definer set search_path='' as $$
declare s public.deposits; n int := 0; me uuid := auth.uid();
begin
  for s in select * from public.deposits where me in (farmer_id,supplier_id) and next_at is not null and next_at <= now() order by id for update skip locked loop
    if s.status='payment' and s.paid_at is not null then
      update public.deposits set status='dikirim', next_at=now()+interval '10 seconds', updated_at=now() where id=s.id;
      perform private.notify(s.farmer_id, s.code||': pembayaran diterima, buah diantar', 'proses');
      perform private.notify(s.supplier_id, s.code||' '||s.commodity||': sedang diantar', 'proses');
    elsif s.status='dikirim' then
      update public.deposits set status='diterima', next_at=now()+interval '8 seconds', updated_at=now() where id=s.id;
      perform private.notify(s.supplier_id, s.code||' '||s.commodity||': sudah tiba, menunggu QC', 'proses');
      perform private.notify(s.farmer_id, s.code||': buah sudah tiba, menunggu QC', 'proses');
    elsif s.status='diterima' then
      perform private.finish(s.id, true, true);
    else
      update public.deposits set next_at=null where id=s.id;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.create_deposit(bigint,int,text), public.advance_deposit(bigint,text,text), public.advance_due() from public, anon;
grant execute on function public.create_deposit(bigint,int,text), public.advance_deposit(bigint,text,text), public.advance_due() to authenticated;
