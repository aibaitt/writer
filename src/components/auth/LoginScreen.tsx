import React, { useState } from 'react'
import { Clapperboard, HardDrive, Lock, Mail, Settings2, User } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { getConfiguredGoogleClientId } from '../../services/googleDrive'
import { ThemeToggle } from '../common/ThemeToggle'

export function LoginScreen() {
  const { loginWithEmail, loginWithGoogle, settings, updateSettings } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showOAuthConfig, setShowOAuthConfig] = useState(false)
  const [clientIdInput, setClientIdInput] = useState(settings.googleClientId)
  const [error, setError] = useState('')
  const [loadingGoogle, setLoadingGoogle] = useState(false)

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Preencha seu e-mail e senha para continuar.')
      return
    }
    setError('')
    loginWithEmail(email, name)
  }

  const handleGoogleLogin = async () => {
    setError('')
    const effectiveClientId = getConfiguredGoogleClientId(clientIdInput || settings.googleClientId)
    if (!effectiveClientId) {
      setShowOAuthConfig(true)
      setError(
        'Nenhum Google OAuth Client ID configurado. Insira seu Client ID abaixo para conectar ao Google Drive ou entre com e-mail no modo local.',
      )
      return
    }

    if (clientIdInput.trim() && clientIdInput.trim() !== settings.googleClientId) {
      updateSettings({ googleClientId: clientIdInput.trim() })
    }

    setLoadingGoogle(true)
    const res = await loginWithGoogle(effectiveClientId)
    setLoadingGoogle(false)
    if (!res.ok && res.error) {
      setError(res.error)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10 relative"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <div className="fixed top-4 right-4 z-10">
        <ThemeToggle showLabel />
      </div>
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex flex-col items-center text-center mb-8">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center mb-4 border"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Clapperboard className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Folio</h1>
          <p className="text-sm mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            Estúdio minimalista de roteiros para Cinema e TV
          </p>
        </div>

        {/* Auth Card */}
        <div
          className="rounded-xl border p-6 sm:p-7"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            boxShadow: 'var(--paper-shadow)',
          }}
        >
          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loadingGoogle}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.615 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.64 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>{loadingGoogle ? 'Conectando ao Google Drive...' : 'Entrar com Google (OAuth 2.0)'}</span>
          </button>

          <div className="flex items-center justify-between mt-2.5">
            <span className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <HardDrive className="w-3.5 h-3.5" />
              Salva projetos em JSON no seu Google Drive
            </span>
            <button
              type="button"
              onClick={() => setShowOAuthConfig((v) => !v)}
              className="text-xs flex items-center gap-1 hover:underline cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Settings2 className="w-3 h-3" />
              Client ID
            </button>
          </div>

          {showOAuthConfig && (
            <div
              className="mt-3 p-3 rounded-lg border text-xs"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              <label className="block font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                Google OAuth 2.0 Client ID (escopo drive.file)
              </label>
              <input
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="000000000-xxxx.apps.googleusercontent.com"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          )}

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: 'var(--border-subtle)' }} />
            </div>
            <div className="relative flex justify-center text-xs">
              <span
                className="px-3"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)' }}
              >
                ou entre com e-mail e senha
              </span>
            </div>
          </div>

          {/* Email form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Nome (opcional)
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                E-mail
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@estudio.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Senha
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {error && (
              <div
                className="p-3 rounded-lg text-xs border"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              Entrar no estúdio
            </button>
          </form>

          {/* Quick local demo entry */}
          <div className="mt-4 pt-4 border-t text-center" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => loginWithEmail('roteirista@folio.local', 'Roteirista')}
              className="text-xs font-medium hover:underline cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              Testar imediatamente em modo local (com projetos de exemplo)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
