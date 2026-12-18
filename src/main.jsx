import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import '@fontsource-variable/figtree'
import './styles.css'
import './pwa'
import { ToastProvider } from './ui'
import { SessionProvider } from './lib'
import Landing from './pages/Landing'
import { Login, Register, Complete, Forgot, ResetPassword } from './pages/Auth'
import App from './pages/App'
import { InfoPage } from './pages/Info'
import Welcome from './pages/Welcome'
const Admin = lazy(() => import('./pages/Admin'))

createRoot(document.getElementById('root')).render(
  <BrowserRouter><ToastProvider><SessionProvider>
    <Suspense fallback={null}><Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/info/:slug" element={<InfoPage />} />
      <Route path="/masuk" element={<Login />} />
      <Route path="/mulai" element={<Welcome />} />
      <Route path="/daftar" element={<Register />} />
      <Route path="/lupa" element={<Forgot />} />
      <Route path="/atur-sandi" element={<ResetPassword />} />
      <Route path="/lengkapi" element={<Complete />} />
      <Route path="/app/*" element={<App />} />
      <Route path="/fruviadmin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></Suspense>
  </SessionProvider></ToastProvider></BrowserRouter>
)
