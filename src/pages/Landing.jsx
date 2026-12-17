import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Leaf, Factory, Wallet, Plus } from 'lucide-react'
import { supabase, useSession } from '../lib'
import { Logo } from '../ui'

const STEPS = [
  [Leaf, 'Panen', 'Pilih permintaan supplier yang terbuka, tentukan jumlah, lalu kirim hasil panenmu.'],
  [Factory, 'Supplier', 'Buah diterima dan diperiksa. Rusak 40% atau kurang lanjut dibayar, di atas itu refund.'],
  [Wallet, 'Bayar', 'Dana masuk ke saldo dompet dan bisa ditarik ke rekening bank.'],
]
const FAQ = [
  ['Apakah harus punya lahan sendiri?', 'Tidak. Lahan sewa juga bisa, tandai saat mendaftar. Lahan sengketa tidak diterima.'],
  ['Berapa minimal permintaan buah?', 'Supplier membuat permintaan minimal 50 kg.'],
  ['Kapan saya dibayar?', 'Setelah buah lolos pemeriksaan dan supplier menyelesaikan pembayaran.'],
  ['Apakah pembayaran ini sungguhan?', 'Versi ini adalah demo tugas kuliah. Pembayaran, pelacakan, dan unggah dokumen disimulasikan.'],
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
    <section id="untuk" className="roles reveal">
      <div><h2>Untuk pemasok</h2><ul><li>Kontribusi tanpa harus punya lahan sendiri</li><li>Harga per kg dan tenggat terlihat sebelum menyetor</li><li>Riwayat setoran, saldo, dan laporan hasil</li></ul></div>
      <div><h2>Untuk supplier</h2><ul><li>Atur kuota dan jadwal pasokan</li><li>Periksa kualitas sebelum membayar</li><li>Data pemasok, lahan, dan wilayah dalam satu tempat</li></ul></div>
    </section>
    <section id="faq" className="faq reveal">
      <h2>Pertanyaan yang sering muncul</h2>
      {FAQ.map(([q, a]) => <details key={q}><summary>{q}<Plus size={18} /></summary><p>{a}</p></details>)}
    </section>
    <footer><Logo /><p>{cfg.kontak_wa ? `WhatsApp ${cfg.kontak_wa}` : 'Kontak belum diisi'}<br />{cfg.kontak_email}</p><p>Demo Tugas Besar UI/UX. Semua data fiktif.</p></footer>
  </div>
}
