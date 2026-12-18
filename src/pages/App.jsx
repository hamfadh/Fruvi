import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, Link } from 'react-router-dom'
import { Home, List, Truck, Wallet, User, LayoutGrid, ClipboardCheck, LayoutDashboard, Bell, Users, MessageCircle, LogOut } from 'lucide-react'
import { supabase, useSession } from '../lib'
import { Btn, Logo, Modal, useToast } from '../ui'
import * as P from './Pemasok'
import * as S from './Supplier'
import * as C from './Shared'

const Data = createContext(null)
export const useData = () => useContext(Data)

function useLoad(profile) {
  const [data, setData] = useState(null), [failed, setFailed] = useState(false)
  const toast = useToast(), path = useLocation().pathname, live = useRef({})
  live.current = { toast, path, name: data?.name, busyDeposits: !!data?.deposits.some(d => d.next_at) }
  const reload = useCallback(async () => {
    const q = (t, col = 'id') => supabase.from(t).select('*').order(col, { ascending: false })
    const [demands, deposits, withdrawals, messages, notifications, people] = await Promise.all([
      q('demands'), q('deposits'), q('withdrawals'), q('messages'), q('notifications'), supabase.rpc('directory')])
    const all = [demands, deposits, withdrawals, messages, notifications, people]
    if (all.some(r => r.error)) return setFailed(true)
    setFailed(false)
    const names = Object.fromEntries(people.data.map(p => [p.id, p]))
    setData({ demands: demands.data, deposits: deposits.data, withdrawals: withdrawals.data, messages: messages.data, notifications: notifications.data, people: people.data, name: id => names[id]?.name || 'Pengguna', person: id => names[id] })
  }, [profile.id])
  useEffect(() => {
    reload()
    // Realtime: setiap perubahan di tabel memicu muat ulang (digabung 300 ms). Cadangan: cek tiap 60 detik dan saat tab aktif lagi.
    let w; const soon = () => { clearTimeout(w); w = setTimeout(reload, 300) }
    const ch = supabase.channel('fruvi-' + profile.id)
    ;['demands', 'deposits', 'withdrawals', 'messages', 'notifications', 'profiles'].forEach(table => ch.on('postgres_changes', { event: '*', schema: 'public', table }, p => {
      const { toast, path, name } = live.current, n = p.new
      if (p.eventType === 'INSERT' && table === 'notifications' && n.user_id === profile.id) toast(n.title)
      if (p.eventType === 'INSERT' && table === 'messages' && n.recipient_id === profile.id && !path.startsWith('/app/chat/' + n.sender_id)) toast('Pesan baru dari ' + (name?.(n.sender_id) || 'pengguna') + ': ' + n.body.slice(0, 60))
      soon()
    }))
    ch.subscribe()
    const t = setInterval(() => !document.hidden && reload(), 60000)
    const vis = () => !document.hidden && reload()
    document.addEventListener('visibilitychange', vis)
    // Simulasi otomatis: server memajukan status (dibayar, diantar, tiba, QC) tiap beberapa detik.
    const tick = setInterval(async () => {
      if (document.hidden || !live.current.busyDeposits) return
      const { data: n } = await supabase.rpc('advance_due')
      if (n > 0) reload()
    }, 3000)
    return () => { clearTimeout(w); clearInterval(t); clearInterval(tick); document.removeEventListener('visibilitychange', vis); supabase.removeChannel(ch) }
  }, [reload])
  return { data, reload, failed }
}

export default function App() {
  const { session, profile, loading, refresh } = useSession()
  if (loading) return <div className="boot"><img src="/logo.svg" alt="" width="72" /><p>Memuat…</p></div>
  if (!session) return <Navigate to="/masuk" replace />
  if (!profile?.role) return <Navigate to="/lengkapi" replace />
  return <Shell me={profile} refresh={refresh} />
}

