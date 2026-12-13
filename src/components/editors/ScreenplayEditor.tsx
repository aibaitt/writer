import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bold,
  Download,
  FileCode2,
  FileText,
  Italic,
  Maximize2,
  Minimize2,
  Plus,
  Redo2,
  Trash2,
  Underline,
  Undo2,
  Upload,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { createId } from '../../services/storage'
import type { ScreenplayBlock, ScreenplayDocument, ScreenplayElementType } from '../../types'
import { exportScreenplayToFountain, exportScreenplayToPDF } from '../../utils/screenplayExport'
import { importScreenplayFile } from '../../utils/screenplayImport'

interface ScreenplayEditorProps {
  document: ScreenplayDocument
  projectTitle: string
  characterNames: string[]
  episodeBadge?: string
  onChange: (updated: ScreenplayDocument) => void
}

const ELEMENT_LABELS: Record<ScreenplayElementType, string> = {
  scene_heading: 'Cabeçalho de Cena',
  action: 'Ação',
  character: 'Personagem',
  parenthetical: 'Parênteses',
  dialogue: 'Diálogo',
  transition: 'Transição',
}

const TAB_CYCLE: Record<ScreenplayElementType, ScreenplayElementType> = {
  scene_heading: 'action',
  action: 'character',
  character: 'transition',
  transition: 'scene_heading',
  dialogue: 'parenthetical',
  parenthetical: 'dialogue',
}

const ENTER_NEXT: Record<ScreenplayElementType, ScreenplayElementType> = {
  scene_heading: 'action',
  action: 'action',
  character: 'dialogue',
  parenthetical: 'dialogue',
  dialogue: 'action',
  transition: 'scene_heading',
}

const SLUGLINE_PREFIXES = ['INT. ', 'EXT. ', 'INT./EXT. ', 'EXT./INT. ']
const SLUGLINE_TIMES = ['DIA', 'NOITE', 'AMANHECER', 'ENTARDECER', 'MADRUGADA', 'CONTÍNUO']
const COMMON_TRANSITIONS = ['CORTA PARA:', 'FUSÃO PARA:', 'ESCURECE:', 'CORTE SECO:', 'CLAREIA:']

// Estimate visual lines consumed by a block for pagination (~54 lines per US Letter page)
function estimateBlockLines(block: ScreenplayBlock): number {
  const charsPerLine =
    block.type === 'dialogue' ? 35 : block.type === 'parenthetical' ? 25 : 60
  const textLines = Math.max(1, Math.ceil((block.text.length || 1) / charsPerLine))
  const spacing =
    block.type === 'scene_heading'
      ? 2
      : block.type === 'character' || block.type === 'parenthetical'
        ? 0.5
        : 1
  return textLines + spacing
}

