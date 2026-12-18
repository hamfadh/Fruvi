import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Bell, Upload, List, FileText, Check, ArrowUp, ArrowDown, Search } from 'lucide-react'
import { rp, tgl, sisaHari, nilai, rpc, downloadCsv, vs } from '../lib'
import { Btn, Card, Chip, Chips, Empty, Field, Head, Modal, Row, useAction } from '../ui'
import { useData } from './App'

export const saldo = (d, w) => d.filter(s => s.status === 'berhasil').reduce((a, s) => a + nilai(s), 0) - w.reduce((a, x) => a + x.amount, 0)

export function Dashboard() {
  const { me, deposits, withdrawals, demands, notifications } = useData()
  const open = demands.filter(d => d.status === 'terbuka' && sisaHari(d.deadline) >= 0)
  const h = new Date().getHours()
  return <>
    <header className="greet"><Link to="/app/profil" className="avatar" aria-label="Profil"><User size={22} /></Link>
      <div><small>Selamat {h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam'},</small><h1>{me.full_name}</h1></div>
      <Link to="/app/notifikasi" className="icon round" aria-label="Notifikasi"><Bell size={20} />{notifications.some(n => !n.read) && <i />}</Link></header>
    <div className="cols">
      <div>
        <div className="balance"><small>Saldo dompet</small><strong>{rp(saldo(deposits, withdrawals))}</strong><div className="actions"><Link className="btn white grow" to="/app/dompet">Tarik saldo</Link><Link className="btn soft grow" to="/app/dompet">Riwayat</Link></div></div>
        <div className="quick">{[['setoran', 'Setor', Upload], ['permintaan', 'Permintaan', List], ['laporan', 'Laporan', FileText]].map(([to, l, I]) => <Link key={to} to={'/app/' + to}><i><I size={20} /></i>{l}</Link>)}</div>
      </div>
      <div>
        <div className="section"><h2>Permintaan terbaru</h2><Link to="/app/permintaan">Lihat semua</Link></div>
        {open[0] ? <Link to="/app/permintaan" className="card link-card"><div className="between"><h3>{open[0].commodity}</h3><Chip tone="hijau">Terbuka</Chip></div><p>Dibutuhkan {open[0].qty_kg} kg, Grade {open[0].grade}, {rp(open[0].price_per_kg)}/kg</p><small className="warn">Tenggat {sisaHari(open[0].deadline)} hari lagi</small></Link> : <Empty>Belum ada permintaan terbuka.</Empty>}
        <div className="section"><h2>Aktivitas terakhir</h2></div>
        {deposits.slice(0, 3).map(s => <Link key={s.id} to={'/app/setoran/' + s.id} className="item"><i><Check size={20} /></i><div><b>{s.code} {s.status === 'berhasil' ? 'berhasil' : ''}</b><small>{s.commodity}, {s.qty_kg} kg, {tgl(s.updated_at)}</small></div>{s.status === 'berhasil' ? <b className="plus">+{rp(nilai(s))}</b> : <Chip status={vs(s)} />}</Link>)}
        {!deposits.length && <Empty>Belum ada setoran. Mulai dari menu Permintaan.</Empty>}
      </div>
    </div>
  </>
}

export function Demands() {
  const { demands, name, reload } = useData()
  const [kind, setKind] = useState('Semua'), [q, setQ] = useState(''), [pick, setPick] = useState(null), [qty, setQty] = useState(50), [payout, setPayout] = useState('dompet'), [busy, run] = useAction()
  const nav = useNavigate()
  const list = demands.filter(d => d.status === 'terbuka' && sisaHari(d.deadline) >= 0 && (kind === 'Semua' || d.commodity.startsWith(kind)) && (d.commodity + name(d.supplier_id)).toLowerCase().includes(q.toLowerCase()))
  const send = e => { e.preventDefault(); run(async () => { const id = await rpc('create_deposit', { p_demand: pick.id, p_qty: +qty, p_payout: payout }); await reload(); nav('/app/setoran/' + id) }, 'Draft setoran dibuat') }
  return <>
    <Head title="Permintaan pasokan" />
    <label className="search"><Search size={18} /><input aria-label="Cari permintaan" placeholder="Cari buah atau supplier" value={q} onChange={e => setQ(e.target.value)} /></label>
    <Chips items={['Semua', 'Mangga', 'Pisang', 'Jeruk', 'Apel']} value={kind} onChange={setKind} />
    <div className="grid">{list.map(d => <Card key={d.id}>
      <div className="between"><div><h3>{d.commodity}</h3><small>{name(d.supplier_id)}, {d.qty_kg} kg, Gr. {d.grade}</small></div><Chip tone="kuning">{sisaHari(d.deadline)} hari lagi</Chip></div>
      <div className="between foot"><strong>{rp(d.price_per_kg)}/kg</strong><Btn kind="small" onClick={() => { setPick(d); setQty(50); setPayout('dompet') }}>Ajukan setoran</Btn></div>
    </Card>)}</div>
    {!list.length && <Empty>Tidak ada permintaan yang cocok.</Empty>}
    {pick && <Modal title="Tambahkan setoran" onClose={() => setPick(null)}><form onSubmit={send}>
      <p>{pick.commodity}, {name(pick.supplier_id)}</p>
      <Field label="Jumlah (kg)" type="number" min="1" max={pick.qty_kg} required value={qty} onChange={e => setQty(e.target.value)} />
      <Row k="Perkiraan nilai" v={rp(qty * pick.price_per_kg)} />
      <Field label="Terima dana lewat" options={['Dompet Fruvi', 'Rekening bank']} value={payout === 'rekening' ? 'Rekening bank' : 'Dompet Fruvi'} onChange={e => setPayout(e.target.value === 'Rekening bank' ? 'rekening' : 'dompet')} />
      <div className="actions"><Btn kind="ghost grow" onClick={() => setPick(null)}>Batal</Btn><Btn type="submit" kind="grow" busy={busy}>Ajukan setoran</Btn></div>
    </form></Modal>}
  </>
}

export function Deposits() {
  const { deposits, name } = useData()
  const [tab, setTab] = useState('Aktif')
  const list = deposits.filter(s => ['berhasil', 'refund'].includes(s.status) === (tab === 'Riwayat'))
  return <>
    <Head title="Setoran" />
    <Chips items={['Aktif', 'Riwayat']} value={tab} onChange={setTab} />
    <div className="grid">{list.map(s => <Link key={s.id} to={'/app/setoran/' + s.id} className="card link-card">
      <div className="between"><small>{s.code}</small><Chip status={vs(s)} /></div><h3>{s.commodity}</h3><p>{name(s.supplier_id)}, {s.qty_kg} kg, Gr. {s.grade}</p><strong>{rp(nilai(s))}</strong>
    </Link>)}</div>
    {!list.length && <Empty>{tab === 'Aktif' ? 'Tidak ada setoran berjalan.' : 'Belum ada riwayat.'}</Empty>}
  </>
}

export function Purse() {
  const { me, deposits, withdrawals, reload } = useData()
  const [f, setF] = useState('Semua'), [open, setOpen] = useState(false), [amt, setAmt] = useState(''), [busy, run] = useAction()
  const total = saldo(deposits, withdrawals)
  const tx = [
    ...deposits.filter(s => s.status === 'berhasil').map(s => ({ k: 's' + s.id, in: true, t: 'Pembayaran ' + s.code, at: s.updated_at, v: nilai(s) })),
    ...withdrawals.map(w => ({ k: 'w' + w.id, in: false, t: 'Tarik saldo ke ' + w.bank, at: w.created_at, v: w.amount })),
  ].filter(x => f === 'Semua' || x.in === (f === 'Masuk')).sort((a, b) => b.at.localeCompare(a.at))
  const go = e => { e.preventDefault(); run(async () => { await rpc('withdraw', { p_amount: +amt }); await reload(); setOpen(false); setAmt('') }, 'Penarikan dicatat') }
  return <>
    <Head title="Dompet" />
    <div className="balance"><small>Saldo tersedia</small><strong>{rp(total)}</strong><small>Rekening: {me.bank_name || 'belum diisi'} •••• {me.bank_account.slice(-4)}</small><Btn kind="white wide" disabled={total < 10000} onClick={() => setOpen(true)}>Tarik saldo</Btn></div>
    <Chips items={['Semua', 'Masuk', 'Keluar']} value={f} onChange={setF} />
    <h2>Riwayat transaksi</h2>
    {tx.map(x => <div key={x.k} className="item"><i>{x.in ? <ArrowDown size={20} /> : <ArrowUp size={20} />}</i><div><b>{x.t}</b><small>{tgl(x.at)}</small></div><b className={x.in ? 'plus' : 'minus'}>{x.in ? '+' : '-'}{rp(x.v)}</b></div>)}
    {!tx.length && <Empty>Belum ada transaksi.</Empty>}
    {open && <Modal title="Tarik saldo" onClose={() => setOpen(false)}><form onSubmit={go}>
      <Field label="Jumlah (Rp)" type="number" min="10000" max={total} required value={amt} onChange={e => setAmt(e.target.value)} hint={'Maksimal ' + rp(total) + '.'} />
      <Btn type="submit" kind="wide" busy={busy}>Tarik ke {me.bank_name}</Btn>
    </form></Modal>}
  </>
}

export function Report() {
  const { deposits } = useData()
  const [month, setMonth] = useState('Semua waktu')
  const key = d => new Date(d).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  const months = [...new Set(deposits.map(s => key(s.created_at)))]
  const done = deposits.filter(s => s.status === 'berhasil' && (month === 'Semua waktu' || key(s.created_at) === month))
  const by = done.reduce((a, s) => ({ ...a, [s.commodity]: (a[s.commodity] || 0) + s.qty_kg }), {})
  const max = Math.max(1, ...Object.values(by))
  return <>
    <Head title="Laporan hasil" back />
    <Chips items={['Semua waktu', ...months]} value={month} onChange={setMonth} />
    <div className="stats"><Card><strong>{done.reduce((a, s) => a + s.qty_kg, 0)} kg</strong><small>Terjual</small></Card><Card><strong>{rp(done.reduce((a, s) => a + nilai(s), 0))}</strong><small>Pendapatan</small></Card><Card><strong>{done.length}</strong><small>Setoran berhasil</small></Card></div>
    <Card><h3>Hasil per komoditas</h3>{Object.entries(by).map(([c, v]) => <div key={c} className="bar"><span>{c}</span><i style={{ width: v / max * 100 + '%' }} /><b>{v} kg</b></div>)}{!done.length && <Empty>Belum ada hasil pada periode ini.</Empty>}</Card>
    <div className="actions"><Btn kind="ghost grow" onClick={() => downloadCsv('laporan-hasil.csv', [['Kode', 'Tanggal', 'Komoditas', 'Kg', 'Harga per kg', 'Nilai'], ...done.map(s => [s.code, tgl(s.created_at), s.commodity, s.qty_kg, s.price_per_kg, nilai(s)])])}>Unduh CSV</Btn><Btn kind="ghost grow" onClick={() => print()}>Cetak atau simpan PDF</Btn></div>
  </>
}
