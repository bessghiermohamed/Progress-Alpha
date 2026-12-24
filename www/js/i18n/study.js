/* i18n dictionary: Study view (Grades, Bilans, Archive, Timetable, Status, GPA Simulator) */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // Grades & projection
    ' • بانتظار {n} امتحان': { fr: ' • {n} examen(s) en attente', en: ' • Waiting for {n} exam(s)' },
    'المعدل التقديري قبل الكشف': { fr: 'Moyenne estimée avant relevé', en: 'Estimated GPA before transcript' },
    'في مسار النجاح التقديري': { fr: 'En bonne voie (estimé)', en: 'On track to pass (estimated)' },
    'دون 10.00 حالياً (تقديري)': { fr: 'Sous 10,00 actuellement (estimé)', en: 'Below 10.00 currently (estimated)' },
    'محسوب من {n} مقياس (معاملات {c}){pending}': {
      fr: 'Calculée sur {n} modules (coef. {c}){pending}',
      en: 'Based on {n} modules (coefs {c}){pending}'
    },
    'تقدير المراقبة المستمرة': { fr: 'Estimation contrôle continu', en: 'Continuous assessment estimate' },
    'معدل المراقبة المرجّح ({n} مقياس)': { fr: 'Moyenne CC pondérée ({n} modules)', en: 'Weighted CC average ({n} modules)' },
    'في انتظار نقاط الامتحانات لحساب المعدل النهائي': {
      fr: 'En attente des notes d’examen pour la moyenne finale',
      en: 'Waiting for exam grades to compute final average'
    },
    'معدل المقياس: {v}': { fr: 'Moyenne module : {v}', en: 'Module avg: {v}' },
    'ناجح مسبقاً ✓': { fr: 'Déjà validé ✓', en: 'Already passing ✓' },
    'صعب بلوغ 10 (>20)': { fr: 'Difficile d’atteindre 10 (>20)', en: 'Cannot reach 10 (>20)' },
    'تحتاج {v} في الامتحان': { fr: 'Besoin de {v} à l’examen', en: 'Need {v} on exam' },
    'لا توجد نقاط متوفرة حالياً': { fr: 'Aucune note disponible pour le moment', en: 'No grades available yet' },
    'معامل {c}': { fr: 'Coef. {c}', en: 'Coef {c}' },
    'طعن مقبول': { fr: 'Recours accepté', en: 'Appeal accepted' },
    'قيد المراجعة': { fr: 'En cours', en: 'Under review' },
    'طعن': { fr: 'Recours', en: 'Appeal' },

    // Bilans & Debts
    'ناجح': { fr: 'Admis', en: 'Passed' },
    'راسب': { fr: 'Ajourné', en: 'Failed' },
    'الكشف السنوي': { fr: 'Bilan annuel', en: 'Annual transcript' },
    'الرصيد: {c}': { fr: 'Crédits : {c}', en: 'Credits: {c}' },
    'السداسي': { fr: 'Semestre', en: 'Semester' },
    'الرصيد المكتسب: {c}': { fr: 'Crédits acquis : {c}', en: 'Credits earned: {c}' },
    'لا يوجد كشف نقاط رسمي منشور بعد': { fr: 'Aucun relevé officiel publié pour le moment', en: 'No official transcript published yet' },
    'أرشيف السنوات السابقة والمعدل التراكمي ({n})': {
      fr: 'Archives des années & moyenne cumulée ({n})',
      en: 'Past years archive & cumulative GPA ({n})'
    },
    'جلب أرشيف السنوات الجامعية السابقة': {
      fr: 'Charger les archives des années précédentes',
      en: 'Load previous academic years archive'
    },
    'الديون الأكاديمية': { fr: 'Dettes pédagogiques', en: 'Academic debts' },
    'لا توجد ديون': { fr: 'Aucune dette', en: 'No debts' },

    // Year Archive
    'أرشيف السنوات الجامعية': { fr: 'Archives des années universitaires', en: 'Academic Years Archive' },
    'لا توجد سنوات مسجّلة سابقة متاحة حالياً': { fr: 'Aucune année antérieure disponible', en: 'No previous registered years available' },
    'المعدل التراكمي للطور (ترتيب الماستر)': { fr: 'Moyenne cumulée du cycle (classement Master)', en: 'Cumulative Cycle GPA (Master ranking)' },
    'محسوب من {n} سنوات محمّلة ({years})': { fr: 'Calculée sur {n} années chargées ({years})', en: 'Calculated from {n} loaded years ({years})' },
    'حمّل بقية السنوات لحساب المعدل التراكمي تلقائياً': {
      fr: 'Chargez les autres années pour calculer la moyenne cumulée',
      en: 'Load remaining years to compute cumulative GPA'
    },
    'يتطلب سنتين بمعدل سنوي منشور على الأقل': {
      fr: 'Nécessite au moins 2 années avec bilan annuel',
      en: 'Requires at least 2 years with published annual GPA'
    },
    'جاري التحميل...': { fr: 'Chargement...', en: 'Loading...' },
    'جلب كل السنوات ({n} متبقية) وحساب التراكمي': {
      fr: 'Charger tout ({n} restantes) et calculer',
      en: 'Load all ({n} remaining) & compute'
    },
    'سنة #{id}': { fr: 'Année #{id}', en: 'Year #{id}' },
    'الحالية': { fr: 'Actuelle', en: 'Current' },
    'سابقة': { fr: 'Précédente', en: 'Previous' },
    'جاري جلب بيانات السنة {y}...': { fr: 'Chargement de l’année {y}...', en: 'Loading year {y}...' },
    'اضغط على السنة لتحميل الكشوف والنقاط': { fr: 'Sélectionnez une année pour voir ses relevés', en: 'Tap a year to load its transcripts and grades' },
    'لا توجد نقاط مفصلة محفوظة لهذه السنة في الخادم': {
      fr: 'Aucune note détaillée disponible pour cette année',
      en: 'No detailed grades stored for this year'
    },
    'لا يوجد كشف منشور لهذه السنة': { fr: 'Aucun relevé publié pour cette année', en: 'No transcript published for this year' },
    '{n} سنوات': { fr: '{n} années', en: '{n} years' },
    'الكشوف والمعدلات': { fr: 'Relevés & moyennes', en: 'Transcripts' },
    'النقاط المفصّلة': { fr: 'Notes détaillées', en: 'Detailed grades' },
    'جاري جلب قائمة السنوات الجامعية...': { fr: 'Chargement de la liste des années...', en: 'Fetching academic years...' },
    'تعذّر جلب السنوات السابقة': { fr: 'Impossible de charger les années précédentes', en: 'Could not load previous years' },
    'تعذّر تحميل بيانات السنة': { fr: 'Impossible de charger cette année', en: 'Could not load year data' },
    'تم تحميل معدلات السنوات السابقة': { fr: 'Moyennes des années précédentes chargées', en: 'Previous years GPAs loaded' },
    'تعذّر تحميل بعض السنوات': { fr: 'Impossible de charger certaines années', en: 'Could not load some years' },

    // Timetable & Lockscreen export
    'خطر إقصاء': { fr: 'Risque exclusion', en: 'Exclusion risk' },
    'غياب {n}/3': { fr: 'Abs {n}/3', en: 'Abs {n}/3' },
    'لا توجد حصص يوم {day}': { fr: 'Aucun cours le {day}', en: 'No classes on {day}' },
    'روزنامة الامتحانات غير منشورة بعد': { fr: 'Calendrier des examens pas encore publié', en: 'Exam schedule not published yet' },
    'تعذّر إنشاء الصورة': { fr: 'Impossible de créer l’image', en: 'Failed to generate image' },
    'جدول الحصص الأسبوعي': { fr: 'Emploi du temps hebdomadaire', en: 'Weekly Timetable' },
    'لا توجد حصص مسجلة بعد': { fr: 'Aucun cours enregistré', en: 'No classes added yet' },
    'صورة شاشة القفل': { fr: 'Image écran de verrouillage', en: 'Lockscreen Image' },
    'حفظ أو مشاركة': { fr: 'Enregistrer ou partager', en: 'Save or share' },
    'جدول الحصص الأسبوعي — Progress group 1': { fr: 'Emploi du temps — Progress group 1', en: 'Weekly Timetable — Progress group 1' },
    'جدول الحصص لشاشة القفل': { fr: 'Emploi du temps pour écran de verrouillage', en: 'Lockscreen timetable wallpaper' },
    'حفظ أو مشاركة جدول الحصص': { fr: 'Enregistrer ou partager l’emploi du temps', en: 'Save or share timetable' },
    'تم تجهيز الصورة للمشاركة أو الحفظ': { fr: 'Image prête à partager ou enregistrer', en: 'Image ready to share or save' },
    'تم حفظ الصورة في مجلد المستندات (Progress-Plus)': {
      fr: 'Image enregistrée dans Documents (Progress-Plus)',
      en: 'Image saved to Documents (Progress-Plus)'
    },
    'تمت مشاركة الصورة بنجاح': { fr: 'Image partagée avec succès', en: 'Image shared successfully' },
    'تم حفظ جدول الحصص كصورة لشاشة القفل': { fr: 'Emploi du temps enregistré en image', en: 'Timetable saved as lockscreen image' },

    // Status tab: Groups, Residence, Quitus, Admin
    'إقامة جامعية #{id}': { fr: 'Résidence universitaire #{id}', en: 'University residence #{id}' },
    'طلب إيواء جامعي': { fr: 'Demande d’hébergement', en: 'Housing request' },
    'مقبول': { fr: 'Accepté', en: 'Accepted' },
    'قيد الدراسة': { fr: 'En cours d’étude', en: 'Pending review' },
    'مقيم': { fr: 'Résident', en: 'Resident' },
    'مسجّل': { fr: 'Inscrit', en: 'Registered' },
    'ولاية {w}': { fr: 'Wilaya {w}', en: '{w} Wilaya' },
    'جناح {p}': { fr: 'Pavillon {p}', en: 'Block {p}' },
    'غرفة {r}': { fr: 'Chambre {r}', en: 'Room {r}' },
    'الأفواج والفروع': { fr: 'Groupes & sections', en: 'Groups & sections' },
    'فوج': { fr: 'Groupe', en: 'Group' },
    'غير متوفر حالياً': { fr: 'Indisponible actuellement', en: 'Not available right now' },
    'الإيواء والإقامة الجامعية': { fr: 'Hébergement & résidence', en: 'University Housing' },
    'غير مقيم': { fr: 'Externe', en: 'Non-resident' },
    'لا توجد طلبات إيواء مسجّلة في حسابك (طالب خارجي)': {
      fr: 'Aucune demande d’hébergement enregistrée (étudiant externe)',
      en: 'No housing requests on your account (off-campus student)'
    },
    'القسم': { fr: 'Département', en: 'Department' },
    'مكتبة الكلية': { fr: 'Bibliothèque faculté', en: 'Faculty library' },
    'المكتبة المركزية': { fr: 'Bibliothèque centrale', en: 'Central library' },
    'الإقامة الجامعية': { fr: 'Résidence universitaire', en: 'University residence' },
    'تبرئة الذمة (Quitus)': { fr: 'Quitus', en: 'Clearance (Quitus)' },
    'محدّث': { fr: 'À jour', en: 'Updated' },
    'مُبرّأ': { fr: 'Quitus OK', en: 'Cleared' },
    'قيد التسوية': { fr: 'En attente', en: 'Pending' },
    'لا توجد بيانات تبرئة ذمة': { fr: 'Aucune donnée de quitus', en: 'No clearance data available' },
    'السجل الإداري': { fr: 'Dossier administratif', en: 'Administrative record' },
    '{n} سجل': { fr: '{n} entrée(s)', en: '{n} record(s)' },
    'سجل نظيف': { fr: 'Dossier propre', en: 'Clean record' },
    'غياب • {m}': { fr: 'Absence • {m}', en: 'Absence • {m}' },
    'إقصاء • {m}': { fr: 'Exclusion • {m}', en: 'Exclusion • {m}' },
    'مقصى': { fr: 'Exclu', en: 'Excluded' },
    'عطلة أكاديمية': { fr: 'Congé académique', en: 'Academic leave' },

    // GPA / Retake simulator
    'ناجح في السداسي بدون استدراك': { fr: 'Semestre validé sans rattrapage', en: 'Semester passed without retakes' },
    'معدل الاستدراك المطلوب للنجاح ({n} مقياس)': {
      fr: 'Moyenne de rattrapage requise ({n} modules)',
      en: 'Retake avg needed to pass ({n} modules)'
    },
    'تحتاج {pts} نقطة معامَل لبلوغ 10.00': {
      fr: 'Il vous manque {pts} pts pondérés pour atteindre 10,00',
      en: 'You need {pts} weighted points to reach 10.00'
    },
    'إضافة مقياس': { fr: 'Ajouter un module', en: 'Add module' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
