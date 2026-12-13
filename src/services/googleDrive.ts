import type { Project, UserProfile } from '../types'

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file openid email profile'
const APP_FOLDER_NAME = 'Folio Roteiros'
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3'
const TOKEN_STORAGE_KEY = 'folio_drive_token_v1'

interface GoogleTokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void
}

interface StoredToken {
  accessToken: string
  expiresAt: number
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
let cachedExpiresAt = 0
let cachedFolderId: string | null = null
let gisScriptPromise: Promise<void> | null = null

function restoreTokenFromSession(): string | null {
  if (cachedAccessToken && Date.now() < cachedExpiresAt) {
    return cachedAccessToken
  }
  try {
    const raw = sessionStorage.getItem(TOKEN_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredToken
    if (parsed.accessToken && Date.now() < parsed.expiresAt) {
      cachedAccessToken = parsed.accessToken
      cachedExpiresAt = parsed.expiresAt
      return cachedAccessToken
    }
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
  cachedAccessToken = null
  cachedExpiresAt = 0
  return null
}

function storeTokenInSession(token: string, expiresInSeconds = 3500): void {
  // Subtract 60s safety margin
  const expiresAt = Date.now() + Math.max(60, expiresInSeconds - 60) * 1000
  cachedAccessToken = token
  cachedExpiresAt = expiresAt
  try {
    sessionStorage.setItem(
      TOKEN_STORAGE_KEY,
      JSON.stringify({ accessToken: token, expiresAt } satisfies StoredToken),
    )
  } catch {
    // ignore storage errors
  }
}

export function getConfiguredGoogleClientId(overrideId?: string): string {
  const fromSettings = overrideId?.trim()
  if (fromSettings) return fromSettings
  const fromEnv = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim()
  return fromEnv || ''
}

export function hasActiveDriveToken(): boolean {
  return Boolean(restoreTokenFromSession())
}

export function clearDriveSession(): void {
  cachedAccessToken = null
  cachedExpiresAt = 0
  cachedFolderId = null
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // ignore
  }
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

export async function signInWithGoogleOAuth(
  clientId: string,
  promptMode: '' | 'consent' | 'select_account' = 'select_account',
): Promise<{
  user: UserProfile
  accessToken: string
}> {
  await loadGoogleIdentityScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google OAuth 2.0 indisponível neste navegador.')
  }

  const tokenResp = await new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (resp: GoogleTokenResponse) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Autenticação cancelada pelo usuário.'))
          return
        }
        resolve({
          accessToken: resp.access_token,
          expiresIn: resp.expires_in || 3500,
        })
      },
    })
    client.requestAccessToken(promptMode ? { prompt: promptMode } : {})
  })

  storeTokenInSession(tokenResp.accessToken, tokenResp.expiresIn)
  cachedFolderId = null

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenResp.accessToken}` },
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

  return { user, accessToken: tokenResp.accessToken }
}

async function driveFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = restoreTokenFromSession()
  if (!token) {
    throw new Error('Sessão do Google Drive expirada. Clique em "Reconectar Drive".')
  }
  const headers = new Headers(options.headers)
  headers.set('Authorization', `Bearer ${token}`)
  const res = await fetch(url, { ...options, headers })
  if (res.status === 401) {
    clearDriveSession()
    throw new Error('Sessão do Google Drive expirada. Clique em "Reconectar Drive".')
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

async function findExistingProjectFileId(safeName: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${safeName}' and trashed=false`)
  const res = await driveFetch(`${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name)`)
  if (!res.ok) return null
  const data = (await res.json()) as { files?: { id: string; name: string }[] }
  return data.files && data.files.length > 0 ? data.files[0].id : null
}

export async function saveProjectToDrive(project: Project): Promise<string> {
  const folderId = await ensureAppFolder()
  const safeName = `${project.id}.folio.json`

  let fileId = project.driveFileId || (await findExistingProjectFileId(safeName)) || undefined

  const buildMultipart = (isUpdate: boolean) => {
    const metadata = isUpdate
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

    return { boundary, body }
  }

  if (fileId) {
    const { boundary, body } = buildMultipart(true)
    const patchRes = await driveFetch(
      `${DRIVE_UPLOAD_BASE}/files/${fileId}?uploadType=multipart&fields=id`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      },
    )
    if (patchRes.ok) {
      const data = (await patchRes.json()) as { id: string }
      return data.id
    }
    if (patchRes.status !== 404) {
      throw new Error('Falha ao atualizar projeto no Google Drive.')
    }
    // If 404 (file removed on Drive), fall through to POST a new file
    fileId = undefined
  }

  const { boundary, body } = buildMultipart(false)
  const createRes = await driveFetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  })

  if (!createRes.ok) {
    throw new Error('Falha ao salvar projeto no Google Drive.')
  }

  const data = (await createRes.json()) as { id: string }
  return data.id
}

export async function loadProjectsFromDrive(): Promise<Project[]> {
  await ensureAppFolder()
  // With drive.file scope, Drive only returns files created by this app.
  // Searching by .folio.json suffix finds all user projects reliably across devices.
  const q = encodeURIComponent(`name contains '.folio.json' and trashed=false`)
  const listRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${q}&pageSize=100&fields=files(id,name,modifiedTime)`,
  )
  if (!listRes.ok) {
    throw new Error('Não foi possível listar seus projetos no Google Drive.')
  }

  const listData = (await listRes.json()) as { files?: { id: string; name: string }[] }
  const files = listData.files || []

  const loaded: Project[] = []
  for (const file of files) {
    const contentRes = await driveFetch(`${DRIVE_API_BASE}/files/${file.id}?alt=media`)
    if (contentRes.ok) {
      try {
        const parsed = (await contentRes.json()) as Project
        if (parsed && parsed.id && parsed.title) {
          loaded.push({ ...parsed, driveFileId: file.id })
        }
      } catch {
        // Ignore malformed files
      }
    }
  }
  return loaded
}

export async function deleteProjectFromDrive(driveFileId: string): Promise<void> {
  if (!hasActiveDriveToken() || !driveFileId) return
  await driveFetch(`${DRIVE_API_BASE}/files/${driveFileId}`, { method: 'DELETE' })
}
