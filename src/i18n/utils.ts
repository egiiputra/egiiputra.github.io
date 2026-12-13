import { defaultLang, ui, type Lang, type UIKey } from './ui';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Resolve the active locale from `Astro.currentLocale` (set by Astro i18n). */
export function getLang(astro: { currentLocale?: string }): Lang {
  return astro.currentLocale === 'id' ? 'id' : defaultLang;
}

export function useTranslations(lang: Lang) {
  return (key: UIKey): string => ui[lang][key] ?? ui[defaultLang][key];
}

/** Build a locale-aware path, e.g. localizePath('id', '/blog') -> '/id/blog'. */
export function localizePath(lang: Lang, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === defaultLang
    ? `${base}${clean}`
    : `${base}/${lang}${clean === '/' ? '' : clean}`;
}

/** Map the current path to the same page in another locale. */
export function switchLocalePath(pathname: string, lang: Lang): string {
  let path = pathname;
  if (base && path.startsWith(base)) path = path.slice(base.length) || '/';
  const segments = path.split('/').filter(Boolean);
  if (segments[0] && segments[0] in ui) segments.shift();
  return localizePath(lang, `/${segments.join('/')}`);
}
