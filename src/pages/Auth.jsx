import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Sprout, ShieldCheck, ArrowLeft } from 'lucide-react'
import { akun, rpc, supabase, useSession, WILAYAH, BANKS } from '../lib'
import { Btn, Field, Logo, useAction } from '../ui'

const Shell = ({ title, sub, children }) => <main className="auth"><div className="auth-box"><Link to="/" className="home-link"><ArrowLeft size={16} />Beranda</Link><Logo /><h1>{title}</h1><p>{sub}</p>{children}</div></main>
const RolePick = ({ role, set }) => <div className="field"><span>Masuk sebagai</span><div className="segment">
  {[['pemasok', 'Pemasok', Sprout], ['supplier', 'Supplier', ShieldCheck]].map(([v, l, I]) => <button key={v} type="button" aria-pressed={role === v} onClick={() => set(v)}><I size={16} />{l}</button>)}
</div></div>
const bind = (f, set) => k => ({ value: f[k] || '', onChange: e => set({ ...f, [k]: e.target.value }) })

export function Login() {
  const [f, set] = useState({}), [role, setRole] = useState('pemasok'), [busy, run] = useAction()
  const { session } = useSession(), b = bind(f, set)
  if (session) return <Navigate to="/app" replace />
  return <Shell title="Masuk akun" sub="Masuk untuk melihat kuota dan saldo panenmu.">
    <form onSubmit={e => { e.preventDefault(); run(() => akun({ action: 'masuk', identifier: f.id, password: f.pw })) }}>
      <RolePick role={role} set={setRole} />
      <Field label="Email atau username" autoComplete="username" required {...b('id')} />
      <Field label="Kata sandi" type="password" autoComplete="current-password" required {...b('pw')} />
      <Btn type="submit" kind="wide" busy={busy}>Masuk</Btn>
    </form>
    <p className="center"><Link to="/lupa">Lupa kata sandi?</Link></p>
    <p className="center">Belum punya akun? <Link to="/daftar">Daftar sekarang</Link></p>
  </Shell>
}

function ProfileSteps({ role, f, set, step }) {
  const b = bind(f, set), sup = role === 'supplier'
  if (step === 1) return <>
    <Field label={sup ? 'Nama penanggung jawab' : 'Nama lengkap'} required {...b('full_name')} />
    <Field label="NIK (16 angka)" inputMode="numeric" pattern="\d{16}" required {...b('nik')} />
    <Field label="Nomor HP / WhatsApp" type="tel" required {...b('phone')} />
  </>
  if (step === 2) return sup ? <>
    <Field label="Nama usaha" required {...b('nama_usaha')} />
    <Field label="Jenis usaha" options={['Toko buah', 'Pabrik olahan', 'Restoran', 'Distributor']} required {...b('jenis_usaha')} />
    <Field label="NIB / nomor izin usaha" inputMode="numeric" pattern="\d{13}" hint="13 angka" required {...b('nib')} />
    <Field label="Wilayah" options={WILAYAH} required {...b('wilayah')} />
    <Field label="Alamat penerimaan buah" required {...b('alamat')} />
    <Field label="Dokumen NIB" type="file" onChange={e => set({ ...f, dokumen: e.target.files[0]?.name })} />
  </> : <>
    <Field label="Komunitas / desa" required {...b('komunitas')} />
    <Field label="Wilayah" options={WILAYAH} required {...b('wilayah')} />
    <Field label="Alamat lahan" required {...b('alamat')} />
    <Field label="Luas lahan (ha)" type="number" step="0.1" min="0" required {...b('luas')} />
    <Field label="Komoditas utama" options={['Mangga', 'Pisang', 'Jeruk', 'Apel', 'Lainnya']} required {...b('komoditas')} />
    <label className="check"><input type="checkbox" checked={!!f.sewa} onChange={e => set({ ...f, sewa: e.target.checked })} />Lahan ini lahan sewa</label>
    <Field label="Akta tanah" type="file" hint="Tanah sengketa tidak diterima." onChange={e => set({ ...f, akte: e.target.files[0]?.name })} />
  </>
  return <>
    <Field label="Bank" options={BANKS} required {...b('bank_name')} />
    <Field label="Nomor rekening" inputMode="numeric" required {...b('bank_account')} />
    <Field label="Nama pemilik rekening" required {...b('bank_holder')} />
    <label className="check"><input type="checkbox" required />Saya menyetujui Syarat dan Ketentuan serta Kebijakan Privasi Fruvi.</label>
  </>
}
const toProfile = f => ({ full_name: f.full_name, phone: f.phone, wilayah: f.wilayah, bank_name: f.bank_name, bank_account: f.bank_account, bank_holder: f.bank_holder,
  data: Object.fromEntries(['nik', 'nama_usaha', 'jenis_usaha', 'nib', 'alamat', 'dokumen', 'komunitas', 'luas', 'komoditas', 'sewa', 'akte'].filter(k => f[k] !== undefined).map(k => [k, f[k]])) })

function Stepper({ step, total, label }) {
  return <div className="stepper"><span>Langkah {step} dari {total}: {label}</span><div>{Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? 'on' : ''} />)}</div></div>
}

