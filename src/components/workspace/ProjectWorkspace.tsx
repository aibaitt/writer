import { useState } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  FileText,
  Film,
  GitFork,
  LayoutGrid,
  Network,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScrollText,
  Trash2,
  Tv,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { EpisodeStatus, ScreenplayDocument } from '../../types'
import { SyncStatusBadge } from '../common/SyncStatusBadge'
import { ProjectColorPicker } from '../common/ProjectColorPicker'
import { ThemeToggle } from '../common/ThemeToggle'
import { CharacterSheetEditor } from '../editors/CharacterSheetEditor'
import { FamilyTreeEditor } from '../editors/FamilyTreeEditor'
import { MindMapEditor } from '../editors/MindMapEditor'
import { RichTextEditor } from '../editors/RichTextEditor'
import { ScreenplayEditor } from '../editors/ScreenplayEditor'
import { WhiteboardEditor } from '../editors/WhiteboardEditor'

const EPISODE_STATUS_LABELS: Record<EpisodeStatus, string> = {
  rascunho: 'Rascunho',
  em_revisao: 'Em revisão',
  finalizado: 'Finalizado',
}

export function ProjectWorkspace() {
  const {
    activeProject,
    selection,
    setSelection,
    closeProject,
    updateProject,
    focusMode,
    addSeason,
    addEpisode,
    deleteEpisode,
    deleteSeason,
    addTextDocument,
    addWhiteboard,
    addCharacter,
    addFamilyTree,
    addMindMap,
  } = useApp()

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [collapsedSeasons, setCollapsedSeasons] = useState<Record<string, boolean>>({})
  const [colorPickerOpen, setColorPickerOpen] = useState(false)

  if (!activeProject) return null

  const showSidebar = sidebarOpen && !focusMode
  const characterNames = activeProject.characters.map((c) => c.name)

  // Resolve active item
  const activeEpisode =
    activeProject.type === 'tv' && selection?.section === 'screenplay'
      ? activeProject.seasons
          ?.find((s) => s.id === selection.seasonId)
          ?.episodes.find((e) => e.id === selection.itemId)
      : null

  const activeTextDoc =
    selection?.section === 'document'
      ? activeProject.documents.find((d) => d.id === selection.itemId)
      : null

  const activeWhiteboard =
    selection?.section === 'whiteboard'
      ? activeProject.whiteboards.find((w) => w.id === selection.itemId)
      : null

  const activeCharacter =
    selection?.section === 'character'
      ? activeProject.characters.find((c) => c.id === selection.itemId)
      : null

  const activeFamilyTree =
    selection?.section === 'family_tree'
      ? activeProject.familyTrees.find((f) => f.id === selection.itemId)
      : null

  const activeMindMap =
    selection?.section === 'mind_map'
      ? activeProject.mindMaps.find((m) => m.id === selection.itemId)
      : null

  const handleCinemaScriptChange = (updated: ScreenplayDocument) => {
    updateProject(activeProject.id, (p) => ({ ...p, screenplay: updated }))
  }

  const handleEpisodeScriptChange = (seasonId: string, episodeId: string, updated: ScreenplayDocument) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      seasons: (p.seasons || []).map((s) =>
        s.id === seasonId
          ? {
              ...s,
              episodes: s.episodes.map((ep) =>
                ep.id === episodeId
                  ? { ...ep, script: updated, updatedAt: new Date().toISOString() }
                  : ep,
              ),
            }
          : s,
      ),
    }))
  }

  const handleEpisodeMetaChange = (
    seasonId: string,
    episodeId: string,
    patch: { title?: string; status?: EpisodeStatus },
  ) => {
    updateProject(activeProject.id, (p) => ({
      ...p,
      seasons: (p.seasons || []).map((s) =>
        s.id === seasonId
          ? {
              ...s,
              episodes: s.episodes.map((ep) =>
                ep.id === episodeId ? { ...ep, ...patch, updatedAt: new Date().toISOString() } : ep,
              ),
            }
          : s,
      ),
    }))
  }

  const deleteAuxItem = (
    kind: 'document' | 'whiteboard' | 'character' | 'family_tree' | 'mind_map',
    id: string,
  ) => {
    updateProject(activeProject.id, (p) => {
      if (kind === 'document') return { ...p, documents: p.documents.filter((x) => x.id !== id) }
      if (kind === 'whiteboard')
        return { ...p, whiteboards: p.whiteboards.filter((x) => x.id !== id) }
      if (kind === 'character') return { ...p, characters: p.characters.filter((x) => x.id !== id) }
      if (kind === 'family_tree')
        return { ...p, familyTrees: p.familyTrees.filter((x) => x.id !== id) }
      return { ...p, mindMaps: p.mindMaps.filter((x) => x.id !== id) }
    })
    if (selection?.itemId === id) {
      setSelection(null)
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Top Workspace Header (hidden in Focus Mode) */}
      {!focusMode && (
        <header
          className="h-13 px-4 border-b flex items-center justify-between shrink-0 z-20"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={closeProject}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-black/5 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Projetos
            </button>

            <span style={{ color: 'var(--border-strong)' }}>/</span>

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title={sidebarOpen ? 'Recolher menu do projeto' : 'Abrir menu do projeto'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 min-w-0 relative">
              {activeProject.type === 'cinema' ? (
                <Film
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeProject.color || 'var(--text-muted)' }}
                />
              ) : (
                <Tv
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeProject.color || 'var(--text-muted)' }}
                />
              )}
              <span className="text-sm font-semibold truncate">{activeProject.title}</span>
              <span
                className="text-[11px] px-2 py-0.5 rounded-md border hidden sm:inline-block"
                style={{
                  backgroundColor: activeProject.color
                    ? `${activeProject.color}14`
                    : 'var(--bg-subtle)',
                  borderColor: activeProject.color
                    ? `${activeProject.color}38`
                    : 'var(--border-subtle)',
                  color: activeProject.color || 'var(--text-muted)',
                }}
              >
                {activeProject.type === 'cinema' ? 'Cinema' : 'TV'}
              </span>
              <button
                type="button"
                onClick={() => setColorPickerOpen((v) => !v)}
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
                style={{ color: activeProject.color || 'var(--text-muted)' }}
                title="Alterar cor do projeto"
                aria-label="Alterar cor do projeto"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
              {colorPickerOpen && (
                <div
                  className="absolute left-0 top-full mt-2 z-30 w-64 rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--paper-shadow)',
                  }}
                >
                  <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Cor do projeto
                  </p>
                  <ProjectColorPicker
                    value={activeProject.color}
                    onChange={(nextColor) => {
                      updateProject(activeProject.id, (p) => ({ ...p, color: nextColor }))
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activeEpisode && selection?.seasonId && (
              <div className="hidden md:flex items-center gap-2">
                <input
                  type="text"
                  value={activeEpisode.title}
                  onChange={(e) =>
                    handleEpisodeMetaChange(selection.seasonId!, activeEpisode.id, {
                      title: e.target.value,
                    })
                  }
                  className="text-xs px-2 py-1 rounded-lg border bg-transparent w-40"
                  style={{ borderColor: 'var(--border-subtle)' }}
                />
                <select
                  aria-label="Status do episódio"
                  value={activeEpisode.status}
                  onChange={(e) =>
                    handleEpisodeMetaChange(selection.seasonId!, activeEpisode.id, {
                      status: e.target.value as EpisodeStatus,
                    })
                  }
                  className="text-xs px-2 py-1 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {(Object.keys(EPISODE_STATUS_LABELS) as EpisodeStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {EPISODE_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <SyncStatusBadge />
            <ThemeToggle />
          </div>
        </header>
      )}

      {/* Body: Internal Sidebar + Active Editor */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {showSidebar && (
          <aside
            className="w-64 shrink-0 border-r overflow-y-auto p-3 space-y-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {/* 1. Roteiro (Cinema flat vs TV Seasons/Episodes) */}
            <div>
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span
                  className="text-xs font-semibold flex items-center gap-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  {activeProject.type === 'cinema' ? 'Roteiro' : 'Temporadas e Episódios'}
                </span>
                {activeProject.type === 'tv' && (
                  <button
                    type="button"
                    onClick={() => {
                      const created = addSeason(activeProject.id)
                      if (created && created.episodes[0]) {
                        setSelection({
                          section: 'screenplay',
                          seasonId: created.id,
                          itemId: created.episodes[0].id,
                        })
                      }
                    }}
                    title="Nova Temporada"
                    className="p-1 rounded hover:bg-black/5 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {activeProject.type === 'cinema' && activeProject.screenplay ? (
                <button
                  type="button"
                  onClick={() =>
                    setSelection({ section: 'screenplay', itemId: activeProject.screenplay!.id })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-left text-sm font-medium flex items-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor:
                      selection?.section === 'screenplay' ? 'var(--bg-subtle)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ScrollText className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <span className="truncate">Roteiro Principal</span>
                </button>
              ) : (
                <div className="space-y-2">
                  {(activeProject.seasons || []).map((season) => {
                    const isCollapsed = collapsedSeasons[season.id]
                    return (
                      <div key={season.id} className="space-y-0.5">
                        <div className="flex items-center justify-between px-1.5 py-1 rounded-lg hover:bg-black/5 group">
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedSeasons((prev) => ({
                                ...prev,
                                [season.id]: !prev[season.id],
                              }))
                            }
                            className="flex items-center gap-1.5 text-xs font-semibold flex-1 text-left cursor-pointer"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            <span>{season.title}</span>
                          </button>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const ep = addEpisode(activeProject.id, season.id)
                                if (ep) {
                                  setSelection({
                                    section: 'screenplay',
                                    seasonId: season.id,
                                    itemId: ep.id,
                                  })
                                }
                              }}
                              title="Novo Episódio"
                              className="p-1 rounded hover:bg-black/10 cursor-pointer"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            {(activeProject.seasons?.length || 0) > 1 && (
                              <button
                                type="button"
                                onClick={() => deleteSeason(activeProject.id, season.id)}
                                title="Excluir Temporada"
                                className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-black/10 cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {!isCollapsed && (
                          <div className="pl-4 space-y-0.5">
                            {season.episodes.map((ep) => {
                              const active =
                                selection?.section === 'screenplay' && selection.itemId === ep.id
                              return (
                                <div
                                  key={ep.id}
                                  className="flex items-center justify-between rounded-lg group px-2 py-1.5 cursor-pointer"
                                  style={{
                                    backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                                  }}
                                  onClick={() =>
                                    setSelection({
                                      section: 'screenplay',
                                      seasonId: season.id,
                                      itemId: ep.id,
                                    })
                                  }
                                >
                                  <div className="min-w-0 flex items-center gap-1.5">
                                    <span
                                      className="text-[11px] font-semibold shrink-0"
                                      style={{ color: 'var(--text-muted)' }}
                                    >
                                      {ep.code}
                                    </span>
                                    <span className="text-xs truncate">{ep.title}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      deleteEpisode(activeProject.id, season.id, ep.id)
                                    }}
                                    className="p-0.5 rounded opacity-0 group-hover:opacity-100 cursor-pointer"
                                    style={{ color: 'var(--text-muted)' }}
                                    title="Excluir episódio"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* 2. Documentos de Texto */}
            <SidebarSection
              title="Documentos de Texto"
              icon={<FileText className="w-3.5 h-3.5" />}
              items={activeProject.documents.map((d) => ({ id: d.id, label: d.title }))}
              activeId={selection?.section === 'document' ? selection.itemId : null}
              onAdd={() => {
                const created = addTextDocument(activeProject.id)
                setSelection({ section: 'document', itemId: created.id })
              }}
              onSelect={(id) => setSelection({ section: 'document', itemId: id })}
              onDelete={(id) => deleteAuxItem('document', id)}
            />

            {/* 3. Whiteboards */}
            <SidebarSection
              title="Whiteboards"
              icon={<LayoutGrid className="w-3.5 h-3.5" />}
              items={activeProject.whiteboards.map((w) => ({ id: w.id, label: w.title }))}
              activeId={selection?.section === 'whiteboard' ? selection.itemId : null}
              onAdd={() => {
                const created = addWhiteboard(activeProject.id)
                setSelection({ section: 'whiteboard', itemId: created.id })
              }}
              onSelect={(id) => setSelection({ section: 'whiteboard', itemId: id })}
              onDelete={(id) => deleteAuxItem('whiteboard', id)}
            />

            {/* 4. Fichas de Personagens */}
            <SidebarSection
              title="Fichas de Personagens"
              icon={<Users className="w-3.5 h-3.5" />}
              items={activeProject.characters.map((c) => ({ id: c.id, label: c.name }))}
              activeId={selection?.section === 'character' ? selection.itemId : null}
              onAdd={() => {
                const created = addCharacter(activeProject.id)
                setSelection({ section: 'character', itemId: created.id })
              }}
              onSelect={(id) => setSelection({ section: 'character', itemId: id })}
              onDelete={(id) => deleteAuxItem('character', id)}
            />

            {/* 5. Árvores Genealógicas */}
            <SidebarSection
              title="Árvores Genealógicas"
              icon={<GitFork className="w-3.5 h-3.5" />}
              items={activeProject.familyTrees.map((f) => ({ id: f.id, label: f.title }))}
              activeId={selection?.section === 'family_tree' ? selection.itemId : null}
              onAdd={() => {
                const created = addFamilyTree(activeProject.id)
                setSelection({ section: 'family_tree', itemId: created.id })
              }}
              onSelect={(id) => setSelection({ section: 'family_tree', itemId: id })}
              onDelete={(id) => deleteAuxItem('family_tree', id)}
            />

            {/* 6. Mapas Mentais */}
            <SidebarSection
              title="Mapas Mentais"
              icon={<Network className="w-3.5 h-3.5" />}
              items={activeProject.mindMaps.map((m) => ({ id: m.id, label: m.title }))}
              activeId={selection?.section === 'mind_map' ? selection.itemId : null}
              onAdd={() => {
                const created = addMindMap(activeProject.id)
                setSelection({ section: 'mind_map', itemId: created.id })
              }}
              onSelect={(id) => setSelection({ section: 'mind_map', itemId: id })}
              onDelete={(id) => deleteAuxItem('mind_map', id)}
            />
          </aside>
        )}

        {/* Active Tool Area */}
        <section className="flex-1 min-w-0 h-full overflow-hidden">
          {selection?.section === 'screenplay' &&
            activeProject.type === 'cinema' &&
            activeProject.screenplay && (
              <ScreenplayEditor
                document={activeProject.screenplay}
                projectTitle={activeProject.title}
                characterNames={characterNames}
                onChange={handleCinemaScriptChange}
              />
            )}

          {selection?.section === 'screenplay' &&
            activeProject.type === 'tv' &&
            activeEpisode &&
            selection.seasonId && (
              <ScreenplayEditor
                document={activeEpisode.script}
                projectTitle={`${activeProject.title} — ${activeEpisode.code}`}
                episodeBadge={activeEpisode.code}
                characterNames={characterNames}
                onChange={(updated) =>
                  handleEpisodeScriptChange(selection.seasonId!, activeEpisode.id, updated)
                }
              />
            )}

          {activeTextDoc && (
            <RichTextEditor
              document={activeTextDoc}
              onChange={(updated) =>
                updateProject(activeProject.id, (p) => ({
                  ...p,
                  documents: p.documents.map((d) => (d.id === updated.id ? updated : d)),
                }))
              }
            />
          )}

          {activeWhiteboard && (
            <WhiteboardEditor
              board={activeWhiteboard}
              onChange={(updated) =>
                updateProject(activeProject.id, (p) => ({
                  ...p,
                  whiteboards: p.whiteboards.map((w) => (w.id === updated.id ? updated : w)),
                }))
              }
            />
          )}

          {activeCharacter && (
            <CharacterSheetEditor
              character={activeCharacter}
              onChange={(updated) =>
                updateProject(activeProject.id, (p) => ({
                  ...p,
                  characters: p.characters.map((c) => (c.id === updated.id ? updated : c)),
                }))
              }
            />
          )}

          {activeFamilyTree && (
            <FamilyTreeEditor
              tree={activeFamilyTree}
              characters={activeProject.characters}
              onChange={(updated) =>
                updateProject(activeProject.id, (p) => ({
                  ...p,
                  familyTrees: p.familyTrees.map((f) => (f.id === updated.id ? updated : f)),
                }))
              }
              onOpenCharacter={(charId) => setSelection({ section: 'character', itemId: charId })}
            />
          )}

          {activeMindMap && (
            <MindMapEditor
              mindMap={activeMindMap}
              onChange={(updated) =>
                updateProject(activeProject.id, (p) => ({
                  ...p,
                  mindMaps: p.mindMaps.map((m) => (m.id === updated.id ? updated : m)),
                }))
              }
            />
          )}

          {!selection && (
            <div className="h-full flex items-center justify-center p-8 text-center">
              <div>
                <p className="text-sm font-medium">Selecione ou crie um item na barra lateral</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Roteiro, Documentos, Whiteboards, Personagens, Árvores Genealógicas ou Mapas Mentais.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function SidebarSection({
  title,
  icon,
  items,
  activeId,
  onAdd,
  onSelect,
  onDelete,
}: {
  title: string
  icon: React.ReactNode
  items: { id: string; label: string }[]
  activeId: string | null
  onAdd: () => void
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <div>
      <div className="px-2 mb-1 flex items-center justify-between">
        <span
          className="text-xs font-semibold flex items-center gap-1.5"
          style={{ color: 'var(--text-muted)' }}
        >
          {icon}
          <span>{title}</span>
        </span>
        <button
          type="button"
          onClick={onAdd}
          title={`Criar em ${title}`}
          className="p-1 rounded hover:bg-black/5 cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {items.length === 0 ? (
        <p className="px-2 py-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Nenhum item ainda
        </p>
      ) : (
        <div className="space-y-0.5">
          {items.map((item) => {
            const active = item.id === activeId
            return (
              <div
                key={item.id}
                onClick={() => onSelect(item.id)}
                className="group flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                  color: 'var(--text-primary)',
                }}
              >
                <span className="text-xs font-medium truncate">{item.label}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(item.id)
                  }}
                  title="Excluir item"
                  className="p-0.5 rounded opacity-0 group-hover:opacity-100 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