export function ScreenplayEditor({
  document: scriptDoc,
  projectTitle,
  characterNames,
  episodeBadge,
  onChange,
}: ScreenplayEditorProps) {
  const { focusMode, setFocusMode, settings } = useApp()
  const [selectedId, setSelectedId] = useState<string>(scriptDoc.blocks[0]?.id || '')
  const [history, setHistory] = useState<ScreenplayBlock[][]>([scriptDoc.blocks])
  const [historyIdx, setHistoryIdx] = useState<number>(0)
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const [autocompleteIndex, setAutocompleteIndex] = useState(0)

  const inputRefs = useRef<Record<string, HTMLTextAreaElement | null>>({})
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Reset history when switching to another screenplay document
  useEffect(() => {
    setHistory([scriptDoc.blocks])
    setHistoryIdx(0)
    setSelectedId(scriptDoc.blocks[0]?.id || '')
  }, [scriptDoc.id])

  const commitBlocks = useCallback(
    (nextBlocks: ScreenplayBlock[], recordHistory = true) => {
      const safeBlocks =
        nextBlocks.length > 0
          ? nextBlocks
          : [{ id: createId('blk'), type: 'scene_heading' as const, text: '' }]
      onChange({
        ...scriptDoc,
        blocks: safeBlocks,
        updatedAt: new Date().toISOString(),
      })
      if (recordHistory) {
        setHistory((prev) => [...prev.slice(0, historyIdx + 1).slice(-49), safeBlocks])
        setHistoryIdx((prev) => Math.min(prev + 1, 49))
      }
    },
    [scriptDoc, onChange, historyIdx],
  )

  const handleUndo = () => {
    if (historyIdx <= 0) return
    const nextIdx = historyIdx - 1
    setHistoryIdx(nextIdx)
    onChange({ ...scriptDoc, blocks: history[nextIdx], updatedAt: new Date().toISOString() })
  }

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return
    const nextIdx = historyIdx + 1
    setHistoryIdx(nextIdx)
    onChange({ ...scriptDoc, blocks: history[nextIdx], updatedAt: new Date().toISOString() })
  }

  const selectedBlock = useMemo(
    () => scriptDoc.blocks.find((b) => b.id === selectedId) || scriptDoc.blocks[0],
    [scriptDoc.blocks, selectedId],
  )

  // Collect character suggestions from registered sheets + script
  const allCharacterSuggestions = useMemo(() => {
    const set = new Set<string>()
    for (const c of characterNames) {
      if (c.trim()) set.add(c.trim().toUpperCase())
    }
    for (const b of scriptDoc.blocks) {
      if (b.type === 'character' && b.text.trim()) {
        set.add(b.text.trim().toUpperCase())
      }
    }
    return Array.from(set).sort()
  }, [characterNames, scriptDoc.blocks])

  // Compute autocomplete suggestions for the active block
  const suggestions = useMemo(() => {
    if (!selectedBlock) return []
    const text = selectedBlock.text
    const upper = text.toUpperCase()

    if (selectedBlock.type === 'scene_heading') {
      if (text.includes(' - ')) {
        const afterDash = upper.split(' - ').pop() || ''
        return SLUGLINE_TIMES.filter((t) => t.startsWith(afterDash) && t !== afterDash).map(
          (t) => `${text.slice(0, text.lastIndexOf(' - ') + 3)}${t}`,
        )
      }
      if (!upper.startsWith('INT.') && !upper.startsWith('EXT.')) {
        return SLUGLINE_PREFIXES.filter((p) => p.startsWith(upper))
      }
      return []
    }

    if (selectedBlock.type === 'character') {
      if (!upper.trim()) return allCharacterSuggestions.slice(0, 6)
      return allCharacterSuggestions
        .filter((name) => name.includes(upper) && name !== upper)
        .slice(0, 6)
    }

    if (selectedBlock.type === 'transition') {
      return COMMON_TRANSITIONS.filter((t) => t.startsWith(upper) && t !== upper)
    }

    return []
  }, [selectedBlock, allCharacterSuggestions])

  useEffect(() => {
    setAutocompleteIndex(0)
  }, [selectedId, selectedBlock?.text])

  const focusBlock = (id: string, cursorAtEnd = true) => {
    requestAnimationFrame(() => {
      const el = inputRefs.current[id]
      if (!el) return
      el.focus()
      if (cursorAtEnd) {
        const pos = el.value.length
        el.setSelectionRange(pos, pos)
      }
    })
  }

  const updateBlock = (id: string, patch: Partial<ScreenplayBlock>) => {
    const next = scriptDoc.blocks.map((b) => {
      if (b.id !== id) return b
      const merged = { ...b, ...patch }
      if (patch.type === 'parenthetical' && !merged.text.trim()) {
        merged.text = '()'
      }
      return merged
    })
    commitBlocks(next)
  }

  const insertBlockAfter = (afterId: string, type: ScreenplayElementType, initialText = '') => {
    const idx = scriptDoc.blocks.findIndex((b) => b.id === afterId)
    const newBlock: ScreenplayBlock = {
      id: createId('blk'),
      type,
      text: type === 'parenthetical' && !initialText ? '()' : initialText,
    }
    const next = [...scriptDoc.blocks]
    next.splice(idx + 1, 0, newBlock)
    commitBlocks(next)
    setSelectedId(newBlock.id)
    focusBlock(newBlock.id, type !== 'parenthetical')
    if (type === 'parenthetical') {
      requestAnimationFrame(() => {
        const el = inputRefs.current[newBlock.id]
        if (el) el.setSelectionRange(1, 1)
      })
    }
  }

  const deleteBlock = (id: string) => {
    if (scriptDoc.blocks.length <= 1) return
    const idx = scriptDoc.blocks.findIndex((b) => b.id === id)
    const next = scriptDoc.blocks.filter((b) => b.id !== id)
    commitBlocks(next)
    const prevBlock = next[Math.max(0, idx - 1)]
    if (prevBlock) {
      setSelectedId(prevBlock.id)
      focusBlock(prevBlock.id)
    }
  }

  const applySuggestion = (value: string) => {
    if (!selectedBlock) return
    updateBlock(selectedBlock.id, { text: value })
    focusBlock(selectedBlock.id)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, block: ScreenplayBlock) => {
    // Autocomplete navigation
    if (suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setAutocompleteIndex((i) => (i + 1) % suggestions.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setAutocompleteIndex((i) => (i - 1 + suggestions.length) % suggestions.length)
        return
      }
      if (e.key === 'Enter' && !e.shiftKey && block.text.trim().length > 0) {
        const chosen = suggestions[autocompleteIndex]
        if (chosen && chosen !== block.text.toUpperCase()) {
          e.preventDefault()
          applySuggestion(chosen)
          return
        }
      }
    }

    // Tab cycles element type
    if (e.key === 'Tab') {
      e.preventDefault()
      const nextType = TAB_CYCLE[block.type]
      updateBlock(block.id, { type: nextType })
      if (nextType === 'parenthetical') {
        requestAnimationFrame(() => {
          const el = inputRefs.current[block.id]
          if (el && el.value === '()') el.setSelectionRange(1, 1)
        })
      }
      return
    }

    // Enter advances logically to next element
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const nextType = ENTER_NEXT[block.type]
      insertBlockAfter(block.id, nextType)
      return
    }

    // Backspace on empty block removes it
    if (e.key === 'Backspace' && (block.text === '' || block.text === '()')) {
      if (scriptDoc.blocks.length > 1) {
        e.preventDefault()
        deleteBlock(block.id)
      }
      return
    }

    // Undo / Redo shortcuts
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      if (e.shiftKey) handleRedo()
      else handleUndo()
    }
  }

  // Paginate blocks into US Letter sheets (~52 lines per page)
  const pages = useMemo(() => {
    const result: { pageNumber: number; blocks: (ScreenplayBlock & { sceneNumber?: number })[] }[] = []
    let currentBlocks: (ScreenplayBlock & { sceneNumber?: number })[] = []
    let currentLines = 0
    let sceneCounter = 0

    for (const block of scriptDoc.blocks) {
      let sceneNumber: number | undefined
      if (block.type === 'scene_heading') {
        sceneCounter += 1
        sceneNumber = sceneCounter
      }
      const lines = estimateBlockLines(block)
      if (currentBlocks.length > 0 && currentLines + lines > 50) {
        result.push({ pageNumber: result.length + 1, blocks: currentBlocks })
        currentBlocks = []
        currentLines = 0
      }
      currentBlocks.push({ ...block, sceneNumber })
      currentLines += lines
    }

    result.push({ pageNumber: result.length + 1, blocks: currentBlocks })
    return { pages: result, totalScenes: sceneCounter }
  }, [scriptDoc.blocks])

  const getBlockContainerStyle = (type: ScreenplayElementType): React.CSSProperties => {
    switch (type) {
      case 'scene_heading':
        return { marginTop: '16px', marginBottom: '8px', paddingLeft: '0', paddingRight: '0' }
      case 'action':
        return { marginTop: '4px', marginBottom: '10px', paddingLeft: '0', paddingRight: '0' }
      case 'character':
        return { marginTop: '12px', marginBottom: '0px', paddingLeft: '36%', paddingRight: '10%' }
      case 'parenthetical':
        return { marginTop: '0px', marginBottom: '0px', paddingLeft: '27%', paddingRight: '24%' }
      case 'dialogue':
        return { marginTop: '0px', marginBottom: '10px', paddingLeft: '17%', paddingRight: '22%' }
      case 'transition':
        return { marginTop: '10px', marginBottom: '12px', paddingLeft: '55%', paddingRight: '0' }
    }
  }

  const getBlockInputClass = (block: ScreenplayBlock): string => {
    const parts = ['w-full bg-transparent resize-none outline-none overflow-hidden block']
    if (block.type === 'scene_heading') parts.push('uppercase font-bold')
    if (block.type === 'character') parts.push('uppercase')
    if (block.type === 'transition') parts.push('uppercase text-right')
    if (block.bold) parts.push('font-bold')
    if (block.italic) parts.push('italic')
    if (block.underline) parts.push('underline')
    return parts.join(' ')
  }

  const autoResize = (el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  useEffect(() => {
    Object.values(inputRefs.current).forEach(autoResize)
  }, [scriptDoc.blocks])

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const hasExistingContent = scriptDoc.blocks.some((b) => b.text.trim().length > 0)
    if (
      hasExistingContent &&
      !window.confirm(
        `Importar "${file.name}" substituirá o conteúdo atual deste roteiro (você poderá desfazer com Ctrl+Z). Continuar?`,
      )
    ) {
      return
    }

    setImporting(true)
    try {
      const parsed = await importScreenplayFile(file)
      commitBlocks(parsed.blocks, true)
      if (parsed.blocks[0]) {
        setSelectedId(parsed.blocks[0].id)
      }
    } catch (err) {
      window.alert(
        err instanceof Error
          ? `Não foi possível importar o arquivo: ${err.message}`
          : 'Não foi possível importar o arquivo.',
      )
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Screenplay Top Toolbar */}
      <div
        className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 sticky top-0 z-20"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Left: Element Selector + Inline Formatting + History */}
        <div className="flex flex-wrap items-center gap-1.5">
          {episodeBadge && (
            <span
              className="px-2 py-1 rounded-md text-xs font-semibold mr-1"
              style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
            >
              {episodeBadge}
            </span>
          )}

          <select
            aria-label="Tipo do elemento de roteiro"
            value={selectedBlock?.type || 'action'}
            onChange={(e) => {
              if (!selectedBlock) return
              updateBlock(selectedBlock.id, { type: e.target.value as ScreenplayElementType })
              focusBlock(selectedBlock.id)
            }}
            className="px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {(Object.keys(ELEMENT_LABELS) as ScreenplayElementType[]).map((key) => (
              <option key={key} value={key}>
                {ELEMENT_LABELS[key]}
              </option>
            ))}
          </select>

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            title="Negrito"
            onClick={() => selectedBlock && updateBlock(selectedBlock.id, { bold: !selectedBlock.bold })}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: selectedBlock?.bold ? 'var(--bg-subtle)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Itálico"
            onClick={() => selectedBlock && updateBlock(selectedBlock.id, { italic: !selectedBlock.italic })}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: selectedBlock?.italic ? 'var(--bg-subtle)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Sublinhado"
            onClick={() =>
              selectedBlock && updateBlock(selectedBlock.id, { underline: !selectedBlock.underline })
            }
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: selectedBlock?.underline ? 'var(--bg-subtle)' : 'transparent',
              color: 'var(--text-primary)',
            }}
          >
            <Underline className="w-3.5 h-3.5" />
          </button>

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            title="Desfazer (Ctrl+Z)"
            disabled={historyIdx <= 0}
            onClick={handleUndo}
            className="p-1.5 rounded-lg cursor-pointer disabled:opacity-40"
            style={{ color: 'var(--text-primary)' }}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Refazer (Ctrl+Shift+Z)"
            disabled={historyIdx >= history.length - 1}
            onClick={handleRedo}
            className="p-1.5 rounded-lg cursor-pointer disabled:opacity-40"
            style={{ color: 'var(--text-primary)' }}
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => selectedBlock && insertBlockAfter(selectedBlock.id, 'scene_heading', 'INT. ')}
            className="ml-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Cena
          </button>
        </div>

        {/* Right: Counters, Focus Mode, Export */}
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded-md" style={{ color: 'var(--text-muted)' }}>
            {pages.pages.length} {pages.pages.length === 1 ? 'página' : 'páginas'} · {pages.totalScenes}{' '}
            {pages.totalScenes === 1 ? 'cena' : 'cenas'} (~{pages.pages.length} min)
          </span>

          <button
            type="button"
            onClick={() => setFocusMode(!focusMode)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: focusMode ? 'var(--accent-primary)' : 'var(--bg-surface)',
              color: focusMode ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
              borderColor: 'var(--border-subtle)',
            }}
            title="Alternar Modo Foco"
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {focusMode ? 'Sair do Foco' : 'Modo Foco'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.fountain,.txt"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer disabled:opacity-60"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-subtle)',
            }}
            title="Importar roteiro em PDF ou Fountain"
          >
            <Upload className="w-3.5 h-3.5" />
            {importing ? 'Importando...' : 'Importar'}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Exportar
            </button>

            {exportMenuOpen && (
              <div
                className="absolute right-0 mt-1.5 w-48 rounded-xl border p-1.5 z-30"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--paper-shadow)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false)
                    exportScreenplayToPDF(scriptDoc, projectTitle)
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center gap-2 hover:bg-black/5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Exportar PDF (Master Scene)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false)
                    exportScreenplayToFountain(scriptDoc, projectTitle)
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium flex items-center gap-2 hover:bg-black/5 cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  Exportar Fountain (.fountain)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Shortcut Hint Strip */}
      <div
        className="px-4 py-1.5 border-b text-xs flex items-center justify-center gap-5 flex-wrap"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <span>
          <strong>Tab</strong> alterna o elemento ({selectedBlock ? ELEMENT_LABELS[selectedBlock.type] : 'Ação'} →{' '}
          {selectedBlock ? ELEMENT_LABELS[TAB_CYCLE[selectedBlock.type]] : 'Personagem'})
        </span>
        <span>
          <strong>Enter</strong> cria o próximo elemento lógico
        </span>
        <span>Padrão Americano · Courier Prime 12pt</span>
      </div>

      {/* Paginated Paper Canvas */}
      <div className="flex-1 overflow-y-auto py-8 px-4 space-y-8" style={{ backgroundColor: 'var(--bg-canvas)' }}>
        {pages.pages.map((page) => (
          <div
            key={page.pageNumber}
            className="screenplay-sheet mx-auto rounded-sm relative"
            style={{
              width: '100%',
              maxWidth: '816px', // 8.5in at 96dpi
              minHeight: '1056px', // 11in at 96dpi
              padding: '96px 96px 96px 144px', // 1in top/right/bottom, 1.5in left
            }}
          >
            {/* Page number header */}
            <div
              className="absolute top-10 right-24 text-xs select-none"
              style={{ color: '#6b7280', fontFamily: 'var(--font-script)' }}
            >
              {page.pageNumber}.
            </div>

            {page.blocks.map((block) => {
              const isSelected = block.id === selectedId
              return (
                <div
                  key={block.id}
                  style={getBlockContainerStyle(block.type)}
                  className="relative group"
                  onClick={() => setSelectedId(block.id)}
                >
                  {/* Optional Scene Number in left margin */}
                  {settings.showSceneNumbers && block.sceneNumber && (
                    <span
                      className="absolute -left-16 top-0 text-xs font-bold select-none"
                      style={{ color: '#9ca3af', fontFamily: 'var(--font-script)' }}
                    >
                      {block.sceneNumber}
                    </span>
                  )}

                  {/* Active element subtle left indicator */}
                  {isSelected && (
                    <span
                      className="absolute -left-3 top-0.5 bottom-0.5 w-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--accent-signal)' }}
                    />
                  )}

                  <textarea
                    ref={(el) => {
                      inputRefs.current[block.id] = el
                      autoResize(el)
                    }}
                    rows={1}
                    value={block.text}
                    onFocus={() => setSelectedId(block.id)}
                    onChange={(e) => {
                      updateBlock(block.id, { text: e.target.value })
                      autoResize(e.target)
                    }}
                    onKeyDown={(e) => handleKeyDown(e, block)}
                    className={getBlockInputClass(block)}
                  />

                  {/* Delete block micro-action on hover */}
                  {scriptDoc.blocks.length > 1 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteBlock(block.id)
                      }}
                      title="Remover bloco"
                      className="absolute -right-10 top-0 p-1 rounded opacity-0 group-hover:opacity-60 hover:opacity-100 cursor-pointer"
                      style={{ color: '#9ca3af', fontFamily: 'var(--font-ui)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Autocomplete popover */}
                  {isSelected && suggestions.length > 0 && (
                    <div
                      className="absolute left-0 top-full mt-1 z-30 min-w-52 rounded-lg border py-1"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        boxShadow: 'var(--paper-shadow)',
                        fontFamily: 'var(--font-ui)',
                      }}
                    >
                      {suggestions.map((item, idx) => (
                        <button
                          key={item}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault()
                            applySuggestion(item)
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs cursor-pointer"
                          style={{
                            backgroundColor:
                              idx === autocompleteIndex ? 'var(--bg-subtle)' : 'transparent',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
