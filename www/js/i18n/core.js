/* i18n dictionary: API errors, Updater, and Notifications */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // API
    'نطاق غير مصرح به': { fr: 'Domaine non autorisé', en: 'Untrusted domain' },
    'تعذّر الاتصال': { fr: 'Connexion impossible', en: 'Connection failed' },
    'تعذّر الاتصال بالخادم: {detail}': { fr: 'Erreur serveur : {detail}', en: 'Server connection error: {detail}' },
    'انتهت الجلسة أو بيانات الدخول غير صحيحة': {
      fr: 'Session expirée ou identifiants incorrects',
      en: 'Session expired or invalid credentials'
    },
    'خادم الوزارة مشغول حالياً، يرجى المحاولة بعد قليل': {
      fr: 'Le serveur du ministère est surchargé, réessayez dans un instant',
      en: 'Ministry server is busy right now, please try again shortly'
    },
    'خطأ في الخادم ({status})': { fr: 'Erreur serveur ({status})', en: 'Server error ({status})' },
    'رقم التسجيل أو كلمة المرور غير صحيحة': {
      fr: 'Numéro d’inscription ou mot de passe incorrect',
      en: 'Invalid registration number or password'
    },
    'تعذّر جلب السنة الجامعية': { fr: 'Impossible de charger l’année universitaire', en: 'Could not load academic year' },
    'تعذّر الاتصال بخدمة الإطعام': { fr: 'Impossible de joindre le service de restauration', en: 'Could not reach the meals service' },
    'خط نقل': { fr: 'Ligne de bus', en: 'Bus line' },

    // Updater
    'يتوفر إصدار جديد يتضمن إصلاحات وتحسينات ضرورية لاستمرار عمل التطبيق.': {
      fr: 'Une nouvelle version contenant des correctifs indispensables est disponible.',
      en: 'A new version with essential fixes and improvements is available.'
    },
    'تحديث إجباري مطلوب': { fr: 'Mise à jour obligatoire', en: 'Required update' },
    'تحديث التطبيق الآن': { fr: 'Mettre à jour maintenant', en: 'Update now' },
    'إعادة التحقق': { fr: 'Vérifier à nouveau', en: 'Check again' },
    'يتوفر إصدار جديد من Progress group 1 مع تحسينات في الأداء والتجربة.': {
      fr: 'Une nouvelle version de Progress group 1 est disponible avec des améliorations.',
      en: 'A new version of Progress group 1 is available with performance improvements.'
    },
    'تحديث جديد متوفر': { fr: 'Mise à jour disponible', en: 'Update available' },
    'الإصدار الحالي: v{v}': { fr: 'Version actuelle : v{v}', en: 'Current version: v{v}' },
    'لاحقاً': { fr: 'Plus tard', en: 'Later' },
    'تحميل التحديث': { fr: 'Télécharger', en: 'Download update' },
    'أنت تستخدم أحدث إصدار (v{v})': { fr: 'Vous utilisez déjà la dernière version (v{v})', en: 'You are on the latest version (v{v})' },
    'تعذّر التحقق من التحديثات — تأكد من الاتصال بالإنترنت': {
      fr: 'Impossible de vérifier les mises à jour — vérifiez votre connexion',
      en: 'Could not check for updates — check your internet connection'
    },

    // Notifications
    'تنبيهات Progress group 1': { fr: 'Notifications Progress group 1', en: 'Progress group 1 Alerts' },
    'تنبيهات الحصص، الحافلات، الامتحانات، النقاط، والكشوف': {
      fr: 'Rappels de cours, bus, examens, notes et relevés',
      en: 'Alerts for classes, buses, exams, grades, and transcripts'
    },
    'إذن الإشعارات مرفوض — فعّله من إعدادات الهاتف': {
      fr: 'Notifications refusées — activez-les dans les paramètres',
      en: 'Notification permission denied — enable it in phone settings'
    },
    'التنبيهات المحلية تعمل داخل تطبيق Android المثبّت': {
      fr: 'Les notifications locales fonctionnent dans l’application Android installée',
      en: 'Local notifications work inside the installed Android app'
    },
    'يعمل اختبار المنبه الخلفي داخل تطبيق Android المثبّت فقط': {
      fr: 'Le test d’alarme fonctionne uniquement dans l’application Android',
      en: 'Background alarm test only works in the installed Android app'
    },
    'اختبار التذكير المجدول — Progress group 1': {
      fr: 'Test de rappel programmé — Progress group 1',
      en: 'Scheduled reminder test — Progress group 1'
    },
    'المنبهات تعمل بنجاح حتى مع إغلاق التطبيق أو قفل الشاشة': {
      fr: 'Les rappels fonctionnent même application fermée ou écran verrouillé',
      en: 'Reminders work even when the app is closed or the screen is locked'
    },
    'حصة بعد {lead}: {title}': { fr: 'Cours dans {lead} : {title}', en: 'Class in {lead}: {title}' },
    '{n} دقيقة': { fr: '{n} min', en: '{n} min' },
    'الحافلة {code} بعد 10 دقائق': { fr: 'Bus {code} dans 10 min', en: 'Bus {code} in 10 min' },
    '{name} • الانطلاق {time}': { fr: '{name} • Départ {time}', en: '{name} • Departs {time}' },
    'امتحان غداً: {name}': { fr: 'Examen demain : {name}', en: 'Exam tomorrow: {name}' },
    'امتحان بعد ساعة: {name}': { fr: 'Examen dans 1 h : {name}', en: 'Exam in 1 hour: {name}' },
    'يوم واحد': { fr: '1 jour', en: '1 day' },
    'يومين متتاليين': { fr: '2 jours consécutifs', en: '2 consecutive days' },
    '3 أيام متتالية': { fr: '3 jours consécutifs', en: '3 consecutive days' },
    'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة) • الويكند': {
      fr: 'Rappel avant auto-réservation (dans 15 min) • Week-end',
      en: 'Auto-booking reminder (in 15 min) • Weekend'
    },
    'تنبيه قبل الحجز التلقائي (بعد 15 دقيقة)': {
      fr: 'Rappel avant auto-réservation (dans 15 min)',
      en: 'Auto-booking reminder (in 15 min)'
    },
    'سيتم الحجز التلقائي لـ {batch} ({days}) الساعة {time}، تأكد من إلغاء الحجز التلقائي إذا لم تكن ستستفيد من الحجوزات 😁': {
      fr: 'Réservation auto prévue pour {batch} ({days}) à {time}. Désactivez-la si vous ne prenez pas vos repas 😁',
      en: 'Auto-booking will reserve {batch} ({days}) at {time}. Pause it if you won’t use these meals 😁'
    },
    'تم رصد {n} تحديثات جديدة — افتح التطبيق للتفاصيل': {
      fr: '{n} nouvelles mises à jour détectées — ouvrez l’application',
      en: '{n} new updates detected — open the app for details'
    },
    'مقياس': { fr: 'Module', en: 'Module' },
    'نقطة امتحان جديدة': { fr: 'Nouvelle note d’examen', en: 'New exam grade' },
    'نقطة مراقبة مستمرة': { fr: 'Nouvelle note de CC', en: 'New continuous assessment grade' },
    'نقاط جديدة في PROGRES': { fr: 'Nouvelles notes sur PROGRES', en: 'New grades on PROGRES' },
    'تم قبول الطعن': { fr: 'Recours accepté', en: 'Appeal accepted' },
    'تمت مراجعة نقطة {name}': { fr: 'Note révisée : {name}', en: 'Revised grade: {name}' },
    'تمت مراجعة نقطة المراقبة: {name}': { fr: 'Note de CC révisée : {name}', en: 'Revised CC grade: {name}' },
    'سداسي': { fr: 'Semestre', en: 'Semester' },
    ' • المعدل {moy}': { fr: ' • Moyenne {moy}', en: ' • Avg {moy}' },
    'تحديث كشف النقاط': { fr: 'Relevé de notes mis à jour', en: 'Transcript updated' },
    'صدور/تحديث الكشف السنوي': { fr: 'Bilan annuel publié / mis à jour', en: 'Annual transcript published/updated' },
    'المعدل {moy}': { fr: 'Moyenne {moy}', en: 'Average {moy}' },
    'تحديث في كشوف النقاط': { fr: 'Mise à jour des relevés', en: 'Transcripts updated' },
    'تحديث روزنامة الامتحانات': { fr: 'Calendrier des examens mis à jour', en: 'Exam schedule updated' },
    'تم نشر أو تعديل {n} موعد امتحان': { fr: '{n} date(s) d’examen publiée(s) ou modifiée(s)', en: '{n} exam date(s) published or updated' },
    'تحديث جدول الحصص': { fr: 'Emploi du temps mis à jour', en: 'Timetable updated' },
    'طرأ تغيير على توقيت الحصص الرسمي وتم تحديث التذكيرات': {
      fr: 'Votre emploi du temps officiel a changé et vos rappels ont été mis à jour',
      en: 'Your official timetable changed and reminders were updated'
    },
    'تسجيل غياب إداري جديد': { fr: 'Nouvelle absence enregistrée', en: 'New official absence recorded' },
    '{name} (الإجمالي: {n})': { fr: '{name} (total : {n})', en: '{name} (total: {n})' },
    'إجمالي الغيابات المسجلة: {n}': { fr: 'Total des absences enregistrées : {n}', en: 'Total recorded absences: {n}' },
    'تنبيه إقصاء إداري': { fr: 'Alerte d’exclusion administrative', en: 'Administrative exclusion alert' },
    'تم تسجيل إقصاء في: {name}': { fr: 'Exclusion enregistrée en : {name}', en: 'Exclusion recorded in: {name}' },
    'تم تسجيل حالة إقصاء جديدة ({n})': { fr: 'Nouvelle exclusion enregistrée ({n})', en: 'New exclusion recorded ({n})' },
    'تحديث الديون الأكاديمية': { fr: 'Dettes pédagogiques mises à jour', en: 'Academic debts updated' },
    'عدد المقاييس: {n}': { fr: 'Nombre de modules : {n}', en: 'Modules count: {n}' },
    'تحديث تبرئة الذمة (Quitus)': { fr: 'Mise à jour du Quitus', en: 'Clearance (Quitus) updated' },
    'تم تغيير حالة إحدى مصالح تبرئة الذمة': {
      fr: 'Le statut d’un service du quitus a changé',
      en: 'One of your clearance (Quitus) services changed status'
    },
    'تحديث طلب الإيواء الجامعي': { fr: 'Mise à jour de l’hébergement', en: 'Housing status updated' },
    'الحالة الجديدة: {dec}': { fr: 'Nouveau statut : {dec}', en: 'New status: {dec}' },
    'طرأ تحديث على وضعية الإيواء والإقامة الجامعية': {
      fr: 'Votre dossier d’hébergement universitaire a été mis à jour',
      en: 'Your university housing status was updated'
    },
    'تحديث طلب النقل الجامعي': { fr: 'Mise à jour du transport universitaire', en: 'Campus transport updated' },
    'طرأ تحديث على وضعية اشتراك النقل الجامعي': {
      fr: 'Votre abonnement au transport universitaire a été mis à jour',
      en: 'Your university transport subscription was updated'
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
