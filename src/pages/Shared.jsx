import { InstallCard } from '../pwa'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Send, ArrowDown, ArrowUp, RefreshCw, FileText, HelpCircle, LogOut, ChevronRight, Plus } from 'lucide-react'
import { rp, tgl, nilai, rpc, supabase, BANKS, WILAYAH, vs, METODE } from '../lib'
import { Btn, Card, Chip, Chips, Empty, Field, Head, Modal, Row, useAction } from '../ui'
import { useData } from './App'

const FLOW = ['draft', 'payment', 'dikirim', 'diterima', 'berhasil']
const LABEL = { draft: 'Draft', dikirim: 'Dikirim', diterima: 'Diterima (QC)', payment: 'Pembayaran', berhasil: 'Berhasil', refund: 'Refund' }

export function Track({ status }) {
  const p = { draft: 0, payment: 0, diproses: 0, dikirim: .55, diterima: 1, berhasil: 1, refund: 1 }[status]
  return <div className="map" role="img" aria-label="Peta perjalanan kurir">
    <svg viewBox="0 0 320 130"><path id="rute" d="M28 100 C 90 100, 80 40, 150 52 S 240 110, 292 30" /><circle cx="28" cy="100" r="7" /><circle cx="292" cy="30" r="7" className="end" />
      <circle r="9" className={'truck' + (status === 'dikirim' ? ' moving' : '')} style={{ offsetDistance: p * 100 + '%' }} /></svg>
    <small>Pelacakan pengiriman</small>
  </div>
}

export function Deposit() {
  const { id } = useParams()
  const { deposits, me, name, reload } = useData()
  const [busy, run] = useAction()
  const [method, setMethod] = useState('')
  const s = deposits.find(x => x.id === +id)
  if (!s) return <><Head title="Detail setoran" back /><Empty>Setoran tidak ditemukan.</Empty></>
  const sup = me.role === 'supplier'
  const at = FLOW.indexOf(s.status === 'refund' ? 'diterima' : s.status)
  const act = (a, ok, m) => run(async () => { await rpc('advance_deposit', { p_id: s.id, p_action: a, p_method: m || null }); await reload() }, ok)
  return <>
    <Head title="Detail setoran" back />
    <div className="narrow">
      <Card><div className="between"><small>{s.code}</small><Chip status={vs(s)} /></div><h3>{s.commodity}</h3><p>{name(sup ? s.farmer_id : s.supplier_id)}, {s.qty_kg} kg, Gr. {s.grade}</p></Card>
      {s.status === 'dikirim' && <Track status="dikirim" />}
      <Card><h3>Alur status</h3><ol className="timeline">{[...FLOW.slice(0, s.status === 'refund' ? 3 : 5), ...(s.status === 'refund' ? ['refund'] : [])].map((k, i) => <li key={k} className={(i <= at || k === 'refund' ? 'on' : '') + (k === s.status ? ' now' : '') + (k === 'refund' ? ' bad' : '')}>{LABEL[k]}</li>)}</ol></Card>
      <Card><Row k="Jumlah" v={s.qty_kg + ' kg'} /><Row k="Harga per kg" v={rp(s.price_per_kg)} /><Row k={s.status === 'berhasil' ? 'Sudah dibayar' : s.status === 'refund' ? 'Nilai direfund' : s.paid_at ? 'Sudah dibayar supplier' : 'Belum dibayar'} v={rp(nilai(s))} strong={s.status === 'berhasil' ? 'plus' : 'warn'} />{s.pay_method && <Row k="Metode pembayaran" v={METODE[s.pay_method]} />}<Row k="Penerimaan dana" v={s.payout_method === 'rekening' ? 'Rekening bank' : 'Dompet Fruvi'} /></Card>
      {s.status === 'draft' && (sup ? <p className="note">Draft dari pemasok. Menunggu pemasok mengajukan setoran.</p> : <Btn kind="wide" busy={busy} onClick={() => act('ajukan', 'Setoran diajukan ke supplier')}>Ajukan ke supplier</Btn>)}
      {s.status === 'payment' && !s.paid_at && (sup ? <Card>
        <h3>Pilih metode pembayaran</h3><Row k="Total bayar" v={rp(nilai(s))} />
        <div className="methods" role="radiogroup" aria-label="Metode pembayaran">{Object.entries(METODE).map(([k, l]) => <label key={k} className={'method' + (method === k ? ' on' : '')}><input type="radio" name="metode" value={k} checked={method === k} onChange={() => setMethod(k)} />{l}</label>)}</div>
        <Btn kind="wide" busy={busy} disabled={!method} onClick={() => act('bayar', 'Pembayaran dikirim, buah segera diantar', method)}>Bayar sekarang</Btn>
      </Card> : <p className="note">Setoran sudah diajukan. Menunggu supplier memilih metode dan membayar.</p>)}
      {s.status === 'payment' && s.paid_at && <p className="note">Pembayaran lewat {METODE[s.pay_method]} sedang diproses. Buah diantar otomatis, halaman ini ikut berubah sendiri.</p>}
      {s.status === 'dikirim' && <p className="note">Buah sedang diantar. Status berubah otomatis begitu tiba.</p>}
      {s.status === 'diterima' && (sup ? <><p className="note">Buah sudah tiba. Periksa di QC, atau biarkan lolos otomatis dalam beberapa detik.</p><Link className="btn wide" to="/app/qc">Periksa di QC</Link></> : <p className="note">Buah sudah tiba dan sedang diperiksa QC.</p>)}
      {s.status === 'berhasil' && <p className="note ok">{s.payout_method === 'rekening' ? 'Dana sudah dikirim ke rekening bank kamu.' : 'Dana sudah masuk ke Dompet Fruvi.'}</p>}
      {s.status === 'refund' && <p className="note bad">Buah rusak di atas 40%. Setoran tidak dibayar.</p>}
    </div>
  </>
}

