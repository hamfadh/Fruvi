import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Sprout, ShieldCheck } from 'lucide-react'
import { akun, rpc, supabase, useSession, SUPABASE_URL, SUPABASE_KEY, WILAYAH, BANKS } from '../lib'
import { Btn, Field, Logo, useAction } from '../ui'

const Shell = ({ title, sub, children }) => <main className="auth"><div className="auth-box"><Logo /><h1>{title}</h1><p>{sub}</p>{children}</div></main>
const RolePick = ({ role, set }) => <div className="field"><span>Masuk sebagai</span><div className="segment">
  {[['pemasok', 'Pemasok', Sprout], ['supplier', 'Supplier', ShieldCheck]].map(([v, l, I]) => <button key={v} type="button" aria-pressed={role === v} onClick={() => set(v)}><I size={16} />{l}</button>)}
</div></div>
const bind = (f, set) => k => ({ value: f[k] || '', onChange: e => set({ ...f, [k]: e.target.value }) })

function Google() {
  const [busy, run] = useAction()
  const go = () => run(async () => {
    const s = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } }).then(r => r.json())
    if (!s.external?.google) throw new Error('Login Google belum diaktifkan oleh pengelola.')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/app' } })
    if (error) throw error
  })
  return <Btn kind="ghost wide" busy={busy} onClick={go}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.8-6.8C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.6z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.9l-7.7-6c-2.1 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"/></svg>Masuk dengan Google</Btn>
}

export function Login() {
  const [f, set] = useState({}), [role, setRole] = useState('pemasok'), [busy, run] = useAction()
  const { session } = useSession(), b = bind(f, set)
  if (session) return <Navigate to="/app" replace />
  const demo = role + '01'
  return <Shell title="Masuk akun" sub="Masuk untuk melihat kuota dan saldo panenmu.">
    <form onSubmit={e => { e.preventDefault(); run(() => akun({ action: 'masuk', identifier: f.id, password: f.pw })) }}>
      <RolePick role={role} set={setRole} />
      <Field label="Email atau username" autoComplete="username" required {...b('id')} />
      <Field label="Kata sandi" type="password" autoComplete="current-password" required {...b('pw')} />
      <Btn type="submit" kind="wide" busy={busy}>Masuk</Btn>
    </form>
    <div className="or">atau</div><Google />
    <p className="center">Belum punya akun? <Link to="/daftar">Daftar sekarang</Link></p>
    <button type="button" className="demo" onClick={() => set({ id: demo, pw: 'fruvi123' })}><b>Akun uji coba</b>Username {demo}, kata sandi fruvi123<small>Ketuk untuk mengisi otomatis</small></button>
  </Shell>
}

function ProfileSteps({ role, f, set, step }) {
  const b = bind(f, set), sup = role === 'supplier'
  if (step === 1) return <>
    <Field label={sup ? 'Nama penanggung jawab' : 'Nama lengkap'} required {...b('full_name')} />
    <Field label="NIK (16 angka)" hint="Demo: isi angka fiktif, jangan NIK asli." inputMode="numeric" pattern="\d{16}" required {...b('nik')} />
    <Field label="Nomor HP / WhatsApp" type="tel" required {...b('phone')} />
  </>
  if (step === 2) return sup ? <>
    <Field label="Nama usaha" required {...b('nama_usaha')} />
    <Field label="Jenis usaha" options={['Toko buah', 'Pabrik olahan', 'Restoran', 'Distributor']} required {...b('jenis_usaha')} />
    <Field label="NIB / nomor izin usaha" inputMode="numeric" pattern="\d{13}" hint="13 angka, fiktif untuk demo" required {...b('nib')} />
    <Field label="Wilayah" options={WILAYAH} required {...b('wilayah')} />
    <Field label="Alamat penerimaan buah" required {...b('alamat')} />
    <Field label="Dokumen NIB" type="file" hint="Demo: hanya nama file yang disimpan." onChange={e => set({ ...f, dokumen: e.target.files[0]?.name })} />
  </> : <>
    <Field label="Komunitas / desa" required {...b('komunitas')} />
    <Field label="Wilayah" options={WILAYAH} required {...b('wilayah')} />
    <Field label="Alamat lahan" required {...b('alamat')} />
    <Field label="Luas lahan (ha)" type="number" step="0.1" min="0" required {...b('luas')} />
    <Field label="Komoditas utama" options={['Mangga', 'Pisang', 'Jeruk', 'Apel', 'Lainnya']} required {...b('komoditas')} />
    <label className="check"><input type="checkbox" checked={!!f.sewa} onChange={e => set({ ...f, sewa: e.target.checked })} />Lahan ini lahan sewa</label>
    <Field label="Akta tanah" type="file" hint="Tanah sengketa tidak diterima. Demo: hanya nama file yang disimpan." onChange={e => set({ ...f, akte: e.target.files[0]?.name })} />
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
    {step === 0 && <><div className="or">atau</div><Google /><p className="center">Sudah punya akun? <Link to="/masuk">Masuk</Link></p></>}
  </Shell>
}

/* Untuk pengguna Google yang belum punya peran. */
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