export function Register() {
  const [f, set] = useState({}), [role, setRole] = useState('pemasok'), [step, setStep] = useState(0), [busy, run] = useAction()
  const { session } = useSession(), nav = useNavigate(), b = bind(f, set)
  if (session && !busy) return <Navigate to="/app" replace />
  const labels = ['Akun', 'Data diri', role === 'supplier' ? 'Data usaha' : 'Data lahan', 'Rekening']
  const submit = e => {
    e.preventDefault()
    if (step < 3) return setStep(step + 1)
    run(async () => { await akun({ action: 'daftar', role, username: f.username, email: f.email, password: f.password, profile: toProfile(f) }); nav('/app') }, 'Akun dibuat. Menunggu verifikasi.')
  }
  return <Shell title={'Daftar ' + (role === 'supplier' ? 'supplier' : 'pemasok')} sub="Data dipakai untuk verifikasi akun.">
    <Stepper step={step + 1} total={4} label={labels[step]} />
    <form onSubmit={submit} key={step} className="enter">
      {step === 0 ? <>
        <RolePick role={role} set={setRole} />
        <Field label="Username" pattern="[a-zA-Z0-9_.]{4,30}" hint="4 sampai 30 karakter" required {...b('username')} />
        <Field label="Email" type="email" required {...b('email')} />
        <Field label="Kata sandi" type="password" minLength="6" hint="Minimal 6 karakter" required {...b('password')} />
      </> : <ProfileSteps role={role} f={f} set={set} step={step} />}
      <div className="actions">{step > 0 && <Btn kind="ghost" onClick={() => setStep(step - 1)}>Kembali</Btn>}<Btn type="submit" kind="grow" busy={busy}>{step < 3 ? 'Lanjut' : 'Kirim pendaftaran'}</Btn></div>
    </form>
    {step === 0 && <p className="center">Sudah punya akun? <Link to="/masuk">Masuk</Link></p>}
  </Shell>
}

/* Untuk pengguna yang belum punya peran. */
export function Complete() {
  const { session, profile, refresh, loading } = useSession()
  const [f, set] = useState({}), [role, setRole] = useState('pemasok'), [step, setStep] = useState(0), [busy, run] = useAction()
  if (loading) return null
  if (!session) return <Navigate to="/masuk" replace />
  if (profile?.role) return <Navigate to="/app" replace />
  const submit = e => {
    e.preventDefault()
    if (step < 3) return setStep(step + 1)
    run(async () => { await rpc('save_profile', { p: { role, ...toProfile({ full_name: profile?.full_name, ...f }) } }); await refresh() }, 'Profil tersimpan')
  }
  return <Shell title="Lengkapi akun" sub={session.user.email}>
    <Stepper step={step + 1} total={4} label={['Peran', 'Data diri', role === 'supplier' ? 'Data usaha' : 'Data lahan', 'Rekening'][step]} />
    <form onSubmit={submit} key={step} className="enter">
      {step === 0 ? <RolePick role={role} set={setRole} /> : <ProfileSteps role={role} f={{ full_name: profile?.full_name, ...f }} set={set} step={step} />}
      <Btn type="submit" kind="wide" busy={busy}>{step < 3 ? 'Lanjut' : 'Simpan'}</Btn>
    </form>
    <button type="button" className="link" onClick={() => supabase.auth.signOut()}>Keluar</button>
  </Shell>
}

export function Forgot() {
  const [email, setEmail] = useState(''), [sent, setSent] = useState(false), [busy, run] = useAction()
  return <Shell title="Lupa kata sandi" sub="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru.">
    {sent ? <p role="status">Tautan sudah dikirim ke {email}. Cek kotak masuk dan folder spam, lalu buka tautannya.</p> :
      <form onSubmit={e => { e.preventDefault(); run(async () => { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/atur-sandi' }); if (error) throw new Error('Email tidak bisa dikirim sekarang. Coba beberapa menit lagi.'); setSent(true) }) }}>
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <Btn type="submit" kind="wide" busy={busy}>Kirim tautan</Btn>
      </form>}
    <p className="center"><Link to="/masuk">Kembali ke halaman masuk</Link></p>
  </Shell>
}

/* Halaman tujuan tautan email: sesi pemulihan dibuat otomatis oleh Supabase. */
export function ResetPassword() {
  const { session, loading } = useSession(), nav = useNavigate()
  const [pw, setPw] = useState(''), [busy, run] = useAction()
  if (loading) return null
  if (!session) return <Shell title="Tautan tidak berlaku" sub="Tautan sudah dipakai atau kedaluwarsa."><p className="center"><Link to="/lupa">Minta tautan baru</Link></p></Shell>
  return <Shell title="Kata sandi baru" sub={session.user.email}>
    <form onSubmit={e => { e.preventDefault(); run(async () => { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) throw new Error('Kata sandi tidak bisa diubah. Gunakan yang berbeda, minimal 6 karakter.'); nav('/app') }, 'Kata sandi diubah') }}>
      <Field label="Kata sandi baru" type="password" minLength="6" autoComplete="new-password" hint="Minimal 6 karakter" required value={pw} onChange={e => setPw(e.target.value)} />
      <Btn type="submit" kind="wide" busy={busy}>Simpan kata sandi</Btn>
    </form>
  </Shell>
}
