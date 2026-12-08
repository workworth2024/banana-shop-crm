import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, FileText, Files, RotateCcw, Layers, Cpu, Globe, ChevronDown, ChevronRight, ExternalLink, Sparkles, Image as ImageIcon } from 'lucide-react';
import {
  getSeoTemplates, createSeoTemplate, updateSeoTemplate, deleteSeoTemplate,
  getSeoPages, saveSeoPage, resetSeoPage,
  getGoogleAdsVerticals, createGoogleAdsVertical, updateGoogleAdsVertical, deleteGoogleAdsVertical
} from '../api/seo';
import { useAuthStore } from '../stores/authStore';
import { useConfirm } from '../components/ConfirmDialog';
import { ImageUploadInput } from '../components/FileUploadInput';
import SeoFieldsSection from '../components/SeoFields/SeoFieldsSection';
import SerpPreview from '../components/SeoFields/SerpPreview';
import { emptySeo } from '../components/SeoFields/seoDefaults';
import { clientSlugify } from '../components/SeoFields/seoSlugify';
import { computeSeoScore, SEO_LEVEL_COLORS } from '../components/SeoFields/seoScore';
import { resolveMediaUrl } from '../utils/mediaUrl';
import toast from 'react-hot-toast';

const SITE_URL = 'banana-traff-shop.com';

const Seo = () => {
  const [tab, setTab] = useState('templates');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h1 style={{ fontSize: '1.875rem', fontWeight: '700', color: 'var(--text-main)' }}>SEO</h1>
        <p style={{ color: 'var(--text-dim)', marginTop: '0.25rem' }}>Шаблоны мета-тегов, общие страницы, Вертикали, Типы аккаунтов и ГЕО Google Ads</p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
        <TabButton active={tab === 'templates'} onClick={() => setTab('templates')} icon={Files} label="Шаблоны" />
        <TabButton active={tab === 'pages'} onClick={() => setTab('pages')} icon={FileText} label="Страницы" />
        <TabButton active={tab === 'verticals'} onClick={() => setTab('verticals')} icon={Layers} label="Вертикали" />
        <TabButton active={tab === 'account-types'} onClick={() => setTab('account-types')} icon={Cpu} label="Типы аккаунтов" />
        <TabButton active={tab === 'geos'} onClick={() => setTab('geos')} icon={Globe} label="Гео" />
      </div>

      {tab === 'templates' && <SeoTemplatesTab />}
      {tab === 'pages' && <SeoPagesTab />}
      {tab === 'verticals' && (
        <SeoGoogleAdsTab
          key="vertical"
          kind="vertical"
          singularLabel="вертикаль"
          createBtnLabel="Новая вертикаль"
        />
      )}
      {tab === 'account-types' && (
        <SeoGoogleAdsTab
          key="account_type"
          kind="account_type"
          singularLabel="тип аккаунта"
          createBtnLabel="Новый тип аккаунта"
        />
      )}
      {tab === 'geos' && (
        <SeoGoogleAdsTab
          key="geo"
          kind="geo"
          singularLabel="гео"
          createBtnLabel="Новое ГЕО"
        />
      )}
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    style={{
      display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem',
      background: 'none', border: 'none', borderBottom: active ? '2.5px solid var(--primary)' : '2.5px solid transparent',
      color: active ? 'var(--text-main)' : '#9ca3af', fontWeight: active ? 700 : 500, cursor: 'pointer', fontSize: '0.9rem'
    }}
  >
    {React.createElement(icon, { size: 16 })} {label}
  </button>
);

