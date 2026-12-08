// Mirrors the backend's utils/slugify.js — transliterates Cyrillic to Latin so a RU
// title like "Фарм аккаунтов" suggests "farm-akkauntov" instead of leaving Cyrillic in
// the slug (which search engines/URLs don't handle well and the admin flagged as broken).
const CYRILLIC_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '',
  э: 'e', ю: 'yu', я: 'ya'
};

const transliterate = (value = '') =>
  String(value).toLowerCase().split('').map((ch) => (ch in CYRILLIC_MAP ? CYRILLIC_MAP[ch] : ch)).join('');

export const clientSlugify = (value = '') => transliterate(value)
  .trim()
  .replace(/[^a-z0-9\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');
