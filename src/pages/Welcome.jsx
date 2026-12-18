import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useSession } from '../lib'

/* Pembuka untuk pembuat akun baru: Splash, lalu tiga layar pengantar, lalu Daftar. */
const SLIDES = [
  { title: 'Kontribusi Tanpa Harus Punya Lahan Sendiri', text: 'Koperasi mandiri yang menjembatani hasil panen langsung ke industri makanan besar.', art: <svg viewBox="0 0 320 200" role="img" aria-label="Petani membawa keranjang buah"><rect width="320" height="200" fill="#E6EEE2" /><path d="M0 150 Q80 120 160 140 T320 130 V200 H0Z" fill="#A9D3B6" /><path d="M0 170 Q100 145 200 165 T320 160 V200 H0Z" fill="#8CC3A0" />
    {[[40, 100, '#2E7D32'], [58, 120, '#F59E3A'], [262, 96, '#C0394F'], [284, 118, '#2E7D32']].map(([x, y, c]) => <g key={x}><rect x={x - 2} y={y} width="4" height="46" rx="2" fill="#2E7D32" /><circle cx={x} cy={y - 4} r="12" fill={c} /></g>)}
    <rect x="140" y="92" width="42" height="64" rx="10" fill="#14432A" /><rect x="146" y="150" width="12" height="30" rx="5" fill="#14432A" /><rect x="164" y="150" width="12" height="30" rx="5" fill="#14432A" /><circle cx="161" cy="76" r="16" fill="#8A5A3B" /><ellipse cx="161" cy="66" rx="30" ry="9" fill="#F59E3A" />
    <path d="M190 112 h46 l-6 44 h-34z" fill="#F59E3A" /><circle cx="203" cy="108" r="9" fill="#C0394F" /><circle cx="222" cy="106" r="9" fill="#2E7D32" /></svg> },
  { title: 'Ambil Kuota & Jadwalkan Panen', text: 'Pilih permintaan supplier, tentukan volume, dan kirim ke titik kumpul terdekat.', art: <svg viewBox="0 0 320 200" role="img" aria-label="Grafik kuota, truk, dan kalender"><rect width="320" height="200" fill="#E6EEE2" /><rect x="46" y="28" width="196" height="98" rx="12" fill="#fff" />
    <rect x="62" y="82" width="22" height="30" rx="3" fill="#A9D3B6" /><rect x="94" y="64" width="22" height="48" rx="3" fill="#7FB892" /><rect x="126" y="44" width="22" height="68" rx="3" fill="#1E8449" />
    <rect x="164" y="44" width="62" height="10" rx="5" fill="#BCD6C3" /><rect x="164" y="62" width="62" height="7" rx="3.5" fill="#D9E4D6" /><rect x="164" y="76" width="50" height="7" rx="3.5" fill="#D9E4D6" />
    <rect x="52" y="140" width="68" height="30" rx="6" fill="#14432A" /><path d="M120 148 h22 l12 12 v10 h-34z" fill="#1E8449" /><circle cx="76" cy="172" r="8" fill="#14432A" stroke="#fff" strokeWidth="3" /><circle cx="136" cy="172" r="8" fill="#14432A" stroke="#fff" strokeWidth="3" />
    <circle cx="66" cy="154" r="5" fill="#F59E3A" /><circle cx="80" cy="154" r="5" fill="#C0394F" /><circle cx="94" cy="154" r="5" fill="#2E7D32" />
    <rect x="212" y="134" width="64" height="58" rx="10" fill="#fff" />{[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={228 + (i % 3) * 16} cy={156 + Math.floor(i / 3) * 18} r="3.5" fill={i === 4 ? '#1E8449' : '#9FB4A6'} />)}</svg> },
  { title: 'Pembayaran Jelas & Terlacak', text: 'Pantau setoran dan pengiriman, QC, sampai dana masuk lewat transfer bank.', art: <svg viewBox="0 0 320 200" role="img" aria-label="Siklus panen, supplier, bayar"><rect width="320" height="200" fill="#E6EEE2" />
    <path d="M178 52 Q236 62 248 118" fill="none" stroke="#1E8449" strokeWidth="3" strokeDasharray="6 7" strokeLinecap="round" /><path d="M236 156 Q160 190 88 158" fill="none" stroke="#1E8449" strokeWidth="3" strokeDasharray="6 7" strokeLinecap="round" /><path d="M78 126 Q80 66 142 50" fill="none" stroke="#1E8449" strokeWidth="3" strokeDasharray="6 7" strokeLinecap="round" />
    {[[160, 40, 'PANEN'], [248, 140, 'SUPPLIER'], [72, 140, 'BAYAR']].map(([x, y, t]) => <g key={t}><circle cx={x} cy={y} r="26" fill="#fff" /><circle cx={x} cy={y} r="9" fill="#1E8449" /><text x={x} y={y + 44} textAnchor="middle" fontSize="11" fontWeight="700" fill="#5D7065">{t}</text></g>)}</svg> },
]

export default function Welcome() {
  const { session, loading } = useSession(), nav = useNavigate()
  const [splash, setSplash] = useState(true), [i, setI] = useState(0)
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1800); return () => clearTimeout(t) }, [])
  if (!loading && session) return <Navigate to="/app" replace />
  const last = i === SLIDES.length - 1, go = () => nav('/daftar')
  if (splash) return <main className="splash" aria-label="Fruvi">
    <img src="/logo.svg" alt="" width="84" height="104" /><h1>FRUVI</h1><p>Kemitraan Pemasok &amp; Industri Makanan</p><span className="bar" aria-hidden="true"><i /></span>
  </main>
  return <main className="onb">
    <div className="onb-box">
      <div className="onb-top">{i > 0 ? <button type="button" onClick={() => setI(i - 1)}>Kembali</button> : <Link to="/">Beranda</Link>}<button type="button" onClick={go}>Lewati</button></div>
      <div className="onb-art" key={i}>{SLIDES[i].art}</div>
      <section key={'t' + i} className="onb-text" aria-live="polite"><h1>{SLIDES[i].title}</h1><p>{SLIDES[i].text}</p></section>
      <div className="dots" role="tablist" aria-label="Layar pengantar">{SLIDES.map((_, k) => <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={'Layar ' + (k + 1)} className={k === i ? 'on' : ''} onClick={() => setI(k)} />)}</div>
      <button type="button" className="btn wide" onClick={() => last ? go() : setI(i + 1)}>{last ? 'Mulai Sekarang' : 'Lanjut'}</button>
      <p className="center"><Link to="/masuk">Sudah punya akun? Masuk</Link></p>
    </div>
  </main>
}
