/** Trilingual text helpers (Arabic source like the app's i18n, fr/en translations). */
export const DAY_NAMES = {
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
};

export function normalizeLang(lang) {
  return lang === 'fr' || lang === 'en' ? lang : 'ar';
}

export function tr(lang, ar, fr, en) {
  if (lang === 'fr') return fr;
  if (lang === 'en') return en;
  return ar;
}

export function dayName(lang, idx) {
  const i = ((idx % 7) + 7) % 7;
  return DAY_NAMES[normalizeLang(lang)][i];
}

export function listSeparator(lang) {
  return lang === 'ar' ? '، ' : ', ';
}
