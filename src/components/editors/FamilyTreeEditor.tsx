import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import { Link2, Plus, Trash2, User } from 'lucide-react'
import { createId } from '../../services/storage'
import type { CharacterProfile, FamilyNodeData, FamilyTreeDocument } from '../../types'

interface FamilyTreeEditorProps {
  tree: FamilyTreeDocument
  characters: CharacterProfile[]
  onChange: (updated: FamilyTreeDocument) => void
  onOpenCharacter?: (characterId: string) => void
}

function PersonNode({ data, selected }: NodeProps<Node<FamilyNodeData>>) {
  return (
    <div
      className="rounded-xl border px-4 py-3 min-w-44 transition-shadow"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: selected ? 'var(--accent-signal)' : 'var(--border-subtle)',
        boxShadow: selected
          ? '0 0 0 2px rgba(37, 99, 235, 0.2)'
          : '0 2px 8px rgba(17, 24, 39, 0.06)',
        color: 'var(--text-primary)',
      }}
    >
      <Handle type="target" position={Position.Top} className="!w-2.5 !h-2.5 !bg-gray-400" />
      <div className="flex items-center gap-2.5">
        {data.avatarUrl ? (
          <img
            src={data.avatarUrl}
            alt={data.label}
            className="w-9 h-9 rounded-full object-cover border shrink-0"
            style={{ borderColor: 'var(--border-subtle)' }}
          />
        ) : (
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
          >
            <User className="w-4 h-4" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{data.label}</p>
          {data.role && (
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {data.role}
            </p>
          )}
        </div>
      </div>
      {data.relationTag && (
        <span
          className="mt-2 inline-block px-2 py-0.5 rounded-md text-[11px] font-medium"
          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
        >
          {data.relationTag}
        </span>
      )}
      <Handle type="source" position={Position.Bottom} className="!w-2.5 !h-2.5 !bg-gray-400" />
    </div>
  )
}

const nodeTypes = { personNode: PersonNode }

const RELATION_PRESETS = ['Pai / Mãe', 'Irmão / Irmã', 'Cônjuge', 'Mentor', 'Aliado', 'Rival']

export function FamilyTreeEditor({
  tree,
  characters,
  onChange,
  onOpenCharacter,
}: FamilyTreeEditorProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<FamilyNodeData>>(
    tree.nodes as Node<FamilyNodeData>[],
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(tree.edges as Edge[])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [relationLabel, setRelationLabel] = useState<string>('Pai / Mãe')

  useEffect(() => {
    setNodes(tree.nodes as Node<FamilyNodeData>[])
    setEdges(tree.edges as Edge[])
    setSelectedNodeId(null)
  }, [tree.id, setNodes, setEdges])

  const persist = useCallback(
    (nextNodes: Node<FamilyNodeData>[], nextEdges: Edge[], nextTitle?: string) => {
      onChange({
        ...tree,
        title: nextTitle ?? tree.title,
        nodes: nextNodes.map((n) => ({
          id: n.id,
          type: n.type || 'personNode',
          position: n.position,
          data: n.data,
        })),
        edges: nextEdges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: typeof e.label === 'string' ? e.label : undefined,
        })),
        updatedAt: new Date().toISOString(),
      })
    },
    [tree, onChange],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      const nextEdges = addEdge(
        { ...connection, id: createId('fe'), label: relationLabel },
        edges,
      )
      setEdges(nextEdges)
      persist(nodes, nextEdges)
    },
    [edges, nodes, relationLabel, setEdges, persist],
  )

  const addCustomPerson = () => {
    const newNode: Node<FamilyNodeData> = {
      id: createId('fn'),
      type: 'personNode',
      position: { x: 180 + Math.random() * 240, y: 120 + Math.random() * 180 },
      data: { label: 'Novo Membro', role: 'Vínculo familiar', relationTag: 'Familiar' },
    }
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    setSelectedNodeId(newNode.id)
    persist(nextNodes, edges)
  }

  const addFromCharacter = (charId: string) => {
    const char = characters.find((c) => c.id === charId)
    if (!char) return
    const newNode: Node<FamilyNodeData> = {
      id: createId('fn'),
      type: 'personNode',
      position: { x: 200 + Math.random() * 220, y: 140 + Math.random() * 160 },
      data: {
        label: char.name,
        role: char.role,
        avatarUrl: char.avatarUrl,
        characterId: char.id,
        relationTag: 'Ficha vinculada',
      },
    }
    const nextNodes = [...nodes, newNode]
    setNodes(nextNodes)
    setSelectedNodeId(newNode.id)
    persist(nextNodes, edges)
  }

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId],
  )

  const updateSelectedNodeData = (patch: Partial<FamilyNodeData>) => {
    if (!selectedNodeId) return
    const nextNodes = nodes.map((n) =>
      n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n,
    )
    setNodes(nextNodes)
    persist(nextNodes, edges)
  }

  const deleteSelectedNode = () => {
    if (!selectedNodeId) return
    const nextNodes = nodes.filter((n) => n.id !== selectedNodeId)
    const nextEdges = edges.filter(
      (e) => e.source !== selectedNodeId && e.target !== selectedNodeId,
    )
    setNodes(nextNodes)
    setEdges(nextEdges)
    setSelectedNodeId(null)
    persist(nextNodes, nextEdges)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 z-10"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={tree.title}
            onChange={(e) => persist(nodes, edges, e.target.value)}
            className="text-sm font-semibold bg-transparent outline-none px-2 py-1 rounded-lg border border-transparent focus:border-gray-300 w-52"
          />

          <button
            type="button"
            onClick={addCustomPerson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar pessoa
          </button>

          {characters.length > 0 && (
            <select
              aria-label="Importar de Fichas de Personagens"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  addFromCharacter(e.target.value)
                  e.target.value = ''
                }
              }}
              className="px-2.5 py-1.5 rounded-lg border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="">+ Importar de Ficha de Personagem</option>
              {characters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role || 'Personagem'})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span style={{ color: 'var(--text-muted)' }}>Rótulo da conexão:</span>
          <select
            value={relationLabel}
            onChange={(e) => setRelationLabel(e.target.value)}
            className="px-2 py-1 rounded-lg border text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {RELATION_PRESETS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Canvas + Inspector */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 h-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeDragStop={() => persist(nodes, edges)}
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>
        </div>

        {selectedNode && (
          <aside
            className="w-64 border-l p-4 space-y-3 overflow-y-auto shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold">Editar Nó</h3>
              <button
                type="button"
                onClick={deleteSelectedNode}
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
                style={{ color: 'var(--status-danger)' }}
                title="Remover nó"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                Nome
              </label>
              <input
                type="text"
                value={selectedNode.data.label}
                onChange={(e) => updateSelectedNodeData({ label: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                Papel / Descrição
              </label>
              <input
                type="text"
                value={selectedNode.data.role || ''}
                onChange={(e) => updateSelectedNodeData({ role: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                Etiqueta de parentesco
              </label>
              <input
                type="text"
                value={selectedNode.data.relationTag || ''}
                onChange={(e) => updateSelectedNodeData({ relationTag: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {selectedNode.data.characterId && onOpenCharacter && (
              <button
                type="button"
                onClick={() => onOpenCharacter(selectedNode.data.characterId!)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-signal)' }}
              >
                <Link2 className="w-3.5 h-3.5" />
                Abrir Ficha do Personagem
              </button>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
