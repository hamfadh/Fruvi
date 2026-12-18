import { useCallback, useEffect, useRef, useState } from 'react'
import { rp, tgl, rpc, supabase } from '../lib'
import { Btn, Chip, Empty, Field, Logo, useAction } from '../ui'

const KEY = 'fruvi-admin'

function Pin({ onToken }) {
  const [pin, setPin] = useState(''), [busy, run] = useAction(), ref = useRef(null)
  const go = v => run(async () => {
    const r = await rpc('admin_login', { p_pin: v })
    if (r.error) { setPin(''); throw new Error(r.error) }
    sessionStorage.setItem(KEY, r.token); onToken(r.token)
  })
  const type = e => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setPin(v); if (v.length === 6) go(v) }
  return <main className="adm-gate">
    <Logo />
    <h1>Admin</h1>
    <p>Masukkan PIN 6 digit.</p>
    <label className="pin" onClick={() => ref.current.focus()}>
      <input ref={ref} autoFocus type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={type} disabled={busy} aria-label="PIN 6 digit" />
      {[0, 1, 2, 3, 4, 5].map(i => <span key={i} className={i < pin.length ? 'on' : i === pin.length ? 'at' : ''} />)}
    </label>
    <p role="status">{busy ? 'Memeriksa…' : ''}</p>
  </main>
}

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY))
  const [data, setData] = useState(null), [tab, setTab] = useState('Ringkasan'), [cfg, setCfg] = useState({}), [q, setQ] = useState(''), [busy, run] = useAction()
  const out = useCallback(() => { sessionStorage.removeItem(KEY); setToken(null); setData(null) }, [])
  const load = useCallback(async () => {
    try {
      setData(await rpc('admin_overview', { p_token: token }))
      const { data: s } = await supabase.from('settings').select('*')
      setCfg(Object.fromEntries((s || []).map(r => [r.key, r.value])))
    } catch { out() }
  }, [token, out])
  useEffect(() => { if (token) load() }, [token, load])
  if (!token) return <Pin onToken={setToken} />
  if (!data) return <div className="boot"><p>Memuat…</p></div>
  const act = (fn, args, ok) => run(async () => { await rpc(fn, { p_token: token, ...args }); await load() }, ok)
  const setting = (k, v, ok) => act('admin_setting', { p_key: k, p_value: v }, ok)
  const flyer = e => {
    const file = e.target.files[0]; e.target.value = ''
    if (!file) return
    if (file.size > 1_000_000) return run(() => { throw new Error('Ukuran file maksimal 1 MB') })
    const r = new FileReader(); r.onload = () => setting('flyer', r.result, 'Flyer diganti'); r.readAsDataURL(file)
  }
  const match = o => JSON.stringify(o).toLowerCase().includes(q.toLowerCase())
  const waiting = data.users.filter(u => u.verification === 'menunggu').length
  const paid = data.deposits.filter(d => d.status === 'berhasil').reduce((a, d) => a + d.qty_kg * d.price_per_kg, 0)
  return <div className="adm">
    <header><Logo /><nav>{['Ringkasan', 'Akun', 'Permintaan', 'Setoran', 'Tampilan'].map(t => <button key={t} type="button" aria-current={tab === t} onClick={() => { setTab(t); setQ('') }}>{t}</button>)}</nav>
      <button type="button" onClick={() => { rpc('admin_logout', { p_token: token }).catch(() => {}); out() }}>Keluar</button></header>
    <main key={tab} className="enter">
      <div className="between"><h1>{tab}</h1>{['Akun', 'Permintaan', 'Setoran'].includes(tab) && <input type="search" aria-label="Cari" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} />}</div>
      {tab === 'Ringkasan' && <>
        <dl>{[['Pemasok', data.users.filter(u => u.role === 'pemasok').length], ['Supplier', data.users.filter(u => u.role === 'supplier').length], ['Menunggu verifikasi', waiting], ['Permintaan terbuka', data.demands.filter(d => d.status === 'terbuka').length], ['Setoran', data.deposits.length], ['Total dibayar', rp(paid)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {waiting > 0 && <Btn onClick={() => setTab('Akun')}>Tinjau {waiting} akun</Btn>}
      </>}
      {tab === 'Akun' && <Table head={['Nama', 'Peran', 'Username', 'Wilayah', 'Daftar', 'Status', '']} rows={data.users.filter(match).map(u => [u.nama_usaha || u.full_name, u.role, u.username || '-', u.wilayah, tgl(u.created_at), <Chip tone={{ terverifikasi: 'hijau', ditolak: 'merah' }[u.verification] || 'kuning'}>{u.verification}</Chip>,
        <span className="cell-actions">{u.verification !== 'terverifikasi' && <Btn kind="small" busy={busy} onClick={() => act('admin_verify', { p_user: u.id, p_status: 'terverifikasi' }, 'Akun diverifikasi')}>Verifikasi</Btn>}{u.verification !== 'ditolak' && <Btn kind="small ghost" onClick={() => act('admin_verify', { p_user: u.id, p_status: 'ditolak' }, 'Akun ditolak')}>Tolak</Btn>}</span>])} />}
      {tab === 'Permintaan' && <Table head={['Komoditas', 'Supplier', 'Kg', 'Grade', 'Harga/kg', 'Tenggat', 'Status', '']} rows={data.demands.filter(match).map(d => [d.commodity, d.supplier, d.qty_kg, d.grade, rp(d.price_per_kg), tgl(d.deadline), d.status,
        <Btn kind="small ghost" busy={busy} onClick={() => act('admin_demand_status', { p_id: d.id, p_status: d.status === 'terbuka' ? 'ditutup' : 'terbuka' }, 'Status diubah')}>{d.status === 'terbuka' ? 'Tutup' : 'Buka lagi'}</Btn>])} />}
      {tab === 'Setoran' && <Table head={['Kode', 'Pemasok', 'Komoditas', 'Kg', 'Nilai', 'Diperbarui', 'Status']} rows={data.deposits.filter(match).map(d => [d.code, d.farmer, d.commodity, d.qty_kg, rp(d.qty_kg * d.price_per_kg), tgl(d.updated_at), <Chip status={d.status === 'payment' && d.paid_at ? 'diproses' : d.status} />])} />}
      {tab === 'Tampilan' && <div className="adm-form">
        <section><h2>Flyer halaman utama</h2><p>1080 × 1350 px (4:5). JPG, PNG, atau WebP, maksimal 1 MB.</p>
          {cfg.flyer ? <img src={cfg.flyer} alt="Flyer saat ini" /> : <Empty>Belum ada flyer.</Empty>}
          <Field label="Pilih gambar baru" type="file" accept="image/png,image/jpeg,image/webp" onChange={flyer} disabled={busy} />
          {cfg.flyer && <Btn kind="ghost" onClick={() => setting('flyer', '', 'Flyer dihapus')}>Hapus flyer</Btn>}</section>
        <section><h2>Kontak</h2><form onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); setting('kontak_wa', f.get('wa')).then(ok => ok && setting('kontak_email', f.get('email'))).then(ok => ok && setting('kontak_instagram', f.get('ig'), 'Kontak disimpan')) }}>
          <Field label="WhatsApp" name="wa" defaultValue={cfg.kontak_wa} /><Field label="Email" name="email" type="email" defaultValue={cfg.kontak_email} /><Field label="Instagram" name="ig" hint="Username atau alamat profil" defaultValue={cfg.kontak_instagram} /><Btn type="submit" busy={busy}>Simpan kontak</Btn></form></section>
      </div>}
    </main>
  </div>
}

const Table = ({ head, rows }) => rows.length
  ? <div className="scroll"><table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
  : <Empty>Tidak ada data.</Empty>
