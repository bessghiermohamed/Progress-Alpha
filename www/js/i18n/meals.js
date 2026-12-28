/* i18n dictionary: Home, Meals, and Transport views */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // Home greetings & countdowns
    'صباح الخير!': { fr: 'Bonjour !', en: 'Good morning!' },
    'مساء الخير!': { fr: 'Bon après-midi !', en: 'Good afternoon!' },
    'طاب مساؤك!': { fr: 'Bonsoir !', en: 'Good evening!' },
    'جارية الآن': { fr: 'En cours', en: 'Live now' },
    'الآن': { fr: 'Maintenant', en: 'Now' },
    'بعد {m} د': { fr: 'Dans {m} min', en: 'In {m}m' },
    'بعد {h} سا {m} د': { fr: 'Dans {h}h {m}m', en: 'In {h}h {m}m' },
    'بعد {h} سا': { fr: 'Dans {h} h', en: 'In {h}h' },
    'حساب الطالب': { fr: 'Compte étudiant', en: 'Student account' },
    'متابعة النقاط والمعدل': { fr: 'Suivi des notes & moyenne', en: 'Grades & GPA overview' },
    'يومك الدراسي جاهز': { fr: 'Votre journée est prête', en: 'Your study day is ready' },
    '{n} نقطة منشورة في PROGRES حالياً': { fr: '{n} notes publiées sur PROGRES', en: '{n} grades published on PROGRES' },
    'لا توجد حصص مجدولة اليوم — يوم مثالي للمراجعة': {
      fr: 'Aucun cours prévu aujourd’hui — idéal pour réviser',
      en: 'No classes today — a great day to review'
    },
    'عرض النقاط': { fr: 'Voir les notes', en: 'View grades' },
    'إضافة حصص': { fr: 'Ajouter des cours', en: 'Add classes' },
    'أنهيت حصص اليوم!': { fr: 'Cours du jour terminés !', en: 'Done for today!' },
    'تركيز اليوم الدراسي': { fr: 'Programme de la journée', en: 'Daily study focus' },
    'الحصة جارية الآن • أتممت {done} من {total} حصص': {
      fr: 'Cours en cours • {done}/{total} terminés',
      en: 'Class in progress • {done} of {total} done'
    },
    'أتممت {done} من {total} حصص اليوم': { fr: '{done} sur {total} cours terminés', en: 'Completed {done} of {total} classes' },
    'عرض التوقيت': { fr: 'Voir l’emploi', en: 'View schedule' },
    'جدول الحصص': { fr: 'Emploi du temps', en: 'Timetable' },
    'اضغط لإضافة حصصك الأسبوعية': { fr: 'Appuyez pour ajouter vos cours', en: 'Tap to add your weekly classes' },
    'أول رحلة غداً': { fr: 'Premier départ demain', en: 'First bus tomorrow' },
    'الانطلاق الآن': { fr: 'Départ maintenant', en: 'Departing now' },
    'متبقي {m} د': { fr: 'Dans {m} min', en: '{m} min left' },
    'النقل الجامعي': { fr: 'Transport universitaire', en: 'Campus transport' },
    'احفظ خطك المفضل لمتابعة الأوقات': { fr: 'Ajoutez votre ligne en favori pour suivre les horaires', en: 'Save a bus line to track departures' },
    'تصفح': { fr: 'Voir', en: 'Browse' },
    'تقديري': { fr: 'Estimée', en: 'Projected' },
    'معدل CC': { fr: 'Moy. CC', en: 'CC avg' },
    'المعدل ({lbl})': { fr: 'Moyenne ({lbl})', en: 'GPA ({lbl})' },
    'المعدل العام': { fr: 'Moyenne générale', en: 'Overall GPA' },
    'بانتظار النقاط': { fr: 'En attente des notes', en: 'Waiting for grades' },
    'في مسار النجاح': { fr: 'Sur la voie de la réussite', en: 'On track to pass' },
    'يحتاج استدراك': { fr: 'Rattrapage nécessaire', en: 'Needs improvement' },
    'حجز الوجبات': { fr: 'Réservation repas', en: 'Meal bookings' },
    'حجز تلقائي مفعّل': { fr: 'Auto-réservation active', en: 'Auto-booking active' },
    'المحاكي': { fr: 'Simulateur', en: 'Simulator' },
    'المنحة': { fr: 'Bourse', en: 'Grant' },

    // Meals view
    'جاري تحميل المطاعم...': { fr: 'Chargement des restaurants...', en: 'Loading restaurants...' },
    'اضغط زر التحديث لجلب المطاعم': { fr: 'Appuyez sur actualiser pour charger les restaurants', en: 'Tap refresh to load restaurants' },
    'جاري تحديث قائمة المطاعم المتاحة...': { fr: 'Actualisation de la liste des restaurants...', en: 'Refreshing available restaurants...' },
    'لم يتم تحميل المطاعم بعد — اضغط زر التحديث أعلاه': {
      fr: 'Restaurants non chargés — appuyez sur actualiser ci-dessus',
      en: 'Restaurants not loaded yet — tap refresh above'
    },
    'اختر وجبة واحدة على الأقل للمتابعة': { fr: 'Sélectionnez au moins un repas pour continuer', en: 'Pick at least one meal to continue' },
    'المطعم': { fr: 'Restaurant', en: 'Restaurant' },
    'تخصيص لكل وجبة': { fr: 'Par repas', en: 'Per meal' },
    'مطعم كل وجبة': { fr: 'Restaurant par repas', en: 'Restaurant per meal' },
    'مطعم موحّد': { fr: 'Même restaurant', en: 'Same restaurant' },
    'تأكيد الحجز ({n} وجبة)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meal)' },
    'تأكيد الحجز ({n} وجبتين)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meals)' },
    'تأكيد الحجز ({n} وجبات)': { fr: 'Confirmer ({n} repas)', en: 'Confirm ({n} meals)' },
    'موعد حجزك:': { fr: 'Votre créneau :', en: 'Your booking time:' },
    '• تنبيه منع التبذير قبل 15 د': { fr: '• Rappel anti-gaspillage 15 min avant', en: '• Anti-waste reminder 15m before' },
    'يوم': { fr: '1 jour', en: '1 day' },
    'يومان': { fr: '2 jours', en: '2 days' },
    '3 أيام': { fr: '3 jours', en: '3 days' },
    'اليوم الأخير': { fr: 'Dernier jour', en: 'Last day' },
    'قبل يوم': { fr: '1 j avant', en: '1d before' },
    'قبل يومين': { fr: '2 j avant', en: '2d before' },
    'لا توجد وجبات مفعّلة يوم {day}': { fr: 'Aucun repas activé le {day}', en: 'No meals enabled for {day}' },
    'مطعم يوم {day}': { fr: 'Restaurant du {day}', en: '{day} restaurant' },
    'مطاعم يوم {day}': { fr: 'Restaurants du {day}', en: '{day} restaurants' },
    'لا توجد حجوزات قادمة حالياً': { fr: 'Aucune réservation à venir', en: 'No upcoming reservations' },
    'وجبة': { fr: 'Repas', en: 'Meal' },
    'عرض التذكرة': { fr: 'Afficher le ticket', en: 'Show ticket' },
    'يرجى تسجيل الدخول': { fr: 'Veuillez vous connecter', en: 'Please sign in' },
    'تم تحديث المطاعم للتو، انتظر بضع ثوانٍ': { fr: 'Restaurants déjà actualisés — patientez un instant', en: 'Restaurants just updated — wait a few seconds' },
    'تعذّر تحديد ولاية التسجيل لجلب المطاعم': { fr: 'Impossible d’identifier votre wilaya pour les restaurants', en: 'Could not detect your wilaya to load restaurants' },
    'لم ترجع خدمة ONOU مطاعم متاحة حالياً لولايتك': { fr: 'L’ONOU n’a renvoyé aucun restaurant pour votre wilaya', en: 'ONOU returned no restaurants for your wilaya' },
    'تعذّر جلب قائمة المطاعم من خادم ONOU': { fr: 'Impossible de charger les restaurants depuis ONOU', en: 'Failed to load restaurants from ONOU' },
    'تم تحديث الإطعام ({n} مطعم)': { fr: 'Restauration mise à jour ({n} restaurants)', en: 'Meals updated ({n} restaurants)' },
    'لا توجد مطاعم متاحة للحجز حالياً': { fr: 'Aucun restaurant disponible pour réserver', en: 'No restaurants available right now' },
    'جميع الوجبات لليوم القادم محجوزة مسبقاً': { fr: 'Tous les repas pour demain sont déjà réservés', en: 'All meals for tomorrow are already booked' },
    'جميع الوجبات لليومين القادمين محجوزة مسبقاً': { fr: 'Tous les repas des 2 prochains jours sont déjà réservés', en: 'All meals for the next 2 days are already booked' },
    'جميع الوجبات للأيام الـ 3 القادمة محجوزة مسبقاً': { fr: 'Tous les repas des 3 prochains jours sont déjà réservés', en: 'All meals for the next 3 days are already booked' },
    'حجز الوجبات التلقائي': { fr: 'Auto-réservation repas', en: 'Auto meal booking' },
    'تم حجز {n} وجبة بنجاح': { fr: '{n} repas réservé(s) avec succès', en: '{n} meal(s) booked successfully' },
    'تم حجز {n} وجبة': { fr: '{n} repas réservé(s)', en: '{n} meal(s) booked' },
    'تعذّر حجز الوجبات': { fr: 'Impossible de réserver les repas', en: 'Could not book meals' },
    'نافذة الفحص اليومي:': { fr: 'Créneau quotidien :', en: 'Daily check window:' },
    '• تنبيه قبل 15 د': { fr: '• Rappel 15 min avant', en: '• 15m reminder' },
    'في تطبيق Android المثبّت يعمل الفحص والحجز في الخلفية تلقائياً دون فتح التطبيق طالما الجلسة صالحة والإنترنت متوفر.': {
      fr: 'Dans l’application Android installée, la vérification et la réservation fonctionnent automatiquement en arrière-plan tant que la session est valide et Internet disponible.',
      en: 'In the installed Android app, checking and booking run automatically in the background without opening the app while the session is valid and online.'
    },
    'تنبيه تقني: في المتصفح يعمل الحجز التلقائي عند فتح التطبيق أو تحديثه فقط؛ العمل في الخلفية دون فتح التطبيق يتطلب تطبيق Android (APK) لأن الخادم الحالي لا يحفظ بيانات دخولك.': {
      fr: 'Note technique : sur navigateur, l’auto-réservation s’exécute à l’ouverture ou actualisation seulement ; l’arrière-plan continu nécessite l’APK Android car le serveur ne stocke pas vos identifiants.',
      en: 'Technical note: in the browser, auto-booking runs only when the app is opened or refreshed; background execution requires the Android APK because the server does not store your credentials.'
    },
    'مفتوح': { fr: 'Illimité', en: 'Indefinite' },
    'أسبوع': { fr: '1 sem.', en: '1 week' },
    'أسبوعين': { fr: '2 sem.', en: '2 weeks' },
    'شهر': { fr: '1 mois', en: '1 month' },
    'تاريخ': { fr: 'Date', en: 'Date' },
    'تاريخ محدد': { fr: 'Date précise', en: 'Custom date' },
    'مستمر حتى الإيقاف': { fr: 'Actif jusqu’à arrêt', en: 'Until paused' },
    'حتى': { fr: 'Jusqu’au', en: 'Through' },
    'حتى {d}': { fr: 'Jusqu’au {d}', en: 'Through {d}' },
    'متوقف · حدّد أيامك ثم فعّله': { fr: 'Désactivé · choisissez vos jours puis activez', en: 'Paused · pick your days then enable' },
    'الفحص': { fr: 'Vérif.', en: 'Check' },
    'تنبيه': { fr: 'Rappel', en: 'Alert' },
    'يحجز الأيام المطابقة تلقائياً': { fr: 'Réserve automatiquement les jours choisis', en: 'Books matching days automatically' },
    'غير محدد': { fr: 'Ignoré', en: 'Skipped' },
    'خارج المدة': { fr: 'Hors période', en: 'Past end date' },
    'سيُحجز': { fr: 'À réserver', en: 'Queued' },
    'محجوز مسبقاً': { fr: 'Déjà réservé', en: 'Already booked' },
    'وجبة واحدة ستُحجز': { fr: '1 repas à réserver', en: '1 meal queued' },
    'وجبتان ستُحجزان': { fr: '2 repas à réserver', en: '2 meals queued' },
    '{n} وجبات ستُحجز': { fr: '{n} repas à réserver', en: '{n} meals queued' },
    'لا توجد وجبات ناقصة': { fr: 'Aucun repas manquant', en: 'Nothing missing' },
    '{d} أيام · {m} وجبات': { fr: '{d} j · {m} repas', en: '{d} days · {m} meals' },
    'لا توجد أيام محددة': { fr: 'Aucun jour choisi', en: 'No days selected' },
    'وجبات يوم {day}': { fr: 'Repas du {day}', en: '{day} meals' },
    'جاري الفحص والحجز...': { fr: 'Vérification et réservation...', en: 'Checking & booking...' },
    'في المتصفح يعمل الحجز التلقائي عند فتح التطبيق أو تحديثه فقط؛ العمل في الخلفية دون فتح التطبيق يتطلب تطبيق Android (APK) لأن الخادم الحالي لا يحفظ بيانات دخولك.': {
      fr: 'Sur navigateur, l’auto-réservation s’exécute à l’ouverture ou actualisation seulement ; l’arrière-plan continu nécessite l’APK Android car le serveur ne stocke pas vos identifiants.',
      en: 'In the browser, auto-booking runs only when the app is opened or refreshed; background execution requires the Android APK because the server does not store your credentials.'
    },
    'الفترة الحالية: مستمر تلقائياً حتى تقوم بإيقافه.': {
      fr: 'Durée actuelle : actif en continu jusqu’à désactivation manuelle.',
      en: 'Current duration: runs continuously until you pause it.'
    },
    'الفترة الحالية: يستمر الحجز التلقائي حتى تاريخ {d} ضمناً.': {
      fr: 'Durée actuelle : actif jusqu’au {d} inclus.',
      en: 'Current duration: active through {d} inclusive.'
    },
    'ملخص خطتك:': { fr: 'Votre programme :', en: 'Your plan:' },
    'لم تختر أي يوم أو وجبة بعد — اختر الأيام والوجبات أعلاه أولاً.': {
      fr: 'Aucun jour ou repas sélectionné — choisissez vos préférences ci-dessus.',
      en: 'No days or meals picked yet — select your days and meals above.'
    },
    'لا توجد عمليات في السجل حتى الآن': { fr: 'Aucune opération dans le journal pour le moment', en: 'No entries in log yet' },
    'فحص الحجز التلقائي': { fr: 'Vérification auto', en: 'Auto-booking check' },
    'في الخلفية': { fr: 'En arrière-plan', en: 'Background' },
    'من التطبيق': { fr: 'Depuis l’app', en: 'In-app' },
    'تم الحجز': { fr: 'Réservé', en: 'Booked' },
    'انتهت فترة الحجز التلقائي المحددة ({d})': { fr: 'Période d’auto-réservation expirée ({d})', en: 'Auto-booking duration expired ({d})' },
    'انتهت فترة الحجز التلقائي المحددة': { fr: 'Période d’auto-réservation expirée', en: 'Auto-booking duration expired' },
    'تم حجز {n} وجبة (وضع المعاينة)': { fr: '{n} repas réservé(s) (mode démo)', en: '{n} meal(s) booked (demo mode)' },
    'لا توجد وجبات ناقصة مطابقة لخطتك في الأيام الـ 3 القادمة': {
      fr: 'Aucun repas manquant correspondant à votre programme sur les 3 prochains jours',
      en: 'No missing meals matching your plan across the next 3 days'
    },
    'تعذّر التحقق من الحجوزات الحالية في خادم ONOU': {
      fr: 'Impossible de vérifier les réservations actuelles sur ONOU',
      en: 'Could not verify existing bookings on ONOU'
    },
    'رفض خادم ONOU هذا الحجز': { fr: 'Le serveur ONOU a refusé cette réservation', en: 'ONOU server rejected this booking' },
    'تأجيل مؤقت بسبب ضغط خادم ONOU': { fr: 'Reporté temporairement (serveur ONOU saturé)', en: 'Temporarily deferred due to ONOU load' },
    'تم حجز {ok} وجبة وتعذّر حجز {fail} (راجع السجل)': {
      fr: '{ok} repas réservé(s), {fail} échec(s) (voir le journal)',
      en: '{ok} meal(s) booked, {fail} failed (see log)'
    },
    'تم حجز {ok} وجبة وفشل {fail} — راجع السجل': {
      fr: '{ok} réservé(s), {fail} échoué(s) — voir le journal',
      en: '{ok} booked, {fail} failed — check log'
    },
    'تعذّر الحجز التلقائي': { fr: 'Échec de l’auto-réservation', en: 'Auto-booking failed' },
    'فشلت {n} محاولة — راجع سبب الفشل في سجل الحجز التلقائي': {
      fr: '{n} tentative(s) échouée(s) — voir la raison dans le journal',
      en: '{n} attempt(s) failed — inspect the reason in the log'
    },
    'تعذّر الحجز ({n} فشل) — راجع السجل للتفاصيل': {
      fr: 'Échec ({n} refus) — voir le journal',
      en: 'Booking failed ({n} errors) — see log'
    },
    'تم التفعيل • موعد الفحص اليومي {book} (تنبيه قبله بـ 15 د الساعة {warn})': {
      fr: 'Activé • Vérification à {book} (rappel 15 min avant à {warn})',
      en: 'Enabled • Daily check at {book} (15m reminder at {warn})'
    },
    'يومين': { fr: '2 jours', en: '2 days' },
    'سيتم فحص وحجز {batch} ({days}) الساعة {time}، تأكد من إيقاف الحجز التلقائي إذا لم تكن ستستفيد من الوجبات 😁': {
      fr: 'Vérification et réservation auto prévues pour {batch} ({days}) à {time}. Désactivez-la si vous ne prenez pas vos repas 😁',
      en: 'Auto-booking will check and reserve {batch} ({days}) at {time}. Pause it if you won’t use these meals 😁'
    },

    // Transport view
    'جاري جلب خطوط ولاية {w}...': { fr: 'Chargement des lignes ({w})...', en: 'Loading bus lines for {w}...' },
    'اقتراح خطوط ولايتي تلقائياً (ولاية {w})': { fr: 'Suggérer les lignes de ma wilaya ({w})', en: 'Auto-suggest lines for my wilaya ({w})' },
    'جاري البحث وجلب أوقات الانطلاق الرسمية...': { fr: 'Recherche et chargement des horaires officiels...', en: 'Searching and fetching official departure times...' },
    'لا توجد خطوط محفوظة بعد': { fr: 'Aucune ligne enregistrée en favori', en: 'No saved bus lines yet' },
    'ابحث عن خط جامعي أو اضغط على اقتراح خطوط ولايتك أعلاه': {
      fr: 'Recherchez une ligne ou utilisez la suggestion de votre wilaya ci-dessus',
      en: 'Search for a campus bus line or tap auto-suggest above'
    },
    'أوقات الانطلاق غير متوفرة من الخادم — يمكنك إضافة خطك يدوياً بأوقاتك': {
      fr: 'Horaires indisponibles depuis le serveur — ajoutez votre ligne manuellement',
      en: 'Departure times unavailable from server — you can add your line manually'
    },
    'لم يتم العثور على خطوط مطابقة': { fr: 'Aucune ligne correspondante trouvée', en: 'No matching bus lines found' },
    'تعذّر البحث في خطوط النقل': { fr: 'Erreur lors de la recherche des lignes', en: 'Failed to search bus lines' },
    'تم تحميل {n} خط نقل لولاية {w}': { fr: '{n} lignes chargées pour {w}', en: 'Loaded {n} bus lines for {w}' },
    'لم يتم العثور على خطوط مسجّلة باسم {w} — جرّب البحث باسم المحطة': {
      fr: 'Aucune ligne trouvée pour {w} — essayez avec le nom d’un arrêt',
      en: 'No lines found for {w} — try searching by stop name'
    },
    'تعذّر جلب خطوط الولاية': { fr: 'Impossible de charger les lignes de la wilaya', en: 'Failed to load wilaya bus lines' },

    // ====== Cloud automation (cloud-automation.js) ======
    'الأتمتة السحابية': { fr: 'Automatisation cloud', en: 'Cloud automation' },
    'شغّله ليحجز ويشرف من السحابة حتى لو أُغلق هاتفك تماماً.': {
      fr: 'Activez-la pour réserver et surveiller depuis le cloud, même téléphone éteint.',
      en: 'Turn it on to book and monitor from the cloud even with your phone completely off.'
    },
    'الحجز ومراقبة العلامات يعملان من هذا الجهاز فقط عند تشغيله.': {
      fr: 'La réservation et le suivi des notes fonctionnent uniquement depuis cet appareil allumé.',
      en: 'Booking and grade monitoring only run from this device while it is on.'
    },
    'تعذّر الاتصال بخدمة الأتمتة — يعمل النظام من الجهاز كخطة بديلة.': {
      fr: 'Service d’automatisation injoignable — l’appareil prend le relais.',
      en: 'Automation service unreachable — this device takes over as fallback.'
    },
    'الخدمة السحابية لا تستطيع الوصول إلى خوادم الوزارة حالياً — يعمل النظام من الجهاز كخطة بديلة.': {
      fr: 'Le service cloud n’atteint pas les serveurs du ministère — l’appareil prend le relais.',
      en: 'The cloud service cannot reach the ministry servers right now — this device takes over.'
    },
    'لم يتم التواصل مع الخدمة منذ يومين — يعمل النظام من الجهاز كخطة بديلة.': {
      fr: 'Aucun contact avec le service depuis 2 jours — l’appareil prend le relais.',
      en: 'No contact with the service for two days — this device takes over.'
    },
    'مُسجّل في السحابة — سيحجز ويراقب العلامات حتى لو أُغلق هاتفك.': {
      fr: 'Inscrit dans le cloud — réservation et suivi des notes même téléphone éteint.',
      en: 'Registered in the cloud — booking and grade monitoring even with your phone off.'
    },
    'انتهت جلسة PROGRES في السحابة': { fr: 'Session PROGRES expirée dans le cloud', en: 'PROGRES session expired in the cloud' },
    'اضغط «تسجيل الدخول مجددًا» — يُرسل رمز الجلسة الجديد تلقائياً وتُستأنف الأتمتة.': {
      fr: 'Appuyez sur « Se reconnecter » — le nouveau jeton de session est envoyé automatiquement et l’automatisation reprend.',
      en: 'Tap “Sign in again” — the new session token is sent automatically and automation resumes.'
    },
    'تسجيل الدخول مجددًا': { fr: 'Se reconnecter', en: 'Sign in again' },
    'مزامنة الآن': { fr: 'Synchroniser maintenant', en: 'Sync now' },
    'يُحفظ رمز الجلسة فقط (وليس كلمة المرور) مشفّراً على الخادم، ويُحذف عند انتهائه أو تسجيل الخروج.': {
      fr: 'Seul le jeton de session (jamais le mot de passe) est stocké chiffré sur le serveur ; il est supprimé à expiration ou à la déconnexion.',
      en: 'Only the session token (never your password) is stored encrypted on the server and deleted on expiry or sign-out.'
    },
    'آخر فحص': { fr: 'Dernière vérification', en: 'Last check' },
    'الحجز القادم': { fr: 'Prochaine réservation', en: 'Next booking' },
    'غير مفعل': { fr: 'Inactif', en: 'Inactive' },
    'متوقف': { fr: 'Arrêté', en: 'Paused' },
    'غير متصل': { fr: 'Hors ligne', en: 'Offline' },
    'الخادم محجوب': { fr: 'Serveur bloqué', en: 'Server blocked' },
    'انقطع الاتصال': { fr: 'Connexion perdue', en: 'Connection lost' },
    'يعمل من السحابة': { fr: 'Actif depuis le cloud', en: 'Running from the cloud' },
    'مُسجّل': { fr: 'Inscrit', en: 'Registered' },
    'تشغيل الأتمتة السحابية': { fr: 'Activer l’automatisation cloud', en: 'Enable cloud automation' },
    'تم تفعيل الأتمتة السحابية — سيتم الحجز ومراقبة العلامات حتى لو أُغلق هاتفك': {
      fr: 'Automatisation cloud activée — réservation et suivi des notes même téléphone éteint',
      en: 'Cloud automation enabled — booking and grade monitoring continue even with your phone off'
    },
    'تم إيقاف الأتمتة السحابية — يعمل النظام من الجهاز فقط': {
      fr: 'Automatisation cloud arrêtée — fonctionne uniquement depuis l’appareil',
      en: 'Cloud automation off — runs from this device only'
    },
    'تعذّر الاتصال بخدمة الأتمتة — سيُعاد تلقائياً لاحقاً': {
      fr: 'Service d’automatisation injoignable — nouvelle tentative automatique plus tard',
      en: 'Cannot reach the automation service — it will retry automatically later'
    },
    'تعذّر الوصول إلى خوادم الوزارة من الخدمة السحابية حالياً': {
      fr: 'Le service cloud n’atteint pas les serveurs du ministère pour le moment',
      en: 'The cloud service cannot reach the ministry servers right now'
    },
    'انتهت جلسة PROGRES — أدخل رقم التسجيل وكلمة المرور لتجديدها. برنامجك محفوظ وسيُستأنف تلقائياً.': {
      fr: 'Session PROGRES expirée — saisissez votre identifiant et mot de passe pour la renouveler. Votre programme est conservé et reprendra automatiquement.',
      en: 'PROGRES session expired — enter your registration number and password to renew it. Your plan is kept and resumes automatically.'
    },
    'انتهت صلاحية جلسة PROGRES — سجّل الدخول مجددًا لاستئناف الحجز التلقائي ومراقبة العلامات من السحابة.': {
      fr: 'La session PROGRES a expiré — reconnectez-vous pour reprendre l’auto-réservation et le suivi des notes depuis le cloud.',
      en: 'Your PROGRES session expired — sign in again to resume auto-booking and grade monitoring from the cloud.'
    },
    'انتهت جلسة PROGRES — سجّل الدخول مجددًا لاستئناف الأتمتة السحابية': {
      fr: 'Session PROGRES expirée — reconnectez-vous pour reprendre l’automatisation cloud',
      en: 'PROGRES session expired — sign in again to resume cloud automation'
    },
    'تم التحديث — لكن جلسة PROGRES منتهية، سجّل الدخول مجددًا': {
      fr: 'Synchronisé — mais la session PROGRES a expiré, reconnectez-vous',
      en: 'Synced — but the PROGRES session has expired, sign in again'
    },
    'تمت مزامنة برنامج الحجز مع السحابة': { fr: 'Programme de réservation synchronisé avec le cloud', en: 'Booking plan synced with the cloud' },
    'لا يوجد ما يُرسل — فعّل الحجز التلقائي أو الإشعارات أولاً': {
      fr: 'Rien à envoyer — activez d’abord l’auto-réservation ou les notifications',
      en: 'Nothing to send — enable auto-booking or notifications first'
    },
    'الحجز ومراقبة العلامات يعملان من السحابة الآن — لا حاجة لتشغيل هاتفك، وتصلك الإشعارات عبر Firebase.': {
      fr: 'La réservation et le suivi des notes fonctionnent depuis le cloud — pas besoin d’allumer votre téléphone ; les notifications arrivent via Firebase.',
      en: 'Booking and grade monitoring now run from the cloud — no need to power on your phone; notifications arrive via Firebase.'
    },
    'الأتمتة السحابية (اختيارية)': { fr: 'Automatisation cloud (facultative)', en: 'Cloud automation (optional)' },
    'إذا فعّلت الأتمتة السحابية، يُرسل التطبيق رمز جلسة PROGRES فقط (وليس كلمة المرور) عبر اتصال مشفّر إلى خدمة أتمتة مستقلة تحفظه مشفّراً على خادمها لتقوم بالحجز التلقائي ومراقبة العلامات نيابةً عنك. يُحذف الرمز تلقائياً عند انتهائه أو عند تسجيل خروجك من التطبيق، ويُحذف السجل نهائياً بعد 30 يوماً من انتهاء الجلسة دون تجديد. يمكنك إيقاف هذه الميزة في أي وقت.': {
      fr: 'Si vous activez l’automatisation cloud, l’application envoie uniquement le jeton de session PROGRES (jamais le mot de passe), via une connexion chiffrée, à un service d’automatisation indépendant qui le stocke chiffré sur son serveur afin d’effectuer l’auto-réservation et le suivi des notes pour vous. Le jeton est supprimé automatiquement à son expiration ou à votre déconnexion, et le dossier est définitivement effacé 30 jours après l’expiration sans renouvellement. Vous pouvez désactiver cette fonction à tout moment.',
      en: 'If you enable cloud automation, the app sends only the PROGRES session token (never the password) over an encrypted connection to an independent automation service that stores it encrypted on its server to perform auto-booking and grade monitoring for you. The token is deleted automatically on expiry or when you sign out, and the record is permanently erased 30 days after the session expires without renewal. You can turn this feature off at any time.'
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