export function Notifications() {
  const { notifications, reload } = useData()
  const [f, setF] = useState('Semua')
  const list = notifications.filter(n => f === 'Semua' || n.read === (f === 'Sudah dibaca'))
  return <>
    <Head title="Notifikasi"><Btn kind="ghost small" onClick={async () => { await rpc('read_notifications'); reload() }}>Tandai dibaca</Btn></Head>
    <Chips items={['Semua', 'Belum dibaca', 'Sudah dibaca']} value={f} onChange={setF} />
    <div className="narrow">{list.map(n => { const I = n.kind === 'sukses' ? ArrowDown : n.kind === 'gagal' ? ArrowUp : RefreshCw
      return <div key={n.id} className={'item' + (n.read ? '' : ' unread')}><i className={n.kind}><I size={20} /></i><div><b>{n.title}</b><small>{tgl(n.created_at)}</small></div></div> })}
      {!list.length && <Empty>Tidak ada notifikasi.</Empty>}</div>
  </>
}

export function Chat() {
  const { id } = useParams()
  const { people, messages, me, name, reload } = useData()
  const [text, setText] = useState(''), [busy, run] = useAction(), end = useRef(null)
  const thread = messages.filter(m => m.sender_id === id || m.recipient_id === id).slice().reverse()
  const unreadHere = thread.filter(m => m.recipient_id === me.id && !m.read_at).length
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [thread.length, id])
  // Pesan yang masuk saat percakapan terbuka langsung ditandai terbaca.
  useEffect(() => { if (id && unreadHere) rpc('mark_chat_read', { p_with: id }).then(reload).catch(() => {}) }, [id, unreadHere])
  if (!id) return <><Head title="Chat" back /><div className="narrow">{people.map(p => { const last = messages.find(m => m.sender_id === p.id || m.recipient_id === p.id), n = messages.filter(m => m.sender_id === p.id && m.recipient_id === me.id && !m.read_at).length
    return <Link key={p.id} to={'/app/chat/' + p.id} className={'item' + (n ? ' unread' : '')}><i>{p.name.slice(0, 2).toUpperCase()}</i><div><b>{p.name}</b><small>{last ? (last.sender_id === me.id ? 'Kamu: ' : '') + last.body : 'Belum ada pesan'}</small></div>{!!n && <em className="badge">{n}</em>}</Link> })}{!people.length && <Empty>Belum ada kontak.</Empty>}</div></>
  const send = e => { e.preventDefault(); if (!text.trim()) return; run(async () => { await rpc('send_message', { p_to: id, p_body: text }); setText(''); await reload() }) }
  const lastMine = thread.filter(m => m.sender_id === me.id).at(-1)
  return <div className="narrow chat">
    <Head title={name(id)} back />
    <div className="bubbles" aria-live="polite">{thread.map(m => <p key={m.id} className={m.sender_id === me.id ? 'mine' : ''}>{m.body}<small>{new Date(m.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}{m === lastMine && (m.read_at ? ' · Dibaca' : ' · Terkirim')}</small></p>)}{!thread.length && <Empty>Mulai percakapan.</Empty>}<span ref={end} /></div>
    <form onSubmit={send}><input aria-label="Tulis pesan" placeholder="Tulis pesan…" maxLength="1000" value={text} onChange={e => setText(e.target.value)} /><Btn type="submit" busy={busy} aria-label="Kirim"><Send size={18} /></Btn></form>
  </div>
}

