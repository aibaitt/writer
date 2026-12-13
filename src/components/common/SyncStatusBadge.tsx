import { AlertCircle, Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function SyncStatusBadge() {
  const { user, syncStatus, syncMessage, driveTokenActive, reconnectGoogleDrive, syncAllToDrive } =
    useApp()

  if (syncStatus === 'syncing') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
        Sincronizando...
      </span>
    )
  }

  // Google user whose OAuth token expired or was cleared after closing tab
  if (user?.provider === 'google' && !driveTokenActive) {
    return (
      <button
        type="button"
        onClick={() => void reconnectGoogleDrive()}
        title="Sua sessão do Google Drive expirou. Clique para reconectar e sincronizar seus projetos."
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer hover:opacity-90"
        style={{
          backgroundColor: 'var(--status-warning-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--status-warning)',
        }}
      >
        <CloudOff className="w-3.5 h-3.5" />
        Reconectar Drive
      </button>
    )
  }

  if (syncStatus === 'saved_drive' && driveTokenActive) {
    return (
      <button
        type="button"
        onClick={() => void syncAllToDrive()}
        title="Salvo no Google Drive. Clique para sincronizar agora."
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer hover:opacity-90"
        style={{
          backgroundColor: 'var(--status-success-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--status-success)',
        }}
      >
        <Cloud className="w-3.5 h-3.5" />
        Salvo no Drive
      </button>
    )
  }

  if (syncStatus === 'error') {
    return (
      <button
        type="button"
        onClick={() => void reconnectGoogleDrive()}
        title={syncMessage || 'Erro ao sincronizar. Clique para tentar novamente.'}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer"
        style={{
          backgroundColor: 'var(--status-danger-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--status-danger)',
        }}
      >
        <AlertCircle className="w-3.5 h-3.5" />
        Erro no Drive — Tentar novamente
      </button>
    )
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-secondary)',
      }}
    >
      <HardDrive className="w-3.5 h-3.5" />
      Salvo localmente
    </span>
  )
}
