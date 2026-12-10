import { jsPDF } from 'jspdf'
import type { ScreenplayBlock, ScreenplayDocument } from '../types'

export function exportScreenplayToFountain(doc: ScreenplayDocument, projectTitle: string): void {
  const lines: string[] = [
    `Title: ${doc.title || projectTitle}`,
    `Credit: Escrito por`,
    `Author: ${doc.author || 'Autor'}`,
    `Draft date: ${new Date().toLocaleDateString('pt-BR')}`,
    '',
    '===',
    '',
  ]

  for (const block of doc.blocks) {
    const text = applyInlineFormatting(block)
    switch (block.type) {
      case 'scene_heading': {
        const upper = text.toUpperCase()
        const needsDot = !/^(INT|EXT|EST|INT\.\/EXT|I\/E)[\.\s]/i.test(upper)
        lines.push(needsDot ? `.${upper}` : upper)
        lines.push('')
        break
      }
      case 'action': {
        lines.push(text)
        lines.push('')
        break
      }
      case 'character': {
        lines.push(text.toUpperCase())
        break
      }
      case 'parenthetical': {
        const clean = text.trim()
        const wrapped = clean.startsWith('(') && clean.endsWith(')') ? clean : `(${clean.replace(/^\(|\)$/g, '')})`
        lines.push(wrapped)
        break
      }
      case 'dialogue': {
        lines.push(text)
        lines.push('')
        break
      }
      case 'transition': {
        lines.push(`> ${text.toUpperCase()}`)
        lines.push('')
        break
      }
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
  triggerDownload(blob, `${sanitizeFilename(doc.title || projectTitle)}.fountain`)
}

function applyInlineFormatting(block: ScreenplayBlock): string {
  let t = block.text
  if (block.bold) t = `**${t}**`
  if (block.italic) t = `*${t}*`
  if (block.underline) t = `_${t}_`
  return t
}

export function exportScreenplayToPDF(doc: ScreenplayDocument, projectTitle: string): void {
  // US Letter (8.5 x 11 inches) in inches
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'in',
    format: 'letter',
  })

  pdf.setFont('courier', 'normal')
  pdf.setFontSize(12)

  // Title page
  pdf.setFont('courier', 'bold')
  pdf.text((doc.title || projectTitle).toUpperCase(), 4.25, 4.2, { align: 'center' })
  pdf.setFont('courier', 'normal')
  if (doc.author) {
    pdf.text(`por`, 4.25, 4.7, { align: 'center' })
    pdf.text(doc.author, 4.25, 5.05, { align: 'center' })
  }
  pdf.text(new Date().toLocaleDateString('pt-BR'), 1.5, 9.8)

  // Script pages
  pdf.addPage()
  let pageNumber = 1
  let y = 1.0
  const lineHeight = 0.167 // ~6 lines per inch (12pt Courier)
  const bottomLimit = 10.0

  const drawPageNumber = () => {
    if (pageNumber > 1) {
      pdf.setFont('courier', 'normal')
      pdf.text(`${pageNumber}.`, 7.5, 0.55, { align: 'right' })
    }
  }

  const ensureSpace = (neededLines: number) => {
    if (y + neededLines * lineHeight > bottomLimit) {
      pdf.addPage()
      pageNumber += 1
      drawPageNumber()
      y = 1.0
    }
  }

  for (const block of doc.blocks) {
    const raw = block.text.trim()
    if (!raw) continue

    let x = 1.5
    let maxWidth = 6.0
    let align: 'left' | 'right' = 'left'
    let content = raw
    let spaceBefore = 0
    let spaceAfter = lineHeight

    const style =
      block.bold && block.italic
        ? 'bolditalic'
        : block.bold
          ? 'bold'
          : block.italic
            ? 'italic'
            : 'normal'

    switch (block.type) {
      case 'scene_heading':
        x = 1.5
        maxWidth = 6.0
        content = raw.toUpperCase()
        spaceBefore = lineHeight
        spaceAfter = lineHeight
        pdf.setFont('courier', 'bold')
        break
      case 'action':
        x = 1.5
        maxWidth = 6.0
        spaceAfter = lineHeight
        pdf.setFont('courier', style)
        break
      case 'character':
        x = 3.7
        maxWidth = 3.3
        content = raw.toUpperCase()
        spaceBefore = lineHeight * 0.5
        spaceAfter = 0
        pdf.setFont('courier', style)
        break
      case 'parenthetical':
        x = 3.1
        maxWidth = 2.5
        content = raw.startsWith('(') ? raw : `(${raw.replace(/^\(|\)$/g, '')})`
        spaceAfter = 0
        pdf.setFont('courier', style)
        break
      case 'dialogue':
        x = 2.5
        maxWidth = 3.5
        spaceAfter = lineHeight
        pdf.setFont('courier', style)
        break
      case 'transition':
        x = 7.5
        maxWidth = 2.5
        align = 'right'
        content = raw.toUpperCase()
        spaceBefore = lineHeight * 0.5
        spaceAfter = lineHeight
        pdf.setFont('courier', style)
        break
    }

    const wrappedLines = pdf.splitTextToSize(content, maxWidth) as string[]
    ensureSpace(wrappedLines.length + 2)

    if (y > 1.0 && spaceBefore > 0) {
      y += spaceBefore
    }

    for (const line of wrappedLines) {
      pdf.text(line, x, y, { align })
      y += lineHeight
    }

    y += spaceAfter
  }

  pdf.save(`${sanitizeFilename(doc.title || projectTitle)}.pdf`)
}

function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_ ]/g, '')
    .trim()
    .replace(/\s+/g, '_') || 'roteiro'
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
