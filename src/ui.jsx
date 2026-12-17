import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, Eye, EyeOff, X } from 'lucide-react'
import { STATUS } from './lib'

const Toast = createContext(() => {})
export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const show = useCallback((msg, bad) => setT({ msg, bad, id: Date.now() }), [])
  useEffect(() => { if (t) { const x = setTimeout(() => setT(null), 3800); return () => clearTimeout(x) } }, [t])
  return <Toast.Provider value={show}>{children}{t && <div key={t.id} role="status" className={'toast' + (t.bad ? ' bad' : '')}>{t.msg}</div>}</Toast.Provider>
}
export const useToast = () => useContext(Toast)

/* Menjalankan aksi: tombol sibuk, pesan sukses/gagal. */
export function useAction() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (fn, ok) => {
    setBusy(true)
    try { await fn(); if (ok) toast(ok); return true }
    catch (e) { toast(e.message, true); return false }
    finally { setBusy(false) }
  }
  return [busy, run]
}

export const Logo = ({ to = '/' }) => <Link to={to} className="logo"><img src="/logo.svg" alt="" width="26" height="32" />Fruvi</Link>
export const Btn = ({ kind = '', busy, children, ...p }) => <button type="button" {...p} className={`btn ${kind} ${p.className || ''}`} disabled={busy || p.disabled}>{busy ? 'Memproses…' : children}</button>
export const Chip = ({ status, children, tone }) => <span className={'chip ' + (tone || STATUS[status]?.[1] || 'netral')}>{children || STATUS[status]?.[0] || status}</span>
export const Card = ({ children, className = '', ...p }) => <div className={'card ' + className} {...p}>{children}</div>
export const Row = ({ k, v, strong }) => <div className="row"><span>{k}</span><b className={strong || ''}>{v || '–'}</b></div>
export const Empty = ({ children }) => <p className="empty">{children}</p>
export const Chips = ({ items, value, onChange }) => <div className="chips">{items.map(i => <button key={i} type="button" aria-pressed={value === i} onClick={() => onChange(i)}>{i}</button>)}</div>

export function Head({ title, sub, back, children }) {
  const nav = useNavigate()
  return <header className="head">
    {back && <button type="button" className="icon" onClick={() => nav(-1)} aria-label="Kembali"><ChevronLeft size={20} /></button>}
    <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}
  </header>
}

export function Field({ label, hint, options, textarea, ...p }) {
  const [shown, setShown] = useState(false)
  const pass = p.type === 'password'
  return <label className="field"><span>{label}</span>
    {options ? <select {...p}><option value="">Pilih {label.toLowerCase()}</option>{options.map(o => <option key={o}>{o}</option>)}</select>
      : textarea ? <textarea rows="3" {...p} />
      : <span className="inp"><input {...p} type={pass && shown ? 'text' : p.type} />
        {pass && <button type="button" onClick={() => setShown(!shown)} aria-label="Tampilkan kata sandi">{shown ? <EyeOff size={18} /> : <Eye size={18} />}</button>}</span>}
    {hint && <small>{hint}</small>}
  </label>
}

export function Modal({ title, onClose, children }) {
  useEffect(() => { const f = e => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return <div className="veil" onClick={onClose}><div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
    <div className="sheet-head"><h2>{title}</h2><button type="button" className="icon" onClick={onClose} aria-label="Tutup"><X size={18} /></button></div>{children}
  </div></div>
}
