(function (root, factory) {
  const mod = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = mod;
  } else {
    root.NotifCore = mod;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CATEGORIES = ['grades', 'meals', 'study', 'services'];

  const DEFAULT_PREFS = Object.freeze({
    grades: true,
    meals: true,
    study: true,
    services: true
  });

  function normalizePrefs(raw) {
    const src = (raw && typeof raw === 'object') ? raw : {};
    return {
      grades: src.grades !== false,
      meals: src.meals !== false,
      study: src.study !== false,
      services: src.services !== false
    };
  }

  function inferCategory(title, explicitCategory) {
    if (explicitCategory && CATEGORIES.includes(explicitCategory)) {
      return explicitCategory;
    }
    const t = String(title || '').toLowerCase();
    if (/وجب|حجز|مطعم|إطعام|اطعام|meal|repas|book|réserv|auto-réserv/.test(t)) return 'meals';
    if (/نقط|علام|كشف|معدل|طعن|note|grade|bilan|relev|recours|appeal/.test(t)) return 'grades';
    if (/جدول|حص|امتحان|غياب|إقصاء|اقصاء|ديون|دين|exam|cours|emploi|absenc|exclus|dette|debt|schedule|timetable/.test(t)) return 'study';
    if (/إيواء|ايواء|إقام|اقام|نقل|حافل|تبرئ|quitus|تحديث التطبيق|إصدار|اصدار|transport|bus|héberg|heberg|resid|update/.test(t)) return 'services';
    return 'services';
  }

  function inferTone(title, explicitTone) {
    if (explicitTone === 'ok' || explicitTone === 'danger' || explicitTone === 'warn' || explicitTone === 'info') {
      return explicitTone;
    }
    const t = String(title || '').toLowerCase();
    if (/فشل|تعذّر|تعذر|إقصاء|اقصاء|خطأ|refus|échec|echec|fail|exclus/.test(t)) return 'danger';
    if (/إلغاء|الغاء|تنبيه|انتهت|غياب|ديون|annul|cancel|expir|absenc|warn|dette/.test(t)) return 'warn';
    if (/نجاح|تم حجز|تم تأكيد|تم قبول|جديدة|تم إرسال|confirm|succ|accept|réservé|booked/.test(t)) return 'ok';
    return 'info';
  }

  function inferRoute(category, title, explicitRoute) {
    if (explicitRoute && typeof explicitRoute === 'object' && explicitRoute.tab) {
      return explicitRoute;
    }
    const t = String(title || '').toLowerCase();
    const cat = inferCategory(title, category);
    if (cat === 'meals') {
      return { tab: 'meals', mealMode: /تلقائي|auto/.test(t) ? 'auto' : 'manual' };
    }
    if (cat === 'grades') {
      if (/كشف|سنوي|bilan|relev|transcript/.test(t)) return { tab: 'study', studySub: 'bilan' };
      if (/مراقبة|مستمرة|cc/.test(t)) return { tab: 'study', studySub: 'grades', gradeKind: 'cc' };
      return { tab: 'study', studySub: 'grades', gradeKind: 'exams' };
    }
    if (cat === 'study') {
      if (/روزنامة|امتحان|exam/.test(t)) return { tab: 'study', studySub: 'timetable', ttMode: 'exams' };
      if (/جدول|حص|cours|emploi|timetable/.test(t)) return { tab: 'study', studySub: 'timetable', ttMode: 'classes' };
      return { tab: 'study', studySub: 'status' };
    }
    if (/نقل|حافل|transport|bus/.test(t)) return { tab: 'transport' };
    if (/تبرئ|quitus|إيواء|ايواء|إقام|اقام|héberg|heberg/.test(t)) return { tab: 'study', studySub: 'status' };
    return null;
  }

  function shouldPushInApp(prefs, category, force) {
    if (force) return true;
    const norm = normalizePrefs(prefs);
    const cat = CATEGORIES.includes(category) ? category : 'services';
    return Boolean(norm[cat]);
  }

  function shouldFireOs(prefs, masterEnabled, category, force) {
    if (force) return true;
    if (!masterEnabled) return false;
    return shouldPushInApp(prefs, category, false);
  }

  function filterNotifications(list, filter) {
    const arr = Array.isArray(list) ? list : [];
    const f = filter || 'all';
    if (f === 'all') return arr;
    return arr.filter(n => inferCategory(n && n.title, n && n.category) === f);
  }

  function countUnread(list) {
    if (!Array.isArray(list)) return 0;
    let c = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i] && !list[i].read) c += 1;
    }
    return c;
  }

  function formatBadgeCount(count) {
    const n = Number(count || 0);
    if (!Number.isFinite(n) || n <= 0) return '';
    return n > 9 ? '9+' : String(Math.floor(n));
  }

  return {
    CATEGORIES,
    DEFAULT_PREFS,
    normalizePrefs,
    inferCategory,
    inferTone,
    inferRoute,
    shouldPushInApp,
    shouldFireOs,
    filterNotifications,
    countUnread,
    formatBadgeCount
  };
});
