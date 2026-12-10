import { useState } from 'react'
import { Cloud, Globe, LogOut, Moon, RefreshCw, Sun, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const {
    user,
    settings,
    updateSettings,
    loginWithGoogle,
    disconnectGoogleDrive,
    syncAllToDrive,
    logout,
  } = useApp()

  const [clientId, setClientId] = useState(settings.googleClientId)
  const [driveFeedback, setDriveFeedback] = useState('')
  const [connecting, setConnecting] = useState(false)

  if (!open) return null

  const handleConnectDrive = async () => {
    updateSettings({ googleClientId: clientId.trim() })
    setConnecting(true)
    setDriveFeedback('')
    const res = await loginWithGoogle(clientId.trim())
    setConnecting(false)
    if (res.ok) {
      setDriveFeedback('Google Drive conectado! Pasta "Folio Roteiros" pronta para sincronização.')
    } else {
      setDriveFeedback(res.error || 'Não foi possível conectar.')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(17, 24, 39, 0.45)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border p-6 max-h-[88vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--paper-shadow)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold">Configurações</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Conta, aparência, idioma e integração com Google Drive.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Fechar configurações"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Account */}
          <section className="pb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-sm font-semibold mb-3">Conta</h3>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  logout()
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--status-danger)',
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            </div>
          </section>

          {/* Appearance & Language */}
          <section className="pb-5 border-b space-y-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <h3 className="text-sm font-semibold">Preferências da Interface</h3>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Tema</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  A folha do roteiro mantém papel branco para leitura fiel.
                </p>
              </div>
              <div className="flex items-center gap-1.5 p-1 rounded-lg border" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: 'light' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: settings.theme === 'light' ? 'var(--accent-primary)' : 'transparent',
                    color: settings.theme === 'light' ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
                  }}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Claro
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: 'dark' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: settings.theme === 'dark' ? 'var(--accent-primary)' : 'transparent',
                    color: settings.theme === 'dark' ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
                  }}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Escuro
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                <span className="text-sm font-medium">Idioma</span>
              </div>
              <select
                value={settings.language}
                onChange={(e) => updateSettings({ language: e.target.value as 'pt-BR' | 'en' })}
                className="px-3 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="pt-BR">Português (Brasil)</option>
                <option value="en">English (US)</option>
              </select>
            </div>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-medium">Numerar cenas no editor</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Exibe a numeração discreta ao lado de cada cabeçalho de cena.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.showSceneNumbers}
                onChange={(e) => updateSettings({ showSceneNumbers: e.target.checked })}
                className="w-4 h-4"
              />
            </label>
          </section>

          {/* Google Drive Integration */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4" />
                <h3 className="text-sm font-semibold">Integração com Google Drive</h3>
              </div>
              <span
                className="text-xs px-2 py-0.5 rounded-md font-medium"
                style={{
                  backgroundColor: user?.driveConnected ? 'var(--status-success-bg)' : 'var(--bg-subtle)',
                  color: user?.driveConnected ? 'var(--status-success)' : 'var(--text-muted)',
                }}
              >
                {user?.driveConnected ? 'Conectado' : 'Modo Local'}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Os projetos são salvos como arquivos JSON estruturados na pasta dedicada{' '}
              <strong>Folio Roteiros</strong> do seu Google Drive usando o escopo restrito{' '}
              <code>drive.file</code>.
            </p>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Google OAuth 2.0 Client ID
              </label>
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="000000000-xxxx.apps.googleusercontent.com"
                className="w-full px-3 py-2 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {driveFeedback && (
              <p className="text-xs p-2.5 rounded-lg" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                {driveFeedback}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {user?.driveConnected ? (
                <>
                  <button
                    type="button"
                    onClick={() => void syncAllToDrive()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sincronizar tudo agora
                  </button>
                  <button
                    type="button"
                    onClick={disconnectGoogleDrive}
                    className="px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    Desconectar Drive
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => void handleConnectDrive()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                  }}
                >
                  <Cloud className="w-3.5 h-3.5" />
                  {connecting ? 'Conectando...' : 'Conectar Google Drive'}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
