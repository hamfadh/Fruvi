import { useEffect, useState } from 'react'
import { Download, Share } from 'lucide-react'

/* Pemasangan sebagai aplikasi (PWA). Peristiwa pemasangan datang lebih awal, jadi ditangkap di sini saat berkas dimuat. */
let saved = null
const listeners = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); saved = e; listeners.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { saved = null; listeners.forEach(f => f()) })
  if ('serviceWorker' in navigator && import.meta.env.PROD) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
const standalone = () => typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
const ios = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

export function useInstall() {
  const [, bump] = useState(0)
  useEffect(() => { const f = () => bump(n => n + 1); listeners.add(f); return () => listeners.delete(f) }, [])
  return { done: standalone(), canPrompt: !!saved, ios: ios(), install: async () => { if (!saved) return; saved.prompt(); await saved.userChoice; saved = null; bump(n => n + 1) } }
}

/* Kartu di Profil: tombol pasang di Android/Chrome, petunjuk di iPhone. */
export function InstallCard() {
  const { done, canPrompt, ios, install } = useInstall()
  if (done || (!canPrompt && !ios)) return null
  return <div className="card install">
    <i><Download size={22} /></i>
    <div><h3>Pasang Fruvi di HP</h3>
      {canPrompt ? <p>Buka dari layar utama seperti aplikasi biasa, lebih cepat dan layar penuh.</p>
        : <p>Di Safari, ketuk <Share size={14} aria-label="Bagikan" /> Bagikan, lalu pilih Tambahkan ke Layar Utama.</p>}</div>
    {canPrompt && <button type="button" className="btn small" onClick={install}>Pasang</button>}
  </div>
}

export function InstallButton() {
  const { done, canPrompt, install } = useInstall()
  return done || !canPrompt ? null : <button type="button" className="btn ghost small install-btn" onClick={install}><Download size={15} />Pasang aplikasi</button>
}
