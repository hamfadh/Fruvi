import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Leaf, Factory, Wallet, Plus, Tag, Truck, MessageCircle, BellRing, Check, ArrowRight } from 'lucide-react'
import { supabase, useSession } from '../lib'
import { Logo } from '../ui'

const STEPS = [
  [Leaf, 'Panen', 'Pilih permintaan supplier yang terbuka, tentukan jumlah, lalu kirim hasil panenmu.'],
  [Factory, 'Supplier', 'Buah diterima dan diperiksa. Rusak 40% atau kurang lanjut dibayar, di atas itu refund.'],
  [Wallet, 'Bayar', 'Dana masuk ke saldo dompet dan bisa ditarik ke rekening bank.'],
]
const PERKS = [
  [Tag, 'Harga jelas', 'Harga per kg dan tenggat terlihat sebelum kamu menyetor.'],
  [Truck, 'Pantau pengiriman', 'Status setoran berubah langsung dari dikirim sampai dibayar.'],
  [Wallet, 'Dana terlacak', 'Saldo dan riwayat pembayaran tercatat rapi di dompet.'],
  [MessageCircle, 'Chat langsung', 'Tanya jawab pemasok dan supplier dalam satu aplikasi.'],
]
const FOR = {
  pemasok: ['Kontribusi tanpa harus punya lahan sendiri', 'Harga per kg dan tenggat terlihat sebelum menyetor', 'Riwayat setoran, saldo, dan laporan hasil'],
  supplier: ['Atur kuota dan jadwal pasokan', 'Periksa kualitas sebelum membayar', 'Data pemasok, lahan, dan wilayah dalam satu tempat'],
}
const FAQ = [
  ['Apakah harus punya lahan sendiri?', 'Tidak. Lahan sewa juga bisa, tandai saat mendaftar. Lahan sengketa tidak diterima.'],
  ['Berapa minimal permintaan buah?', 'Supplier membuat permintaan minimal 50 kg.'],
  ['Kapan saya dibayar?', 'Setelah buah lolos pemeriksaan dan supplier menyelesaikan pembayaran.'],
]

export default function Landing() {
  const [cfg, setCfg] = useState({})
  const { session } = useSession()
  useEffect(() => { supabase.from('settings').select('*').then(({ data }) => data && setCfg(Object.fromEntries(data.map(r => [r.key, r.value])))) }, [])
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .15 })
    document.querySelectorAll('.reveal').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  const masuk = session ? '/app' : '/masuk'
  return <div className="land">
    <nav><Logo /><span><a href="#cara">Cara kerja</a><a href="#untuk">Untuk siapa</a><a href="#faq">FAQ</a></span><Link className="btn small" to={masuk}>{session ? 'Buka aplikasi' : 'Masuk'}</Link></nav>
    <section className="hero">
      <div className="hero-copy">
        <h1>Setor panen ke supplier, bayarannya jelas.</h1>
        <p>Fruvi mempertemukan pemasok buah dengan supplier. Lihat kuota dan harga, jadwalkan pengiriman, pantau sampai dana masuk.</p>
        <div className="actions"><Link className="btn" to={masuk}>{session ? 'Buka aplikasi' : 'Mulai sekarang'}</Link><Link className="btn ghost" to="/daftar">Daftar akun</Link></div>
      </div>
      <figure className="flyer">
        {cfg.flyer ? <img src={cfg.flyer} alt="Flyer Fruvi" /> : <div className="flyer-empty"><img src="/logo.svg" alt="" width="64" /><strong>Tempat flyer</strong><span>1080 × 1350 px (4:5)<br />JPG, PNG, atau WebP, maks. 1 MB<br />Jarak aman 60 px dari tepi</span></div>}
      </figure>
    </section>
    <section id="cara" className="flow reveal">
      <h2>Dari kebun sampai rekening</h2>
      <ol>{STEPS.map(([Icon, t, d]) => <li key={t}><i><Icon size={26} /></i><h3>{t}</h3><p>{d}</p></li>)}</ol>
    </section>
    <section className="perks reveal">
      {PERKS.map(([Icon, t, d]) => <article key={t} className="card"><i><Icon size={22} /></i><h3>{t}</h3><p>{d}</p></article>)}
    </section>
    <section id="untuk" className="roles reveal">
      {[['Untuk pemasok', FOR.pemasok, Leaf], ['Untuk supplier', FOR.supplier, Factory]].map(([t, list, Icon]) => <article key={t} className="card"><span className="role-ico"><Icon size={22} /></span><h2>{t}</h2><ul>{list.map(x => <li key={x}><Check size={16} />{x}</li>)}</ul></article>)}
    </section>
    <section id="faq" className="faq reveal">
      <h2>Pertanyaan yang sering muncul</h2>
      {FAQ.map(([q, a]) => <details key={q}><summary>{q}<Plus size={18} /></summary><p>{a}</p></details>)}
    </section>
    <section className="cta reveal">
      <div><BellRing size={22} /><h2>Siap menyetor atau menerima panen?</h2><p>Buat akun gratis dan mulai dalam beberapa menit.</p></div>
      <Link className="btn white" to={session ? '/app' : '/daftar'}>{session ? 'Buka aplikasi' : 'Daftar sekarang'}<ArrowRight size={16} /></Link>
    </section>
    <footer><Logo /><p>{cfg.kontak_wa ? `WhatsApp ${cfg.kontak_wa}` : 'Kontak belum diisi'}<br />{cfg.kontak_email}</p><p>© Fruvi</p></footer>
  </div>
}
