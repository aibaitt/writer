import React, { useState } from 'react'
import { Film, Tv, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { ProjectType } from '../../types'
import { ProjectColorPicker } from '../common/ProjectColorPicker'

interface NewProjectModalProps {
  open: boolean
  onClose: () => void
}

export function NewProjectModal({ open, onClose }: NewProjectModalProps) {
  const { createProject, openProject } = useApp()
  const [title, setTitle] = useState('')
  const [synopsis, setSynopsis] = useState('')
  const [type, setType] = useState<ProjectType>('cinema')
  const [color, setColor] = useState<string | undefined>(undefined)

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const created = createProject({ title, synopsis, type, color })
    setTitle('')
    setSynopsis('')
    setType('cinema')
    setColor(undefined)
    onClose()
    openProject(created.id)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(17, 24, 39, 0.45)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--paper-shadow)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold">Novo Projeto</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Escolha o formato para configurar a estrutura do roteiro.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Formato do projeto
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('cinema')}
                className="p-3.5 rounded-xl border text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: type === 'cinema' ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                  borderColor: type === 'cinema' ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Film className="w-4 h-4" />
                  <span className="text-sm font-semibold">Cinema</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Estrutura plana com um roteiro principal único e arquivos auxiliares.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setType('tv')}
                className="p-3.5 rounded-xl border text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: type === 'tv' ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                  borderColor: type === 'tv' ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Tv className="w-4 h-4" />
                  <span className="text-sm font-semibold">TV / Série</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Hierarquia de Temporadas e Episódios (T01E01) com biblioteca compartilhada.
                </p>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Título do projeto
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Sinopse (opcional)
            </label>
            <textarea
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm resize-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              Cor do projeto (opcional)
            </label>
            <ProjectColorPicker value={color} onChange={setColor} />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              Criar projeto
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