const SeoTemplatesTab = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [seo, setSeo] = useState(emptySeo());
  const { user } = useAuthStore();
  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const { confirm, ConfirmNode } = useConfirm();

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSeoTemplates(search);
      setTemplates(data.templates || []);
    } catch (err) {
      toast.error(err.message || 'Ошибка загрузки шаблонов');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const id = setTimeout(fetchTemplates, 300);
    return () => clearTimeout(id);
  }, [fetchTemplates]);

  const openModal = (template = null) => {
    if (template) {
      setEditing(template);
      setName(template.name);
      setSeo(template.seo || emptySeo());
    } else {
      setEditing(null);
      setName('');
      setSeo(emptySeo());
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Укажите название шаблона');
      return;
    }
    try {
      if (editing) {
        await updateSeoTemplate(editing._id, { name, seo });
        toast.success('Шаблон изменён');
      } else {
        await createSeoTemplate({ name, seo });
        toast.success('Шаблон создан');
      }
      setShowModal(false);
      fetchTemplates();
    } catch (err) {
      toast.error(err.message || 'Ошибка сохранения');
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm('Удалить этот шаблон безвозвратно?');
    if (!ok) return;
    try {
      await deleteSeoTemplate(id);
      fetchTemplates();
      toast.success('Шаблон удалён');
    } catch (err) {
      toast.error(err.message || 'Ошибка удаления');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {ConfirmNode}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input type="text" placeholder="Поиск по названию..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '2.5rem' }} />
        </div>
        {canManage && (
          <button onClick={() => openModal()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={20} /> Новый шаблон
          </button>
        )}
      </div>

      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
          <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
            <tr>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Название</th>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Meta Title</th>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Meta Description</th>
              <th style={{ width: '110px', padding: '1rem 1.5rem', textAlign: 'right' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>Загрузка...</td></tr>
            ) : templates.length === 0 ? (
              <tr><td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>Шаблонов пока нет</td></tr>
            ) : templates.map((t) => (
              <tr key={t._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '1rem 1.5rem', fontWeight: '600', color: 'var(--text-main)' }}>{t.name}</td>
                <td style={{ padding: '1rem 1.5rem', fontSize: '0.8125rem', color: '#6b7280', maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.seo?.metaTitle?.ru || t.seo?.metaTitle?.en || '—'}</td>
                <td style={{ padding: '1rem 1.5rem', fontSize: '0.8125rem', color: '#6b7280', maxWidth: '320px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.seo?.metaDescription?.ru || t.seo?.metaDescription?.en || '—'}</td>
                <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                    <button onClick={() => openModal(t)} style={{ padding: '0.5rem', backgroundColor: '#eff6ff', color: '#2563eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}><Edit2 size={15} /></button>
                    <button onClick={() => handleDelete(t._id)} style={{ padding: '0.5rem', backgroundColor: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer' }}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: '16px', width: '640px', maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #e5e7eb' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0 }}>{editing ? 'Редактировать шаблон' : 'Новый шаблон'}</h2>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.875rem', fontWeight: '500' }}>Название шаблона</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Напр.: Google Ads товар — дефолт" required />
              </div>
              <SeoFieldsSection
                seo={seo}
                onSeoChange={setSeo}
                hideSlug
                hidePreview
                hideTemplatePicker
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1.25rem 1.5rem', borderTop: '1px solid #e5e7eb' }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ backgroundColor: '#f3f4f6', color: '#374151' }}>Отмена</button>
              <button type="submit">Сохранить</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const SeoPagesTab = () => {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [seo, setSeo] = useState(emptySeo());
  const { confirm, ConfirmNode } = useConfirm();

  const fetchPages = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getSeoPages();
      setPages(data.pages || []);
    } catch (err) {
      toast.error(err.message || 'Ошибка загрузки страниц');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPages(); }, [fetchPages]);

  const openModal = (page) => {
    setEditing(page);
    setSeo(page.seo || emptySeo());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await saveSeoPage({ path: editing.path, seo });
      toast.success('SEO страницы сохранено');
      setEditing(null);
      fetchPages();
    } catch (err) {
      toast.error(err.message || 'Ошибка сохранения');
    }
  };

  const handleReset = async (path) => {
    const ok = await confirm('Сбросить SEO этой страницы к значениям по умолчанию?');
    if (!ok) return;
    try {
      await resetSeoPage(path);
      toast.success('Сброшено');
      fetchPages();
    } catch (err) {
      toast.error(err.message || 'Ошибка сброса');
    }
  };

  const hasOverride = (page) => !!page.updatedAt;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {ConfirmNode}
      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
          <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
            <tr>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Страница</th>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Путь</th>
              <th style={{ padding: '1rem 1.5rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Статус</th>
              <th style={{ width: '140px', padding: '1rem 1.5rem', textAlign: 'right' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="4" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>Загрузка...</td></tr>
            ) : pages.map((p) => (
              <tr key={p.path} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '1rem 1.5rem', fontWeight: '600', color: 'var(--text-main)' }}>{p.label}</td>
                <td style={{ padding: '1rem 1.5rem', fontSize: '0.8125rem', color: '#6b7280', fontFamily: 'monospace' }}>{p.path}</td>
                <td style={{ padding: '1rem 1.5rem' }}>
                  <span style={{ padding: '0.25rem 0.75rem', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', backgroundColor: hasOverride(p) ? '#dcfce7' : '#f3f4f6', color: hasOverride(p) ? '#166534' : '#9ca3af' }}>
                    {hasOverride(p) ? 'Настроено' : 'По умолчанию'}
                  </span>
                </td>
                <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                    <button onClick={() => openModal(p)} style={{ padding: '0.5rem', backgroundColor: '#eff6ff', color: '#2563eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}><Edit2 size={15} /></button>
                    {hasOverride(p) && (
                      <button onClick={() => handleReset(p.path)} title="Сбросить" style={{ padding: '0.5rem', backgroundColor: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer' }}><RotateCcw size={15} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }} onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <form onSubmit={handleSave} style={{ background: 'white', borderRadius: '16px', width: '640px', maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #e5e7eb' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0 }}>{editing.label}</h2>
              <button type="button" onClick={() => setEditing(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>
            <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <SeoFieldsSection
                seo={seo}
                onSeoChange={setSeo}
                hideSlug
                previewBase={`${SITE_URL}${editing.path}`}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1.25rem 1.5rem', borderTop: '1px solid #e5e7eb' }}>
              <button type="button" onClick={() => setEditing(null)} style={{ backgroundColor: '#f3f4f6', color: '#374151' }}>Отмена</button>
              <button type="submit">Сохранить</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const emptyVerticalForm = (parentId = '', defaultGeoCode = '') => ({
  parentId: parentId || '',
  geoCode: defaultGeoCode || '',
  titleRu: '',
  titleEn: '',
  subtitleRu: '',
  subtitleEn: '',
  h1Ru: '',
  h1En: '',
  seoTextRu: '',
  seoTextEn: '',
  slug: '',
  order: 0,
  isActive: true,
  seo: emptySeo()
});

const hasSeoFilled = (seo) => Boolean(
  seo?.metaTitle?.ru || seo?.metaTitle?.en ||
  seo?.metaDescription?.ru || seo?.metaDescription?.en ||
  seo?.metaKeywords?.ru || seo?.metaKeywords?.en
);

const SeoGoogleAdsTab = ({ kind = 'vertical', singularLabel = 'вертикаль', createBtnLabel = 'Новая вертикаль' }) => {
  const [verticals, setVerticals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyVerticalForm());
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugError, setSlugError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [templateOpen, setTemplateOpen] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateResults, setTemplateResults] = useState([]);
  const [templateLoading, setTemplateLoading] = useState(false);

  const { user } = useAuthStore();
  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const { confirm, ConfirmNode } = useConfirm();

  const fetchVerticals = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getGoogleAdsVerticals(kind);
      const list = data.verticals || [];
      setVerticals(list);
      setExpanded((prev) => {
        const next = { ...prev };
        for (const v of list) {
          if (next[v._id] === undefined && (v.children?.length || 0) > 0) {
            next[v._id] = true;
          }
        }
        return next;
      });
    } catch (err) {
      toast.error(err.message || 'Ошибка загрузки разделов Google Ads');
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => { fetchVerticals(); }, [fetchVerticals]);

  const toggleExpand = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const openCreateModal = (parentId = '') => {
    setEditing(null);
    const parent = verticals.find((v) => String(v._id) === String(parentId));
    const nextOrder = parentId
      ? ((parent?.children?.length || 0) + 1)
      : (verticals.length + 1);
    setForm({ ...emptyVerticalForm(parentId, parent?.geoCode || ''), order: nextOrder });
    setSlugTouched(false);
    setSlugError('');
    setImageFile(null);
    setRemoveImage(false);
    setTemplateOpen(false);
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditing(item);
    setForm({
      parentId: item.parentId ? String(item.parentId) : '',
      geoCode: item.geoCode || '',
      titleRu: item.title?.ru || '',
      titleEn: item.title?.en || '',
      subtitleRu: item.subtitle?.ru || '',
      subtitleEn: item.subtitle?.en || '',
      h1Ru: item.h1?.ru || '',
      h1En: item.h1?.en || '',
      seoTextRu: item.seoText?.ru || '',
      seoTextEn: item.seoText?.en || '',
      slug: item.slug || '',
      order: item.order ?? 0,
      isActive: item.isActive !== false,
      seo: {
        metaTitle: { ru: item.seo?.metaTitle?.ru || '', en: item.seo?.metaTitle?.en || '' },
        metaDescription: { ru: item.seo?.metaDescription?.ru || '', en: item.seo?.metaDescription?.en || '' },
        metaKeywords: { ru: item.seo?.metaKeywords?.ru || '', en: item.seo?.metaKeywords?.en || '' }
      }
    });
    setSlugTouched(true);
    setSlugError('');
    setImageFile(null);
    setRemoveImage(false);
    setTemplateOpen(false);
    setShowModal(true);
  };

  const handleTitleChange = (lang, val) => {
    setForm((prev) => {
      const next = { ...prev, [lang === 'ru' ? 'titleRu' : 'titleEn']: val };
      if (!slugTouched) {
        next.slug = clientSlugify(next.titleEn || next.titleRu || '');
      }
      return next;
    });
  };

  const handleSlugChange = (val) => {
    setSlugTouched(true);
    setSlugError('');
    setForm((prev) => ({ ...prev, slug: clientSlugify(val) }));
  };

  const updateSeoField = (field, lang, val) => {
    setForm((prev) => ({
      ...prev,
      seo: {
        ...prev.seo,
        [field]: {
          ...(prev.seo?.[field] || { ru: '', en: '' }),
          [lang]: val
        }
      }
    }));
  };

  const searchTemplates = async (q) => {
    setTemplateSearch(q);
    setTemplateLoading(true);
    try {
      const data = await getSeoTemplates(q);
      setTemplateResults(data.templates || []);
    } catch {
      setTemplateResults([]);
    } finally {
      setTemplateLoading(false);
    }
  };

  const applyTemplate = (tpl) => {
    setForm((prev) => ({
      ...prev,
      seo: {
        metaTitle: { ru: tpl.seo?.metaTitle?.ru || '', en: tpl.seo?.metaTitle?.en || '' },
        metaDescription: { ru: tpl.seo?.metaDescription?.ru || '', en: tpl.seo?.metaDescription?.en || '' },
        metaKeywords: { ru: tpl.seo?.metaKeywords?.ru || '', en: tpl.seo?.metaKeywords?.en || '' }
      }
    }));
    setTemplateOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titleRu.trim() && !form.titleEn.trim()) {
      toast.error('Укажите название хотя бы на одном языке');
      return;
    }
    const finalSlug = clientSlugify(form.slug || form.titleEn || form.titleRu);
    if (!finalSlug) {
      setSlugError('Укажите корректный slug (латиница / цифры)');
      return;
    }

    const fd = new FormData();
    fd.append('kind', kind);
    fd.append('geoCode', (form.geoCode || '').trim().toUpperCase());
    fd.append('parentId', form.parentId || '');
    fd.append('title.ru', form.titleRu.trim());
    fd.append('title.en', form.titleEn.trim());
    fd.append('subtitle.ru', (form.subtitleRu || '').trim());
    fd.append('subtitle.en', (form.subtitleEn || '').trim());
    fd.append('h1.ru', (form.h1Ru || '').trim());
    fd.append('h1.en', (form.h1En || '').trim());
    fd.append('seoText.ru', (form.seoTextRu || '').trim());
    fd.append('seoText.en', (form.seoTextEn || '').trim());
    fd.append('slug', finalSlug);
    fd.append('order', String(Number(form.order) || 0));
    fd.append('isActive', form.isActive ? 'true' : 'false');
    fd.append('seo', JSON.stringify(form.seo || emptySeo()));
    if (imageFile) {
      fd.append('image', imageFile);
    } else if (removeImage) {
      fd.append('removeImage', 'true');
    }

    setSaving(true);
    setSlugError('');
    try {
      if (editing) {
        await updateGoogleAdsVertical(editing._id, fd);
        toast.success('Раздел сохранён');
      } else {
        await createGoogleAdsVertical(fd);
        toast.success(form.parentId ? 'Подраздел создан' : 'Вертикаль создана');
        if (form.parentId) setExpanded((prev) => ({ ...prev, [form.parentId]: true }));
      }
      setShowModal(false);
      fetchVerticals();
    } catch (err) {
      if (err.status === 409) {
        setSlugError(err.message);
      } else {
        toast.error(err.message || 'Ошибка сохранения');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item, isRoot) => {
    const childCount = item.children?.length || 0;
    const msg = isRoot && childCount > 0
      ? `Удалить вертикаль «${item.title?.ru || item.title?.en}» и все её подразделы (${childCount})?`
      : `Удалить раздел «${item.title?.ru || item.title?.en}»?`;
    const ok = await confirm(msg);
    if (!ok) return;
    try {
      await deleteGoogleAdsVertical(item._id);
      toast.success('Раздел удалён');
      fetchVerticals();
    } catch (err) {
      toast.error(err.message || 'Ошибка удаления');
    }
  };

  const q = search.trim().toLowerCase();
  const filteredVerticals = !q
    ? verticals
    : verticals
        .map((v) => {
          const selfMatch =
            (v.title?.ru || '').toLowerCase().includes(q) ||
            (v.title?.en || '').toLowerCase().includes(q) ||
            (v.slug || '').toLowerCase().includes(q);
          const matchingChildren = (v.children || []).filter((c) =>
            (c.title?.ru || '').toLowerCase().includes(q) ||
            (c.title?.en || '').toLowerCase().includes(q) ||
            (c.slug || '').toLowerCase().includes(q)
          );
          if (selfMatch) return v;
          if (matchingChildren.length > 0) return { ...v, children: matchingChildren };
          return null;
        })
        .filter(Boolean);

  const selectedParent = verticals.find((v) => String(v._id) === String(form.parentId));
  const previewPath = selectedParent
    ? `/services/google-ads/${selectedParent.slug}/${form.slug || '<slug>'}`
    : `/services/google-ads/${form.slug || '<slug>'}`;

  const seoScore = computeSeoScore({
    title: form.seo?.metaTitle?.ru || form.seo?.metaTitle?.en || form.titleRu || form.titleEn || '',
    description: form.seo?.metaDescription?.ru || form.seo?.metaDescription?.en || '',
    slug: form.slug || '',
    keywords: form.seo?.metaKeywords?.ru || form.seo?.metaKeywords?.en || ''
  });

  const editingHasChildren = Boolean(editing && !editing.parentId && (editing.children?.length || 0) > 0);
  const currentSavedImageUrl = !removeImage ? (editing?.image || '') : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {ConfirmNode}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '260px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            type="text"
            placeholder="Поиск по вертикалям и подразделам..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>
        {canManage && (
          <button onClick={() => openCreateModal('')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={20} /> {createBtnLabel}
          </button>
        )}
      </div>

      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '820px' }}>
          <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
            <tr>
              <th style={{ padding: '1rem 1.25rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Раздел / Вертикаль</th>
              <th style={{ padding: '1rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>RU / EN</th>
              <th style={{ padding: '1rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>URL</th>
              <th style={{ padding: '1rem 1rem', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>SEO</th>
              <th style={{ width: '220px', padding: '1rem 1.25rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>Загрузка...</td></tr>
            ) : filteredVerticals.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>Вертикалей пока нет</td></tr>
            ) : filteredVerticals.map((v) => {
              const children = v.children || [];
              const isOpen = q ? true : !!expanded[v._id];
              const fullPath = `/services/google-ads/${v.slug}`;
              return (
                <React.Fragment key={v._id}>
                  <tr style={{ borderBottom: '1px solid #f3f4f6', backgroundColor: v.isActive === false ? '#fafafa' : 'white' }}>
                    <td style={{ padding: '0.9rem 1.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <button
                          type="button"
                          onClick={() => toggleExpand(v._id)}
                          title={isOpen ? 'Свернуть подразделы' : 'Развернуть подразделы'}
                          style={{
                            width: '28px', height: '28px', padding: 0, borderRadius: '8px', border: '1px solid #e5e7eb',
                            backgroundColor: children.length ? '#f9fafb' : 'transparent', color: '#6b7280',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0
                          }}
                        >
                          {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </button>
                        {v.image ? (
                          <img
                            src={resolveMediaUrl(v.image)}
                            alt={v.title?.ru || v.title?.en || ''}
                            style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0, backgroundColor: '#111827' }}
                          />
                        ) : (
                          <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: '#f3f4f6', color: '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <ImageIcon size={18} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span>{v.title?.ru || v.title?.en}</span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 600, padding: '0.12rem 0.5rem', borderRadius: '999px', backgroundColor: '#fef9c3', color: '#854d0e' }}>
                              {children.length} подразд.
                            </span>
                            {v.isActive === false && (
                              <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.45rem', borderRadius: '6px', backgroundColor: '#fee2e2', color: '#991b1b' }}>Скрыт</span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Порядок: {v.order ?? 0}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.9rem 1rem', fontSize: '0.82rem', color: '#4b5563' }}>
                      <div><b>RU:</b> {v.title?.ru || '—'}</div>
                      <div><b>EN:</b> {v.title?.en || '—'}</div>
                    </td>
                    <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                      <a
                        href={`https://${SITE_URL}${fullPath}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#2563eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        {fullPath} <ExternalLink size={13} />
                      </a>
                    </td>
                    <td style={{ padding: '0.9rem 1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.65rem', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700,
                        backgroundColor: hasSeoFilled(v.seo) ? '#dcfce7' : '#f3f4f6',
                        color: hasSeoFilled(v.seo) ? '#166534' : '#6b7280'
                      }}>
                        {hasSeoFilled(v.seo) ? 'Настроено' : 'Авто SEO'}
                      </span>
                    </td>
                    <td style={{ padding: '0.9rem 1.25rem', textAlign: 'right' }}>
                      {canManage && (
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => openCreateModal(String(v._id))}
                            title="Добавить вложенный подраздел"
                            style={{ padding: '0.42rem 0.65rem', backgroundColor: '#fef9c3', color: '#854d0e', border: '1px solid #fde047', borderRadius: '8px', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <Plus size={14} /> Подраздел
                          </button>
                          <button type="button" onClick={() => openEditModal(v)} style={{ padding: '0.5rem', backgroundColor: '#eff6ff', color: '#2563eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }} title="Редактировать"><Edit2 size={15} /></button>
                          <button type="button" onClick={() => handleDelete(v, true)} style={{ padding: '0.5rem', backgroundColor: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer' }} title="Удалить"><Trash2 size={15} /></button>
                        </div>
                      )}
                    </td>
                  </tr>

                  {isOpen && children.map((sub) => {
                    const subPath = `/services/google-ads/${v.slug}/${sub.slug}`;
                    return (
                      <tr key={sub._id} style={{ borderBottom: '1px solid #f3f4f6', backgroundColor: '#fcfcfd' }}>
                        <td style={{ padding: '0.75rem 1.25rem 0.75rem 3.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <span style={{ color: '#d1d5db', fontWeight: 700 }}>↳</span>
                            {sub.image ? (
                              <img
                                src={resolveMediaUrl(sub.image)}
                                alt={sub.title?.ru || sub.title?.en || ''}
                                style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0, backgroundColor: '#111827' }}
                              />
                            ) : (
                              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#f3f4f6', color: '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Layers size={14} />
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span>{sub.title?.ru || sub.title?.en}</span>
                                {sub.isActive === false && (
                                  <span style={{ fontSize: '0.68rem', padding: '0.08rem 0.4rem', borderRadius: '6px', backgroundColor: '#fee2e2', color: '#991b1b' }}>Скрыт</span>
                                )}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Подраздел · Порядок: {sub.order ?? 0}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: '#4b5563' }}>
                          <div><b>RU:</b> {sub.title?.ru || '—'}</div>
                          <div><b>EN:</b> {sub.title?.en || '—'}</div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', fontFamily: 'monospace' }}>
                          <a
                            href={`https://${SITE_URL}${subPath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#2563eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          >
                            {subPath} <ExternalLink size={12} />
                          </a>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{
                            padding: '0.2rem 0.6rem', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700,
                            backgroundColor: hasSeoFilled(sub.seo) ? '#dcfce7' : '#f3f4f6',
                            color: hasSeoFilled(sub.seo) ? '#166534' : '#6b7280'
                          }}>
                            {hasSeoFilled(sub.seo) ? 'Настроено' : 'Авто SEO'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1.25rem', textAlign: 'right' }}>
                          {canManage && (
                            <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                              <button type="button" onClick={() => openEditModal(sub)} style={{ padding: '0.45rem', backgroundColor: '#eff6ff', color: '#2563eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }} title="Редактировать"><Edit2 size={14} /></button>
                              <button type="button" onClick={() => handleDelete(sub, false)} style={{ padding: '0.45rem', backgroundColor: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer' }} title="Удалить"><Trash2 size={14} /></button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <form
            onSubmit={handleSubmit}
            style={{ background: 'white', borderRadius: '18px', width: '900px', maxWidth: '100%', maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.2rem 1.5rem', borderBottom: '1px solid #e5e7eb' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                {editing
                  ? `Редактировать ${form.parentId ? 'подраздел' : singularLabel}`
                  : (form.parentId ? 'Новый подраздел' : createBtnLabel)}
              </h2>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'start' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>Родительский раздел</label>
                  <select
                    value={form.parentId}
                    disabled={editingHasChildren}
                    onChange={(e) => setForm((prev) => ({ ...prev, parentId: e.target.value }))}
                  >
                    <option value="">— Верхний уровень ({singularLabel}) —</option>
                    {verticals
                      .filter((v) => !editing || String(v._id) !== String(editing._id))
                      .map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.title?.ru || v.title?.en} (/services/google-ads/{v.slug})
                        </option>
                      ))}
                  </select>
                  {editingHasChildren && (
                    <p style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.25rem' }}>У этого раздела уже есть подразделы</p>
                  )}
                </div>

                {kind === 'geo' && (
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>Код страны ISO (для фильтра каталога)</label>
                    <input
                      type="text"
                      value={form.geoCode || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, geoCode: e.target.value.toUpperCase() }))}
                      placeholder="UA / PL / DE / US"
                      maxLength={6}
                    />
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>Slug (URL) *</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="igaming / social-slots"
                  />
                  <p style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: '0.25rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                    https://{SITE_URL}{previewPath}
                  </p>
                  {slugError && <p style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '0.2rem' }}>{slugError}</p>}
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', fontWeight: 600 }}>Порядок</label>
                    <input
                      type="number"
                      value={form.order}
                      onChange={(e) => setForm((prev) => ({ ...prev, order: e.target.value }))}
                    />
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', paddingBottom: '0.65rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                      style={{ width: '16px', height: '16px' }}
                    />
                    Активен
                  </label>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Изображение (необязательно — сохраняется в BunnyCDN)</span>
                  {currentSavedImageUrl && !imageFile && (
                    <button
                      type="button"
                      onClick={() => setRemoveImage(true)}
                      style={{ background: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', padding: '0.25rem 0.65rem', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Удалить текущее фото
                    </button>
                  )}
                </div>
                <ImageUploadInput
                  file={imageFile}
                  onChange={(f) => { setImageFile(f); if (f) setRemoveImage(false); }}
                  currentImageUrl={currentSavedImageUrl}
                  label=""
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', padding: '0.75rem 1rem', backgroundColor: '#f9fafb', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => { setTemplateOpen((v) => !v); if (!templateOpen) searchTemplates(''); }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', backgroundColor: 'white', color: '#374151', border: '1px solid #d1d5db', padding: '0.45rem 0.85rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    <Sparkles size={14} /> Применить шаблон SEO...
                  </button>
                  {templateOpen && (
                    <div style={{ position: 'absolute', zIndex: 30, top: 'calc(100% + 6px)', left: 0, width: '300px', background: 'white', border: '1px solid #e5e7eb', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.14)', padding: '0.6rem', maxHeight: '240px', overflowY: 'auto' }}>
                      <input
                        autoFocus
                        type="text"
                        placeholder="Поиск шаблона..."
                        value={templateSearch}
                        onChange={(e) => searchTemplates(e.target.value)}
                        style={{ marginBottom: '0.45rem' }}
                      />
                      {templateLoading ? (
                        <p style={{ fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center', margin: '0.5rem 0' }}>Загрузка...</p>
                      ) : templateResults.length === 0 ? (
                        <p style={{ fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center', margin: '0.5rem 0' }}>Шаблоны не найдены</p>
                      ) : templateResults.map((tpl) => (
                        <button
                          key={tpl._id}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.45rem 0.55rem', borderRadius: '7px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.83rem', color: '#111827' }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f3f4f6'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                          {tpl.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>Поля SEO необязательны — при пустых подставится авто-шаблон</span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, color: SEO_LEVEL_COLORS[seoScore.overall] }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: SEO_LEVEL_COLORS[seoScore.overall] }} />
                  Оценка SEO: {seoScore.score}/100
                </span>
              </div>

              {/* 2-Column Side-by-Side Layout: Left = RU, Right = EN */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                {/* Left Column: Russian */}
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.95rem', backgroundColor: '#fcfcfd' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.6rem' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#111827' }}>🇷🇺 Русский (RU)</strong>
                    <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: 600 }}>Левая колонка</span>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>Название карточки (RU) *</label>
                    <input
                      type="text"
                      placeholder="Напр.: Gambling / Фарм-аккаунты"
                      value={form.titleRu}
                      onChange={(e) => handleTitleChange('ru', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Описание на карточке (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Краткий текст под заголовком на карточке..."
                      value={form.subtitleRu || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, subtitleRu: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      H1 заголовок (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Купить аккаунты Google Ads для Gambling"
                      value={form.h1Ru || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, h1Ru: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Title (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Купить аккаунты Google Ads для гемблинга | Banana Traff"
                      value={form.seo?.metaTitle?.ru || ''}
                      onChange={(e) => updateSeoField('metaTitle', 'ru', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Description (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Краткое SEO-описание раздела на русском..."
                      value={form.seo?.metaDescription?.ru || ''}
                      onChange={(e) => updateSeoField('metaDescription', 'ru', e.target.value)}
                      style={{ width: '100%', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Keywords (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="купить аккаунт google ads для гемблинга, через запятую"
                      value={form.seo?.metaKeywords?.ru || ''}
                      onChange={(e) => updateSeoField('metaKeywords', 'ru', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Ниша-специфичный SEO-текст (RU) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(необязательно)</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Информационный SEO-блок под каталогом..."
                      value={form.seoTextRu || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, seoTextRu: e.target.value }))}
                      style={{ width: '100%', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                  </div>
                </div>

                {/* Right Column: English */}
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.95rem', backgroundColor: '#fcfcfd' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.6rem' }}>
                    <strong style={{ fontSize: '0.9rem', color: '#111827' }}>🇬🇧 English (EN)</strong>
                    <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: 600 }}>Right column</span>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 600 }}>Card Title (EN) *</label>
                    <input
                      type="text"
                      placeholder="e.g.: Gambling / Farm Accounts"
                      value={form.titleEn}
                      onChange={(e) => handleTitleChange('en', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Card Subtitle (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Short blurb displayed inside the card..."
                      value={form.subtitleEn || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, subtitleEn: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      H1 Heading (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Buy Google Ads Accounts for Gambling"
                      value={form.h1En || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, h1En: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Title (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Buy Google Ads Accounts for Gambling | Banana Traff"
                      value={form.seo?.metaTitle?.en || ''}
                      onChange={(e) => updateSeoField('metaTitle', 'en', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Description (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Short SEO description in English..."
                      value={form.seo?.metaDescription?.en || ''}
                      onChange={(e) => updateSeoField('metaDescription', 'en', e.target.value)}
                      style={{ width: '100%', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Meta Keywords (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="buy google ads gambling, casino accounts, comma-separated"
                      value={form.seo?.metaKeywords?.en || ''}
                      onChange={(e) => updateSeoField('metaKeywords', 'en', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.82rem', fontWeight: 500, color: '#374151' }}>
                      Niche SEO Text (EN) <span style={{ color: '#9ca3af', fontSize: '0.74rem' }}>(optional)</span>
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Informational niche SEO block below products..."
                      value={form.seoTextEn || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, seoTextEn: e.target.value }))}
                      style={{ width: '100%', fontFamily: 'inherit', resize: 'vertical' }}
                    />
                  </div>
                </div>
              </div>

              <SerpPreview
                title={form.seo?.metaTitle?.ru || form.seo?.metaTitle?.en || form.titleRu || form.titleEn}
                description={form.seo?.metaDescription?.ru || form.seo?.metaDescription?.en}
                url={`${SITE_URL}${previewPath}`}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1.15rem 1.5rem', borderTop: '1px solid #e5e7eb' }}>
              <button type="button" onClick={() => setShowModal(false)} style={{ backgroundColor: '#f3f4f6', color: '#374151' }}>Отмена</button>
              <button type="submit" disabled={saving}>{saving ? 'Сохранение...' : 'Сохранить'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Seo;
