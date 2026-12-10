import React from 'react'
import { Plus, Trash2, Upload, User } from 'lucide-react'
import { createId } from '../../services/storage'
import type { CharacterProfile } from '../../types'

interface CharacterSheetEditorProps {
  character: CharacterProfile
  onChange: (updated: CharacterProfile) => void
}

export function CharacterSheetEditor({ character, onChange }: CharacterSheetEditorProps) {
  const update = (patch: Partial<CharacterProfile>) => {
    onChange({
      ...character,
      ...patch,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update({ avatarUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  const addCustomField = () => {
    update({
      customFields: [
        ...character.customFields,
        { id: createId('cf'), label: 'Novo Campo', value: '' },
      ],
    })
  }

  const updateCustomField = (id: string, patch: { label?: string; value?: string }) => {
    update({
      customFields: character.customFields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    })
  }

  const removeCustomField = (id: string) => {
    update({
      customFields: character.customFields.filter((f) => f.id !== id),
    })
  }

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Card */}
        <div
          className="rounded-xl border p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="relative group shrink-0">
            {character.avatarUrl ? (
              <img
                src={character.avatarUrl}
                alt={character.name}
                className="w-24 h-24 rounded-xl object-cover border"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            ) : (
              <div
                className="w-24 h-24 rounded-xl border flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <User className="w-9 h-9" />
              </div>
            )}
            <label
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Enviar imagem</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Nome do personagem
              </label>
              <input
                type="text"
                value={character.name}
                onChange={(e) => update({ name: e.target.value })}
                placeholder="Nome completo"
                className="w-full text-xl font-semibold bg-transparent border-b pb-1 outline-none"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Papel na trama
              </label>
              <input
                type="text"
                value={character.role}
                onChange={(e) => update({ role: e.target.value })}
                placeholder="Ex.: Protagonista, Antagonista, Mentor..."
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                Idade
              </label>
              <input
                type="text"
                value={character.age}
                onChange={(e) => update({ age: e.target.value })}
                placeholder="Ex.: 34 anos"
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Core Psychological & Dramatic Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              key: 'psychologicalProfile' as const,
              label: 'Perfil Psicológico',
              placeholder: 'Traços de personalidade, temperamento, hábitos, medos...',
            },
            {
              key: 'dramaticArc' as const,
              label: 'Arco Dramático',
              placeholder: 'Como o personagem começa a história e como se transforma até o final...',
            },
            {
              key: 'motivations' as const,
              label: 'Motivações',
              placeholder: 'O que este personagem deseja alcançar conscientemente e inconscientemente?',
            },
            {
              key: 'conflicts' as const,
              label: 'Conflitos',
              placeholder: 'Obstáculos internos e externos que impedem o personagem de atingir seu objetivo...',
            },
          ].map((field) => (
            <div
              key={field.key}
              className="rounded-xl border p-5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <label className="block text-sm font-semibold mb-2">{field.label}</label>
              <textarea
                rows={4}
                value={character[field.key]}
                onChange={(e) => update({ [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className="w-full px-3 py-2 rounded-lg border text-sm resize-y leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          ))}
        </div>

        {/* Custom Fields */}
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">Campos Personalizáveis</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Adicione atributos específicos da obra (profissão, segredo, figurino, objeto-chave).
              </p>
            </div>
            <button
              type="button"
              onClick={addCustomField}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar campo
            </button>
          </div>

          {character.customFields.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>
              Nenhum campo personalizado adicionado.
            </p>
          ) : (
            <div className="space-y-2.5">
              {character.customFields.map((cf) => (
                <div key={cf.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cf.label}
                    onChange={(e) => updateCustomField(cf.id, { label: e.target.value })}
                    placeholder="Nome do campo"
                    className="w-1/3 px-3 py-2 rounded-lg border text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <input
                    type="text"
                    value={cf.value}
                    onChange={(e) => updateCustomField(cf.id, { value: e.target.value })}
                    placeholder="Valor"
                    className="flex-1 px-3 py-2 rounded-lg border text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeCustomField(cf.id)}
                    className="p-2 rounded-lg hover:bg-black/5 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="Remover campo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
