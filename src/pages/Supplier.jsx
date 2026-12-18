import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, Package, Truck, CreditCard, PieChart, FileText, Map, User, HelpCircle, LogOut, MessageCircle } from 'lucide-react'
import { rp, tgl, nilai, sisaHari, rpc, downloadCsv, vs } from '../lib'
import { Btn, Card, Chip, Chips, Empty, Field, Head, Modal, Row, useAction } from '../ui'
import { useData } from './App'
import { Track } from './Shared'

const SUB = 'Fruvi, dashboard supplier'
const sum = (l, f = nilai) => l.reduce((a, s) => a + f(s), 0)

export function Summary() {
  const { deposits } = useData()
  const owed = deposits.filter(s => s.status === 'payment' && !s.paid_at)
  const rows = [['dikirim', 'Pelacakan kurir', 'pelacakan'], ['diterima', 'Periksa di QC', 'qc'], ['payment', 'Buka pembayaran', 'pembayaran'], ['berhasil', 'Lihat laporan', 'laporan'], ['refund', 'Lihat laporan', 'laporan']]
  return <>
    <Head title="Ringkasan pasokan" sub="Alur: Pembayaran, Dikirim, Diterima (QC), lalu Berhasil atau Refund." />
    <div className="balance dark"><small>Menunggu pembayaranmu</small><strong>{rp(sum(owed))}</strong><small>{owed.map(s => s.code).join(', ') || 'Tidak ada tagihan'}</small></div>
    <div className="grid">{rows.map(([st, l, to]) => <Link key={st} to={'/app/' + to} className="card link-card"><div className="between"><small>{deposits.filter(s => s.status === st).length} setoran</small><Chip status={st} /></div><b className="go">{l}<ChevronRight size={16} /></b></Link>)}</div>
  </>
}

export function Menu() {
  const { me, logout } = useData()
  const items = [['permintaan', 'Permintaan buah', Package], ['pelacakan', 'Pelacakan kurir', Truck], ['pembayaran', 'Pembayaran', CreditCard], ['alokasi', 'Alokasi produksi', PieChart], ['laporan', 'Laporan pemasok', FileText], ['wilayah', 'Wilayah dan hub', Map], ['profil', 'Profil supplier', User], ['chat', 'Chat', MessageCircle], ['bantuan', 'Bantuan', HelpCircle]]
  return <>
    <Head title="Menu dan pengaturan" sub={me.data.nama_usaha} />
    <div className="tiles">{items.map(([to, l, I]) => <Link key={to} to={'/app/' + to}><i><I size={22} /></i>{l}</Link>)}</div>
    <Btn kind="ghost minus" onClick={logout}><LogOut size={16} />Keluar</Btn>
  </>
}

export function Qc() {
  const { deposits, name, reload } = useData()
  const [refund, setRefund] = useState(null), [busy, run] = useAction()
  const list = deposits.filter(s => s.status === 'diterima')
  const act = (s, a, ok) => run(async () => { await rpc('advance_deposit', { p_id: s.id, p_action: a }); setRefund(null); await reload() }, ok)
  return <>
    <Head title="QC" sub="Buah yang sudah tiba diperiksa di sini. Rusak di atas 40% berarti refund. Yang tidak diperiksa lolos otomatis." />
    <div className="grid">{list.map(s => <Card key={s.id}><div className="between"><small>{s.code}</small><Chip tone="kuning">Menunggu QC</Chip></div><h3>{name(s.farmer_id)}</h3><p>{s.commodity}, Gr. {s.grade}</p><Row k="Berat diterima" v={s.qty_kg + ' kg'} /><Row k="Harga per kg" v={rp(s.price_per_kg)} /><Row k="Nilai tagihan" v={rp(nilai(s))} strong="plus" />
      <Btn kind="wide" busy={busy} onClick={() => act(s, 'lolos', 'Lolos QC, dana dilepas')}>Rusak 40% atau kurang: loloskan</Btn><Btn kind="wide danger" onClick={() => setRefund(s)}>Rusak di atas 40%: refund</Btn></Card>)}</div>
    {!list.length && <Empty>Tidak ada buah yang menunggu pemeriksaan.</Empty>}
    {refund && <Modal title="Konfirmasi refund" onClose={() => setRefund(null)}><p>{refund.code} dari {name(refund.farmer_id)} senilai {rp(nilai(refund))} tidak akan dibayar.</p><div className="actions"><Btn kind="ghost grow" onClick={() => setRefund(null)}>Batal</Btn><Btn kind="danger grow" busy={busy} onClick={() => act(refund, 'rusak', 'Refund tercatat')}>Konfirmasi refund</Btn></div></Modal>}
  </>
}

