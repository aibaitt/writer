import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { createId } from '../services/storage'
import type { ScreenplayBlock, ScreenplayElementType } from '../types'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export interface ImportedScreenplay {
  title: string
  author?: string
  blocks: ScreenplayBlock[]
}

const SCENE_HEADING_RE = /^(INT\.\/EXT\.?|EXT\.\/INT\.?|INT\.|EXT\.|EST\.|I\/E[\.\s])\s*/i
const TRANSITION_RE =
  /^(FADE OUT\.?|CUT TO:|DISSOLVE TO:|SMASH CUT TO:|MATCH CUT TO:|CORTA PARA:|FUSÃO PARA:|ESCURECE:?|CORTE SECO:|CLAREIA:|FIM\.?|[A-ZÀ-Ú0-9\s]+TO:)$/

function stripExtension(filename: string): string {
  return filename.replace(/\.(fountain|pdf|txt)$/i, '').replace(/[_-]+/g, ' ').trim()
}

function parseInlineMarkdown(raw: string): {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
} {
  let text = raw
  let bold = false
  let italic = false
  let underline = false

  if (/^_.*_$/.test(text) && text.length > 2) {
    underline = true
    text = text.slice(1, -1)
  }
  if (/^\*\*.*\*\*$/.test(text) && text.length > 4) {
    bold = true
    text = text.slice(2, -2)
  }
  if (/^\*.*\*$/.test(text) && text.length > 2) {
    italic = true
    text = text.slice(1, -1)
  }

  return {
    text,
    ...(bold ? { bold: true } : {}),
    ...(italic ? { italic: true } : {}),
    ...(underline ? { underline: true } : {}),
  }
}

function isLikelyCharacterName(line: string): boolean {
  const clean = line.trim()
  if (!clean || clean.length > 45) return false
  if (SCENE_HEADING_RE.test(clean) || TRANSITION_RE.test(clean)) return false
  if (clean.endsWith('.') || clean.endsWith('!') || clean.endsWith('?')) return false
  // Must be uppercase letters (allowing accents, numbers, spaces, parentheses like (V.O.) / (CONT'D))
  return /^[A-ZÀ-Ú0-9\s'’\-().]+$/.test(clean) && /[A-ZÀ-Ú]/.test(clean)
}

export function parseFountainText(rawText: string, fallbackTitle = 'Roteiro Importado'): ImportedScreenplay {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const lines = normalized.split('\n')

  let title = fallbackTitle
  let author: string | undefined
  let startIndex = 0

  // Parse optional Fountain title page metadata (key: value lines at very top)
  const metaRe = /^([A-Za-z][A-Za-z\s]+):\s*(.*)$/
  if (lines.length > 0 && metaRe.test(lines[0])) {
    let i = 0
    while (i < lines.length) {
      const trimmed = lines[i].trim()
      if (trimmed === '' || trimmed === '===') {
        i += 1
        if (trimmed === '===') break
        // Stop metadata if next line isn't another metadata key
        if (i < lines.length && !metaRe.test(lines[i]) && lines[i].trim() !== '===') {
          break
        }
        continue
      }
      const match = trimmed.match(metaRe)
      if (!match) break
      const key = match[1].trim().toLowerCase()
      const val = match[2].trim()
      if (key === 'title' && val) title = val
      if ((key === 'author' || key === 'authors') && val) author = val
      i += 1
    }
    startIndex = i
  }

  const blocks: ScreenplayBlock[] = []
  let inDialogue = false

  for (let i = startIndex; i < lines.length; i++) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    if (!trimmed) {
      inDialogue = false
      continue
    }

    // Ignore Fountain page breaks, section headers, notes, boneyard markers
    if (trimmed === '===' || trimmed.startsWith('/*') || trimmed.startsWith('*/')) {
      inDialogue = false
      continue
    }

    let type: ScreenplayElementType = 'action'
    let content = trimmed

    // Forced scene heading (.SCENE)
    if (trimmed.startsWith('.') && !trimmed.startsWith('..')) {
      type = 'scene_heading'
      content = trimmed.slice(1).trim()
      inDialogue = false
    }
    // Forced transition (> TRANSITION) — ignore centered (> text <)
    else if (trimmed.startsWith('>') && !trimmed.endsWith('<')) {
      type = 'transition'
      content = trimmed.slice(1).trim()
      inDialogue = false
    }
    // Forced character (@CHARACTER)
    else if (trimmed.startsWith('@')) {
      type = 'character'
      content = trimmed.slice(1).trim()
      inDialogue = true
    }
    // Standard scene heading
    else if (SCENE_HEADING_RE.test(trimmed)) {
      type = 'scene_heading'
      inDialogue = false
    }
    // Standard transition
    else if (TRANSITION_RE.test(trimmed)) {
      type = 'transition'
      inDialogue = false
    }
    // Parenthetical inside dialogue
    else if (inDialogue && trimmed.startsWith('(') && trimmed.endsWith(')')) {
      type = 'parenthetical'
    }
    // Dialogue continuation
    else if (inDialogue) {
      type = 'dialogue'
      // Merge consecutive dialogue lines into the previous dialogue block
      const prev = blocks[blocks.length - 1]
      if (prev && prev.type === 'dialogue') {
        prev.text = `${prev.text}\n${parseInlineMarkdown(content).text}`
        continue
      }
    }
    // Character cue (must be preceded by blank line or start, and followed by non-empty line)
    else {
      const prevBlank = i === startIndex || lines[i - 1].trim() === ''
      const nextNonBlank = i + 1 < lines.length && lines[i + 1].trim() !== ''
      if (prevBlank && nextNonBlank && isLikelyCharacterName(trimmed)) {
        type = 'character'
        inDialogue = true
      } else {
        type = 'action'
      }
    }

    const formatted = parseInlineMarkdown(content)
    blocks.push({
      id: createId('blk'),
      type,
      ...formatted,
    })
  }

  return {
    title,
    author,
    blocks:
      blocks.length > 0
        ? blocks
        : [{ id: createId('blk'), type: 'scene_heading', text: '' }],
  }
}

