// Simple Yoast-style heuristic scoring — not a real crawl/audit, just quick feedback
// while filling in the SEO fields (title/description length, slug sanity, keywords).
const lenCheck = (len, [okMin, okMax], [goodMin, goodMax]) => {
  if (len === 0) return 'bad';
  if (len >= goodMin && len <= goodMax) return 'good';
  if (len >= okMin && len <= okMax) return 'ok';
  return 'bad';
};

const LEVEL_SCORE = { good: 100, ok: 60, bad: 20 };

export const computeSeoScore = ({ title = '', description = '', slug = '', keywords = '' }) => {
  const titleLevel = lenCheck(title.length, [15, 70], [30, 60]);
  const descLevel = lenCheck(description.length, [50, 180], [120, 160]);
  const slugLevel = !slug ? 'ok' : (/^[a-z0-9-]+$/.test(slug) && slug.length <= 75 ? 'good' : 'bad');
  const keywordsLevel = keywords.trim() ? 'good' : 'ok';

  const checks = [
    { label: `Заголовок (${title.length} симв., оптимально 30–60)`, level: titleLevel },
    { label: `Описание (${description.length} симв., оптимально 120–160)`, level: descLevel },
    { label: slug ? `Slug «${slug}» читаемый и короткий` : 'Slug не задан — используется ID', level: slugLevel },
    { label: keywords.trim() ? 'Ключевые слова заполнены' : 'Ключевые слова не заполнены (не критично)', level: keywordsLevel }
  ];

  const score = Math.round(checks.reduce((sum, c) => sum + LEVEL_SCORE[c.level], 0) / checks.length);
  const overall = score >= 85 ? 'good' : score >= 55 ? 'ok' : 'bad';

  return { score, overall, checks };
};

export const SEO_LEVEL_COLORS = {
  good: '#16a34a',
  ok: '#f59e0b',
  bad: '#ef4444'
};