export function Demands() {
  const { demands, deposits, reload } = useData()
  const blank = { c: '', q: '', g: '', p: '', d: '' }
  const [f, setF] = useState(blank), [busy, run] = useAction()
  const b = k => ({ value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }), required: true })
  const low = f.q !== '' && +f.q < 50
  const send = e => { e.preventDefault(); run(async () => { await rpc('create_demand', { p_commodity: f.c, p_qty: +f.q, p_grade: f.g, p_price: +f.p, p_deadline: f.d }); setF(blank); await reload() }, 'Permintaan terbit') }
  return <>
    <Head title="Permintaan buah" back />
    <div className="cols">
      <Card><h3>Buat permintaan</h3><form onSubmit={send}>
        <Field label="Komoditas" options={['Mangga Harum Manis', 'Pisang Cavendish', 'Pisang Kepok', 'Jeruk Sunkist', 'Apel Gala']} {...b('c')} />
        <Field label="Jumlah (kg)" type="number" min="50" {...b('q')} hint={low ? 'Minimal 50 kg' : ''} />
        <Field label="Grade" options={['A', 'B', 'A/B']} {...b('g')} />
        <Field label="Harga per kg (Rp)" type="number" min="1" {...b('p')} />
        <Field label="Tenggat" type="date" min={new Date().toLocaleDateString('en-CA')} {...b('d')} />
        <Btn type="submit" kind="wide" busy={busy} disabled={low}>Terbitkan permintaan</Btn>
      </form></Card>
      <div>{demands.map(d => { const got = sum(deposits.filter(s => s.demand_id === d.id && s.status !== 'refund'), s => s.qty_kg)
        return <Card key={d.id}><div className="between"><h3>{d.commodity}</h3><Chip tone={d.status === 'terbuka' ? 'hijau' : 'netral'}>{d.status}</Chip></div><p>{rp(d.price_per_kg)}/kg, Gr. {d.grade}, {sisaHari(d.deadline) < 0 ? 'tenggat lewat' : 'tenggat ' + tgl(d.deadline)}</p><div className="meter"><i style={{ width: Math.min(100, got / d.qty_kg * 100) + '%' }} /></div><small>{got} dari {d.qty_kg} kg terisi</small></Card> })}{!demands.length && <Empty>Belum ada permintaan.</Empty>}</div>
    </div>
  </>
}

const List = ({ title, sub, statuses, empty, track }) => {
  const { deposits, name } = useData()
  const list = deposits.filter(s => statuses.includes(s.status))
  return <><Head title={title} sub={sub} back /><div className="grid">{list.map(s => <Card key={s.id}>{track && <Track status={s.status} />}<div className="between"><small>{s.code}</small><Chip status={vs(s)} /></div><h3>{name(s.farmer_id)}</h3><p>{s.commodity}, {s.qty_kg} kg</p><div className="between foot"><strong>{rp(nilai(s))}</strong><Link className="btn small" to={'/app/setoran/' + s.id}>Buka detail</Link></div></Card>)}</div>{!list.length && <Empty>{empty}</Empty>}</>
}
export const Tracking = () => <List title="Pelacakan kurir" sub={SUB} statuses={['dikirim']} empty="Tidak ada kiriman di perjalanan." track />
export const Payments = () => <List title="Pembayaran" sub="Pilih metode dan bayar setoran yang diajukan pemasok. Setelah itu buah diantar otomatis." statuses={['payment', 'berhasil']} empty="Belum ada tagihan." />

export function Farmers() {
  const { people, deposits } = useData()
  const [f, setF] = useState('Semua')
  const list = people.filter(p => f === 'Semua' || p.verification === f.toLowerCase())
  return <><Head title="Pemasok" sub="Komunitas dan lahan yang terdaftar." /><Chips items={['Semua', 'Terverifikasi', 'Menunggu']} value={f} onChange={setF} />
    <div className="grid">{list.map(p => <Link key={p.id} to={'/app/pemasok/' + p.id} className="card link-card"><div className="between"><h3>{p.name}</h3><Chip tone={p.verification === 'terverifikasi' ? 'hijau' : 'kuning'}>{p.verification}</Chip></div><p>{p.data.komoditas || 'Komoditas belum diisi'}, {p.wilayah || 'wilayah belum diisi'}</p><small>{deposits.filter(s => s.farmer_id === p.id).length} setoran ke usahamu</small></Link>)}</div>{!list.length && <Empty>Belum ada pemasok.</Empty>}</>
}

