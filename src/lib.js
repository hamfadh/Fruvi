import { createContext, createElement, useCallback, useContext, useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://asvthxcyytybsfwetuug.supabase.co'
// Kunci "anon" memang publik; keamanan data dijaga oleh RLS dan fungsi database.
export const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzdnRoeGN5eXR5YnNmd2V0dXVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MTE5NTYsImV4cCI6MjExMjk4Nzk1Nn0.wCZuRMzD0p0Ah0dASA7-QLWe622JtYntUXM3QH0EE9M'
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const tgl = d => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
export const sisaHari = d => Math.ceil((new Date(d + 'T23:59:59') - Date.now()) / 864e5)
export const nilai = s => s.qty_kg * s.price_per_kg
export const WILAYAH = ['Depok', 'Bogor', 'Bekasi', 'Tangerang', 'Jakarta', 'Bandung', 'Malang', 'Lainnya']
export const BANKS = ['BCA', 'BRI', 'BNI', 'Mandiri', 'BSI', 'CIMB Niaga']
export const STATUS = { draft: ['Draft', 'netral'], dikirim: ['Dikirim', 'biru'], diterima: ['Diterima (QC)', 'kuning'], payment: ['Menunggu bayar', 'ungu'], diproses: ['Dibayar', 'biru'], berhasil: ['Berhasil', 'hijau'], refund: ['Refund', 'merah'] }

export async function akun(body) {
  const { data, error } = await supabase.functions.invoke('akun', { body })
  if (error) throw new Error('Server tidak bisa dihubungi. Coba lagi.')
  if (data.error) throw new Error(data.error)
  await supabase.auth.setSession(data.session)
}
export async function rpc(fn, args) {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data
}

const Session = createContext(null)
export const useSession = () => useContext(Session)
export function SessionProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const uid = session?.user?.id
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const refresh = useCallback(async () => {
    if (!uid) return setProfile(null)
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
    setProfile(data || { id: uid })
  }, [uid])
  useEffect(() => { if (session !== undefined) { setProfile(undefined); refresh() } }, [session === undefined, refresh])
  const loading = session === undefined || (!!uid && profile?.id !== uid)
  return createElement(Session.Provider, { value: { session, profile, refresh, loading } }, children)
}

/* Unduh tabel sebagai CSV (dibuka Excel dengan benar: BOM + titik koma). */
export function downloadCsv(name, rows) {
  const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Status tampilan: payment yang sudah dibayar tampil sebagai 'diproses'.
export const vs = s => (s.status === 'payment' && s.paid_at ? 'diproses' : s.status)
export const METODE = { va: 'Transfer bank (VA)', qris: 'QRIS', ewallet: 'E-wallet', kartu: 'Kartu debit/kredit' }
