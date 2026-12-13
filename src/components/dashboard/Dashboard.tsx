import { useMemo, useRef, useState } from 'react'
import {
  Clapperboard,
  Clock,
  Cloud,
  Film,
  HardDrive,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Tv,
  Upload,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { importScreenplayFile } from '../../utils/screenplayImport'
import { SyncStatusBadge } from '../common/SyncStatusBadge'
import { ProjectColorPicker } from '../common/ProjectColorPicker'
import { ThemeToggle } from '../common/ThemeToggle'
import { NewProjectModal } from './NewProjectModal'
import { SettingsModal } from './SettingsModal'

type FilterTab = 'all' | 'cinema' | 'tv' | 'favorites'

export function Dashboard() {
  const {
    user,
    projects,
    driveTokenActive,
    reconnectGoogleDrive,
    openProject,
    toggleFavorite,
    deleteProject,
    updateProject,
    createProject,
  } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [filter, setFilter] = useState<FilterTab>('all')
  const [search, setSearch] = useState('')
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [colorMenuProjectId, setColorMenuProjectId] = useState<string | null>(null)
  const [importingFile, setImportingFile] = useState(false)
  const importInputRef = useRef<HTMLInputElement | null>(null)

  const handleDashboardImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImportingFile(true)
    try {
      const parsed = await importScreenplayFile(file)
      const created = createProject({
        title: parsed.title,
        synopsis: '',
        type: 'cinema',
        initialBlocks: parsed.blocks,
        author: parsed.author,
      })
      openProject(created.id)
    } catch (err) {
      window.alert(
        err instanceof Error
          ? `Não foi possível importar o roteiro: ${err.message}`
          : 'Não foi possível importar o roteiro.',
      )
    } finally {
      setImportingFile(false)
    }
  }

  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5),
    [projects],
  )

  const favoriteProjects = useMemo(() => projects.filter((p) => p.isFavorite), [projects])

  const filteredProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .filter((p) => {
        if (filter === 'cinema' && p.type !== 'cinema') return false
        if (filter === 'tv' && p.type !== 'tv') return false
        if (filter === 'favorites' && !p.isFavorite) return false
        if (search.trim()) {
          const q = search.toLowerCase()
          return (
            p.title.toLowerCase().includes(q) || p.synopsis.toLowerCase().includes(q)
          )
        }
        return true
      })
  }, [projects, filter, search])

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso))
    } catch {
      return ''
    }
  }

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Collapsible Sidebar */}
      <aside
        className={`shrink-0 border-r flex flex-col ${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden border-r-0'}`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="w-64 flex flex-col h-screen sticky top-0">
          {/* Brand & Collapse */}
          <div
            className="h-14 px-4 flex items-center justify-between border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                <Clapperboard className="w-4 h-4" />
              </div>
              <span className="font-semibold text-sm tracking-tight">Folio</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              title="Recolher barra lateral"
              aria-label="Recolher barra lateral"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* User Profile & Drive Status */}
          <div className="p-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2.5">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border"
                  style={{ borderColor: 'var(--border-subtle)' }}
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {(user?.name || 'R').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {user?.email}
                </p>
              </div>
            </div>

            {user?.driveConnected && driveTokenActive ? (
              <div
                className="mt-3 px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success)',
                }}
              >
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Google Drive conectado</span>
              </div>
            ) : user?.provider === 'google' ? (
              <button
                type="button"
                onClick={() => void reconnectGoogleDrive()}
                className="mt-3 w-full px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--status-warning-bg)',
                  color: 'var(--status-warning)',
                }}
              >
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Reconectar Google Drive</span>
              </button>
            ) : (
              <div
                className="mt-3 px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <HardDrive className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Armazenamento local</span>
              </div>
            )}
          </div>

          {/* Navigation Lists */}
          <div className="flex-1 overflow-y-auto p-3 space-y-5">
            {/* Recent Projects */}
            <div>
              <div className="px-2 mb-1.5 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <Clock className="w-3.5 h-3.5" />
                <span>Projetos recentes</span>
              </div>
              <div className="space-y-0.5">
                {recentProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => openProject(proj.id)}
                    className="w-full px-2 py-1.5 rounded-lg text-left text-sm flex items-center gap-2 transition-colors hover:bg-black/5 cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {proj.type === 'cinema' ? (
                      <Film
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: proj.color || 'var(--text-muted)' }}
                      />
                    ) : (
                      <Tv
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: proj.color || 'var(--text-muted)' }}
                      />
                    )}
                    <span className="truncate">{proj.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Favorite Projects */}
            <div>
              <div className="px-2 mb-1.5 flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <Star className="w-3.5 h-3.5" />
                <span>Favoritos</span>
              </div>
              {favoriteProjects.length === 0 ? (
                <p className="px-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Nenhum projeto favoritado.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {favoriteProjects.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => openProject(proj.id)}
                      className="w-full px-2 py-1.5 rounded-lg text-left text-sm flex items-center gap-2 transition-colors hover:bg-black/5 cursor-pointer"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Star className="w-3.5 h-3.5 shrink-0 fill-amber-400 text-amber-400" />
                      <span className="truncate">{proj.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Settings Footer */}
          <div className="p-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full px-2.5 py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-black/5 cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Settings className="w-4 h-4" />
              <span>Configurações</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header
          className="h-14 px-6 border-b flex items-center justify-between sticky top-0 z-10"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                title="Abrir barra lateral"
                aria-label="Abrir barra lateral"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-base font-semibold">Meus Projetos</h1>
          </div>

          <div className="flex items-center gap-3">
            <SyncStatusBadge />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              <Plus className="w-4 h-4" />
              Novo Projeto
            </button>
          </div>
        </header>

        <div className="max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
          {/* Highlight New Project Card */}
          <section
            className="rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div>
              <h2 className="text-lg font-semibold">Comece uma nova história</h2>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                Crie um longa-metragem de Cinema ou organize Temporadas e Episódios para uma série de TV.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={importInputRef}
                type="file"
                accept=".pdf,.fountain,.txt"
                onChange={(e) => void handleDashboardImport(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={importingFile}
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="w-4 h-4" />
                {importingFile ? 'Importando...' : 'Importar PDF / Fountain'}
              </button>
              <button
                type="button"
                onClick={() => setNewProjectOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-fg)',
                }}
              >
                <Plus className="w-4 h-4" />
                Criar Novo Projeto
              </button>
            </div>
          </section>

          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              className="inline-flex items-center p-1 rounded-lg border self-start"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'cinema', label: 'Cinema' },
                  { id: 'tv', label: 'TV' },
                  { id: 'favorites', label: 'Favoritos' },
                ] as { id: FilterTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: filter === tab.id ? 'var(--accent-primary)' : 'transparent',
                    color: filter === tab.id ? 'var(--accent-primary-fg)' : 'var(--text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar projetos..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* Projects Grid */}
          {filteredProjects.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-12 text-center"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <p className="text-sm font-medium">Nenhum projeto encontrado</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Ajuste os filtros ou crie um novo roteiro de Cinema ou TV.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((project) => {
                const episodeCount =
                  project.type === 'tv'
                    ? (project.seasons || []).reduce((acc, s) => acc + s.episodes.length, 0)
                    : 1

                return (
                  <article
                    key={project.id}
                    onClick={() => openProject(project.id)}
                    className="group relative rounded-xl border flex flex-col justify-between cursor-pointer transition-shadow hover:shadow-md"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {project.color && (
                      <div
                        className="h-1.5 w-full rounded-t-[11px]"
                        style={{ backgroundColor: project.color }}
                      />
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border"
                          style={{
                            backgroundColor: project.color ? `${project.color}14` : 'var(--bg-subtle)',
                            borderColor: project.color ? `${project.color}38` : 'var(--border-subtle)',
                            color: project.color || 'var(--text-secondary)',
                          }}
                        >
                          {project.type === 'cinema' ? (
                            <>
                              <Film className="w-3 h-3" /> Cinema
                            </>
                          ) : (
                            <>
                              <Tv className="w-3 h-3" /> TV
                            </>
                          )}
                        </span>

                        <div className="flex items-center gap-1 relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setColorMenuProjectId((prev) => (prev === project.id ? null : project.id))
                            }}
                            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                            style={{ color: project.color || 'var(--text-muted)' }}
                            title="Cor do projeto"
                            aria-label="Escolher cor do projeto"
                          >
                            <Palette className="w-4 h-4" />
                          </button>

                          {colorMenuProjectId === project.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-full mt-1.5 z-30 w-64 rounded-xl border p-3"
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
                                value={project.color}
                                onChange={(nextColor) => {
                                  updateProject(project.id, (p) => ({ ...p, color: nextColor }))
                                }}
                              />
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleFavorite(project.id)
                            }}
                            className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                            aria-label={project.isFavorite ? 'Remover dos favoritos' : 'Favoritar projeto'}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                project.isFavorite ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                              style={!project.isFavorite ? { color: 'var(--text-muted)' } : undefined}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (window.confirm(`Excluir o projeto "${project.title}"?`)) {
                                deleteProject(project.id)
                              }
                            }}
                            className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-black/5 cursor-pointer"
                            style={{ color: 'var(--text-muted)' }}
                            aria-label="Excluir projeto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-base font-semibold line-clamp-1">{project.title}</h3>
                      <p
                        className="text-xs mt-1.5 line-clamp-2 leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {project.synopsis || 'Sem sinopse cadastrada.'}
                      </p>
                    </div>

                    <div
                      className="mt-5 pt-3 border-t flex items-center justify-between text-xs"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                    >
                      <span>
                        {project.type === 'tv'
                          ? `${project.seasons?.length || 0} temp. / ${episodeCount} ep.`
                          : `${project.characters.length} personagens`}
                      </span>
                      <span>Editado em {formatDate(project.updatedAt)}</span>
                    </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </main>

      <NewProjectModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