export function Farmer() {
  const { id } = useParams()
  const { person, deposits } = useData()
  const p = person(id), list = deposits.filter(s => s.farmer_id === id)
  if (!p) return <><Head title="Detail pemasok" back /><Empty>Pemasok tidak ditemukan.</Empty></>
  return <><Head title="Detail dan audit lahan" back /><div className="narrow">
    <Card><h3>{p.name}</h3><Chip tone={p.verification === 'terverifikasi' ? 'hijau' : 'kuning'}>{p.verification}</Chip><Row k="Komunitas" v={p.data.komunitas} /><Row k="Wilayah" v={p.wilayah} /><Row k="Luas lahan" v={p.data.luas && p.data.luas + ' ha'} /><Row k="Komoditas" v={p.data.komoditas} /><Row k="Status lahan" v={p.data.sewa ? 'Sewa' : 'Milik sendiri'} /></Card>
    <Link className="btn wide" to={'/app/chat/' + id}>Kirim pesan</Link>
    <h2>Setoran terakhir</h2>{list.map(s => <Link key={s.id} to={'/app/setoran/' + s.id} className="item"><i><Package size={20} /></i><div><b>{s.code} {s.commodity}</b><small>{s.qty_kg} kg, {tgl(s.created_at)}</small></div><Chip status={vs(s)} /></Link>)}{!list.length && <Empty>Belum ada setoran.</Empty>}
  </div></>
}

export function Allocation() {
  const { deposits } = useData()
  const stock = sum(deposits.filter(s => ['payment', 'berhasil'].includes(s.status)), s => s.qty_kg)
  const [a, setA] = useState({ 'Buah segar': 60, Jus: 25, Selai: 15 })
  const total = Object.values(a).reduce((x, y) => x + y, 0)
  return <><Head title="Alokasi produksi" sub="Bagi stok lolos QC ke lini produk." back /><div className="narrow"><Card><Row k="Stok lolos QC" v={stock + ' kg'} />
    {Object.entries(a).map(([k, v]) => <label key={k} className="field"><span>{k}: {v}% ({Math.round(stock * v / 100)} kg)</span><input type="range" min="0" max="100" value={v} onChange={e => setA({ ...a, [k]: +e.target.value })} /></label>)}
    <p className={'note' + (total > 100 ? ' bad' : '')}>Total alokasi {total}%{total > 100 ? '. Kurangi sampai 100%.' : ''}</p></Card></div></>
}

export function Report() {
  const { deposits, people } = useData()
  const rows = people.map(p => { const l = deposits.filter(s => s.farmer_id === p.id); const ok = l.filter(s => s.status === 'berhasil'); return { p, n: l.length, kg: sum(ok, s => s.qty_kg), v: sum(ok), r: l.filter(s => s.status === 'refund').length } }).filter(r => r.n)
  return <><Head title="Laporan pemasok" back /><Card className="scroll"><table><thead><tr><th>Pemasok</th><th>Setoran</th><th>Berhasil (kg)</th><th>Dibayar</th><th>Refund</th></tr></thead><tbody>{rows.map(r => <tr key={r.p.id}><td>{r.p.name}</td><td>{r.n}</td><td>{r.kg}</td><td>{rp(r.v)}</td><td>{r.r}</td></tr>)}</tbody></table>{!rows.length && <Empty>Belum ada data.</Empty>}</Card><div className="actions"><Btn kind="ghost grow" onClick={() => downloadCsv('laporan-pemasok.csv', [['Pemasok', 'Setoran', 'Berhasil (kg)', 'Dibayar', 'Refund'], ...rows.map(r => [r.p.name, r.n, r.kg, r.v, r.r])])}>Unduh CSV</Btn><Btn kind="ghost grow" onClick={() => print()}>Cetak atau simpan PDF</Btn></div></>
}

export function Regions() {
  const { people } = useData()
  const by = people.reduce((a, p) => ({ ...a, [p.wilayah || 'Belum diisi']: [...(a[p.wilayah || 'Belum diisi'] || []), p] }), {})
  return <><Head title="Wilayah dan hub" sub="Sebaran pemasok per wilayah." back /><div className="grid">{Object.entries(by).map(([w, l]) => <Card key={w}><h3>Hub {w}</h3><p>{l.length} pemasok</p>{l.map(p => <Link key={p.id} to={'/app/pemasok/' + p.id} className="item"><i><User size={18} /></i><div><b>{p.name}</b></div></Link>)}</Card>)}</div></>
}