interface PositionedLine {
  x: number
  y: number
  text: string
  pageWidth: number
  pageHeight: number
}

export async function parsePdfScreenplay(file: File): Promise<ImportedScreenplay> {
  const buffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) })
  const pdf = await loadingTask.promise

  const fallbackTitle = stripExtension(file.name) || 'Roteiro Importado'
  const blocks: ScreenplayBlock[] = []
  let inDialogue = false

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 1 })
    const textContent = await page.getTextContent()

    // Group text items into visual lines by Y coordinate (within ~3pt tolerance)
    const rawItems: { x: number; y: number; str: string }[] = []
    for (const item of textContent.items) {
      if (!('str' in item)) continue
      const str = item.str
      if (!str || !str.trim()) continue
      const transform = item.transform as number[]
      const x = transform[4]
      const y = transform[5]
      rawItems.push({ x, y, str })
    }

    // Sort top-to-bottom (higher Y is higher on PDF page), then left-to-right
    rawItems.sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3) return b.y - a.y
      return a.x - b.x
    })

    const lines: PositionedLine[] = []
    for (const item of rawItems) {
      const existing = lines.find((l) => Math.abs(l.y - item.y) <= 3)
      if (existing) {
        existing.text = `${existing.text} ${item.str}`.replace(/\s+/g, ' ').trim()
        existing.x = Math.min(existing.x, item.x)
      } else {
        lines.push({
          x: item.x,
          y: item.y,
          text: item.str.trim(),
          pageWidth: viewport.width,
          pageHeight: viewport.height,
        })
      }
    }

    // Skip likely title page (page 1 with very few lines and no scene headings)
    if (
      pageNum === 1 &&
      pdf.numPages > 1 &&
      lines.length <= 8 &&
      !lines.some((l) => SCENE_HEADING_RE.test(l.text))
    ) {
      continue
    }

    let prevY: number | null = null

    for (const line of lines) {
      const text = line.text.trim()
      if (!text) continue

      // Skip page number header (top 10% of page, right side, numeric like "2." or "2")
      const isTopHeader = line.y > line.pageHeight * 0.9
      if (isTopHeader && /^\d+\.?$/.test(text)) {
        continue
      }

      // Vertical gap > ~18pt indicates a paragraph break
      const hadBlankGap = prevY !== null && prevY - line.y > 18
      prevY = line.y
      if (hadBlankGap) {
        inDialogue = false
      }

      // Normalized horizontal ratio across US Letter (612pt wide):
      // Action / Slugline ~ 1.5in (108pt, ~17%)
      // Dialogue ~ 2.5in (180pt, ~29%)
      // Parenthetical ~ 3.1in (223pt, ~36%)
      // Character ~ 3.7in (266pt, ~43%)
      // Transition ~ right-aligned (> 55%)
      const xRatio = line.x / (line.pageWidth || 612)

      let type: ScreenplayElementType = 'action'

      if (SCENE_HEADING_RE.test(text)) {
        type = 'scene_heading'
        inDialogue = false
      } else if (TRANSITION_RE.test(text) || (xRatio > 0.54 && text === text.toUpperCase() && text.endsWith(':'))) {
        type = 'transition'
        inDialogue = false
      } else if (text.startsWith('(') && text.endsWith(')') && xRatio > 0.25) {
        type = 'parenthetical'
        inDialogue = true
      } else if (xRatio >= 0.34 && isLikelyCharacterName(text)) {
        type = 'character'
        inDialogue = true
      } else if (inDialogue && xRatio >= 0.22) {
        type = 'dialogue'
        const prev = blocks[blocks.length - 1]
        if (prev && prev.type === 'dialogue' && !hadBlankGap) {
          prev.text = `${prev.text} ${text}`
          continue
        }
      } else {
        type = 'action'
        inDialogue = false
        const prev = blocks[blocks.length - 1]
        if (prev && prev.type === 'action' && !hadBlankGap) {
          prev.text = `${prev.text} ${text}`
          continue
        }
      }

      blocks.push({
        id: createId('blk'),
        type,
        text,
      })
    }
  }

  return {
    title: fallbackTitle,
    blocks:
      blocks.length > 0
        ? blocks
        : [{ id: createId('blk'), type: 'scene_heading', text: '' }],
  }
}

export async function importScreenplayFile(file: File): Promise<ImportedScreenplay> {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.pdf')) {
    return parsePdfScreenplay(file)
  }
  const text = await file.text()
  return parseFountainText(text, stripExtension(file.name) || 'Roteiro Importado')
}
