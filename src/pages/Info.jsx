import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react'
import { supabase } from '../lib'
import { Logo } from '../ui'

export function useSettings() {
  const [cfg, setCfg] = useState({})
  useEffect(() => { supabase.from('settings').select('*').then(({ data }) => data && setCfg(Object.fromEntries(data.map(r => [r.key, r.value])))) }, [])
  return cfg
}
const Instagram = ({ size = 18 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></svg>
const igUrl = v => /^https?:\/\//.test(v) ? v : 'https://instagram.com/' + v.replace(/^@/, '')
const waUrl = v => 'https://wa.me/' + v.replace(/\D/g, '').replace(/^0/, '62')

export function Footer() {
  const cfg = useSettings()
  return <footer className="site-foot">
    <Logo to="/" />
    <p>© {new Date().getFullYear()} Fruvi. Platform pasok buah untuk pemasok dan supplier.</p>
    <nav aria-label="Informasi">
      <Link to="/info/privasi">Kebijakan Privasi</Link>
      <Link to="/info/tentang">Tentang Kami</Link>
      <a href="/#faq">Pertanyaan Umum</a>
      <Link to="/info/kontak">Hubungi Kami</Link>
      {cfg.kontak_instagram && <a className="ig" href={igUrl(cfg.kontak_instagram)} target="_blank" rel="noopener noreferrer"><Instagram size={16} />Instagram</a>}
    </nav>
  </footer>
}

const PAGES = {
  tentang: { title: 'Tentang Fruvi', body: <>
    <p>Fruvi mempertemukan pemasok buah dengan supplier dalam satu tempat. Pemasok bisa melihat permintaan, harga per kg, dan tenggat sebelum menyetor. Supplier bisa mengatur kuota, memeriksa kualitas, lalu membayar.</p>
    <h2>Cara kerjanya</h2>
    <ul><li>Supplier membuat permintaan buah dengan jumlah, mutu, harga, dan tenggat.</li><li>Pemasok memilih permintaan yang cocok lalu mengirim setoran.</li><li>Supplier memeriksa buah yang tiba. Jika kerusakan 40% atau kurang, pembayaran dilanjutkan. Jika lebih, setoran di-refund.</li><li>Dana masuk ke saldo dompet pemasok dan bisa ditarik ke rekening bank.</li></ul>
    <h2>Yang kami jaga</h2>
    <p>Setiap setoran punya status yang bisa dipantau, dari draft sampai berhasil. Pemasok dan supplier juga bisa berbincang lewat chat di aplikasi.</p></> },
  privasi: { title: 'Kebijakan Privasi', body: <>
    <p>Halaman ini menjelaskan data apa yang Fruvi simpan dan untuk apa.</p>
    <h2>Data yang kami simpan</h2>
    <ul><li>Akun: username, email, dan kata sandi (kata sandi disimpan terenkripsi, tidak bisa dibaca siapa pun).</li><li>Profil: nama, nomor HP, wilayah, alamat, dan data lahan atau usaha.</li><li>Identitas dan dokumen: NIK, NIB, dan nama berkas dokumen yang kamu unggah.</li><li>Rekening bank untuk pembayaran dan penarikan saldo.</li><li>Aktivitas: permintaan, setoran, pembayaran, pesan chat, dan notifikasi.</li></ul>
    <h2>Untuk apa</h2>
    <p>Data dipakai untuk memverifikasi akun, memproses setoran dan pembayaran, serta menghubungkan pemasok dengan supplier. Data tidak dijual kepada pihak lain.</p>
    <h2>Siapa yang bisa melihat</h2>
    <p>Pemasok dan supplier hanya melihat data yang terkait transaksi mereka. Pengelola Fruvi dapat melihat data akun untuk keperluan verifikasi dan dukungan.</p>
    <h2>Hak kamu</h2>
    <p>Kamu bisa mengubah data di menu Profil dan menghapus akun kapan saja selama saldo Rp 0 dan tidak ada setoran yang sedang berjalan. Menghapus akun ikut menghapus data profil, setoran, dan pesanmu.</p>
    <h2>Pertanyaan</h2>
    <p>Hubungi kami lewat halaman Hubungi Kami.</p></> },
}

export function InfoPage() {
  const { slug } = useParams(), cfg = useSettings()
  const contact = slug === 'kontak'
  if (!contact && !PAGES[slug]) return <Navigate to="/" replace />
  const page = contact ? { title: 'Hubungi Kami' } : PAGES[slug]
  return <div className="info">
    <header><Link to="/" className="home-link"><ArrowLeft size={16} />Beranda</Link></header>
    <main className="card prose">
      <h1>{page.title}</h1>
      {contact ? <>
        <p>Ada pertanyaan soal akun, setoran, atau pembayaran? Hubungi kami lewat salah satu cara ini.</p>
        <ul className="contact">
          {cfg.kontak_wa && <li><a href={waUrl(cfg.kontak_wa)} target="_blank" rel="noopener noreferrer"><i><MessageCircle size={20} /></i><span>WhatsApp<small>{cfg.kontak_wa}</small></span></a></li>}
          {cfg.kontak_email && <li><a href={'mailto:' + cfg.kontak_email}><i><Mail size={20} /></i><span>Email<small>{cfg.kontak_email}</small></span></a></li>}
          {cfg.kontak_instagram && <li><a href={igUrl(cfg.kontak_instagram)} target="_blank" rel="noopener noreferrer"><i><Instagram size={20} /></i><span>Instagram<small>{cfg.kontak_instagram}</small></span></a></li>}
        </ul>
        {!cfg.kontak_wa && !cfg.kontak_email && !cfg.kontak_instagram && <p className="empty">Kontak belum diisi pengelola.</p>}
        <p>Sudah punya akun? Kamu juga bisa bertanya lewat Chat di dalam aplikasi.</p>
      </> : page.body}
    </main>
    <Footer />
  </div>
}
