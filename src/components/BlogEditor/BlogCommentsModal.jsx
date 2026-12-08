import { useState, useEffect, useCallback } from 'react';
import { X, Trash2, MessageSquare } from 'lucide-react';
import { getBlogComments, deleteBlogComment } from '../../api/blogComments';
import { useConfirm } from '../ConfirmDialog';
import toast from 'react-hot-toast';

// postId = null shows comments across every post (used from a "see all comments" entry
// point if one is ever added); when given a specific post it's pre-filtered to just that one.
const BlogCommentsModal = ({ postId, postTitle, onClose, onCountChange }) => {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { confirm, ConfirmNode } = useConfirm();

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: 1, limit: 100 });
      if (postId) params.set('postId', postId);
      const res = await getBlogComments(params);
      setComments(res.data.items);
    } catch (err) {
      toast.error(err.message || 'Ошибка загрузки комментариев');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => { fetchComments(); }, [fetchComments]);

  const handleDelete = async (id) => {
    const ok = await confirm('Удалить этот комментарий безвозвратно?');
    if (!ok) return;
    try {
      await deleteBlogComment(id);
      setComments((list) => list.filter((c) => c._id !== id));
      onCountChange?.(-1);
      toast.success('Комментарий удалён');
    } catch (err) {
      toast.error(err.message || 'Ошибка удаления');
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {ConfirmNode}
      <div style={{ background: 'white', borderRadius: '16px', width: '680px', maxWidth: '100%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.25rem 1.5rem', borderBottom: '1px solid #e5e7eb' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={18} /> Комментарии
            </h2>
            {postTitle && <p style={{ margin: '0.3rem 0 0', fontSize: '0.82rem', color: '#9ca3af' }}>{postTitle}</p>}
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
        </div>

        <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <p style={{ textAlign: 'center', color: '#9ca3af' }}>Загрузка...</p>
          ) : comments.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#9ca3af' }}>Комментариев нет</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {comments.map((c) => (
                <div key={c._id} style={{ border: '1px solid #f3f4f6', borderRadius: '12px', padding: '0.9rem 1.1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '0.875rem', color: '#111827' }}>{c.authorName}</div>
                      <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                        {new Date(c.createdAt).toLocaleString('ru-RU')}
                        {!postId && c.postId && <> · {c.postId.title} ({c.postId.lang?.toUpperCase()})</>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(c._id)}
                      title="Удалить"
                      style={{ padding: '0.4rem', backgroundColor: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer', flexShrink: 0 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p style={{ margin: '0.6rem 0 0', fontSize: '0.875rem', color: '#374151', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{c.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogCommentsModal;
