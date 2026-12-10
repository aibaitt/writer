import type { Project, UserProfile } from '../types'

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file openid email profile'
const APP_FOLDER_NAME = 'Folio Roteiros'
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'

interface GoogleTokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: GoogleTokenResponse) => void
          }) => GoogleTokenClient
        }
      }
    }
  }
}

let cachedAccessToken: string | null = null
let cachedFolderId: string | null = null
let gisScriptPromise: Promise<void> | null = null

export function getConfiguredGoogleClientId(overrideId?: string): string {
  const fromSettings = overrideId?.trim()
  if (fromSettings) return fromSettings
  const fromEnv = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim()
  return fromEnv || ''
}

export function hasActiveDriveToken(): boolean {
  return Boolean(cachedAccessToken)
}

export function clearDriveSession(): void {
  cachedAccessToken = null
  cachedFolderId = null
}

function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }
  if (gisScriptPromise) return gisScriptPromise

  gisScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Não foi possível carregar o Google Identity Services.'))
    document.head.appendChild(script)
  })
  return gisScriptPromise
}

export async function signInWithGoogleOAuth(clientId: string): Promise<{
  user: UserProfile
  accessToken: string
}> {
  await loadGoogleIdentityScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google OAuth 2.0 indisponível neste navegador.')
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp: GoogleTokenResponse) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Autenticação cancelada pelo usuário.'))
          return
        }
        resolve(resp.access_token)
      },
    })
    client.requestAccessToken({ prompt: 'consent' })
  })

  cachedAccessToken = accessToken

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!userRes.ok) {
    throw new Error('Não foi possível obter os dados da conta Google.')
  }

  const info = (await userRes.json()) as {
    sub?: string
    name?: string
    email?: string
    picture?: string
  }

  const user: UserProfile = {
    id: info.sub || `google-${Date.now()}`,
    name: info.name || 'Roteirista',
    email: info.email || '',
    avatarUrl: info.picture,
    provider: 'google',
    driveConnected: true,
  }

  return { user, accessToken }
}

async function driveFetch(url: string, options: RequestInit = {}): Promise<Response> {
  if (!cachedAccessToken) {
    throw new Error('Sessão do Google Drive não autenticada.')
  }
  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${cachedAccessToken}`)
  const res = await fetch(url, { ...options, headers })
  if (res.status === 401) {
    cachedAccessToken = null
    throw new Error('Token do Google Drive expirado. Reconecte sua conta.')
  }
  return res
}

export async function ensureAppFolder(): Promise<string> {
  if (cachedFolderId) return cachedFolderId

  const q = encodeURIComponent(
    `name='${APP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  )
  const searchRes = await driveFetch(`${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name)`)
  if (!searchRes.ok) {
    throw new Error('Erro ao consultar pasta do aplicativo no Google Drive.')
  }

  const searchData = (await searchRes.json()) as { files?: { id: string; name: string }[] }
  if (searchData.files && searchData.files.length > 0) {
    cachedFolderId = searchData.files[0].id
    return cachedFolderId
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: APP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  })
  if (!createRes.ok) {
    throw new Error('Erro ao criar pasta dedicada no Google Drive.')
  }

  const created = (await createRes.json()) as { id: string }
  cachedFolderId = created.id
  return cachedFolderId
}

export async function saveProjectToDrive(project: Project): Promise<string> {
  const folderId = await ensureAppFolder()
  const safeName = `${project.id}.folio.json`
  const metadata = project.driveFileId
    ? { name: safeName, mimeType: 'application/json' }
    : { name: safeName, mimeType: 'application/json', parents: [folderId] }

  const boundary = 'folio_drive_boundary_938472'
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(project, null, 2)}\r\n` +
    `--${boundary}--`

  const url = project.driveFileId
    ? `${DRIVE_UPLOAD_BASE}/files/${project.driveFileId}?uploadType=multipart&fields=id`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id`

  const res = await driveFetch(url, {
    method: project.driveFileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  })

  if (!res.ok) {
    throw new Error('Falha ao sincronizar projeto com o Google Drive.')
  }

  const data = (await res.json()) as { id: string }
  return data.id
}

export async function loadProjectsFromDrive(): Promise<Project[]> {
  const folderId = await ensureAppFolder()
  const q = encodeURIComponent(
    `'${folderId}' in parents and mimeType='application/json' and trashed=false`,
  )
  const listRes = await driveFetch(`${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name)`)
  if (!listRes.ok) return []

  const listData = (await listRes.json()) as { files?: { id: string; name: string }[] }
  const files = listData.files || []

  const loaded: Project[] = []
  for (const file of files) {
    const contentRes = await driveFetch(`${DRIVE_API_BASE}/files/${file.id}?alt=media`)
    if (contentRes.ok) {
      try {
        const parsed = (await contentRes.json()) as Project
        loaded.push({ ...parsed, driveFileId: file.id })
      } catch {
        // Ignore malformed files
      }
    }
  }
  return loaded
}

export async function deleteProjectFromDrive(driveFileId: string): Promise<void> {
  if (!cachedAccessToken || !driveFileId) return
  await driveFetch(`${DRIVE_API_BASE}/files/${driveFileId}`, { method: 'DELETE' })
}