function Shell({ me, refresh }) {
  const { data, reload, failed } = useLoad(me)
  const [out, setOut] = useState(false), [hideFab, setHideFab] = useState(false)
  const path = useLocation().pathname
  // Tombol chat bersembunyi saat menggulir ke bawah supaya tidak menutupi kartu.
  useEffect(() => { let y = scrollY; const f = () => { setHideFab(scrollY > y && scrollY > 80); y = scrollY }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  if (!data) return <div className="boot"><img src="/logo.svg" alt="" width="72" /><p>{failed ? 'Data gagal dimuat.' : 'Memuat…'}</p>{failed && <Btn onClick={reload}>Coba lagi</Btn>}</div>
  const sup = me.role === 'supplier'
  const unread = data.notifications.filter(n => !n.read).length
  const chatUnread = data.messages.filter(m => m.recipient_id === me.id && !m.read_at).length
  const qc = data.deposits.filter(d => d.status === 'diterima').length
  const nav = sup
    ? [['menu', 'Menu', LayoutGrid], ['qc', 'QC', ClipboardCheck, qc], ['', 'Ringkasan', LayoutDashboard], ['notifikasi', 'Peringatan', Bell, unread], ['pemasok', 'Pemasok', Users]]
    : [['', 'Beranda', Home], ['permintaan', 'Permintaan', List], ['setoran', 'Setoran', Truck], ['dompet', 'Dompet', Wallet], ['profil', 'Profil', User]]
  return <Data.Provider value={{ ...data, reload, me, refresh, logout: () => setOut(true) }}>
    <div className="shell">
      <aside>
        <Logo to="/app" />
        <nav>{nav.map(([to, l, I, n]) => <NavLink key={l} to={'/app/' + to} end={!to}><I size={20} /><span>{l}</span>{!!n && <em>{n}</em>}</NavLink>)}</nav>
        <div className="side-foot"><p>{me.data.nama_usaha || me.full_name}<small>{sup ? 'Supplier' : 'Pemasok'}</small></p><button type="button" onClick={() => setOut(true)}><LogOut size={16} />Keluar</button></div>
      </aside>
      <main key={path} className="page enter">
        <Routes>
          {sup ? <>
            <Route index element={<S.Summary />} />
            <Route path="menu" element={<S.Menu />} />
            <Route path="qc" element={<S.Qc />} />
            <Route path="pemasok" element={<S.Farmers />} />
            <Route path="pemasok/:id" element={<S.Farmer />} />
            <Route path="permintaan" element={<S.Demands />} />
            <Route path="pelacakan" element={<S.Tracking />} />
            <Route path="pembayaran" element={<S.Payments />} />
            <Route path="alokasi" element={<S.Allocation />} />
            <Route path="laporan" element={<S.Report />} />
            <Route path="wilayah" element={<S.Regions />} />
          </> : <>
            <Route index element={<P.Dashboard />} />
            <Route path="permintaan" element={<P.Demands />} />
            <Route path="setoran" element={<P.Deposits />} />
            <Route path="dompet" element={<P.Purse />} />
            <Route path="laporan" element={<P.Report />} />
          </>}
          <Route path="setoran/:id" element={<C.Deposit />} />
          <Route path="notifikasi" element={<C.Notifications />} />
          <Route path="chat" element={<C.Chat />} />
          <Route path="chat/:id" element={<C.Chat />} />
          <Route path="profil" element={<C.Profile />} />
          <Route path="bantuan" element={<C.Help />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
      {!path.startsWith('/app/chat') && <Link to="/app/chat" className={'fab' + (hideFab ? ' away' : '')}><MessageCircle size={18} />Chat{!!chatUnread && <em>{chatUnread}</em>}</Link>}
    </div>
    {out && <Modal title="Yakin keluar?" onClose={() => setOut(false)}><p>Kamu perlu masuk lagi untuk melihat data.</p><div className="actions"><Btn kind="ghost grow" onClick={() => setOut(false)}>Batal</Btn><Btn kind="grow" onClick={() => supabase.auth.signOut()}>Keluar</Btn></div></Modal>}
  </Data.Provider>
}
