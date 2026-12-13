export type AuthProvider = 'email' | 'google'

export interface UserProfile {
  id: string
  name: string
  email: string
  avatarUrl?: string
  provider: AuthProvider
  driveConnected: boolean
}

export type SyncStatus = 'saved_drive' | 'saved_local' | 'syncing' | 'error'

export type ProjectType = 'cinema' | 'tv'

export type ScreenplayElementType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'

export interface ScreenplayBlock {
  id: string
  type: ScreenplayElementType
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
}

export interface ScreenplayDocument {
  id: string
  title: string
  author?: string
  blocks: ScreenplayBlock[]
  updatedAt: string
}

export type EpisodeStatus = 'rascunho' | 'em_revisao' | 'finalizado'

export interface Episode {
  id: string
  number: number
  code: string // e.g. T01E01
  title: string
  status: EpisodeStatus
  script: ScreenplayDocument
  updatedAt: string
}

export interface Season {
  id: string
  number: number
  title: string
  episodes: Episode[]
}

export type TextDocCategory = 'escaleta' | 'argumento' | 'sinopse' | 'pesquisa' | 'nota'

export interface TextDocument {
  id: string
  title: string
  category: TextDocCategory
  contentHtml: string
  updatedAt: string
}

export type WhiteboardItemKind = 'sticky' | 'rect' | 'ellipse' | 'text'

export interface WhiteboardItem {
  id: string
  kind: WhiteboardItemKind
  x: number
  y: number
  width: number
  height: number
  text: string
  color: string
}

export interface WhiteboardConnector {
  id: string
  fromId: string
  toId: string
  label?: string
}

export interface WhiteboardDocument {
  id: string
  title: string
  items: WhiteboardItem[]
  connectors: WhiteboardConnector[]
  updatedAt: string
}

export interface CharacterCustomField {
  id: string
  label: string
  value: string
}

export interface CharacterProfile {
  id: string
  name: string
  role: string
  age: string
  avatarUrl: string
  psychologicalProfile: string
  dramaticArc: string
  motivations: string
  conflicts: string
  customFields: CharacterCustomField[]
  updatedAt: string
}

export interface FamilyNodeData {
  label: string
  role?: string
  relationTag?: string
  avatarUrl?: string
  characterId?: string
  birthYear?: string
  [key: string]: unknown
}

export interface FlowNodeItem<T = Record<string, unknown>> {
  id: string
  type?: string
  position: { x: number; y: number }
  data: T
}

export interface FlowEdgeItem {
  id: string
  source: string
  target: string
  label?: string
  type?: string
  animated?: boolean
  style?: Record<string, string | number>
}

export interface FamilyTreeDocument {
  id: string
  title: string
  nodes: FlowNodeItem<FamilyNodeData>[]
  edges: FlowEdgeItem[]
  updatedAt: string
}

export interface MindMapNodeData {
  label: string
  level: number
  color?: string
  notes?: string
  [key: string]: unknown
}

export interface MindMapDocument {
  id: string
  title: string
  nodes: FlowNodeItem<MindMapNodeData>[]
  edges: FlowEdgeItem[]
  updatedAt: string
}

export interface Project {
  id: string
  title: string
  synopsis: string
  type: ProjectType
  color?: string
  isFavorite: boolean
  createdAt: string
  updatedAt: string
  driveFileId?: string
  // Cinema: single screenplay
  screenplay?: ScreenplayDocument
  // TV: seasons -> episodes -> screenplay
  seasons?: Season[]
  // Auxiliary workspace tools (shared at project/series level)
  documents: TextDocument[]
  whiteboards: WhiteboardDocument[]
  characters: CharacterProfile[]
  familyTrees: FamilyTreeDocument[]
  mindMaps: MindMapDocument[]
}

export interface AppSettings {
  theme: 'light' | 'dark'
  language: 'pt-BR' | 'en'
  googleClientId: string
  autoSyncDrive: boolean
  showSceneNumbers: boolean
}

export type WorkspaceSection =
  | 'screenplay'
  | 'document'
  | 'whiteboard'
  | 'character'
  | 'family_tree'
  | 'mind_map'

export interface ActiveWorkspaceSelection {
  section: WorkspaceSection
  itemId: string
  seasonId?: string
}