const SECTIONS = {
  pemasok: { 'Data diri': [['full_name', 'Nama'], ['phone', 'No HP'], ['wilayah', 'Wilayah', WILAYAH]], 'Data lahan': [['d.komunitas', 'Komunitas'], ['d.alamat', 'Alamat lahan'], ['d.luas', 'Luas (ha)'], ['d.komoditas', 'Komoditas']], 'Data payment': [['bank_name', 'Bank', BANKS], ['bank_account', 'Nomor rekening'], ['bank_holder', 'Nama pemilik']] },
  supplier: { 'Data usaha': [['d.nama_usaha', 'Nama usaha'], ['d.jenis_usaha', 'Jenis usaha'], ['wilayah', 'Wilayah', WILAYAH], ['d.alamat', 'Alamat penerimaan']], 'Data rekening': [['bank_name', 'Bank', BANKS], ['bank_account', 'Nomor rekening'], ['bank_holder', 'Nama pemilik']], 'Kontak': [['full_name', 'Penanggung jawab'], ['phone', 'No HP']] },
}

export function Profile() {
  const { me, refresh, logout } = useData()
  const [edit, setEdit] = useState(null), [f, setF] = useState({}), [pw, setPw] = useState(null), [busy, run] = useAction()
  const get = k => k.startsWith('d.') ? me.data[k.slice(2)] : me[k]
  const fields = SECTIONS[me.role]
  const open = t => { setF(Object.fromEntries(fields[t].map(([k]) => [k, get(k) || '']))); setEdit(t) }
  const save = e => { e.preventDefault(); const p = { data: {} }; Object.entries(f).forEach(([k, v]) => k.startsWith('d.') ? p.data[k.slice(2)] = v : p[k] = v)
    run(async () => { await rpc('save_profile', { p }); await refresh(); setEdit(null) }, 'Perubahan tersimpan') }
  const changePw = e => { e.preventDefault(); run(async () => { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) throw new Error('Kata sandi tidak bisa diubah. Gunakan yang berbeda, minimal 6 karakter.'); setPw(null) }, 'Kata sandi diubah') }
  return <>
    <Head title="Profil" />
    <div className="narrow">
      <Card className="id"><span className="avatar">{(me.full_name || '?').split(' ').map(x => x[0]).slice(0, 2).join('')}</span><div><h3>{me.data.nama_usaha || me.full_name}</h3><p>{me.username ? '@' + me.username : 'Akun Fruvi'}</p><Chip tone={{ terverifikasi: 'hijau', ditolak: 'merah' }[me.verification] || 'kuning'}>{me.verification}</Chip></div></Card>
      {Object.entries(fields).map(([t, list]) => <Card key={t}><div className="between"><h3>{t}</h3><Btn kind="ghost small" onClick={() => open(t)}>Edit</Btn></div>{list.map(([k, l]) => <Row key={k} k={l} v={get(k)} />)}</Card>)}
      <InstallCard />
      <Card className="menu-list">
        <button type="button" onClick={() => setPw('')}>Ubah kata sandi<ChevronRight size={16} /></button>
        {me.role === 'pemasok' && <Link to="/app/laporan"><span><FileText size={16} />Laporan hasil</span><ChevronRight size={16} /></Link>}
        <Link to="/app/bantuan"><span><HelpCircle size={16} />Bantuan</span><ChevronRight size={16} /></Link>
        <button type="button" className="minus" onClick={logout}><span><LogOut size={16} />Keluar</span></button>
      </Card>
    </div>
    {edit && <Modal title={'Edit ' + edit.toLowerCase()} onClose={() => setEdit(null)}><form onSubmit={save}>{fields[edit].map(([k, l, o]) => <Field key={k} label={l} options={o} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />)}<Btn type="submit" kind="wide" busy={busy}>Simpan perubahan</Btn></form></Modal>}
    {pw !== null && <Modal title="Ubah kata sandi" onClose={() => setPw(null)}><form onSubmit={changePw}><Field label="Kata sandi baru" type="password" minLength="6" required value={pw} onChange={e => setPw(e.target.value)} /><Btn type="submit" kind="wide" busy={busy}>Simpan</Btn></form></Modal>}
  </>
}

