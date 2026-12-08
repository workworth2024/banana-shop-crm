import { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { getSeoTemplates } from '../../api/seo';
import { computeSeoScore, SEO_LEVEL_COLORS } from './seoScore';
import { emptySeo } from './seoDefaults';
import { clientSlugify } from './seoSlugify';
import SerpPreview from './SerpPreview';

const emptyMl = () => ({ ru: '', en: '' });

/**
 * Reusable "SEO" form block — slug (with auto-suggest from the title, locked once the
 * admin edits it by hand), meta title/description/keywords (ru/en), and a template
 * picker that copies a saved SeoTemplate's fields in (still freely editable afterwards).
 * og:title/og:description aren't editable here — they always mirror Meta Title/Description
 * (see utils/seo.js setPageSeo on the storefront). Dropped into Services/Products/Manuals
 * admin forms.
 */
const SeoFieldsSection = ({ slug, onSlugChange, titleRu, titleEn, seo, onSeoChange, previewBase, slugError, hideSlug = false, hidePreview = false, hideTemplatePicker = false }) => {
  const [slugTouched, setSlugTouched] = useState(!!slug);
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateResults, setTemplateResults] = useState([]);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);

  const suggestedSlug = clientSlugify(titleEn || titleRu || '');

  // The input always shows the real, committed `slug` value — never a "ghost" preview
  // that looks filled in but never actually got sent on save. While the admin hasn't
  // touched the field by hand, we keep it synced to the auto-suggestion as the title
  // changes; one edit and it locks to whatever they typed.
  useEffect(() => {
    if (!slugTouched && suggestedSlug !== (slug || '')) {
      onSlugChange(suggestedSlug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedSlug, slugTouched]);

  const displaySlug = slug || '';

  const handleSlugInput = (value) => {
    setSlugTouched(true);
    onSlugChange(clientSlugify(value));
  };

  const s = seo || emptySeo();
  const updateMl = (field, lang, value) => {
    onSeoChange({ ...s, [field]: { ...(s[field] || emptyMl()), [lang]: value } });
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

  const applyTemplate = (template) => {
    onSeoChange({
      metaTitle: { ...emptyMl(), ...template.seo?.metaTitle },
      metaDescription: { ...emptyMl(), ...template.seo?.metaDescription },
      metaKeywords: { ...emptyMl(), ...template.seo?.metaKeywords }
    });
    setTemplateOpen(false);
  };

  const score = computeSeoScore({
    title: s.metaTitle?.ru || s.metaTitle?.en || titleRu || titleEn || '',
    description: s.metaDescription?.ru || s.metaDescription?.en || '',
    slug: hideSlug ? '' : displaySlug,
    keywords: s.metaKeywords?.ru || s.metaKeywords?.en || ''
  });

  return (
    <div style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <strong style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#6b7280', letterSpacing: '0.05em' }}>SEO</strong>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700, color: SEO_LEVEL_COLORS[score.overall] }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: SEO_LEVEL_COLORS[score.overall] }} />
          Оценка SEO: {score.score}/100
        </span>
      </div>

      {!hideTemplatePicker && (
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
          <label style={{ fontSize: '0.875rem', fontWeight: '500' }}>Шаблон SEO</label>
        </div>
        <button
          type="button"
          onClick={() => { setTemplateOpen((v) => !v); if (!templateOpen) searchTemplates(''); }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#f3f4f6', color: '#374151', width: '100%', justifyContent: 'center', padding: '0.6rem' }}
        >
          <Sparkles size={15} /> Применить шаблон...
        </button>
        {templateOpen && (
          <div style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, right: 0, marginTop: '0.4rem', background: 'white', border: '1px solid #e5e7eb', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: '0.6rem', maxHeight: '260px', overflowY: 'auto' }}>
            <input
              autoFocus
              type="text"
              placeholder="Поиск шаблона по названию..."
              value={templateSearch}
              onChange={(e) => searchTemplates(e.target.value)}
              style={{ marginBottom: '0.5rem' }}
            />
            {templateLoading ? (
              <p style={{ fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center' }}>Загрузка...</p>
            ) : templateResults.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center' }}>Шаблоны не найдены</p>
            ) : (
              templateResults.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => applyTemplate(t)}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.5rem 0.6rem', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.85rem', color: '#111827' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  {t.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>
      )}

      {!hideSlug && (
        <div>
          <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.875rem', fontWeight: '500' }}>Slug (URL)</label>
          <input
            type="text"
            value={displaySlug}
            onChange={(e) => handleSlugInput(e.target.value)}
            placeholder="avtomaticheski-iz-nazvaniya"
          />
          <p style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.3rem', wordBreak: 'break-all' }}>
            {previewBase}/{displaySlug || '<id>'}
          </p>
          {slugError && <p style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '0.3rem' }}>{slugError}</p>}
          {!displaySlug && <p style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: '0.2rem' }}>Если оставить пустым — в адресе будет использован ID</p>}
        </div>
      )}

      <div>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Meta Title</label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input type="text" placeholder="Русский" value={s.metaTitle?.ru || ''} onChange={(e) => updateMl('metaTitle', 'ru', e.target.value)} style={{ flex: 1 }} />
          <input type="text" placeholder="English" value={s.metaTitle?.en || ''} onChange={(e) => updateMl('metaTitle', 'en', e.target.value)} style={{ flex: 1 }} />
        </div>
      </div>

      <div>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Meta Description</label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <textarea rows={2} placeholder="Русский" value={s.metaDescription?.ru || ''} onChange={(e) => updateMl('metaDescription', 'ru', e.target.value)} style={{ flex: 1, fontFamily: 'inherit' }} />
          <textarea rows={2} placeholder="English" value={s.metaDescription?.en || ''} onChange={(e) => updateMl('metaDescription', 'en', e.target.value)} style={{ flex: 1, fontFamily: 'inherit' }} />
        </div>
      </div>

      <div>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '500' }}>Meta Keywords</label>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input type="text" placeholder="Русский, через запятую" value={s.metaKeywords?.ru || ''} onChange={(e) => updateMl('metaKeywords', 'ru', e.target.value)} style={{ flex: 1 }} />
          <input type="text" placeholder="English, comma-separated" value={s.metaKeywords?.en || ''} onChange={(e) => updateMl('metaKeywords', 'en', e.target.value)} style={{ flex: 1 }} />
        </div>
      </div>

      {!hidePreview && (
        <SerpPreview
          title={s.metaTitle?.ru || s.metaTitle?.en || titleRu || titleEn}
          description={s.metaDescription?.ru || s.metaDescription?.en}
          url={hideSlug ? previewBase : `${previewBase}/${displaySlug || '...'}`}
        />
      )}

      <div>
        <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Проверки</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          {score.checks.map((c) => (
            <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#4b5563' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: SEO_LEVEL_COLORS[c.level], flexShrink: 0 }} />
              {c.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SeoFieldsSection;
