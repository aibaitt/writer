import { useEffect, useRef } from 'react'
import {
  Bold,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Quote,
  Underline,
} from 'lucide-react'
import type { TextDocCategory, TextDocument } from '../../types'

interface RichTextEditorProps {
  document: TextDocument
  onChange: (updated: TextDocument) => void
}

const CATEGORIES: { value: TextDocCategory; label: string }[] = [
  { value: 'escaleta', label: 'Escaleta' },
  { value: 'argumento', label: 'Argumento' },
  { value: 'sinopse', label: 'Sinopse' },
  { value: 'pesquisa', label: 'Pesquisa' },
  { value: 'nota', label: 'Nota' },
]

export function RichTextEditor({ document: doc, onChange }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null)
  const lastDocIdRef = useRef<string>('')

  useEffect(() => {
    if (editorRef.current && lastDocIdRef.current !== doc.id) {
      editorRef.current.innerHTML = doc.contentHtml
      lastDocIdRef.current = doc.id
    }
  }, [doc.id, doc.contentHtml])

  const emitHtml = () => {
    if (!editorRef.current) return
    onChange({
      ...doc,
      contentHtml: editorRef.current.innerHTML,
      updatedAt: new Date().toISOString(),
    })
  }

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus()
    window.document.execCommand(command, false, value)
    emitHtml()
  }

  const plainText = doc.contentHtml.replace(/<[^>]+>/g, ' ').trim()
  const wordCount = plainText ? plainText.split(/\s+/).length : 0

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="Título 1"
            onClick={() => exec('formatBlock', 'H1')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Título 2"
            onClick={() => exec('formatBlock', 'H2')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Heading2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            title="Negrito"
            onClick={() => exec('bold')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Itálico"
            onClick={() => exec('italic')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Sublinhado"
            onClick={() => exec('underline')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Underline className="w-4 h-4" />
          </button>

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            title="Lista com marcadores"
            onClick={() => exec('insertUnorderedList')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Lista numerada"
            onClick={() => exec('insertOrderedList')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Citação"
            onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <Quote className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Categoria do documento"
            value={doc.category}
            onChange={(e) =>
              onChange({
                ...doc,
                category: e.target.value as TextDocCategory,
                updatedAt: new Date().toISOString(),
              })
            }
            className="px-2.5 py-1 rounded-lg border text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {wordCount} {wordCount === 1 ? 'palavra' : 'palavras'}
          </span>
        </div>
      </div>

      {/* Clean Notion-like writing surface */}
      <div className="flex-1 overflow-y-auto px-6 py-10">
        <div
          className="max-w-3xl mx-auto rounded-xl border p-8 sm:p-12 min-h-[640px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <input
            type="text"
            value={doc.title}
            onChange={(e) =>
              onChange({ ...doc, title: e.target.value, updatedAt: new Date().toISOString() })
            }
            placeholder="Título do documento"
            className="w-full text-2xl font-bold tracking-tight bg-transparent outline-none mb-6"
            style={{ color: 'var(--text-primary)' }}
          />

          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitHtml}
            className="rich-editor outline-none text-[15px] min-h-[480px]"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>
      </div>
    </div>
  )
}