export function Help() {
  const [ask, setAsk] = useState(false), [busy, run] = useAction(), nav = useNavigate()
  const [cfg, setCfg] = useState({})
  useEffect(() => { supabase.from('settings').select('*').in('key', ['kontak_wa', 'kontak_email']).then(({ data }) => setCfg(Object.fromEntries((data || []).map(r => [r.key, r.value])))) }, [])
  const del = () => run(async () => { await rpc('delete_account'); await supabase.auth.signOut({ scope: 'local' }); nav('/') }, 'Akun dihapus')
  return <>
    <Head title="Bantuan" back />
    <div className="narrow faq">
      {[['Bagaimana cara setor buah?', 'Buka Permintaan, pilih Ajukan setoran, isi jumlah, lalu kirim dari halaman detail setoran.'], ['Kapan saldo masuk?', 'Setelah status setoran Berhasil.'], ['Apa arti Refund?', 'Buah rusak di atas 40% saat pemeriksaan sehingga tidak dibayar.']].map(([q, a]) => <details key={q}><summary>{q}<Plus size={18} /></summary><p>{a}</p></details>)}
      <Card><h3>Hubungi admin</h3><Row k="WhatsApp" v={cfg.kontak_wa} /><Row k="Email" v={cfg.kontak_email} /></Card>
      <Card><h3>Hapus akun</h3><p>Bisa dilakukan jika saldo Rp 0 dan tidak ada setoran berjalan.</p><Btn kind="danger wide" onClick={() => setAsk(true)}>Hapus akun</Btn></Card>
    </div>
    {ask && <Modal title="Yakin hapus akun?" onClose={() => setAsk(false)}><p>Semua data akun ini hilang dan tidak bisa dikembalikan.</p><div className="actions"><Btn kind="ghost grow" onClick={() => setAsk(false)}>Batal</Btn><Btn kind="danger grow" busy={busy} onClick={del}>Ya, hapus</Btn></div></Modal>}
  </>
}
