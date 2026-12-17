import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info' }
const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { ...cors, 'Content-Type': 'application/json' } })
const url = Deno.env.get('SUPABASE_URL')!
const opts = { auth: { persistSession: false, autoRefreshToken: false } }

// Masuk dengan username atau email, dan daftar tanpa email konfirmasi (mode demo).
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { action, identifier, password, role, username, email, profile } = await req.json()
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, opts)
    const pub = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, opts)

    if (action === 'masuk') {
      let mail = String(identifier ?? '').trim().toLowerCase()
      if (!mail.includes('@')) {
        const { data: p } = await admin.from('profiles').select('id').eq('username', mail).maybeSingle()
        mail = p ? (await admin.auth.admin.getUserById(p.id)).data.user?.email ?? '' : ''
      }
      const { data, error } = await pub.auth.signInWithPassword({ email: mail || 'tidak@ada.invalid', password: String(password ?? '') })
      if (error) return reply({ error: 'Username/email atau kata sandi salah' })
      return reply({ session: data.session })
    }

    if (action === 'daftar') {
      const name = String(username ?? '').trim().toLowerCase()
      if (!['pemasok', 'supplier'].includes(role)) return reply({ error: 'Pilih peran dulu' })
      if (!/^[a-z0-9_.]{4,30}$/.test(name)) return reply({ error: 'Username 4-30 karakter: huruf, angka, titik, garis bawah' })
      if (String(password ?? '').length < 6) return reply({ error: 'Kata sandi minimal 6 karakter' })
      const { data: taken } = await admin.from('profiles').select('id').eq('username', name).maybeSingle()
      if (taken) return reply({ error: 'Username sudah dipakai' })
      const mail = String(email ?? '').trim().toLowerCase()
      const f = profile ?? {}
      const cut = (v: unknown, n: number) => String(v ?? '').slice(0, n)
      const { data, error } = await admin.auth.admin.createUser({ email: mail, password, email_confirm: true, user_metadata: { full_name: cut(f.full_name, 80) } })
      if (error) return reply({ error: /already|registered/i.test(error.message) ? 'Email sudah terdaftar' : 'Email tidak valid' })
      const { error: e2 } = await admin.from('profiles').update({
        role, username: name, full_name: cut(f.full_name, 80), phone: cut(f.phone, 20), wilayah: cut(f.wilayah, 60),
        data: f.data ?? {}, bank_name: cut(f.bank_name, 30), bank_account: cut(f.bank_account, 30), bank_holder: cut(f.bank_holder, 80),
      }).eq('id', data.user.id)
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); return reply({ error: 'Gagal menyimpan data, coba lagi' }) }
      const s = await pub.auth.signInWithPassword({ email: mail, password })
      return reply({ session: s.data.session })
    }
    return reply({ error: 'Aksi tidak dikenal' })
  } catch {
    return reply({ error: 'Permintaan tidak bisa diproses' })
  }
})
