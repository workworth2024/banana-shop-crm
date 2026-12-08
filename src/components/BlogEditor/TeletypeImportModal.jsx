import { useRef, useState } from 'react'
import { X, Link2, Loader2, FileUp, FileText, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { importBlogPostFromTeletype } from '../../api/blog'
import { markdownToHtml } from '../../utils/markdownImport'
import { downloadArticleMdTemplate } from '../../utils/articleMdTemplate'

function TeletypeImportModal({ onCancel, onImported }) {
  const [sourceTab, setSourceTab] = useState('teletype') // 'teletype' | 'markdown'
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [mdFile, setMdFile] = useState(null)
  const [stripH1, setStripH1] = useState(true)
  const fileRef = useRef(null)

  const handleImportTeletype = async () => {
    if (!url.trim()) return
    setLoading(true)
    try {
      const res = await importBlogPostFromTeletype(url.trim())
      onImported(res.data)
      toast.success('Статья импортирована из Teletype — проверьте поля перед сохранением')
    } catch (err) {
      toast.error(err.message || 'Не удалось импортировать статью')
    } finally {
      setLoading(false)
    }
  }

  const handleImportMarkdown = async () => {
    if (!mdFile) return
    setLoading(true)
    try {
      const raw = await mdFile.text()
      const parsed = markdownToHtml(raw, { stripFirstH1: stripH1 })
      if (!parsed.html && !parsed.title) {
        toast.error('Файл пуст или не удалось распознать Markdown')
        return
      }
      onImported(parsed)
      toast.success(`Импортирован файл ${mdFile.name}`)
    } catch {
      toast.error('Не удалось прочитать .md файл')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = sourceTab === 'teletype' ? Boolean(url.trim()) && !loading : Boolean(mdFile) && !loading

  return (
    <div
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && !loading) onCancel() }}
    >
      <div style={{ background: 'white', borderRadius: '14px', width: '520px', maxWidth: '100%', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.1rem 1.25rem', borderBottom: '1px solid #e5e7eb' }}>
          <div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#111' }}>Импорт статьи</div>
            <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: 2 }}>
              Загрузите статью по ссылке Teletype или напрямую из Markdown-файла (.md)
            </div>
          </div>
          <button type="button" onClick={onCancel} disabled={loading} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
          <button
            type="button"
            onClick={() => setSourceTab('teletype')}
            style={{
              flex: 1, padding: '0.7rem 1rem', border: 'none', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700,
              backgroundColor: sourceTab === 'teletype' ? 'white' : 'transparent',
              color: sourceTab === 'teletype' ? '#111827' : '#6b7280',
              borderBottom: sourceTab === 'teletype' ? '2.5px solid #7c3aed' : '2.5px solid transparent'
            }}
          >
            Из Teletype (ссылка)
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('markdown')}
            style={{
              flex: 1, padding: '0.7rem 1rem', border: 'none', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700,
              backgroundColor: sourceTab === 'markdown' ? 'white' : 'transparent',
              color: sourceTab === 'markdown' ? '#111827' : '#6b7280',
              borderBottom: sourceTab === 'markdown' ? '2.5px solid #7c3aed' : '2.5px solid transparent'
            }}
          >
            Из файла .md (Markdown)
          </button>
        </div>

        {sourceTab === 'teletype' ? (
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ position: 'relative' }}>
              <Link2 size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
              <input
                type="url"
                autoFocus
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleImportTeletype() }}
                placeholder="https://teletype.in/@username/article-slug"
                style={{ paddingLeft: '2.4rem' }}
                disabled={loading}
              />
            </div>
            <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: 0 }}>
              Картинки перезаливаются на наш storage — teletype.in не используется как хостинг. Первая картинка статьи станет обложкой.
            </p>
          </div>
        ) : (
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.7rem 0.9rem', borderRadius: '10px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '0.78rem', color: '#4c1d95', lineHeight: 1.4 }}>
                <strong>Шаблон .md со всеми полями</strong>
                <div style={{ color: '#6d28d9' }}>Meta Title, Description, Keywords, Slug, Теги, Таблицы и правила H2/H3</div>
              </div>
              <button
                type="button"
                onClick={downloadArticleMdTemplate}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.48rem 0.85rem', borderRadius: '8px', border: '1px solid #7c3aed', backgroundColor: 'white', color: '#6d28d9', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                <Download size={14} /> Скачать шаблон .md
              </button>
            </div>

            <div
              onClick={() => !loading && fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files?.[0]
                if (f) setMdFile(f)
              }}
              style={{
                border: '2px dashed #c4b5fd', borderRadius: '12px', padding: '1.5rem 1rem',
                backgroundColor: mdFile ? '#faf5ff' : '#fcfcfd', cursor: 'pointer',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', textAlign: 'center'
              }}
            >
              {mdFile ? (
                <>
                  <FileText size={26} color="#7c3aed" />
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#111827' }}>{mdFile.name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Нажмите или перетащите другой файл, чтобы заменить</div>
                </>
              ) : (
                <>
                  <FileUp size={26} color="#7c3aed" />
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#374151' }}>Выберите или перетащите .md файл</div>
                  <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Поддерживаются заголовки, списки, ссылки, код и Markdown-таблицы</div>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                style={{ display: 'none' }}
                onChange={(e) => setMdFile(e.target.files?.[0] || null)}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={stripH1}
                onChange={(e) => setStripH1(e.target.checked)}
                style={{ width: 'auto' }}
              />
              Вынести первый заголовок <code># H1</code> в поле «Заголовок статьи» (чтобы не дублировался в тексте)
            </label>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', padding: '1rem 1.25rem', borderTop: '1px solid #e5e7eb' }}>
          <button type="button" onClick={onCancel} disabled={loading} style={{ padding: '0.55rem 1rem', background: '#f3f4f6', color: '#374151', border: '1px solid #e5e7eb', borderRadius: '9px', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
            Отмена
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={sourceTab === 'teletype' ? handleImportTeletype : handleImportMarkdown}
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 1.1rem', background: canSubmit ? '#7c3aed' : '#c4b5fd', color: 'white', border: 'none', borderRadius: '9px', fontSize: '0.85rem', fontWeight: 600, cursor: canSubmit ? 'pointer' : 'not-allowed' }}
          >
            {loading && <Loader2 size={15} className="spin" />}
            {loading ? 'Импортируем...' : 'Импортировать'}
          </button>
        </div>
      </div>

      <style>{`
        .spin { animation: teletype-spin 0.8s linear infinite; }
        @keyframes teletype-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}

export default TeletypeImportModal
