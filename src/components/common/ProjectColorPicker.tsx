import { Ban } from 'lucide-react'

export const PROJECT_COLOR_PRESETS = [
  '#2563EB', // Azul
  '#4F46E5', // Índigo
  '#7C3AED', // Violeta
  '#DB2777', // Rosa
  '#DC2626', // Vermelho
  '#D97706', // Âmbar
  '#059669', // Esmeralda
  '#0D9488', // Petróleo
  '#334155', // Grafite
]

interface ProjectColorPickerProps {
  value?: string
  onChange: (color: string | undefined) => void
}

export function ProjectColorPicker({ value, onChange }: ProjectColorPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(undefined)}
        title="Sem cor"
        aria-label="Sem cor"
        className="w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: !value ? 'var(--text-primary)' : 'var(--border-strong)',
          color: 'var(--text-muted)',
        }}
      >
        <Ban className="w-3.5 h-3.5" />
      </button>

      {PROJECT_COLOR_PRESETS.map((preset) => {
        const selected = value?.toLowerCase() === preset.toLowerCase()
        return (
          <button
            key={preset}
            type="button"
            onClick={() => onChange(preset)}
            title={preset}
            aria-label={`Selecionar cor ${preset}`}
            className="w-6 h-6 rounded-full cursor-pointer transition-transform hover:scale-110"
            style={{
              backgroundColor: preset,
              boxShadow: selected
                ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--text-primary)'
                : 'none',
            }}
          />
        )
      })}

      <label
        title="Cor personalizada"
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        <input
          type="color"
          value={value || '#2563EB'}
          onChange={(e) => onChange(e.target.value)}
          className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
          aria-label="Escolher cor personalizada"
        />
        <span>Personalizada</span>
      </label>
    </div>
  )
}
