/* i18n dictionary: App Shell, Login, Settings, Sheets, Main toasts & State */
(function (global) {
  'use strict';
  if (!global.I18n) return;

  global.I18n.register({
    // Login & Brand
    'تركيز يومي، دراسة أذكى': {
      fr: 'Focus quotidien, études plus futées',
      en: 'Daily focus, smarter study'
    },
    'نقاطك، حصصك، وجباتك، ونقلك الجامعي في مكان واحد ممتع ومنظّم': {
      fr: 'Notes, cours, repas et transport universitaire réunis en un seul espace clair',
      en: 'Grades, classes, meals, and campus transport all in one clean place'
    },
    'رقم التسجيل': { fr: 'Numéro d’inscription', en: 'Registration number' },
    'كلمة المرور': { fr: 'Mot de passe', en: 'Password' },
    'أقرّ بأن التطبيق غير رسمي ومن تطوير طرف ثالث، وأوافق على': {
      fr: 'Je reconnais que cette application est non officielle (tiers) et j’accepte la',
      en: 'I acknowledge this is an unofficial third-party app and agree to the'
    },
    'سياسة التطبيق وإخلاء المسؤولية': {
      fr: 'Politique de l’application & avertissement',
      en: 'App Policy & Disclaimer'
    },
    'تسجيل الدخول': { fr: 'Se connecter', en: 'Sign in' },
    'جاري الدخول...': { fr: 'Connexion...', en: 'Signing in...' },
    'تطبيق غير رسمي غير تابع لوزارة التعليم العالي والبحث العلمي أو الديوان الوطني للخدمات الجامعية.': {
      fr: 'Application non officielle, non affiliée au MESRS ni à l’ONOU.',
      en: 'Unofficial app, not affiliated with the Ministry of Higher Education (MESRS) or ONOU.'
    },

    // Navigation & Topbar
    'التنقل الرئيسي': { fr: 'Navigation principale', en: 'Main navigation' },
    'الرئيسية': { fr: 'Accueil', en: 'Home' },
    'بوابة الطالب': { fr: 'Portail étudiant', en: 'Student Portal' },
    'بطاقاتي': { fr: 'Mes cartes', en: 'Cards' },
    'حسابي': { fr: 'Mon compte', en: 'My account' },

    // Official home tiles
    'الجدول الزمني': { fr: 'Emploi du temps', en: 'Timetable' },
    'الجدول الزمني للامتحانات': { fr: 'Calendrier des examens', en: 'Exam timetable' },
    'التقييم المستمر': { fr: 'Contrôle continu', en: 'Continuous assessment' },
    'كشف النقاط': { fr: 'Relevé de notes', en: 'Transcript' },
    'عطلة أكاديمية': { fr: 'Congé académique', en: 'Academic leave' },
    'الغيابات والإقصاءات': { fr: 'Absences et exclusions', en: 'Absences & exclusions' },
    'خدمات أخرى': { fr: 'Autres services', en: 'More services' },
    'التبرئة الإلكترونية': { fr: 'Quitus électronique', en: 'Electronic clearance' },
    'المجموعة والفوج': { fr: 'Section et groupe', en: 'Section & group' },
    'علامات الامتحانات': { fr: 'Notes des examens', en: 'Exam marks' },
    'محاكي المعدل': { fr: 'Simulateur GPA', en: 'GPA simulator' },
    'النسبة المئوية للمقاييس': { fr: 'Pourcentage des modules', en: 'Module percentages' },
    'الديون': { fr: 'Dettes', en: 'Debts' },
    'تسجيلاتي': { fr: 'Mes inscriptions', en: 'My registrations' },
    'خدمات جامعية': { fr: 'Services universitaires', en: 'University services' },
    'الدراسة': { fr: 'Études', en: 'Study' },
    'الإطعام': { fr: 'Restauration', en: 'Meals' },
    'النقل': { fr: 'Transport', en: 'Transport' },
    'رجوع': { fr: 'Retour', en: 'Back' },
    'تحديث البيانات': { fr: 'Actualiser les données', en: 'Refresh data' },
    'الإشعارات': { fr: 'Notifications', en: 'Notifications' },
    'الحساب': { fr: 'Compte', en: 'Account' },
    'إغلاق': { fr: 'Fermer', en: 'Close' },
    'ملء الشاشة': { fr: 'Plein écran', en: 'Fullscreen' },
    'قلب البطاقة': { fr: 'Retourner la carte', en: 'Flip card' },
    'تصدير': { fr: 'Exporter', en: 'Export' },

    // Home static
    'برنامج اليوم': { fr: 'Programme du jour', en: 'Today’s schedule' },
    'عرض الكل': { fr: 'Tout voir', en: 'See all' },
    'نظرة سريعة': { fr: 'Aperçu rapide', en: 'Quick overview' },

    // Home service sheets
    'منصة التربة الإلكترونية غير مدمجة بعد في هذه النسخة. يمكنك متابعة دراستك ونقاطك وجدولك من أقسام التطبيق أدناه.': {
      fr: 'La plateforme e-learning n’est pas encore intégrée dans cette version. Vous pouvez suivre vos études, notes et emploi du temps dans les sections de l’application ci-dessous.',
      en: 'The e-learning platform is not integrated in this version yet. You can follow your studies, grades and timetable in the app sections below.'
    },
    'عرض النقاط': { fr: 'Voir les notes', en: 'View grades' },
    'لا تتوفر بيانات عطلة أكاديمية في النسخة الحالية. ستجد الجدول الزمني للحصص والامتحانات في قسم الدراسة.': {
      fr: 'Aucune donnée de vacances académiques dans cette version. Les emplois du temps des cours et examens se trouvent dans la section Études.',
      en: 'No academic vacation data in the current version. Class and exam timetables are in the Study section.'
    },
    'فتح الجدول الزمني': { fr: 'Ouvrir l’emploi du temps', en: 'Open timetable' },
    'بيانات الغيابات والإفصاحات غير مدمجة في هذه النسخة. يمكنك متابعة وضعيتك الدراسية والتسجيلات من قسم الوضعية.': {
      fr: 'Les données d’absences et de divulgations ne sont pas intégrées dans cette version. Suivez votre statut et vos inscriptions dans la section Statut.',
      en: 'Absences and disclosures data is not integrated in this version. Track your status and registrations in the Status section.'
    },
    'فتح الوضعية': { fr: 'Ouvrir le statut', en: 'Open status' },
    'النقاط والامتحانات': { fr: 'Notes et examens', en: 'Grades & exams' },
    'الكشف والديون': { fr: 'Relevé et dettes', en: 'Transcript & debts' },
    'الوضعية والتسجيلات': { fr: 'Statut et inscriptions', en: 'Status & registrations' },
    'بطاقاتي الرسمية': { fr: 'Mes cartes officielles', en: 'My official cards' },
    'حساب الطالب': { fr: 'Compte étudiant', en: 'Student account' },
    'جامعة ابن خلدون تيارت': { fr: 'Université Ibn Khaldoun Tiaret', en: 'Ibn Khaldoun University of Tiaret' },

    // Study static
    'النقاط': { fr: 'Notes', en: 'Grades' },
    'الكشف': { fr: 'Relevé', en: 'Transcript' },
    'التوقيت': { fr: 'Emploi', en: 'Schedule' },
    'الوضعية': { fr: 'Statut', en: 'Status' },
    'الامتحانات': { fr: 'Examens', en: 'Exams' },
    'المراقبة المستمرة': { fr: 'Contrôle continu', en: 'Continuous assessment' },
    'محاكي الاستدراك والنجاح': { fr: 'Simulateur de moyenne et rattrapage', en: 'GPA & Retake Simulator' },
    'الحصص': { fr: 'Cours', en: 'Classes' },
    'تصدير لشاشة القفل': { fr: 'Exporter pour l’écran de verrouillage', en: 'Export for lockscreen' },
    'حصة': { fr: 'Cours', en: 'Class' },
    'مساعد ملف المنحة الجامعية (PDF)': { fr: 'Assistant dossier de bourse (PDF)', en: 'Scholarship File Helper (PDF)' },
    'اجمع صور وثائق المنحة في ملف PDF واحد مضغوط وجاهز لـ PROGRES': {
      fr: 'Assemblez vos justificatifs en un seul PDF compressé prêt pour PROGRES',
      en: 'Combine your scholarship documents into one compressed PDF ready for PROGRES'
    },
    'تجهيز ملف المنحة PDF': { fr: 'Préparer le dossier PDF', en: 'Build Scholarship PDF' },

    // Meals & Independent Auto-Meals static
    'حجز يدوي': { fr: 'Réservation manuelle', en: 'Manual booking' },
    'حجز تلقائي': { fr: 'Auto-réservation', en: 'Auto booking' },
    'الحجز التلقائي المستقل': { fr: 'Auto-réservation indépendante', en: 'Independent Auto Booking' },
    'فتح الحجز اليدوي وحجوزاتي': { fr: 'Ouvrir réservation manuelle & tickets', en: 'Open Manual Booking & Tickets' },
    'الإطعام الجامعي (الحجز اليدوي)': { fr: 'Restauration (Réservation manuelle)', en: 'Meals (Manual Booking)' },
    'خدمة الإطعام': { fr: 'Service de restauration', en: 'Meal service' },
    'خدمة النقل': { fr: 'Service de transport', en: 'Transport service' },
    'الحجز التلقائي للوجبات': { fr: 'Réservation automatique des repas', en: 'Automatic Meal Booking' },
    'تحديث المطاعم': { fr: 'Actualiser les restaurants', en: 'Refresh restaurants' },
    '1. اختر الأيام': { fr: '1. Choisissez les jours', en: '1. Pick days' },
    '2. اختر الوجبات': { fr: '2. Choisissez les repas', en: '2. Pick meals' },
    'تأكيد الحجز': { fr: 'Confirmer la réservation', en: 'Confirm booking' },
    'الحجز التلقائي': { fr: 'Réservation automatique', en: 'Auto booking' },
    'تفعيل الحجز التلقائي': { fr: 'Activer l’auto-réservation', en: 'Enable auto booking' },
    'متوقف': { fr: 'Désactivé', en: 'Paused' },
    'مفعّل': { fr: 'Activé', en: 'Active' },
    'مدة الاستمرار': { fr: 'Durée d’activation', en: 'Duration' },
    'تاريخ الانتهاء': { fr: 'Date de fin', en: 'End date' },
    'الأيام والوجبات المطلوبة': { fr: 'Jours et repas souhaités', en: 'Desired days & meals' },
    'يفحص النظام الأيام الـ 3 المتاحة في PROGRES ويحجز الأيام والوجبات المحددة هنا فقط دون إلغاء أو تكرار حجوزاتك.': {
      fr: 'Le système vérifie les 3 jours ouverts sur PROGRES et ne réserve que les jours/repas sélectionnés ici sans annuler ni dupliquer vos réservations.',
      en: 'Checks the 3 open days on PROGRES and books only the days and meals chosen here without cancelling or duplicating existing bookings.'
    },
    'مدة الدفعة': { fr: 'Taille du lot', en: 'Batch length' },
    'وقت التجديد': { fr: 'Renouvellement', en: 'Renewal trigger' },
    'البرنامج الأسبوعي': { fr: 'Programme hebdomadaire', en: 'Weekly plan' },
    'نسخ لأحد–خميس': { fr: 'Copier Dim–Jeu', en: 'Copy Sun–Thu' },
    'لكل الأسبوع': { fr: 'Toute la semaine', en: 'Whole week' },
    'تطبيق على الأسبوع': { fr: 'Appliquer à la semaine', en: 'Apply to week' },
    'وضع الإطعام': { fr: 'Mode restauration', en: 'Meal booking mode' },
    'الأيام الـ 3 القادمة في PROGRES': { fr: '3 prochains jours sur PROGRES', en: 'Next 3 days on PROGRES' },
    'فحص وحجز الأيام المتاحة الآن': { fr: 'Vérifier et réserver maintenant', en: 'Check & book open days now' },
    'فحص الأيام المتاحة والحجز الآن': { fr: 'Vérifier les jours et réserver maintenant', en: 'Check open days & book now' },
    'سجل الحجز التلقائي': { fr: 'Journal de l’auto-réservation', en: 'Auto-booking log' },
    'الناجحة': { fr: 'Réussies', en: 'Succeeded' },
    'الفاشلة': { fr: 'Échouées', en: 'Failed' },
    'حجز الدفعة الآن': { fr: 'Réserver le lot maintenant', en: 'Book batch now' },
    'حجوزاتي': { fr: 'Mes réservations', en: 'My reservations' },

    // Meals names
    'فطور الصباح': { fr: 'Petit-déjeuner', en: 'Breakfast' },
    'فطور': { fr: 'Petit-déj.', en: 'Breakfast' },
    'وجبة الغداء': { fr: 'Déjeuner', en: 'Lunch' },
    'غداء': { fr: 'Déjeuner', en: 'Lunch' },
    'وجبة العشاء': { fr: 'Dîner', en: 'Dinner' },
    'عشاء': { fr: 'Dîner', en: 'Dinner' },
    'مطعم جامعي': { fr: 'Restaurant universitaire', en: 'Campus restaurant' },
    'مطعم #{id}': { fr: 'Restaurant #{id}', en: 'Restaurant #{id}' },

    // Transport static
    'ابحث عن خط أو محطة...': { fr: 'Rechercher une ligne ou un arrêt...', en: 'Search a line or stop...' },
    'بحث': { fr: 'Chercher', en: 'Search' },
    'الكل': { fr: 'Toutes', en: 'All' },
    'المحفوظة': { fr: 'Favoris', en: 'Saved' },
    'خط': { fr: 'Ligne', en: 'Line' },

    // Common & State helpers
    'تأكيد': { fr: 'Confirmer', en: 'Confirm' },
    'إلغاء': { fr: 'Annuler', en: 'Cancel' },
    'حفظ': { fr: 'Enregistrer', en: 'Save' },
    'مسح': { fr: 'Effacer', en: 'Clear' },
    'اليوم': { fr: 'Aujourd’hui', en: 'Today' },
    'غداً': { fr: 'Demain', en: 'Tomorrow' },
    'طالب': { fr: 'Étudiant', en: 'Student' },
    'طالب جامعي': { fr: 'Étudiant universitaire', en: 'University student' },
    'الجامعة': { fr: 'Université', en: 'University' },
    'المعدل': { fr: 'Moyenne', en: 'Average' },

    // Settings sheet
    'المظهر': { fr: 'Apparence', en: 'Appearance' },
    'اللغة': { fr: 'Langue', en: 'Language' },
    'الوضع': { fr: 'Thème', en: 'Theme' },
    'داكن': { fr: 'Sombre', en: 'Dark' },
    'فاتح': { fr: 'Clair', en: 'Light' },
    'اللون الرئيسي': { fr: 'Couleur principale', en: 'Accent color' },
    'تنبيهات الهاتف': { fr: 'Notifications du téléphone', en: 'Phone notifications' },
    'تعمل في الخلفية للنقاط، الامتحانات، الحصص والإطعام': {
      fr: 'Fonctionnent en arrière-plan pour les notes, examens, cours et repas',
      en: 'Run in the background for grades, exams, classes, and meals'
    },
    'تذكير قبل بداية الحصة': { fr: 'Rappel avant le cours', en: 'Reminder before class' },
    'قبل ساعة': { fr: '1 heure avant', en: '1 hour before' },
    'قبل {n} دقيقة': { fr: '{n} min avant', en: '{n} min before' },
    '5 د': { fr: '5 min', en: '5m' },
    '10 د': { fr: '10 min', en: '10m' },
    '15 د': { fr: '15 min', en: '15m' },
    '30 د': { fr: '30 min', en: '30m' },
    'ساعة': { fr: '1 h', en: '1h' },
    'إذن الإشعارات': { fr: 'Autorisation notifications', en: 'Notification permission' },
    'جاري الفحص...': { fr: 'Vérification...', en: 'Checking...' },
    'مسموح': { fr: 'Autorisé', en: 'Allowed' },
    'مرفوض': { fr: 'Refusé', en: 'Denied' },
    'غير محدد': { fr: 'Non défini', en: 'Not set' },
    'متصفح': { fr: 'Navigateur', en: 'Browser' },
    'أدوات الطالب': { fr: 'Outils étudiant', en: 'Student tools' },
    'مساعد ملف المنحة (PDF)': { fr: 'Assistant dossier bourse (PDF)', en: 'Scholarship PDF Helper' },
    'جمع وضغط صور الوثائق في ملف PDF واحد': {
      fr: 'Regrouper et compresser vos justificatifs en un seul PDF',
      en: 'Merge and compress document photos into a single PDF'
    },
    'الدعم والمعلومات': { fr: 'Aide et informations', en: 'Support & Info' },
    'التحقق من التحديثات': { fr: 'Vérifier les mises à jour', en: 'Check for updates' },
    'الإصدار الحالي v{v}': { fr: 'Version actuelle v{v}', en: 'Current version v{v}' },
    'التبليغ عن مشكلة أو اقتراح': { fr: 'Signaler un bug ou suggérer', en: 'Report a bug or suggest' },
    'نسخ البريد الإلكتروني': { fr: 'Copier l’adresse e-mail', en: 'Copy email address' },
    'نسخ البريد': { fr: 'Copier l’e-mail', en: 'Copy email' },
    'تطبيق مستقل (طرف ثالث)': { fr: 'Application indépendante (tiers)', en: 'Independent third-party app' },
    'تسجيل الخروج': { fr: 'Déconnexion', en: 'Log out' },

    // Policy sheet
    'طرف ثالث': { fr: 'Tiers', en: 'Third-party' },
    'تطبيق Progress group 1 مطوّر بشكل مستقل من قبل طرف ثالث، وليس تطبيقاً رسمياً ولا يتبع بأي شكل لوزارة التعليم العالي والبحث العلمي (MESRS) أو الديوان الوطني للخدمات الجامعية (ONOU).': {
      fr: 'Progress group 1 est développée de manière indépendante par un tiers. Ce n’est pas une application officielle et elle n’est en aucun cas affiliée au MESRS ni à l’ONOU.',
      en: 'Progress group 1 is independently developed by a third party. It is not an official app and is not affiliated with MESRS or ONOU.'
    },
    'طبيعة التطبيق': { fr: 'Nature de l’application', en: 'About the app' },
    'يُعد هذا التطبيق واجهة بديلة مساعدة لتسهيل وصول الطالب إلى خدماته الجامعية اليومية، ولا يمثّل أي جهة حكومية أو رسمية.': {
      fr: 'Cette application est une interface alternative facilitant l’accès quotidien aux services universitaires et ne représente aucune institution officielle.',
      en: 'This app is an alternative helper interface for daily university services and does not represent any government or official body.'
    },
    'الخصوصية وأمان البيانات': { fr: 'Confidentialité & sécurité', en: 'Privacy & Data Security' },
    'يتصل التطبيق مباشرة وعبر اتصال مشفّر (HTTPS) بالخوادم الرسمية المعتمدة فقط (*.mesrs.dz و *.onou.dz). لا يتم إرسال أو جمع كلمة المرور أو بياناتك الشخصية على أي خادم خارجي، وتُحفظ الجلسة مشفّرة محلياً على جهازك فقط.': {
      fr: 'L’application communique directement en HTTPS uniquement avec les serveurs officiels (*.mesrs.dz et *.onou.dz). Aucun mot de passe ni donnée personnelle n’est envoyé ailleurs ; votre session est chiffrée localement sur votre appareil.',
      en: 'The app connects directly over HTTPS only to official servers (*.mesrs.dz and *.onou.dz). Your password and personal data are never sent to external servers, and your session is stored encrypted on your device only.'
    },
    'إخلاء المسؤولية': { fr: 'Clause de non-responsabilité', en: 'Disclaimer' },
    'تبقى المعلومات والنتائج والقرارات المنشورة عبر المنصة الرسمية والمصالح الجامعية هي المرجع المعتمد وحده. استخدامك للتطبيق يعني تفهّمك وموافقتك على هذه السياسة.': {
      fr: 'Les informations, notes et décisions publiées sur la plateforme officielle et par l’administration restent la seule référence valide. L’utilisation de l’application vaut acceptation de cette politique.',
      en: 'Information, grades, and decisions published on the official platform and by your university remain the sole authoritative source. Using this app means you understand and agree to this policy.'
    },
    'أفهم وأوافق': { fr: 'Je comprends et j’accepte', en: 'I understand and agree' },
    'موافق': { fr: 'D’accord', en: 'OK' },

    // Notifications, Appeal, Add Class, Add Bus sheets
    'لا توجد إشعارات جديدة': { fr: 'Aucune nouvelle notification', en: 'No new notifications' },
    'تقديم طعن': { fr: 'Déposer un recours', en: 'Submit appeal' },
    'مراقبة مستمرة': { fr: 'Contrôle continu', en: 'Continuous assessment' },
    'امتحان': { fr: 'Examen', en: 'Exam' },
    'خطأ في رصد النقطة': { fr: 'Erreur de saisie de la note', en: 'Grade entry error' },
    'غياب النقطة': { fr: 'Note absente', en: 'Missing grade' },
    'إرسال الطعن': { fr: 'Envoyer le recours', en: 'Submit appeal' },
    'إضافة حصة': { fr: 'Ajouter un cours', en: 'Add class' },
    'اسم المقياس': { fr: 'Nom du module', en: 'Module name' },
    'اليوم': { fr: 'Jour', en: 'Day' },
    'النوع': { fr: 'Type', en: 'Type' },
    'محاضرة': { fr: 'Cours', en: 'Lecture' },
    'البداية': { fr: 'Début', en: 'Start' },
    'القاعة': { fr: 'Salle', en: 'Room' },
    'إضافة خط نقل': { fr: 'Ajouter une ligne de bus', en: 'Add bus line' },
    'الرمز': { fr: 'Code', en: 'Code' },
    'اسم الخط': { fr: 'Nom de la ligne', en: 'Line name' },
    'المحطات (مفصولة بفاصلة)': { fr: 'Arrêts (séparés par une virgule)', en: 'Stops (comma-separated)' },
    'الأوقات (مثال: 07:30, 08:15)': { fr: 'Horaires (ex : 07:30, 08:15)', en: 'Times (e.g. 07:30, 08:15)' },

    // Main toasts & dialogs
    'لا يوجد اتصال بالإنترنت حالياً': { fr: 'Aucune connexion Internet actuellement', en: 'No internet connection right now' },
    'البيانات محدّثة للتو — انتظر بضع ثوانٍ': { fr: 'Données déjà à jour — patientez quelques secondes', en: 'Already refreshed — wait a few seconds' },
    'تم تحديث البيانات بنجاح': { fr: 'Données mises à jour', en: 'Data refreshed successfully' },
    'انتهت الجلسة، يرجى إعادة الدخول': { fr: 'Session expirée, veuillez vous reconnecter', en: 'Session expired, please sign in again' },
    'تعذّر تحديث البيانات': { fr: 'Impossible d’actualiser les données', en: 'Could not refresh data' },
    'هل تريد تسجيل الخروج ومسح بيانات الجلسة من الجهاز؟': {
      fr: 'Voulez-vous vous déconnecter et effacer la session de cet appareil ?',
      en: 'Log out and clear session data from this device?'
    },
    'خروج': { fr: 'Déconnexion', en: 'Log out' },
    'بيانات التسجيل غير مكتملة': { fr: 'Données d’inscription incomplètes', en: 'Incomplete registration data' },
    'تم إرسال الطعن بنجاح': { fr: 'Recours envoyé avec succès', en: 'Appeal submitted successfully' },
    'تعذّر إرسال الطعن': { fr: 'Échec de l’envoi du recours', en: 'Failed to submit appeal' },
    'مقياس {n}': { fr: 'Module {n}', en: 'Module {n}' },
    'الامتحان': { fr: 'Examen', en: 'Exam' },
    'المراقبة CC': { fr: 'CC', en: 'CC' },
    'المعامل': { fr: 'Coef.', en: 'Coef.' },
    'تنبيه: تبقّى لك غياب واحد فقط قبل الإقصاء': {
      fr: 'Attention : il ne vous reste qu’une seule absence avant l’exclusion',
      en: 'Heads up: only 1 absence left before exclusion'
    },
    'تحذير: بلغت 3 غيابات في هذا المقياس': {
      fr: 'Alerte : vous avez atteint 3 absences dans ce module',
      en: 'Warning: you reached 3 absences in this module'
    },
    'سيصلك التذكير قبل ساعة من الحصة': { fr: 'Rappel programmé 1 heure avant le cours', en: 'Reminder set to 1 hour before class' },
    'سيصلك التذكير قبل {n} دقيقة من الحصة': { fr: 'Rappel programmé {n} min avant le cours', en: 'Reminder set to {n} min before class' },
    'مرحباً،\n\nأود مشاركة الملاحظة أو الاقتراح التالي حول تطبيق Progress group 1:\n': {
      fr: 'Bonjour,\n\nJe souhaite partager la remarque ou suggestion suivante sur Progress group 1 :\n',
      en: 'Hello,\n\nI would like to share the following feedback or suggestion for Progress group 1:\n'
    },
    'تم نسخ البريد: {email}': { fr: 'E-mail copié : {email}', en: 'Email copied: {email}' },
    'البريد: {email}': { fr: 'E-mail : {email}', en: 'Email: {email}' },
    'جاري التحقق من التحديثات...': { fr: 'Vérification des mises à jour...', en: 'Checking for updates...' },
    'افتح إعدادات التطبيق ← المنبهات والتذكيرات': {
      fr: 'Ouvrez Paramètres de l’app → Alarmes et rappels',
      en: 'Open App Settings → Alarms & reminders'
    },
    'افتح إعدادات الهاتف ← التطبيقات ← Progress group 1 ← المنبهات والتذكيرات': {
      fr: 'Ouvrez Paramètres → Applications → Progress group 1 → Alarmes et rappels',
      en: 'Open Settings → Apps → Progress group 1 → Alarms & reminders'
    },
    'خدمة الإطعام غير متاحة لهذا الحساب': { fr: 'Restauration indisponible pour ce compte', en: 'Meal service is unavailable for this account' },
    'اختر وجبة واحدة على الأقل': { fr: 'Sélectionnez au moins un repas', en: 'Select at least one meal' },
    'اختر المطعم أولاً أو اضغط على تحديث المطاعم': {
      fr: 'Choisissez d’abord un restaurant ou actualisez la liste',
      en: 'Pick a restaurant first or tap refresh restaurants'
    },
    'تم تأكيد الحجز ({n} يوم)': { fr: 'Réservation confirmée ({n} jour)', en: 'Booking confirmed ({n} day)' },
    'تم تأكيد الحجز ({n} أيام)': { fr: 'Réservation confirmée ({n} jours)', en: 'Booking confirmed ({n} days)' },
    'فشل الحجز': { fr: 'Échec de la réservation', en: 'Booking failed' },
    'تم نسخ البرنامج': { fr: 'Programme copié', en: 'Schedule copied' },
    'تذكرة الوجبة': { fr: 'Ticket de repas', en: 'Meal ticket' },
    'إلغاء الحجز': { fr: 'Annuler la réservation', en: 'Cancel booking' },
    'هل تريد إلغاء حجز هذه الوجبة؟': { fr: 'Voulez-vous annuler ce repas ?', en: 'Cancel this meal reservation?' },
    'تم إلغاء الحجز': { fr: 'Réservation annulée', en: 'Reservation cancelled' },
    'تعذّر إلغاء الحجز': { fr: 'Impossible d’annuler la réservation', en: 'Could not cancel reservation' },
    'أدخل رقم التسجيل وكلمة المرور': { fr: 'Saisissez le numéro d’inscription et le mot de passe', en: 'Enter your registration number and password' },
    'يرجى الموافقة على سياسة التطبيق أولاً': { fr: 'Veuillez d’abord accepter la politique de l’application', en: 'Please accept the app policy first' },
    'فشل تسجيل الدخول': { fr: 'Échec de la connexion', en: 'Sign-in failed' },
    'تمت إضافة الحصة': { fr: 'Cours ajouté', en: 'Class added' },
    'تمت إضافة الخط': { fr: 'Ligne ajoutée', en: 'Bus line added' },
    'تم تفعيل تنبيهات الهاتف': { fr: 'Notifications activées', en: 'Notifications enabled' },
    'يرجى السماح بالإشعارات من إعدادات الهاتف': {
      fr: 'Veuillez autoriser les notifications dans les paramètres du téléphone',
      en: 'Please allow notifications in your phone settings'
    },
    'تم إيقاف تنبيهات الهاتف': { fr: 'Notifications désactivées', en: 'Notifications disabled' },
    'تم التفعيل • موعد حجزك {book} (تنبيه قبله بـ 15 د الساعة {warn})': {
      fr: 'Activé • Réservation à {book} (rappel 15 min avant à {warn})',
      en: 'Enabled • Auto-book at {book} (15m reminder at {warn})'
    },
    'تم إيقاف الحجز التلقائي': { fr: 'Auto-réservation désactivée', en: 'Auto-booking paused' },
    'تم تغيير اللغة': { fr: 'Langue mise à jour', en: 'Language updated' },
    'تغيير اللغة': { fr: 'Changer de langue', en: 'Change language' },
    'تأكيد إرسال الطعن': { fr: 'Confirmer le recours', en: 'Confirm appeal' },
    'هل أنت متأكد من إرسال طعن رسمي بخصوص «{t}»؟': {
      fr: 'Voulez-vous vraiment envoyer un recours officiel pour « {t} » ?',
      en: 'Are you sure you want to submit an official appeal for “{t}”?'
    },
    'نسخ البرنامج الأسبوعي': { fr: 'Copier le programme', en: 'Copy schedule' },
    'سيتم استبدال برنامج أيام الأحد–الخميس بالبرنامج الحالي. متابعة؟': {
      fr: 'Le programme Dim–Jeu sera remplacé par celui du jour actuel. Continuer ?',
      en: 'This will replace Sun–Thu with the current day’s schedule. Continue?'
    },
    'سيتم استبدال برنامج جميع أيام الأسبوع بالبرنامج الحالي. متابعة؟': {
      fr: 'Le programme de toute la semaine sera remplacé par celui du jour actuel. Continuer ?',
      en: 'This will replace the entire week with the current day’s schedule. Continue?'
    },
    'تسجيلاتي الجامعية': { fr: 'Mes inscriptions universitaires', en: 'My registrations' },
    'غير متوفر في وضع المعاينة': { fr: 'Indisponible en mode démo', en: 'Unavailable in demo mode' },
    'إعادة المحاولة / الإعدادات': { fr: 'Réessayer / Paramètres', en: 'Retry / Settings' },
    'الرحلة القادمة بعد {m} دقيقة': { fr: 'Prochain départ dans {m} min', en: 'Next departure in {m} min' },
    'الرحلة القادمة غداً ({t})': { fr: 'Prochain départ demain ({t})', en: 'Next departure tomorrow ({t})' },
    'الرحلة القادمة الآن': { fr: 'Départ imminent', en: 'Departing now' },
    'تم عرض {n} من {total} أيام لتناسب طول الصورة': {
      fr: '{n} jour(s) sur {total} affichés pour tenir sur l’image',
      en: '{n} of {total} days shown to fit image height'
    },
    'ملاحظة: بعض النقاط غير متوفرة بعد، يمكنك تعديلها يدوياً للمحاكاة': {
      fr: 'Note : certaines notes manquent encore — ajustez-les pour simuler',
      en: 'Note: some grades are missing yet — adjust them to simulate'
    },
    'لا توجد تسجيلات إضافية': { fr: 'Aucune autre inscription', en: 'No additional registrations' },
    'حذف': { fr: 'Supprimer', en: 'Delete' },
    'تغيير الوزن': { fr: 'Changer le poids', en: 'Change weight' },
    'الوضعية الإدارية الكاملة': { fr: 'Statut administratif complet', en: 'Full administrative status' },
    'النسب التفصيلية غير مرسلة من الخادم': { fr: 'Répartition détaillée non fournie par le serveur', en: 'Detailed split not provided by server' },
    'لا توجد معاملات أو نسب منشورة حالياً': { fr: 'Aucun coefficient ou pourcentage publié', en: 'No coefficients or percentages published' },
    'لا توجد': { fr: 'Aucun', en: 'None' },
    'لا توجد عطلة أكاديمية مسجّلة في حسابك': { fr: 'Aucun congé académique enregistré', en: 'No academic leave recorded' },
    'للعرض فقط حسب البيانات المتاحة من خادم PROGRES': { fr: 'Consultation seule selon les données PROGRES', en: 'View only based on PROGRES server data' },
    'لا توجد ديون أكاديمية مسجّلة': { fr: 'Aucune dette pédagogique enregistrée', en: 'No academic debts recorded' },
    'عرض كشف النقاط': { fr: 'Voir le relevé de notes', en: 'View transcript' },
    'الغيابات الرسمية': { fr: 'Absences officielles', en: 'Official absences' },
    'الإقصاءات': { fr: 'Exclusions', en: 'Exclusions' },
    'مبرّر': { fr: 'Justifiée', en: 'Excused' },
    'غير مبرّر': { fr: 'Non justifiée', en: 'Unexcused' },
    'لا توجد غيابات مسجّلة': { fr: 'Aucune absence enregistrée', en: 'No absences recorded' },
    'لا توجد إقصاءات مسجّلة': { fr: 'Aucune exclusion enregistrée', en: 'No exclusions recorded' },
    'متابعة الغيابات الشخصية في الجدول': { fr: 'Suivre mes absences dans l’emploi du temps', en: 'Track personal absences in timetable' },
    'تسجيل جامعي': { fr: 'Inscription universitaire', en: 'University registration' },
    'حالة النقل الجامعي': { fr: 'Statut transport universitaire', en: 'Campus transport status' },
    'غير مسجّل': { fr: 'Non inscrit', en: 'Not registered' },
    'مدفوع ومفعّل': { fr: 'Payé et actif', en: 'Paid & active' },
    'مديرية الخدمات الجامعية': { fr: 'Direction des œuvres universitaires', en: 'University Services Office' },
    'السنة الجامعية': { fr: 'Année universitaire', en: 'Academic year' },
    'حالة الاشتراك': { fr: 'Statut d’abonnement', en: 'Subscription status' },
    'لا يوجد طلب نقل جامعي مسجّل في حسابك': { fr: 'Aucune demande de transport enregistrée', en: 'No transport request on your account' },

    // Notification center, categories & preferences
    'إعدادات الإشعارات': { fr: 'Paramètres des notifications', en: 'Notification settings' },
    'تصفية الإشعارات': { fr: 'Filtrer les notifications', en: 'Filter notifications' },
    'تخصيص أنواع الإشعارات': { fr: 'Personnaliser les types d’alertes', en: 'Customize alert categories' },
    'اختيار تنبيهات النقاط، الإطعام، الدراسة والخدمات': {
      fr: 'Choisir les alertes notes, repas, études et services',
      en: 'Choose alerts for grades, meals, study, and services'
    },
    'تخصيص الإشعارات حسب النوع': { fr: 'Alertes par catégorie', en: 'Alerts by category' },
    'تفعيل أو إيقاف الإشعارات الفورية على الجهاز': {
      fr: 'Activer ou couper les alertes push sur l’appareil',
      en: 'Turn device push alerts on or off'
    },
    'إرسال إشعار تجريبي': { fr: 'Envoyer une alerte test', en: 'Send test notification' },
    'تم إرسال إشعار تجريبي': { fr: 'Notification test envoyée', en: 'Test notification sent' },
    'إشعار تجريبي من Progress group 1': { fr: 'Alerte test de Progress group 1', en: 'Test alert from Progress group 1' },
    'الإشعارات تعمل بنجاح وستصلك تنبيهات الحجز والنقاط والامتحانات هنا.': {
      fr: 'Les alertes fonctionnent : réservations, notes et examens s’afficheront ici.',
      en: 'Notifications are working — booking, grade, and exam alerts will appear here.'
    },
    'لا توجد إشعارات في هذا القسم': { fr: 'Aucune notification dans cette catégorie', en: 'No notifications in this category' },
    'عرض كل الإشعارات': { fr: 'Afficher toutes les notifications', en: 'Show all notifications' },
    'الخدمات': { fr: 'Services', en: 'Services' },
    'النقاط والطعون والكشوف': { fr: 'Notes, recours et relevés', en: 'Grades, appeals & transcripts' },
    'صب نقاط الامتحان والمراقبة المستمرة والكشوف والطعون': {
      fr: 'Publication des examens, CC, relevés et recours',
      en: 'Exam marks, CC, transcripts, and appeals'
    },
    'الإطعام والحجوزات': { fr: 'Restauration et réservations', en: 'Meals & bookings' },
    'نجاح وفشل وإلغاء الحجز اليدوي والتلقائي والتذكير قبله': {
      fr: 'Succès, échecs, annulations et rappels de réservation',
      en: 'Booking success, failure, cancellations, and reminders'
    },
    'الدراسة والجدول والغيابات': { fr: 'Études, emploi du temps et absences', en: 'Study, schedule & absences' },
    'تحديث الجدول الزمني، الامتحانات، الغيابات والإقصاء والديون': {
      fr: 'Mises à jour d’horaires, examens, absences, exclusions et dettes',
      en: 'Timetable changes, exams, absences, exclusions, and debts'
    },
    'الخدمات والتحديثات': { fr: 'Services et mises à jour', en: 'Services & updates' },
    'الإيواء والنقل الجامعي وتبرئة الذمة وتحديثات التطبيق': {
      fr: 'Hébergement, transport, quitus et mises à jour',
      en: 'Residence, transport, clearance, and app updates'
    },
    'تم تفعيل هذا النوع من الإشعارات': { fr: 'Catégorie d’alertes activée', en: 'Alert category enabled' },
    'تم إيقاف هذا النوع من الإشعارات': { fr: 'Catégorie d’alertes désactivée', en: 'Alert category muted' },
    'تم تأكيد حجز الوجبات': { fr: 'Repas réservés', en: 'Meals booked' },
    'تعذّر حجز الوجبات': { fr: 'Échec de réservation des repas', en: 'Meal booking failed' },
    'تم إلغاء حجز الوجبة': { fr: 'Réservation de repas annulée', en: 'Meal booking cancelled' },
    'تعذّر إلغاء حجز الوجبة': { fr: 'Impossible d’annuler le repas', en: 'Failed to cancel meal' },
    'تم حجز الوجبات تلقائياً': { fr: 'Repas réservés automatiquement', en: 'Meals auto-booked' },
    'تم حجز {n} وجبة بنجاح (وضع المعاينة)': { fr: '{n} repas réservé(s) avec succès (démo)', en: '{n} meal(s) booked successfully (demo)' },
    'تم حجز {n} وجبة بنجاح': { fr: '{n} repas réservé(s) avec succès', en: '{n} meal(s) booked successfully' },
    'حجز الوجبات التلقائي': { fr: 'Auto-réservation des repas', en: 'Auto meal booking' },
    'تم حجز {ok} وجبة وتعذّر حجز {fail} (راجع السجل)': {
      fr: '{ok} réservé(s), {fail} échoué(s) (voir le journal)',
      en: '{ok} booked, {fail} failed (check log)'
    },
    'تعذّر الحجز التلقائي': { fr: 'Échec de l’auto-réservation', en: 'Auto-booking failed' },
    'فشلت {n} محاولة — راجع سبب الفشل في سجل الحجز التلقائي': {
      fr: '{n} tentative(s) échouée(s) — consultez le journal',
      en: '{n} attempt(s) failed — check the auto-booking log'
    },
    'انتهت فترة الحجز التلقائي': { fr: 'Période d’auto-réservation expirée', en: 'Auto-booking period ended' },
    'تم إيقاف الحجز التلقائي بعد تاريخ {d}': {
      fr: 'Auto-réservation arrêtée après le {d}',
      en: 'Auto-booking paused after {d}'
    },
    'تم إرسال الطعن': { fr: 'Recours envoyé', en: 'Appeal submitted' },
    'تحديث التطبيق متوفر': { fr: 'Mise à jour disponible', en: 'App update available' },
    'الإصدار v{v} متاح الآن للتحميل': { fr: 'La version v{v} est prête à télécharger', en: 'Version v{v} is now available' },
    'تم قبول الطعن': { fr: 'Recours accepté', en: 'Appeal accepted' },
    'تمت مراجعة نقطة {name}': { fr: 'Note révisée : {name}', en: 'Grade updated: {name}' },
    'تمت مراجعة نقطة المراقبة: {name}': { fr: 'Note CC révisée : {name}', en: 'CC grade updated: {name}' },
    'تحديث روزنامة الامتحانات': { fr: 'Calendrier des examens mis à jour', en: 'Exam schedule updated' },
    'تم نشر أو تعديل {n} موعد امتحان': { fr: '{n} date(s) d’examen publiée(s)/modifiée(s)', en: '{n} exam slot(s) posted or updated' },
    'تحديث جدول الحصص': { fr: 'Emploi du temps mis à jour', en: 'Class timetable updated' },
    'طرأ تغيير على توقيت الحصص الرسمي وتم تحديث التذكيرات': {
      fr: 'Les horaires officiels ont changé et vos rappels sont à jour',
      en: 'Official timetable changed and reminders were refreshed'
    },
    'تسجيل غياب إداري جديد': { fr: 'Nouvelle absence enregistrée', en: 'New official absence' },
    '{name} (الإجمالي: {n})': { fr: '{name} (Total : {n})', en: '{name} (Total: {n})' },
    'إجمالي الغيابات المسجلة: {n}': { fr: 'Total des absences : {n}', en: 'Total absences: {n}' },
    'تنبيه إقصاء إداري': { fr: 'Alerte d’exclusion', en: 'Exclusion alert' },
    'تم تسجيل إقصاء في: {name}': { fr: 'Exclusion enregistrée en : {name}', en: 'Exclusion recorded in: {name}' },
    'تم تسجيل حالة إقصاء جديدة ({n})': { fr: 'Nouvelle exclusion ({n})', en: 'New exclusion recorded ({n})' },
    'تحديث الديون الأكاديمية': { fr: 'Dettes académiques mises à jour', en: 'Academic debts updated' },
    'عدد المقاييس: {n}': { fr: 'Nombre de modules : {n}', en: 'Modules count: {n}' },
    'تحديث تبرئة الذمة (Quitus)': { fr: 'Quitus électronique mis à jour', en: 'Electronic clearance updated' },
    'تم تغيير حالة إحدى مصالح تبرئة الذمة': {
      fr: 'Le statut d’un service de quitus a changé',
      en: 'A clearance office status has changed'
    },
    'تحديث طلب الإيواء الجامعي': { fr: 'Demande d’hébergement mise à jour', en: 'Residence request updated' },
    'تحديث طلب النقل الجامعي': { fr: 'Demande de transport mise à jour', en: 'Transport request updated' },
    'الحالة الجديدة: {dec}': { fr: 'Nouveau statut : {dec}', en: 'New status: {dec}' },
    'طرأ تحديث على وضعية الإيواء والإقامة الجامعية': {
      fr: 'Votre demande de résidence a été mise à jour',
      en: 'Your residence status has been updated'
    },
    'طرأ تحديث على وضعية اشتراك النقل الجامعي': {
      fr: 'Votre abonnement transport a été mis à jour',
      en: 'Your transport subscription has been updated'
    },

    // Web Push Notifications
    'الإشعارات الفورية (Push)': { fr: 'Notifications Push', en: 'Push Notifications' },
    'تفعيل Push Notifications': { fr: 'Activer les Push', en: 'Enable Push Notifications' },
    'إرسال Push تجريبي': { fr: 'Envoyer un Push test', en: 'Send test Push' },
    'إيقاف': { fr: 'Désactiver', en: 'Disable' },
    'إعادة المحاولة': { fr: 'Réessayer', en: 'Retry' },
    'مفعّلة': { fr: 'Activées', en: 'Active' },
    'غير مفعّلة': { fr: 'Inactives', en: 'Off' },
    'مرفوضة': { fr: 'Refusées', en: 'Blocked' },
    'أضف للشاشة الرئيسية': { fr: 'Écran d’accueil', en: 'Add to Home' },
    'غير مدعومة': { fr: 'Non supportées', en: 'Unsupported' },
    'استلم إشعارات الحجز والنقاط والامتحانات مباشرة على جهازك حتى عند إغلاق الصفحة.': {
      fr: 'Recevez vos alertes de repas, notes et examens directement même page fermée.',
      en: 'Receive booking, grade, and exam alerts on your device even when the page is closed.'
    },
    'الجهاز مشترك في الإشعارات الفورية حسب الأقسام المختارة أدناه.': {
      fr: 'Cet appareil reçoit les alertes push selon vos catégories ci-dessous.',
      en: 'This device is subscribed to push alerts for the selected categories below.'
    },
    'إذن الإشعارات مرفوض في المتصفح. اسمح به من إعدادات الموقع بجانب شريط العنوان ثم أعد المحاولة.': {
      fr: 'Autorisation bloquée. Autorisez les notifications dans les réglages du site puis réessayez.',
      en: 'Browser permission is blocked. Allow notifications in site settings and retry.'
    },
    'على iPhone/iPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية» لتفعيل Push Notifications.': {
      fr: 'Sur iPhone/iPad : touchez Partager puis « Sur l’écran d’accueil » pour activer les Push.',
      en: 'On iPhone/iPad: tap Share then “Add to Home Screen” to enable Push Notifications.'
    },
    'داخل تطبيق Android المثبّت، تعمل التنبيهات الفورية والمجدولة مباشرة عبر نظام الجهاز.': {
      fr: 'Dans l’app Android installée, les alertes fonctionnent directement via le système.',
      en: 'Inside the installed Android app, alerts run directly through the device system.'
    },
    'المتصفح الحالي أو الاتصال غير الآمن لا يدعم Web Push Notifications.': {
      fr: 'Ce navigateur ou une connexion non HTTPS ne prend pas en charge Web Push.',
      en: 'This browser or an insecure connection does not support Web Push Notifications.'
    },
    'تم تفعيل Push Notifications بنجاح': { fr: 'Notifications Push activées', en: 'Push Notifications enabled' },
    'تم إيقاف Push Notifications': { fr: 'Notifications Push désactivées', en: 'Push Notifications disabled' },
    'تم إرسال إشعار Push تجريبي': { fr: 'Push test envoyé', en: 'Test Push sent' },
    'تعذّر تفعيل Push Notifications': { fr: 'Impossible d’activer les Push', en: 'Failed to enable Push' },
    'تعذّر إيقاف Push Notifications': { fr: 'Impossible de désactiver les Push', en: 'Failed to disable Push' },
    'تعذّر إرسال إشعار Push': { fr: 'Échec de l’envoi du Push', en: 'Failed to send Push' },
    'تم رفض إذن الإشعارات من المتصفح — فعّله من إعدادات الموقع': {
      fr: 'Permission refusée — autorisez les notifications dans le navigateur',
      en: 'Permission denied — enable notifications in browser settings'
    },
    'تعذّر الاتصال بخدمة Push Notifications': { fr: 'Service Push inaccessible', en: 'Could not reach Push service' },
    'مفتاح Push غير متوفر': { fr: 'Clé Push indisponible', en: 'Push key unavailable' },
    'تعذّر تسجيل عامل الإشعارات (Service Worker)': { fr: 'Échec du Service Worker', en: 'Could not register Service Worker' },
    'تعذّر حفظ اشتراك Push على الخادم': { fr: 'Échec d’enregistrement Push', en: 'Could not save Push subscription' },
    'فعّل Push Notifications أولاً': { fr: 'Activez d’abord les Push', en: 'Enable Push Notifications first' },
    'هذا المتصفح لا يدعم Web Push Notifications': { fr: 'Web Push non supporté par ce navigateur', en: 'Browser does not support Web Push' },
    'على iPhone/iPad: أضف التطبيق إلى الشاشة الرئيسية أولاً لتفعيل Push Notifications': {
      fr: 'Sur iPhone/iPad : ajoutez l’app à l’écran d’accueil pour activer les Push',
      en: 'On iPhone/iPad: add to Home Screen first to enable Push Notifications'
    },
    'التنبيهات الفورية مفعّلة مباشرة عبر نظام Android داخل التطبيق المثبّت': {
      fr: 'Les alertes fonctionnent directement via Android dans l’app installée',
      en: 'Instant alerts run natively on Android inside the installed app'
    },

    // Firebase Cloud Sync
    'المزامنة السحابية': { fr: 'Synchronisation cloud', en: 'Cloud sync' },
    'المزامنة السحابية (Firebase)': { fr: 'Synchro cloud (Firebase)', en: 'Cloud sync (Firebase)' },
    'المزامنة السحابية (Google)': { fr: 'Synchro cloud (Google)', en: 'Cloud sync (Google)' },
    'جاري التهيئة...': { fr: 'Initialisation...', en: 'Initializing...' },
    'جاري المزامنة...': { fr: 'Synchronisation...', en: 'Syncing...' },
    'حساب Google متصل': { fr: 'Compte Google connecté', en: 'Google account connected' },
    'متزامن الآن • {t}': { fr: 'Synchronisé • {t}', en: 'Synced • {t}' },
    'متصل': { fr: 'Connecté', en: 'Connected' },
    'اختياري': { fr: 'Optionnel', en: 'Optional' },
    'مزامنة الآن': { fr: 'Synchroniser', en: 'Sync now' },
    'فصل': { fr: 'Déconnecter', en: 'Disconnect' },
    'ربط حساب Google': { fr: 'Lier un compte Google', en: 'Link Google account' },
    'احفظ إعدادات المظهر واللغة وتفضيلات الإشعارات واشتراكات Push عبر أجهزتك. لا يتم حفظ كلمة مرور أو جلسة PROGRES.': {
      fr: 'Sauvegardez thème, langue, alertes et abonnements Push entre appareils. Aucun mot de passe PROGRES n’est stocké.',
      en: 'Back up theme, language, alert prefs, and Push subscriptions across devices. No PROGRES password or session is stored.'
    },
    'يتم حفظ تفضيلاتك وإعدادات الإشعارات سحابياً فقط (دون كلمة مرور PROGRES)': {
      fr: 'Seules vos préférences et alertes sont synchronisées (sans mot de passe PROGRES)',
      en: 'Only preferences and alert settings are synced (never your PROGRES password)'
    },
    'تم ربط حساب Google ومزامنة إعداداتك': { fr: 'Compte Google lié et paramètres synchronisés', en: 'Google account linked & settings synced' },
    'تم إلغاء تسجيل الدخول بحساب Google': { fr: 'Connexion Google annulée', en: 'Google sign-in cancelled' },
    'تعذّر ربط حساب Google': { fr: 'Impossible de lier Google', en: 'Failed to link Google' },
    'تمت مزامنة الإعدادات بنجاح': { fr: 'Paramètres synchronisés', en: 'Settings synced' },
    'تعذّرت المزامنة حالياً': { fr: 'Échec de la synchronisation', en: 'Sync failed' },
    'تم فصل حساب Google': { fr: 'Compte Google déconnecté', en: 'Google account disconnected' },
    'خدمة المزامنة السحابية غير جاهزة بعد': { fr: 'Synchronisation cloud pas encore prête', en: 'Cloud sync is not ready yet' },
    'الأجهزة المرتبطة: {n}': { fr: 'Appareils liés : {n}', en: 'Linked devices: {n}' },
    'اختبار كل الأجهزة': { fr: 'Tester tous les appareils', en: 'Test all devices' },
    'إشعار خارجي تجريبي — Progress group 1': { fr: 'Notification externe test — Progress group 1', en: 'External Push test — Progress group 1' },
    'الإشعارات الخارجية مفعّلة بنجاح عبر Firebase وستصلك على جميع أجهزتك المرتبطة.': {
      fr: 'Les notifications externes via Firebase sont actives sur tous vos appareils liés.',
      en: 'External Push notifications via Firebase are active across all linked devices.'
    },
    'تم إرسال الإشعار إلى {n} جهاز': { fr: 'Notification envoyée à {n} appareil(s)', en: 'Notification sent to {n} device(s)' },
    'فعّل Push Notifications أولاً على جهاز واحد على الأقل': {
      fr: 'Activez d’abord les Push sur au moins un appareil',
      en: 'Enable Push Notifications on at least one device first'
    },
    // Save Session
    'حفظ الجلسة على هذا الجهاز': { fr: 'Rester connecté sur cet appareil', en: 'Keep me signed in on this device' },
    'تبقى مسجّلاً تلقائياً (تشفير محلي آمن دون حفظ كلمة المرور)': {
      fr: 'Session chiffrée localement sans enregistrer votre mot de passe',
      en: 'Encrypted locally without saving your password'
    },
    'الجلسة والأمان': { fr: 'Session et sécurité', en: 'Session & Security' },
    'حفظ الجلسة تلقائياً': { fr: 'Sauvegarder la session', en: 'Save session automatically' },
    'مشفّرة محلياً على هذا الجهاز فقط — لا تُرفع للسحابة': {
      fr: 'Chiffrée localement sur cet appareil uniquement',
      en: 'Encrypted locally on this device only — never uploaded'
    },
    'جلسة مؤقتة: يتم تسجيل الخروج عند إغلاق المتصفح': {
      fr: 'Session temporaire : déconnexion à la fermeture',
      en: 'Temporary session: signed out when browser closes'
    },
    'حالة الجلسة': { fr: 'État de la session', en: 'Session status' },
    'محفوظة ومشفّرة': { fr: 'Enregistrée et chiffrée', en: 'Saved & encrypted' },
    'مؤقتة': { fr: 'Temporaire', en: 'Temporary' },
    'تم تفعيل حفظ الجلسة المشفّرة على هذا الجهاز': {
      fr: 'Sauvegarde chiffrée de la session activée',
      en: 'Encrypted session saving enabled on this device'
    },
    'تم إيقاف حفظ الجلسة — ستنتهي الجلسة عند إغلاق التطبيق': {
      fr: 'Session non enregistrée — déconnexion à la fermeture',
      en: 'Session saving disabled — clears when app closes'
    },
    'ربط حساب Google (Firebase)': { fr: 'Lier Google (Firebase)', en: 'Link Google (Firebase)' },
    'اربط حسابك لحفظ اشتراكات Push وإرسال التنبيهات لكل أجهزتك.': {
      fr: 'Liez votre compte pour synchroniser les Push sur tous vos appareils.',
      en: 'Link your account to sync Push subscriptions across devices.'
    },
    'نسخ معرّف الحساب (UID)': { fr: 'Copier l’ID (UID)', en: 'Copy account UID' },
    'اربط حساب Google أولاً': { fr: 'Liez d’abord Google', en: 'Link Google first' },
    'تم نسخ معرّف الحساب (UID)': { fr: 'UID copié', en: 'Account UID copied' },
    'تعذّر نسخ معرّف الحساب': { fr: 'Impossible de copier l’UID', en: 'Failed to copy UID' }
  });
})(typeof window !== 'undefined' ? window : globalThis);
