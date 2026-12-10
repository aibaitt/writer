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
import { GitBranch, Trash2 } from 'lucide-react'
import { createId } from '../../services/storage'
import type { MindMapDocument, MindMapNodeData } from '../../types'

interface MindMapEditorProps {
  mindMap: MindMapDocument
  onChange: (updated: MindMapDocument) => void
}

function MindNode({ data, selected }: NodeProps<Node<MindMapNodeData>>) {
  const isRoot = data.level === 0
  return (
    <div
      className="rounded-xl border px-4 py-2.5 min-w-36 max-w-60 text-center"
      style={{
        backgroundColor: isRoot ? 'var(--accent-primary)' : 'var(--bg-surface)',
        color: isRoot ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
        borderColor: selected ? 'var(--accent-signal)' : 'var(--border-subtle)',
        boxShadow: selected
          ? '0 0 0 2px rgba(37, 99, 235, 0.25)'
          : '0 2px 6px rgba(17, 24, 39, 0.06)',
      }}
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-gray-400" />
      <p className={`text-sm ${isRoot ? 'font-semibold' : 'font-medium'}`}>{data.label}</p>
      {data.notes && (
        <p className="text-[11px] mt-1 opacity-75 line-clamp-2">{data.notes}</p>
      )}
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-gray-400" />
    </div>
  )
}

const nodeTypes = { mindNode: MindNode }

export function MindMapEditor({ mindMap, onChange }: MindMapEditorProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<MindMapNodeData>>(
    mindMap.nodes as Node<MindMapNodeData>[],
  )
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(mindMap.edges as Edge[])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    mindMap.nodes[0]?.id || null,
  )

  useEffect(() => {
    setNodes(mindMap.nodes as Node<MindMapNodeData>[])
    setEdges(mindMap.edges as Edge[])
    setSelectedNodeId(mindMap.nodes[0]?.id || null)
  }, [mindMap.id, setNodes, setEdges])

  const persist = useCallback(
    (nextNodes: Node<MindMapNodeData>[], nextEdges: Edge[], nextTitle?: string) => {
      onChange({
        ...mindMap,
        title: nextTitle ?? mindMap.title,
        nodes: nextNodes.map((n) => ({
          id: n.id,
          type: n.type || 'mindNode',
          position: n.position,
          data: n.data,
        })),
        edges: nextEdges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
        })),
        updatedAt: new Date().toISOString(),
      })
    },
    [mindMap, onChange],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      const nextEdges = addEdge({ ...connection, id: createId('mme') }, edges)
      setEdges(nextEdges)
      persist(nodes, nextEdges)
    },
    [edges, nodes, setEdges, persist],
  )

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId],
  )

  const addBranch = () => {
    const parent = selectedNode || nodes[0]
    if (!parent) return
    const siblingCount = edges.filter((e) => e.source === parent.id).length
    const side = parent.data.level === 0 && siblingCount % 2 === 1 ? -1 : 1
    const newNode: Node<MindMapNodeData> = {
      id: createId('mn'),
      type: 'mindNode',
      position: {
        x: parent.position.x + side * 240,
        y: parent.position.y + (siblingCount - 1) * 90,
      },
      data: {
        label: 'Nova ramificação',
        level: parent.data.level + 1,
      },
    }
    const newEdge: Edge = {
      id: createId('mme'),
      source: parent.id,
      target: newNode.id,
    }
    const nextNodes = [...nodes, newNode]
    const nextEdges = [...edges, newEdge]
    setNodes(nextNodes)
    setEdges(nextEdges)
    setSelectedNodeId(newNode.id)
    persist(nextNodes, nextEdges)
  }

  const updateSelected = (patch: Partial<MindMapNodeData>) => {
    if (!selectedNodeId) return
    const nextNodes = nodes.map((n) =>
      n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n,
    )
    setNodes(nextNodes)
    persist(nextNodes, edges)
  }

  const deleteSelected = () => {
    if (!selectedNodeId || selectedNode?.data.level === 0) return
    const nextNodes = nodes.filter((n) => n.id !== selectedNodeId)
    const nextEdges = edges.filter(
      (e) => e.source !== selectedNodeId && e.target !== selectedNodeId,
    )
    setNodes(nextNodes)
    setEdges(nextEdges)
    setSelectedNodeId(nodes[0]?.id || null)
    persist(nextNodes, nextEdges)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div
        className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 z-10"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={mindMap.title}
            onChange={(e) => persist(nodes, edges, e.target.value)}
            className="text-sm font-semibold bg-transparent outline-none px-2 py-1 rounded-lg border border-transparent focus:border-gray-300 w-52"
          />

          <button
            type="button"
            onClick={addBranch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-fg)',
            }}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Ramificar ideia
          </button>
        </div>

        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Selecione qualquer nó e clique em "Ramificar ideia" para expandir subtramas
        </span>
      </div>

      {/* Canvas + Inspector */}
      <div className="flex-1 flex min-h-0">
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
            fitView
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            <Controls />
            <MiniMap zoomable pannable />
          </ReactFlow>
        </div>

        {selectedNode && (
          <aside
            className="w-64 border-l p-4 space-y-3 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold">
                {selectedNode.data.level === 0 ? 'Nó Central' : 'Ramo Selecionado'}
              </h3>
              {selectedNode.data.level > 0 && (
                <button
                  type="button"
                  onClick={deleteSelected}
                  className="p-1 rounded hover:bg-black/5 cursor-pointer"
                  style={{ color: 'var(--status-danger)' }}
                  title="Excluir nó"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                Título do nó
              </label>
              <input
                type="text"
                value={selectedNode.data.label}
                onChange={(e) => updateSelected({ label: e.target.value })}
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
                Anotações rápidas
              </label>
              <textarea
                rows={4}
                value={selectedNode.data.notes || ''}
                onChange={(e) => updateSelected({ notes: e.target.value })}
                placeholder="Detalhes da subtrama ou tema..."
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs resize-none"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
