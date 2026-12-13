import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  clearDriveSession,
  deleteProjectFromDrive,
  getConfiguredGoogleClientId,
  hasActiveDriveToken,
  loadProjectsFromDrive,
  saveProjectToDrive,
  signInWithGoogleOAuth,
} from '../services/googleDrive'
import {
  createId,
  formatEpisodeCode,
  loadStoredProjects,
  loadStoredSettings,
  loadStoredUser,
  saveStoredProjects,
  saveStoredSettings,
  saveStoredUser,
} from '../services/storage'
import type {
  ActiveWorkspaceSelection,
  AppSettings,
  CharacterProfile,
  Episode,
  FamilyTreeDocument,
  MindMapDocument,
  Project,
  ProjectType,
  Season,
  SyncStatus,
  TextDocument,
  UserProfile,
  WhiteboardDocument,
} from '../types'

interface AppContextValue {
  user: UserProfile | null
  projects: Project[]
  activeProjectId: string | null
  activeProject: Project | null
  selection: ActiveWorkspaceSelection | null
  syncStatus: SyncStatus
  syncMessage: string
  driveTokenActive: boolean
  settings: AppSettings
  focusMode: boolean
  setFocusMode: (val: boolean) => void
  loginWithEmail: (email: string, name?: string) => void
  loginWithGoogle: (overrideClientId?: string) => Promise<{ ok: boolean; error?: string }>
  reconnectGoogleDrive: () => Promise<{ ok: boolean; error?: string }>
  disconnectGoogleDrive: () => void
  logout: () => void
  updateSettings: (partial: Partial<AppSettings>) => void
  syncAllToDrive: () => Promise<void>
  openProject: (projectId: string) => void
  closeProject: () => void
  setSelection: (sel: ActiveWorkspaceSelection | null) => void
  createProject: (input: {
    title: string
    synopsis: string
    type: ProjectType
    color?: string
    initialBlocks?: import('../types').ScreenplayBlock[]
    author?: string
  }) => Project
  updateProject: (projectId: string, updater: (prev: Project) => Project) => void
  deleteProject: (projectId: string) => void
  toggleFavorite: (projectId: string) => void
  // TV helpers
  addSeason: (projectId: string) => Season | null
  addEpisode: (projectId: string, seasonId: string, title?: string) => Episode | null
  deleteEpisode: (projectId: string, seasonId: string, episodeId: string) => void
  deleteSeason: (projectId: string, seasonId: string) => void
  // Auxiliary item creation helpers
  addTextDocument: (projectId: string, title?: string) => TextDocument
  addWhiteboard: (projectId: string, title?: string) => WhiteboardDocument
  addCharacter: (projectId: string, name?: string) => CharacterProfile
  addFamilyTree: (projectId: string, title?: string) => FamilyTreeDocument
  addMindMap: (projectId: string, title?: string) => MindMapDocument
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => loadStoredUser())
  const [projects, setProjects] = useState<Project[]>(() => loadStoredProjects())
  const [settings, setSettings] = useState<AppSettings>(() => loadStoredSettings())
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null)
  const [selection, setSelection] = useState<ActiveWorkspaceSelection | null>(null)
  const [driveTokenActive, setDriveTokenActive] = useState<boolean>(() => hasActiveDriveToken())
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    hasActiveDriveToken() ? 'saved_drive' : 'saved_local',
  )
  const [syncMessage, setSyncMessage] = useState<string>('')
  const [focusMode, setFocusMode] = useState<boolean>(false)

  const syncTimersRef = useRef<Record<string, number>>({})
  const projectsRef = useRef<Project[]>(projects)
  projectsRef.current = projects

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [settings.theme])

  // Persist settings
  useEffect(() => {
    saveStoredSettings(settings)
  }, [settings])

  // Persist user
  useEffect(() => {
    saveStoredUser(user)
  }, [user])

  // Persist projects locally
  useEffect(() => {
    saveStoredProjects(projects)
  }, [projects])

  const scheduleDriveSync = useCallback(
    (project: Project) => {
      const tokenOk = hasActiveDriveToken()
      setDriveTokenActive(tokenOk)
      if (!user?.driveConnected || !tokenOk || !settings.autoSyncDrive) {
        setSyncStatus('saved_local')
        return
      }

      if (syncTimersRef.current[project.id]) {
        window.clearTimeout(syncTimersRef.current[project.id])
      }

      setSyncStatus('syncing')
      syncTimersRef.current[project.id] = window.setTimeout(async () => {
        try {
          const driveFileId = await saveProjectToDrive(project)
          setProjects((prev) =>
            prev.map((p) => (p.id === project.id ? { ...p, driveFileId } : p)),
          )
          setSyncStatus('saved_drive')
          setSyncMessage('')
        } catch (err) {
          const stillHasToken = hasActiveDriveToken()
          setDriveTokenActive(stillHasToken)
          setSyncStatus('error')
          setSyncMessage(err instanceof Error ? err.message : 'Erro ao salvar no Drive')
        }
      }, 900)
    },
    [user?.driveConnected, settings.autoSyncDrive],
  )

  const loginWithEmail = useCallback((email: string, name?: string) => {
    const cleanEmail = email.trim().toLowerCase()
    const inferredName =
      name?.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())

    setUser({
      id: createId('user'),
      name: inferredName || 'Roteirista',
      email: cleanEmail,
      provider: 'email',
      driveConnected: false,
    })
    setSyncStatus('saved_local')
  }, [])

  const performTwoWayDriveSync = useCallback(async () => {
    if (!hasActiveDriveToken()) {
      setDriveTokenActive(false)
      setSyncStatus('saved_local')
      return
    }

    setSyncStatus('syncing')
    const SEED_IDS = new Set(['proj_cinema_ultimo_trem', 'proj_tv_frequencia_zero'])

    // 1. Download all projects from Google Drive
    const driveProjects = await loadProjectsFromDrive()
    const driveById = new Map<string, Project>()
    for (const dp of driveProjects) {
      driveById.set(dp.id, dp)
    }

    // 2. Merge local + Drive (newest updatedAt wins)
    const localProjects = projectsRef.current
    const mergedById = new Map<string, Project>()

    // If Drive already has user projects, don't force local untouched seed demos into Drive
    for (const lp of localProjects) {
      if (driveProjects.length > 0 && SEED_IDS.has(lp.id) && !driveById.has(lp.id)) {
        continue
      }
      mergedById.set(lp.id, lp)
    }

    for (const dp of driveProjects) {
      const existing = mergedById.get(dp.id)
      if (!existing || new Date(dp.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
        mergedById.set(dp.id, dp)
      } else {
        // Keep newer local content, but preserve the remote driveFileId
        mergedById.set(dp.id, { ...existing, driveFileId: dp.driveFileId })
      }
    }

    // 3. Push any local-only or newer local projects UP to Google Drive
    const mergedList = Array.from(mergedById.values())
    const finalList = await Promise.all(
      mergedList.map(async (proj) => {
        const remote = driveById.get(proj.id)
        const needsUpload =
          !remote || new Date(proj.updatedAt).getTime() > new Date(remote.updatedAt).getTime()
        if (!needsUpload) return proj
        // Don't auto-upload untouched seed demos on a brand new empty Drive account
        if (!remote && SEED_IDS.has(proj.id)) return proj
        const driveFileId = await saveProjectToDrive(proj)
        return { ...proj, driveFileId }
      }),
    )

    setProjects(finalList)
    setSyncStatus('saved_drive')
    setSyncMessage('')
  }, [])

  const loginWithGoogle = useCallback(
    async (overrideClientId?: string): Promise<{ ok: boolean; error?: string }> => {
      const clientId = getConfiguredGoogleClientId(overrideClientId || settings.googleClientId)
      if (!clientId) {
        return {
          ok: false,
          error:
            'Configure seu Google OAuth Client ID (VITE_GOOGLE_CLIENT_ID ou em Configurações) para conectar ao Google Drive real, ou entre em modo local.',
        }
      }

      try {
        setSyncStatus('syncing')
        const { user: googleUser } = await signInWithGoogleOAuth(clientId)
        setUser(googleUser)
        setDriveTokenActive(true)
        await performTwoWayDriveSync()
        return { ok: true }
      } catch (err) {
        setDriveTokenActive(hasActiveDriveToken())
        setSyncStatus('saved_local')
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Falha na autenticação Google.',
        }
      }
    },
    [settings.googleClientId, performTwoWayDriveSync],
  )

  const reconnectGoogleDrive = useCallback(async () => {
    return loginWithGoogle()
  }, [loginWithGoogle])

  const disconnectGoogleDrive = useCallback(() => {
    clearDriveSession()
    setDriveTokenActive(false)
    setUser((prev) => (prev ? { ...prev, driveConnected: false } : null))
    setSyncStatus('saved_local')
  }, [])

  const logout = useCallback(() => {
    clearDriveSession()
    setDriveTokenActive(false)
    setUser(null)
    setActiveProjectId(null)
    setSelection(null)
    setFocusMode(false)
  }, [])

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }))
  }, [])

  const syncAllToDrive = useCallback(async () => {
    if (!hasActiveDriveToken()) {
      setDriveTokenActive(false)
      setSyncStatus('saved_local')
      return
    }
    try {
      await performTwoWayDriveSync()
    } catch (err) {
      setDriveTokenActive(hasActiveDriveToken())
      setSyncStatus('error')
      setSyncMessage(err instanceof Error ? err.message : 'Falha na sincronização.')
    }
  }, [performTwoWayDriveSync])

  const getDefaultSelection = useCallback((project: Project): ActiveWorkspaceSelection | null => {
    if (project.type === 'cinema' && project.screenplay) {
      return { section: 'screenplay', itemId: project.screenplay.id }
    }
    if (project.type === 'tv' && project.seasons && project.seasons.length > 0) {
      const firstSeason = project.seasons[0]
      if (firstSeason.episodes.length > 0) {
        return {
          section: 'screenplay',
          itemId: firstSeason.episodes[0].id,
          seasonId: firstSeason.id,
        }
      }
    }
    if (project.documents.length > 0) {
      return { section: 'document', itemId: project.documents[0].id }
    }
    return null
  }, [])

  const openProject = useCallback(
    (projectId: string) => {
      const found = projects.find((p) => p.id === projectId)
      if (!found) return
      setActiveProjectId(projectId)
      setSelection(getDefaultSelection(found))
      setFocusMode(false)
    },
    [projects, getDefaultSelection],
  )

  const closeProject = useCallback(() => {
    setActiveProjectId(null)
    setSelection(null)
    setFocusMode(false)
  }, [])

  const updateProject = useCallback(
    (projectId: string, updater: (prev: Project) => Project) => {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          const next = { ...updater(p), updatedAt: new Date().toISOString() }
          scheduleDriveSync(next)
          return next
        }),
      )
    },
    [scheduleDriveSync],
  )

  const createProject = useCallback(
    (input: {
      title: string
      synopsis: string
      type: ProjectType
      color?: string
      initialBlocks?: import('../types').ScreenplayBlock[]
      author?: string
    }): Project => {
      const now = new Date().toISOString()
      const projectId = createId('proj')

      let newProject: Project
      if (input.type === 'cinema') {
        const scriptId = createId('script')
        newProject = {
          id: projectId,
          title: input.title.trim() || 'Novo Projeto de Cinema',
          synopsis: input.synopsis.trim(),
          type: 'cinema',
          color: input.color,
          isFavorite: false,
          createdAt: now,
          updatedAt: now,
          screenplay: {
            id: scriptId,
            title: input.title.trim() || 'Sem Título',
            author: input.author || user?.name || 'Roteirista',
            updatedAt: now,
            blocks:
              input.initialBlocks && input.initialBlocks.length > 0
                ? input.initialBlocks
                : [
                    { id: createId('blk'), type: 'scene_heading', text: '' },
                    { id: createId('blk'), type: 'action', text: '' },
                  ],
          },
          documents: [],
          whiteboards: [],
          characters: [],
          familyTrees: [],
          mindMaps: [],
        }
      } else {
        const seasonId = createId('season')
        const epId = createId('ep')
        newProject = {
          id: projectId,
          title: input.title.trim() || 'Nova Série de TV',
          synopsis: input.synopsis.trim(),
          type: 'tv',
          color: input.color,
          isFavorite: false,
          createdAt: now,
          updatedAt: now,
          seasons: [
            {
              id: seasonId,
              number: 1,
              title: 'Temporada 1',
              episodes: [
                {
                  id: epId,
                  number: 1,
                  code: formatEpisodeCode(1, 1),
                  title: 'Piloto',
                  status: 'rascunho',
                  updatedAt: now,
                  script: {
                    id: createId('script'),
                    title: `${formatEpisodeCode(1, 1)} — Piloto`,
                    author: user?.name || 'Roteirista',
                    updatedAt: now,
                    blocks: [
                      { id: createId('blk'), type: 'scene_heading', text: 'INT. LOCAÇÃO - DIA' },
                      { id: createId('blk'), type: 'action', text: '' },
                    ],
                  },
                },
              ],
            },
          ],
          documents: [],
          whiteboards: [],
          characters: [],
          familyTrees: [],
          mindMaps: [],
        }
      }

      setProjects((prev) => [newProject, ...prev])
      scheduleDriveSync(newProject)
      return newProject
    },
    [user?.name, scheduleDriveSync],
  )

  const deleteProject = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId)
      if (target?.driveFileId && hasActiveDriveToken()) {
        void deleteProjectFromDrive(target.driveFileId)
      }
      setProjects((prev) => prev.filter((p) => p.id !== projectId))
      if (activeProjectId === projectId) {
        setActiveProjectId(null)
        setSelection(null)
      }
    },
    [projects, activeProjectId],
  )

  const toggleFavorite = useCallback(
    (projectId: string) => {
      updateProject(projectId, (p) => ({ ...p, isFavorite: !p.isFavorite }))
    },
    [updateProject],
  )

  const addSeason = useCallback(
    (projectId: string): Season | null => {
      const target = projects.find((p) => p.id === projectId)
      if (!target || target.type !== 'tv') return null
      const seasons = target.seasons || []
      const nextNum = seasons.length > 0 ? Math.max(...seasons.map((s) => s.number)) + 1 : 1
      const now = new Date().toISOString()
      const epId = createId('ep')
      const newSeason: Season = {
        id: createId('season'),
        number: nextNum,
        title: `Temporada ${nextNum}`,
        episodes: [
          {
            id: epId,
            number: 1,
            code: formatEpisodeCode(nextNum, 1),
            title: 'Episódio 1',
            status: 'rascunho',
            updatedAt: now,
            script: {
              id: createId('script'),
              title: `${formatEpisodeCode(nextNum, 1)} — Episódio 1`,
              author: user?.name || 'Roteirista',
              updatedAt: now,
              blocks: [
                { id: createId('blk'), type: 'scene_heading', text: 'INT. LOCAÇÃO - DIA' },
                { id: createId('blk'), type: 'action', text: '' },
              ],
            },
          },
        ],
      }
      updateProject(projectId, (p) => ({
        ...p,
        seasons: [...(p.seasons || []), newSeason],
      }))
      return newSeason
    },
    [projects, updateProject, user?.name],
  )

  const addEpisode = useCallback(
    (projectId: string, seasonId: string, title?: string): Episode | null => {
      const target = projects.find((p) => p.id === projectId)
      const season = target?.seasons?.find((s) => s.id === seasonId)
      if (!target || !season) return null

      const nextNum =
        season.episodes.length > 0 ? Math.max(...season.episodes.map((e) => e.number)) + 1 : 1
      const code = formatEpisodeCode(season.number, nextNum)
      const epTitle = title?.trim() || `Episódio ${nextNum}`
      const now = new Date().toISOString()

      const newEp: Episode = {
        id: createId('ep'),
        number: nextNum,
        code,
        title: epTitle,
        status: 'rascunho',
        updatedAt: now,
        script: {
          id: createId('script'),
          title: `${code} — ${epTitle}`,
          author: user?.name || 'Roteirista',
          updatedAt: now,
          blocks: [
            { id: createId('blk'), type: 'scene_heading', text: 'INT. LOCAÇÃO - DIA' },
            { id: createId('blk'), type: 'action', text: '' },
          ],
        },
      }

      updateProject(projectId, (p) => ({
        ...p,
        seasons: (p.seasons || []).map((s) =>
          s.id === seasonId ? { ...s, episodes: [...s.episodes, newEp] } : s,
        ),
      }))
      return newEp
    },
    [projects, updateProject, user?.name],
  )

  const deleteEpisode = useCallback(
    (projectId: string, seasonId: string, episodeId: string) => {
      updateProject(projectId, (p) => ({
        ...p,
        seasons: (p.seasons || []).map((s) =>
          s.id === seasonId
            ? { ...s, episodes: s.episodes.filter((e) => e.id !== episodeId) }
            : s,
        ),
      }))
      if (selection?.section === 'screenplay' && selection.itemId === episodeId) {
        setSelection(null)
      }
    },
    [updateProject, selection],
  )

  const deleteSeason = useCallback(
    (projectId: string, seasonId: string) => {
      updateProject(projectId, (p) => ({
        ...p,
        seasons: (p.seasons || []).filter((s) => s.id !== seasonId),
      }))
      if (selection?.seasonId === seasonId) {
        setSelection(null)
      }
    },
    [updateProject, selection],
  )

  const addTextDocument = useCallback(
    (projectId: string, title = 'Novo Documento'): TextDocument => {
      const doc: TextDocument = {
        id: createId('doc'),
        title,
        category: 'escaleta',
        contentHtml: `<h1>${title}</h1><p></p>`,
        updatedAt: new Date().toISOString(),
      }
      updateProject(projectId, (p) => ({ ...p, documents: [...p.documents, doc] }))
      return doc
    },
    [updateProject],
  )

  const addWhiteboard = useCallback(
    (projectId: string, title = 'Novo Whiteboard'): WhiteboardDocument => {
      const wb: WhiteboardDocument = {
        id: createId('wb'),
        title,
        items: [],
        connectors: [],
        updatedAt: new Date().toISOString(),
      }
      updateProject(projectId, (p) => ({ ...p, whiteboards: [...p.whiteboards, wb] }))
      return wb
    },
    [updateProject],
  )

  const addCharacter = useCallback(
    (projectId: string, name = 'Novo Personagem'): CharacterProfile => {
      const char: CharacterProfile = {
        id: createId('char'),
        name,
        role: 'Coadjuvante',
        age: '',
        avatarUrl: '',
        psychologicalProfile: '',
        dramaticArc: '',
        motivations: '',
        conflicts: '',
        customFields: [],
        updatedAt: new Date().toISOString(),
      }
      updateProject(projectId, (p) => ({ ...p, characters: [...p.characters, char] }))
      return char
    },
    [updateProject],
  )

  const addFamilyTree = useCallback(
    (projectId: string, title = 'Nova Árvore Genealógica'): FamilyTreeDocument => {
      const ft: FamilyTreeDocument = {
        id: createId('ft'),
        title,
        nodes: [
          {
            id: createId('fn'),
            type: 'personNode',
            position: { x: 260, y: 120 },
            data: { label: 'Personagem Raiz', role: 'Patriarca / Matriarca', relationTag: 'Origem' },
          },
        ],
        edges: [],
        updatedAt: new Date().toISOString(),
      }
      updateProject(projectId, (p) => ({ ...p, familyTrees: [...p.familyTrees, ft] }))
      return ft
    },
    [updateProject],
  )

  const addMindMap = useCallback(
    (projectId: string, title = 'Novo Mapa Mental'): MindMapDocument => {
      const mm: MindMapDocument = {
        id: createId('mm'),
        title,
        nodes: [
          {
            id: createId('mn'),
            type: 'mindNode',
            position: { x: 320, y: 200 },
            data: { label: title, level: 0 },
          },
        ],
        edges: [],
        updatedAt: new Date().toISOString(),
      }
      updateProject(projectId, (p) => ({ ...p, mindMaps: [...p.mindMaps, mm] }))
      return mm
    },
    [updateProject],
  )

  const activeProject = projects.find((p) => p.id === activeProjectId) || null

  return (
    <AppContext.Provider
      value={{
        user,
        projects,
        activeProjectId,
        activeProject,
        selection,
        syncStatus,
        syncMessage,
        driveTokenActive,
        settings,
        focusMode,
        setFocusMode,
        loginWithEmail,
        loginWithGoogle,
        reconnectGoogleDrive,
        disconnectGoogleDrive,
        logout,
        updateSettings,
        syncAllToDrive,
        openProject,
        closeProject,
        setSelection,
        createProject,
        updateProject,
        deleteProject,
        toggleFavorite,
        addSeason,
        addEpisode,
        deleteEpisode,
        deleteSeason,
        addTextDocument,
        addWhiteboard,
        addCharacter,
        addFamilyTree,
        addMindMap,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
