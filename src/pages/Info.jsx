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

const Updated = () => <p className="updated">Terakhir diperbarui: 18 Desember 2026</p>

const PAGES = {
  tentang: { title: 'Tentang Fruvi', body: <>
    <p className="lead">Fruvi adalah aplikasi yang mempertemukan pemasok buah dengan supplier, supaya jual beli hasil panen lebih jelas harganya, jelas jadwalnya, dan jelas kapan dana diterima.</p>
    <div className="summary"><b>Ringkasnya</b><ul><li>Supplier membuat permintaan: jenis buah, jumlah, mutu, harga per kg, dan tenggat.</li><li>Pemasok memilih permintaan dan mengirim setoran.</li><li>Supplier membayar lebih dulu, buah diantar, lalu diperiksa dan dananya diteruskan ke pemasok.</li></ul></div>

    <h2>Masalah yang ingin dibantu</h2>
    <p>Pemasok kecil sering tidak tahu berapa kebutuhan supplier, berapa harganya, dan kapan dibayar. Supplier sulit mengatur kuota dan jadwal pasokan dari banyak pemasok sekaligus. Fruvi mengumpulkan semuanya di satu tempat sehingga kedua pihak melihat informasi yang sama.</p>

    <h2>Tujuan kami</h2>
    <ul><li><b>Transparan.</b> Harga per kg, tenggat, dan status setoran bisa dilihat kapan saja.</li><li><b>Adil.</b> Aturan pemeriksaan mutu dan pembayaran berlaku sama untuk semua setoran.</li><li><b>Mudah.</b> Pemasok dan supplier cukup memakai ponsel atau laptop, tanpa berkas kertas.</li></ul>

    <h2>Untuk siapa</h2>
    <div className="duo">
      <section><h3>Pemasok</h3><p>Petani, kelompok tani, atau penyetor buah. Tidak harus punya lahan sendiri; lahan sewa juga bisa mendaftar. Lahan yang sedang bersengketa tidak diterima.</p></section>
      <section><h3>Supplier</h3><p>Toko buah, pabrik olahan, restoran, atau distributor yang membutuhkan pasokan buah secara rutin.</p></section>
    </div>

    <h2>Alur setoran</h2>
    <ol className="steps">
      <li><b>Permintaan dibuat.</b> Supplier menentukan buah, jumlah (minimal 50 kg), mutu, harga, dan tenggat.</li>
      <li><b>Setoran diajukan.</b> Pemasok memilih permintaan, menentukan jumlah, dan memilih cara menerima dana (dompet atau rekening bank).</li>
      <li><b>Supplier membayar.</b> Supplier memilih metode pembayaran (transfer bank, QRIS, e-wallet, atau kartu). Buah baru diantar setelah pembayaran dibuat.</li>
      <li><b>Diantar dan diterima.</b> Status berubah otomatis dari dikirim sampai tiba, tanpa perlu muat ulang.</li>
      <li><b>Diperiksa (QC).</b> Jika buah rusak 40% atau kurang, setoran lolos. Jika lebih dari 40%, setoran di-refund.</li>
      <li><b>Dana diterima.</b> Nilai setoran masuk ke dompet pemasok atau langsung ke rekening bank sesuai pilihannya.</li>
    </ol>

    <h2>Fitur utama</h2>
    <ul><li>Daftar permintaan dengan harga dan sisa waktu.</li><li>Pelacakan status setoran dari draft sampai berhasil.</li><li>Dompet, riwayat saldo, dan penarikan ke rekening.</li><li>Chat antara pemasok dan supplier, lengkap dengan notifikasi.</li><li>Laporan hasil yang bisa diunduh (CSV) atau dicetak (PDF).</li></ul>

    <h2>Verifikasi akun</h2>
    <p>Setiap akun baru berstatus menunggu sampai pengelola memeriksa datanya. Verifikasi membantu menjaga agar pemasok dan supplier di Fruvi adalah pihak yang nyata.</p>

    <h2>Hubungi kami</h2>
    <p>Pertanyaan, masukan, atau kendala? Buka halaman <Link to="/info/kontak">Hubungi Kami</Link>.</p>
    <Updated /></> },

  privasi: { title: 'Kebijakan Privasi', body: <>
    <p className="lead">Kami hanya meminta data yang dibutuhkan untuk menjalankan Fruvi. Halaman ini menjelaskan data apa yang kami simpan, untuk apa, dan apa pilihanmu.</p>
    <div className="summary"><b>Ringkasnya</b><ul><li>Data dipakai untuk verifikasi akun, setoran, dan pembayaran.</li><li>Data tidak dijual kepada pihak lain.</li><li>Kata sandi disimpan terenkripsi.</li><li>Kamu bisa mengubah data dan menghapus akun sendiri.</li></ul></div>

    <h2>1. Data yang kami kumpulkan</h2>
    <ul><li><b>Akun:</b> username, email, dan kata sandi.</li><li><b>Profil:</b> nama, nomor HP atau WhatsApp, wilayah, dan alamat.</li><li><b>Pemasok:</b> nama komunitas atau desa, alamat dan luas lahan, komoditas, status lahan sewa, dan nama berkas akta tanah.</li><li><b>Supplier:</b> nama usaha, jenis usaha, nomor NIB, dan nama berkas dokumen NIB.</li><li><b>Identitas:</b> NIK penanggung jawab.</li><li><b>Pembayaran:</b> nama bank, nomor rekening, dan nama pemilik rekening.</li><li><b>Aktivitas:</b> permintaan, setoran, pembayaran, penarikan saldo, pesan chat, dan notifikasi.</li></ul>

    <h2>2. Untuk apa data dipakai</h2>
    <ul><li>Memverifikasi akun pemasok dan supplier.</li><li>Memproses setoran, pemeriksaan mutu, pembayaran, dan penarikan saldo.</li><li>Menghubungkan pemasok dengan supplier, termasuk lewat chat.</li><li>Mengirim notifikasi tentang status setoran dan pesan.</li><li>Mengirim email pemulihan kata sandi saat kamu memintanya.</li><li>Menjaga keamanan dan mencegah penyalahgunaan.</li></ul>

    <h2>3. Siapa yang bisa melihat datamu</h2>
    <ul><li><b>Kamu sendiri</b> bisa melihat dan mengubah data profilmu.</li><li><b>Pihak transaksi.</b> Pemasok dan supplier melihat nama, wilayah, dan status verifikasi satu sama lain, serta data setoran yang menyangkut mereka berdua.</li><li><b>Pengelola Fruvi</b> dapat melihat data akun untuk verifikasi dan bantuan.</li><li>Kami tidak menjual atau menyewakan datamu kepada pihak lain.</li></ul>

    <h2>4. Penyimpanan dan keamanan</h2>
    <p>Data disimpan di layanan basis data Supabase dengan server di Singapura. Kata sandi disimpan dalam bentuk terenkripsi dan tidak bisa dibaca oleh siapa pun, termasuk pengelola. Akses data dibatasi per pengguna, jadi satu akun tidak bisa membuka data akun lain. Panel admin dilindungi PIN. Tidak ada sistem yang sepenuhnya kebal, jadi gunakan kata sandi yang unik dan jangan membagikannya.</p>

    <h2>5. Berapa lama data disimpan</h2>
    <p>Data disimpan selama akunmu aktif. Setelah akun dihapus, data profil, setoran, dan pesanmu ikut terhapus.</p>

    <h2>6. Hakmu</h2>
    <ul><li><b>Melihat dan mengubah</b> data lewat menu Profil.</li><li><b>Mengganti kata sandi</b> lewat menu Profil atau tautan Lupa kata sandi.</li><li><b>Menghapus akun</b> lewat menu Profil. Syaratnya saldo Rp 0 dan tidak ada setoran yang sedang berjalan.</li><li><b>Bertanya atau meminta bantuan</b> lewat halaman <Link to="/info/kontak">Hubungi Kami</Link>.</li></ul>

    <h2>7. Dokumen yang kamu unggah</h2>
    <p>Saat ini sistem hanya menyimpan nama berkas dokumen (misalnya akta tanah, NIB, bukti transfer), bukan isi berkasnya. Jangan mengirim data pribadi lewat chat bila tidak perlu.</p>

    <h2>8. Cookie dan penyimpanan di perangkat</h2>
    <p>Fruvi memakai penyimpanan di peramban hanya untuk menjaga kamu tetap masuk. Kami tidak memasang pelacak iklan.</p>

    <h2>9. Perubahan kebijakan</h2>
    <p>Jika kebijakan ini berubah, versi terbaru ditampilkan di halaman ini dengan tanggal pembaruan di bawah.</p>
    <Updated /></> },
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
