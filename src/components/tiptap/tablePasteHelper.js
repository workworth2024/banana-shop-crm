import { DOMParser as PmDOMParser } from '@tiptap/pm/model'
import { TableKit } from '@tiptap/extension-table'
import { looksLikeMarkdown, markdownToHtml, tsvToTableHtml } from '../../utils/markdownImport'

export const createTableExtensions = () => [
  TableKit.configure({
    table: {
      resizable: true
    }
  })
]

// Cleans pasted HTML from Google Docs, MS Word, Excel, Notion & web pages so
// tables, header rows, colspan/rowspan and cell alignments survive faithfully
// instead of breaking or inheriting fixed pixel widths / wrapper bold tags.
export function normalizePastedHtml(rawHtml = '') {
  if (!rawHtml || typeof DOMParser === 'undefined') return rawHtml
  try {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html')

    // Google Docs wraps clipboard HTML in <b id="docs-internal-guid-..." style="font-weight:normal">
    doc.querySelectorAll('b[id^="docs-internal-guid-"]').forEach((b) => {
      const parent = b.parentNode
      if (!parent) return
      while (b.firstChild) parent.insertBefore(b.firstChild, b)
      parent.removeChild(b)
    })

    // Normalize body H1 headings pasted from Google Docs / Word:
    // If the pasted document uses H1 for section headings, shift H1 -> H2 (and H2 -> H3)
    // because the blog/manual page header already renders the main H1 title, and H2/H3
    // drive the clean 2-level Table of Contents sidebar on the client.
    const h1List = Array.from(doc.body.querySelectorAll('h1'))
    if (h1List.length >= 2) {
      doc.body.querySelectorAll('h2').forEach((h2) => {
        const h3 = doc.createElement('h3')
        while (h2.firstChild) h3.appendChild(h2.firstChild)
        h2.replaceWith(h3)
      })
      h1List.forEach((h1) => {
        const h2 = doc.createElement('h2')
        while (h1.firstChild) h2.appendChild(h1.firstChild)
        h1.replaceWith(h2)
      })
    }

    doc.querySelectorAll('table').forEach((table) => {
      // Remove fixed-width colgroup specs from Docs/Excel so columns stay responsive
      table.querySelectorAll('colgroup, col').forEach((c) => c.remove())
      table.removeAttribute('width')
      table.removeAttribute('style')
      table.removeAttribute('bgcolor')

      const rows = Array.from(table.querySelectorAll('tr'))
      rows.forEach((tr, rIdx) => {
        tr.removeAttribute('style')
        tr.removeAttribute('height')
        tr.removeAttribute('bgcolor')
        const inThead = tr.parentElement?.tagName?.toLowerCase() === 'thead'
        const cells = Array.from(tr.children).filter((el) => /^(td|th)$/i.test(el.tagName))

        // Check if every non-empty cell in row 0 is bold (via <strong>/<b> OR Google Docs <span style="font-weight:700">)
        const allBoldFirstRow = rIdx === 0 && cells.length > 1 && cells.every((c) => {
          const text = (c.textContent || '').trim()
          if (!text) return true
          const boldTag = c.querySelector('strong, b')
          if (boldTag && (boldTag.textContent || '').trim() === text) return true
          const fw = c.style?.fontWeight || ''
          if (fw === 'bold' || Number(fw) >= 600) return true
          const spans = Array.from(c.querySelectorAll('span'))
          if (spans.length > 0 && spans.every((s) => {
            const sText = (s.textContent || '').trim()
            if (!sText) return true
            const sFw = s.style?.fontWeight || ''
            return sFw === 'bold' || Number(sFw) >= 600
          })) return true
          return false
        })

        const isHeaderRow = inThead || allBoldFirstRow || cells.every((c) => c.tagName.toLowerCase() === 'th')

        cells.forEach((cell) => {
          const align = cell.getAttribute('align') || cell.style?.textAlign || ''
          const colspan = cell.getAttribute('colspan')
          const rowspan = cell.getAttribute('rowspan')

          let targetCell = cell
          if (isHeaderRow && cell.tagName.toLowerCase() === 'td') {
            const th = doc.createElement('th')
            while (cell.firstChild) th.appendChild(cell.firstChild)
            cell.replaceWith(th)
            targetCell = th
          }

          targetCell.removeAttribute('width')
          targetCell.removeAttribute('height')
          targetCell.removeAttribute('style')
          targetCell.removeAttribute('class')
          targetCell.removeAttribute('bgcolor')
          if (colspan && Number(colspan) > 1) targetCell.setAttribute('colspan', colspan)
          if (rowspan && Number(rowspan) > 1) targetCell.setAttribute('rowspan', rowspan)

          // Strip copied text/background colors & highlight marks inside table headers
          // (and background colors on any table cell spans) so dark-bg/white-text Docs/Excel
          // headers never paste with unreadable or clashing colors.
          targetCell.querySelectorAll('*').forEach((inner) => {
            inner.removeAttribute('bgcolor')
            inner.removeAttribute('color')
            if (inner.style) {
              inner.style.removeProperty('background')
              inner.style.removeProperty('background-color')
              if (isHeaderRow || targetCell.tagName.toLowerCase() === 'th') {
                inner.style.removeProperty('color')
              }
              if (!inner.getAttribute('style')?.trim()) {
                inner.removeAttribute('style')
              }
            }
          })

          if (isHeaderRow || targetCell.tagName.toLowerCase() === 'th') {
            targetCell.querySelectorAll('mark').forEach((m) => {
              const parent = m.parentNode
              if (!parent) return
              while (m.firstChild) parent.insertBefore(m.firstChild, m)
              parent.removeChild(m)
            })
          }

          if (align && /^(left|center|right|justify)$/i.test(align)) {
            targetCell.querySelectorAll('p').forEach((p) => {
              p.style.textAlign = align.toLowerCase()
            })
            if (!targetCell.querySelector('p')) {
              const p = doc.createElement('p')
              p.style.textAlign = align.toLowerCase()
              while (targetCell.firstChild) p.appendChild(targetCell.firstChild)
              targetCell.appendChild(p)
            }
          }
        })
      })
    })

    return doc.body.innerHTML
  } catch {
    return rawHtml
  }
}

