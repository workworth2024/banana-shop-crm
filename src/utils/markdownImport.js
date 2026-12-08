const escapeHtml = (str = '') => String(str)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

function parseInline(raw = '') {
  if (!raw) return ''
  const codeTokens = []
  let text = String(raw).replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.push(`<code>${escapeHtml(code)}</code>`) - 1
    return `@@MDCODE_${idx}@@`
  })

  // Preserve explicit <br> / <br/> inside markdown table cells or lines
  text = text.replace(/<br\s*\/?>/gi, '@@MDBR@@')
  text = escapeHtml(text)

  // Images ![alt](src)
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, alt, src) => (
    `<img src="${src}" alt="${alt}">`
  ))

  // Links [label](href)
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, label, href) => {
    const ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : ''
    return `<a href="${href}"${ext}>${label}</a>`
  })

  // Highlight ==text==
  text = text.replace(/==([^=]+)==/g, '<mark>$1</mark>')
  // Strikethrough ~~text~~
  text = text.replace(/~~([^~]+)~~/g, '<s>$1</s>')
  // Bold + italic ***text***
  text = text.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  // Bold **text** or __text__
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  // Italic *text* or _text_
  text = text.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
  text = text.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')

  text = text.replace(/@@MDBR@@/g, '<br>')
  text = text.replace(/@@MDCODE_(\d+)@@/g, (_, idx) => codeTokens[Number(idx)] || '')
  return text
}

function splitTableRow(line) {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1)

  const cells = []
  let current = ''
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      current += '|'
      i += 1
    } else if (trimmed[i] === '|') {
      cells.push(current.trim())
      current = ''
    } else {
      current += trimmed[i]
    }
  }
  cells.push(current.trim())
  return cells
}

function isTableSeparatorLine(line) {
  if (!line || !line.includes('|') && !line.includes('-')) return false
  const cells = splitTableRow(line)
  if (cells.length < 1) return false
  return cells.every((c) => /^:?-{2,}:?$/.test(c.trim()))
}

function parseTableAlignments(sepLine) {
  return splitTableRow(sepLine).map((cell) => {
    const c = cell.trim()
    if (c.startsWith(':') && c.endsWith(':')) return 'center'
    if (c.endsWith(':')) return 'right'
    if (c.startsWith(':')) return 'left'
    return ''
  })
}

