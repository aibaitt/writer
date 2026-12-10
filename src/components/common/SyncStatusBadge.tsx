import { AlertCircle, Cloud, HardDrive, RefreshCw } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function SyncStatusBadge() {
  const { syncStatus, syncMessage } = useApp()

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
        Salvando...
      </span>
    )
  }

  if (syncStatus === 'saved_drive') {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border"
        style={{
          backgroundColor: 'var(--status-success-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--status-success)',
        }}
      >
        <Cloud className="w-3.5 h-3.5" />
        Salvo no Drive
      </span>
    )
  }

  if (syncStatus === 'error') {
    return (
      <span
        title={syncMessage}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border"
        style={{
          backgroundColor: 'var(--status-danger-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--status-danger)',
        }}
      >
        <AlertCircle className="w-3.5 h-3.5" />
        Erro de sincronização
      </span>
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
