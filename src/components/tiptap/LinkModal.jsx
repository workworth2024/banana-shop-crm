import { useState } from 'react'
import { X, Link as LinkIcon, Unlink } from 'lucide-react'

export default function LinkModal({ initialUrl = '', hasLink = false, onSave, onRemove, onCancel }) {
  const [url, setUrl] = useState(initialUrl)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!url.trim()) {
      onRemove()
    } else {
      onSave(url.trim())
    }
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 350, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      <form
        onSubmit={handleSubmit}
        style={{ background: 'white', borderRadius: '14px', width: '480px', maxWidth: '100%', overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.25)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
            <LinkIcon size={18} />
            {hasLink ? 'Редактировать или удалить ссылку' : 'Вставить ссылку'}
          </div>
          <button type="button" onClick={onCancel} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#374151' }}>URL адрес ссылки</label>
          <input
            autoFocus
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com или /ru/services/google-ads"
          />
          <p style={{ margin: 0, fontSize: '0.76rem', color: '#6b7280' }}>
            Чтобы убрать ссылку с текста, нажмите красную кнопку «Убрать ссылку» ниже (или очистите поле и нажмите «Сохранить»).
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', padding: '0.95rem 1.25rem', borderTop: '1px solid #e5e7eb', backgroundColor: '#f9fafb', flexWrap: 'wrap' }}>
          <div>
            {(hasLink || initialUrl) && (
              <button
                type="button"
                onClick={onRemove}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.55rem 0.95rem', background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '9px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <Unlink size={15} /> Убрать ссылку
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', marginLeft: 'auto' }}>
            <button
              type="button"
              onClick={onCancel}
              style={{ padding: '0.55rem 1rem', background: 'white', color: '#374151', border: '1px solid #d1d5db', borderRadius: '9px', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Отмена
            </button>
            <button
              type="submit"
              style={{ padding: '0.55rem 1.1rem', background: '#1f2937', color: 'white', border: 'none', borderRadius: '9px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Сохранить
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
