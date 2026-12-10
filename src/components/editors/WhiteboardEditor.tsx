import React, { useRef, useState } from 'react'
import {
  Circle,
  GitCommitHorizontal,
  Hand,
  MousePointer2,
  RotateCcw,
  Square,
  StickyNote,
  Trash2,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { createId } from '../../services/storage'
import type { WhiteboardDocument, WhiteboardItem, WhiteboardItemKind } from '../../types'

interface WhiteboardEditorProps {
  board: WhiteboardDocument
  onChange: (updated: WhiteboardDocument) => void
}

type ToolMode = 'select' | 'pan' | 'connect'

const STICKY_COLORS = ['#FEF3C7', '#DBEAFE', '#DCFCE7', '#FCE7F3', '#F3F4F6']

export function WhiteboardEditor({ board, onChange }: WhiteboardEditorProps) {
  const [tool, setTool] = useState<ToolMode>('select')
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null)

  const dragRef = useRef<{
    type: 'pan' | 'item'
    startX: number
    startY: number
    origX: number
    origY: number
    itemId?: string
  } | null>(null)

  const commit = (patch: Partial<WhiteboardDocument>) => {
    onChange({
      ...board,
      ...patch,
      updatedAt: new Date().toISOString(),
    })
  }

  const addItem = (kind: WhiteboardItemKind) => {
    const centerX = Math.round((-pan.x + 260) / zoom + Math.random() * 60)
    const centerY = Math.round((-pan.y + 140) / zoom + Math.random() * 60)
    const item: WhiteboardItem = {
      id: createId('wbi'),
      kind,
      x: centerX,
      y: centerY,
      width: kind === 'text' ? 200 : kind === 'ellipse' ? 180 : 220,
      height: kind === 'text' ? 60 : kind === 'ellipse' ? 110 : 140,
      text:
        kind === 'sticky'
          ? 'Nova nota...'
          : kind === 'text'
            ? 'Texto livre'
            : kind === 'ellipse'
              ? 'Arco / Tema'
              : 'Cena / Bloco',
      color: kind === 'sticky' ? '#FEF3C7' : '#FFFFFF',
    }
    commit({ items: [...board.items, item] })
    setSelectedId(item.id)
    setTool('select')
  }

  const updateItem = (id: string, patch: Partial<WhiteboardItem>) => {
    commit({
      items: board.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    })
  }

  const deleteSelected = () => {
    if (!selectedId) return
    commit({
      items: board.items.filter((it) => it.id !== selectedId),
      connectors: board.connectors.filter(
        (c) => c.fromId !== selectedId && c.toId !== selectedId,
      ),
    })
    setSelectedId(null)
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tool === 'pan' || e.button === 1) {
      dragRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      }
      return
    }
    setSelectedId(null)
    setConnectSourceId(null)
  }

  const handleItemPointerDown = (e: React.PointerEvent, item: WhiteboardItem) => {
    e.stopPropagation()

    if (tool === 'connect') {
      if (!connectSourceId) {
        setConnectSourceId(item.id)
      } else if (connectSourceId !== item.id) {
        commit({
          connectors: [
            ...board.connectors,
            { id: createId('wbc'), fromId: connectSourceId, toId: item.id },
          ],
        })
        setConnectSourceId(null)
        setTool('select')
      }
      return
    }

    if (tool === 'pan') {
      dragRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      }
      return
    }

    setSelectedId(item.id)
    dragRef.current = {
      type: 'item',
      itemId: item.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    if (drag.type === 'pan') {
      setPan({
        x: drag.origX + (e.clientX - drag.startX),
        y: drag.origY + (e.clientY - drag.startY),
      })
    } else if (drag.type === 'item' && drag.itemId) {
      const dx = (e.clientX - drag.startX) / zoom
      const dy = (e.clientY - drag.startY) / zoom
      updateItem(drag.itemId, {
        x: Math.round(drag.origX + dx),
        y: Math.round(drag.origY + dy),
      })
    }
  }

  const handlePointerUp = () => {
    dragRef.current = null
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      const delta = e.deltaY < 0 ? 0.1 : -0.1
      setZoom((z) => Math.min(2, Math.max(0.4, Number((z + delta).toFixed(2)))))
    } else {
      setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }))
    }
  }

  const selectedItem = board.items.find((i) => i.id === selectedId) || null

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 z-20"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={board.title}
            onChange={(e) => commit({ title: e.target.value })}
            className="text-sm font-semibold bg-transparent outline-none px-2 py-1 rounded-lg border border-transparent focus:border-gray-300 w-44"
          />

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            onClick={() => setTool('select')}
            className="p-1.5 rounded-lg cursor-pointer"
            title="Selecionar e mover"
            style={{
              backgroundColor: tool === 'select' ? 'var(--accent-primary)' : 'transparent',
              color: tool === 'select' ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
            }}
          >
            <MousePointer2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setTool('pan')}
            className="p-1.5 rounded-lg cursor-pointer"
            title="Mover quadro (Pan)"
            style={{
              backgroundColor: tool === 'pan' ? 'var(--accent-primary)' : 'transparent',
              color: tool === 'pan' ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
            }}
          >
            <Hand className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setTool(tool === 'connect' ? 'select' : 'connect')
              setConnectSourceId(null)
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            title="Conectar dois elementos"
            style={{
              backgroundColor: tool === 'connect' ? 'var(--accent-primary)' : 'transparent',
              color: tool === 'connect' ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
            }}
          >
            <GitCommitHorizontal className="w-4 h-4" />
            Conectar
          </button>

          <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />

          <button
            type="button"
            onClick={() => addItem('sticky')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <StickyNote className="w-3.5 h-3.5" />
            Post-it
          </button>
          <button
            type="button"
            onClick={() => addItem('rect')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <Square className="w-3.5 h-3.5" />
            Retângulo
          </button>
          <button
            type="button"
            onClick={() => addItem('ellipse')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <Circle className="w-3.5 h-3.5" />
            Elipse
          </button>
          <button
            type="button"
            onClick={() => addItem('text')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <Type className="w-3.5 h-3.5" />
            Texto
          </button>

          {selectedItem && (
            <>
              <div className="h-5 w-px mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
              <div className="flex items-center gap-1">
                {STICKY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => updateItem(selectedItem.id, { color })}
                    className="w-5 h-5 rounded-full border cursor-pointer"
                    style={{
                      backgroundColor: color,
                      borderColor:
                        selectedItem.color === color ? '#111827' : 'var(--border-strong)',
                    }}
                    aria-label={`Cor ${color}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={deleteSelected}
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--status-danger)' }}
                title="Excluir selecionado"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
            aria-label="Diminuir zoom"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs w-11 text-center font-medium">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)' }}
            aria-label="Aumentar zoom"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPan({ x: 0, y: 0 })
              setZoom(1)
            }}
            className="p-1.5 rounded-lg border cursor-pointer ml-1"
            style={{ borderColor: 'var(--border-subtle)' }}
            title="Centralizar quadro"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Connect hint */}
      {tool === 'connect' && (
        <div
          className="px-4 py-1.5 text-xs text-center border-b"
          style={{
            backgroundColor: 'var(--accent-signal-soft)',
            color: 'var(--accent-signal)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {connectSourceId
            ? 'Clique no elemento de destino para criar o conector.'
            : 'Clique no primeiro elemento para iniciar a conexão.'}
        </div>
      )}

      {/* Infinite Canvas */}
      <div
        className={`flex-1 relative overflow-hidden select-none ${
          tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
        style={{
          backgroundColor: 'var(--bg-canvas)',
          backgroundImage: 'radial-gradient(var(--border-strong) 1px, transparent 1px)',
          backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: '100%',
            height: '100%',
            position: 'relative',
          }}
        >
          {/* Connectors SVG layer */}
          <svg
            className="absolute inset-0 overflow-visible pointer-events-none"
            width="1"
            height="1"
          >
            <defs>
              <marker
                id="wb-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#6b7280" />
              </marker>
            </defs>
            {board.connectors.map((conn) => {
              const from = board.items.find((i) => i.id === conn.fromId)
              const to = board.items.find((i) => i.id === conn.toId)
              if (!from || !to) return null
              const x1 = from.x + from.width / 2
              const y1 = from.y + from.height / 2
              const x2 = to.x + to.width / 2
              const y2 = to.y + to.height / 2
              return (
                <g key={conn.id}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#6b7280"
                    strokeWidth="2"
                    markerEnd="url(#wb-arrow)"
                  />
                  {conn.label && (
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 8}
                      textAnchor="middle"
                      fill="#4b5563"
                      fontSize="11"
                      fontFamily="Inter, sans-serif"
                    >
                      {conn.label}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>

          {/* Items */}
          {board.items.map((item) => {
            const isSelected = item.id === selectedId || item.id === connectSourceId
            const isEllipse = item.kind === 'ellipse'
            const isText = item.kind === 'text'

            return (
              <div
                key={item.id}
                onPointerDown={(e) => handleItemPointerDown(e, item)}
                style={{
                  position: 'absolute',
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  minHeight: item.height,
                  backgroundColor: isText ? 'transparent' : item.color,
                  borderRadius: isEllipse ? '9999px' : '12px',
                  border: isSelected
                    ? '2px solid var(--accent-signal)'
                    : isText
                      ? '1px dashed transparent'
                      : '1px solid #d1d5db',
                  boxShadow:
                    item.kind === 'sticky'
                      ? '0 4px 12px rgba(17, 24, 39, 0.08)'
                      : isText
                        ? 'none'
                        : '0 1px 3px rgba(17, 24, 39, 0.05)',
                  color: '#111827',
                }}
                className="p-3.5 flex items-center justify-center cursor-move"
              >
                <textarea
                  value={item.text}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => updateItem(item.id, { text: e.target.value })}
                  className={`w-full h-full bg-transparent outline-none resize-none text-sm leading-snug ${
                    isEllipse ? 'text-center' : 'text-left'
                  }`}
                  style={{ color: isText ? 'var(--text-primary)' : '#111827' }}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