function insertHtmlSlice(view, html) {
  const wrap = document.createElement('div')
  wrap.innerHTML = html
  const slice = PmDOMParser.fromSchema(view.state.schema).parseSlice(wrap)
  view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView())
}

export function createRichEditorProps() {
  return {
    transformPastedHTML(html) {
      return normalizePastedHtml(html)
    },
    handlePaste(view, event) {
      const dt = event.clipboardData
      if (!dt) return false
      const htmlData = dt.getData('text/html')
      const textData = dt.getData('text/plain')

      // When pasting plain text (from .md files, VS Code, Notepad, TSV spreadsheets) with no HTML:
      if (!htmlData && textData) {
        const tsvHtml = tsvToTableHtml(textData)
        if (tsvHtml) {
          event.preventDefault()
          insertHtmlSlice(view, tsvHtml)
          return true
        }
        if (looksLikeMarkdown(textData)) {
          const parsed = markdownToHtml(textData, { stripFirstH1: false })
          if (parsed.html) {
            event.preventDefault()
            insertHtmlSlice(view, parsed.html)
            return true
          }
        }
      }
      return false
    }
  }
}

export const EDITOR_TABLE_CSS = `
  .tiptap table,
  .raw-html-block__preview table {
    width: 100%;
    border-collapse: collapse;
    margin: 1.25em 0;
    table-layout: auto;
    overflow: hidden;
    border-radius: 10px;
    border: 1px solid #d1d5db;
    font-size: 0.94rem;
  }
  .tiptap th,
  .tiptap td,
  .raw-html-block__preview th,
  .raw-html-block__preview td {
    border: 1px solid #e5e7eb;
    padding: 0.65rem 0.85rem;
    vertical-align: top;
    text-align: left;
    min-width: 70px;
    position: relative;
  }
  .tiptap th,
  .raw-html-block__preview th {
    background-color: #f8fafc;
    font-weight: 700;
    color: #111827;
  }
  .tiptap tr:nth-child(even) td,
  .raw-html-block__preview tr:nth-child(even) td {
    background-color: #fafafa;
  }
  .tiptap th p,
  .tiptap td p {
    margin: 0;
  }
  .tiptap th p + p,
  .tiptap td p + p {
    margin-top: 0.4em;
  }
  .tiptap .selectedCell::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(234, 179, 8, 0.18);
    pointer-events: none;
  }
  .tiptap .column-resize-handle {
    position: absolute;
    right: -2px;
    top: 0;
    bottom: -2px;
    width: 4px;
    background-color: #eab308;
    pointer-events: none;
  }
  .tiptap .tableWrapper {
    overflow-x: auto;
    margin: 1.25em 0;
  }
  .tiptap .tableWrapper table {
    margin: 0;
  }
  .tiptap pre {
    background: #1f2937;
    color: #e5e7eb;
    padding: 1rem 1.25rem;
    border-radius: 10px;
    overflow-x: auto;
    margin: 1.25em 0;
  }
  .tiptap code {
    background: #f3f4f6;
    padding: 2px 5px;
    border-radius: 4px;
    font-family: monospace;
    font-size: 0.9em;
  }
  .tiptap pre code {
    background: none;
    padding: 0;
    color: inherit;
  }
`