export function extractFrontmatter(markdown = '') {
  const normalized = String(markdown).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(normalized)
  if (!match) return { meta: {}, body: normalized }

  const meta = {}
  for (const line of match[1].split('\n')) {
    const trimmedLine = line.trim()
    if (!trimmedLine || trimmedLine.startsWith('#')) continue
    const kv = /^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(trimmedLine)
    if (!kv) continue
    const key = kv[1].toLowerCase()
    let val = kv[2].trim()
    // Strip inline unquoted YAML comments
    if (!val.startsWith('"') && !val.startsWith("'")) {
      val = val.replace(/\s+#.*$/, '').trim()
    }
    val = val.replace(/^(['"])([\s\S]*)\1$/, '$2')
    meta[key] = val
  }
  return { meta, body: normalized.slice(match[0].length) }
}

const parseBool = (val) => {
  if (val === undefined || val === '') return undefined
  const s = String(val).trim().toLowerCase()
  if (s === 'true' || s === '1' || s === 'yes' || s === 'да') return true
  if (s === 'false' || s === '0' || s === 'no' || s === 'нет') return false
  return undefined
}

export function markdownToHtml(markdown = '', { stripFirstH1 = false } = {}) {
  const { meta, body: rawBody } = extractFrontmatter(markdown)
  // Strip HTML tutorial comments <!-- ... --> so template hints never leak into article text
  const body = rawBody.replace(/<!--[\s\S]*?-->/g, '')
  const lines = body.split('\n')
  const htmlBlocks = []
  let extractedTitle = meta.title || ''
  let firstH1Stripped = false
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    // Callout block :::callout ... :::
    if (/^:::\s*callout\b/i.test(trimmed)) {
      const calloutLines = []
      i += 1
      while (i < lines.length && !/^:::\s*$/.test(lines[i].trim())) {
        calloutLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      const inner = calloutLines
        .join('\n')
        .trim()
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((p) => `<p>${parseInline(p.replace(/\n/g, '<br>'))}</p>`)
        .join('')
      if (inner) {
        htmlBlocks.push(`<div data-raw-html-block="true"><div class="blog-callout">${inner}</div></div>`)
      }
      continue
    }

    // Fenced code block ```
    if (/^```/.test(trimmed)) {
      const codeLines = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      htmlBlocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      continue
    }

    // Raw HTML block table / div
    if (/^<(table|div|section)\b/i.test(trimmed)) {
      const tag = /^<([a-z0-9]+)/i.exec(trimmed)[1].toLowerCase()
      const closeRe = new RegExp(`</${tag}>`, 'i')
      const rawLines = [line]
      while (i + 1 < lines.length && !closeRe.test(lines[i])) {
        i += 1
        rawLines.push(lines[i])
      }
      i += 1
      htmlBlocks.push(rawLines.join('\n'))
      continue
    }

    // GFM Table: header row followed by | --- | --- | separator
    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableRow(line)
      const aligns = parseTableAlignments(lines[i + 1])
      i += 2
      const bodyRows = []
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(splitTableRow(lines[i]))
        i += 1
      }
      const colCount = Math.max(headers.length, ...bodyRows.map((r) => r.length))
      const renderRow = (cells, isHeader) => {
        const tag = isHeader ? 'th' : 'td'
        const rendered = []
        for (let c = 0; c < colCount; c++) {
          const align = aligns[c]
          const pStyle = align ? ` style="text-align: ${align}"` : ''
          rendered.push(`<${tag}><p${pStyle}>${parseInline(cells[c] || '')}</p></${tag}>`)
        }
        return `<tr>${rendered.join('')}</tr>`
      }
      const rowsHtml = [
        renderRow(headers, true),
        ...bodyRows.map((r) => renderRow(r, false))
      ].join('')
      htmlBlocks.push(`<table><tbody>${rowsHtml}</tbody></table>`)
      continue
    }

    // Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      htmlBlocks.push('<hr>')
      i += 1
      continue
    }

    // Heading #..######
    const hMatch = /^(#{1,6})\s+(.+?)\s*#*$/.exec(trimmed)
    if (hMatch) {
      const level = Math.min(3, hMatch[1].length)
      const rawHeading = hMatch[2].trim()
      if (hMatch[1].length === 1 && !extractedTitle) {
        extractedTitle = rawHeading.replace(/[*_`~]/g, '').trim()
      }
      if (hMatch[1].length === 1 && stripFirstH1 && !firstH1Stripped) {
        firstH1Stripped = true
        i += 1
        continue
      }
      htmlBlocks.push(`<h${level}>${parseInline(rawHeading)}</h${level}>`)
      i += 1
      continue
    }

    // Blockquote >
    if (/^>\s?/.test(trimmed)) {
      const quoteLines = []
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      const quoteParagraphs = quoteLines
        .join('\n')
        .split(/\n{2,}/)
        .map((p) => `<p>${parseInline(p.replace(/\n/g, '<br>'))}</p>`)
        .join('')
      htmlBlocks.push(`<blockquote>${quoteParagraphs}</blockquote>`)
      continue
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^[-*+]\s+/, '')
        items.push(`<li><p>${parseInline(itemText)}</p></li>`)
        i += 1
      }
      htmlBlocks.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const itemText = lines[i].trim().replace(/^\d+[.)]\s+/, '')
        items.push(`<li><p>${parseInline(itemText)}</p></li>`)
        i += 1
      }
      htmlBlocks.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    // Regular paragraph (consume consecutive non-special lines)
    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^:::\s*callout\b/i.test(lines[i].trim()) &&
      !/^```/.test(lines[i].trim()) &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !/^>\s?/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !/^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    if (paraLines.length) {
      htmlBlocks.push(`<p>${parseInline(paraLines.join(' '))}</p>`)
    } else {
      i += 1
    }
  }

  const html = htmlBlocks.join('')
  const plainFirstPara = (() => {
    const m = /<p>([\s\S]*?)<\/p>/i.exec(html)
    if (!m) return ''
    return m[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  })()
  const excerptSource = meta.description || meta.excerpt || plainFirstPara
  const excerpt = excerptSource.length > 240 ? `${excerptSource.slice(0, 237)}...` : excerptSource

  const rawTags = meta.tags || meta.tag || ''
  const tagNames = rawTags
    ? rawTags.split(',').map((t) => t.trim()).filter(Boolean)
    : []

  const rawStatus = (meta.status || '').toLowerCase()
  const validStatus = ['draft', 'published', 'scheduled'].includes(rawStatus) ? rawStatus : undefined

  return {
    title: extractedTitle,
    slug: meta.slug || '',
    excerpt,
    authorName: meta.author || meta.authorname || meta.author_name || '',
    tagNames,
    cover: /^https?:\/\//i.test(meta.cover || '') ? meta.cover.trim() : '',
    metaTitle: meta.metatitle || meta.meta_title || '',
    metaDescription: meta.metadescription || meta.meta_description || meta.description || excerpt,
    metaKeywords: meta.metakeywords || meta.meta_keywords || meta.keywords || '',
    noindex: parseBool(meta.noindex),
    pinned: parseBool(meta.pinned),
    status: validStatus,
    publishedAt: meta.publishedat || meta.published_at || meta.date || '',
    html
  }
}

export function looksLikeMarkdown(text = '') {
  if (!text || text.length < 5) return false
  const lines = String(text).replace(/\r\n/g, '\n').split('\n')
  for (let i = 0; i < lines.length - 1; i++) {
    if (lines[i].includes('|') && isTableSeparatorLine(lines[i + 1])) return true
  }
  return /^(#{1,6}\s|```|[-*+]\s+\*\*|\d+\.\s+\*\*)/m.test(text)
}

export function tsvToTableHtml(text = '') {
  const lines = String(text).replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0)
  if (lines.length < 2) return null
  if (!lines.every((l) => l.includes('\t'))) return null
  const rows = lines.map((l) => l.split('\t'))
  const colCount = Math.max(...rows.map((r) => r.length))
  if (colCount < 2) return null

  const trs = rows.map((cells, rIdx) => {
    const tag = rIdx === 0 ? 'th' : 'td'
    const tds = Array.from({ length: colCount }, (_, cIdx) => (
      `<${tag}><p>${escapeHtml((cells[cIdx] || '').trim())}</p></${tag}>`
    )).join('')
    return `<tr>${tds}</tr>`
  }).join('')

  return `<table><tbody>${trs}</tbody></table>`
}
