import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const App = window.WebetuApp;
const T = (s, v) => (window.I18n ? window.I18n.t(s, v) : s);

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

const ALLOWED_THEMES = new Set(['light', 'dark']);
const ALLOWED_ACCENTS = new Set(['emerald', 'sky', 'violet', 'amber', 'rose']);
const ALLOWED_LANGS = new Set(['ar', 'fr', 'en']);
const ALLOWED_REMIND = new Set([5, 10, 15, 30, 60]);
const BASE64URL_RE = /^[A-Za-z0-9_\-=]+$/;
const ENDPOINT_RE = /^https:\/\/[a-zA-Z0-9.-]+\/.*/;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let authReady = false;
let currentUser = null;
let syncing = false;
let lastSyncedAt = null;
let cloudPushCount = null;
let prefSyncTimer = null;
let authMode = 'signin'; // 'signin' | 'signup'

function handleFirestoreError(error, operationType, path) {
  const user = auth && auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user ? user.uid : null,
      email: user ? user.email : null,
      emailVerified: user ? user.emailVerified : null,
      isAnonymous: user ? user.isAnonymous : null,
      tenantId: user ? user.tenantId : null,
      providerInfo: user && Array.isArray(user.providerData)
        ? user.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
        : []
    },
    operationType,
    path: path || null
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

function sanitizePrefsPayload(state, uid, { includeCreatedAt = false } = {}) {
  const notifPrefs = (typeof App.getNotifPrefs === 'function')
    ? App.getNotifPrefs()
    : (state.notifPrefs || { grades: true, meals: true, study: true, services: true });
  const remindNum = Number(state.classRemindBeforeMin || 15);
  const rawName = (currentUser && currentUser.displayName) || '';
  const payload = {
    displayName: String(rawName).slice(0, 120),
    theme: ALLOWED_THEMES.has(state.theme) ? state.theme : 'light',
    accent: ALLOWED_ACCENTS.has(state.accent) ? state.accent : 'emerald',
    lang: ALLOWED_LANGS.has(state.lang) ? state.lang : 'ar',
    classRemindBeforeMin: ALLOWED_REMIND.has(remindNum) ? remindNum : 15,
    localNotifEnabled: Boolean(state.localNotifEnabled),
    notifGrades: notifPrefs.grades !== false,
    notifMeals: notifPrefs.meals !== false,
    notifStudy: notifPrefs.study !== false,
    notifServices: notifPrefs.services !== false,
    updatedAt: serverTimestamp()
  };
  if (includeCreatedAt) {
    payload.ownerId = String(uid);
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function applyRemotePrefs(data) {
  if (!data || !App.state) return;
  let changed = false;
  if (ALLOWED_THEMES.has(data.theme) && App.state.theme !== data.theme) {
    App.state.theme = data.theme;
    changed = true;
  }
  if (ALLOWED_ACCENTS.has(data.accent) && App.state.accent !== data.accent) {
    App.state.accent = data.accent;
    changed = true;
  }
  if (ALLOWED_LANGS.has(data.lang) && App.state.lang !== data.lang) {
    App.state.lang = data.lang;
    if (window.I18n) window.I18n.setLang(data.lang);
    changed = true;
  }
  if (ALLOWED_REMIND.has(Number(data.classRemindBeforeMin))) {
    App.state.classRemindBeforeMin = Number(data.classRemindBeforeMin);
  }
  if (typeof data.localNotifEnabled === 'boolean') {
    App.state.localNotifEnabled = data.localNotifEnabled;
  }
  App.state.notifPrefs = {
    grades: data.notifGrades !== false,
    meals: data.notifMeals !== false,
    study: data.notifStudy !== false,
    services: data.notifServices !== false
  };
  App.saveState();
  if (changed && typeof App.applyTheme === 'function') App.applyTheme();
  if (changed && typeof App.applyLanguageUi === 'function') App.applyLanguageUi();
  if (typeof App.scheduleLocalReminders === 'function') App.scheduleLocalReminders();
}

async function hashId(str) {
  const buf = new TextEncoder().encode(String(str));
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 48);
}

async function refreshCloudDeviceCount() {
  if (!authReady || !currentUser || !currentUser.emailVerified || !db) {
    cloudPushCount = null;
    return 0;
  }
  const uid = currentUser.uid;
  const path = `users/${uid}/pushSubscriptions`;
  try {
    const q = query(collection(db, 'users', uid, 'pushSubscriptions'), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    cloudPushCount = snap.size;
    refreshCloudSyncUI();
    return snap.size;
  } catch (err) {
    console.warn('Could not read pushSubscriptions count:', path, err && err.message);
    return cloudPushCount || 0;
  }
}

async function getCloudIdToken() {
  if (!authReady || !currentUser) return '';
  try {
    return await currentUser.getIdToken();
  } catch (_) {
    return '';
  }
}

async function sendPushToAccount({ title, body, category = 'services', tone = 'info', route = null, force = false } = {}) {
  const token = await getCloudIdToken();
  if (!token) return { ok: false, skipped: true, reason: 'not_signed_in' };
  const res = await fetch('/api/push/send-account', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      title: String(title || ''),
      body: String(body || ''),
      category,
      tone,
      route,
      force: Boolean(force)
    })
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data && typeof data.expired === 'number' && data.expired > 0) {
    refreshCloudDeviceCount().catch(() => {});
  }
  return { ok: res.ok, status: res.status, data };
}

async function ensureUserDocAndPull() {
  if (!authReady || !currentUser || !currentUser.emailVerified || !db) return;
  const uid = currentUser.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  syncing = true;
  refreshCloudSyncUI();
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      applyRemotePrefs(snap.data());
    } else {
      const payload = sanitizePrefsPayload(App.state, uid, { includeCreatedAt: true });
      await setDoc(ref, payload);
    }
    lastSyncedAt = new Date();
    // Auto-mirror this device's active Push subscription into Firestore & link server record
    if (typeof App.getPushStatus === 'function' && navigator.serviceWorker) {
      try {
        const st = await App.getPushStatus();
        if (st && st.subscribed) {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await syncPushSubToCloud(sub.toJSON(), typeof App.getNotifPrefs === 'function' ? App.getNotifPrefs() : App.state.notifPrefs).catch(() => {});
            const idToken = await getCloudIdToken();
            if (idToken) {
              fetch('/api/push/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
                body: JSON.stringify({
                  subscription: sub.toJSON(),
                  prefs: typeof App.getNotifPrefs === 'function' ? App.getNotifPrefs() : App.state.notifPrefs,
                  lang: (App.state && App.state.lang) || 'ar'
                })
              }).catch(() => {});
            }
          }
        }
      } catch (_) {}
    }
    await refreshCloudDeviceCount();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  } finally {
    syncing = false;
    refreshCloudSyncUI();
  }
}

async function syncPrefsToCloud({ immediate = false } = {}) {
  if (!authReady || !currentUser || !currentUser.emailVerified || !db) return false;
  if (prefSyncTimer) {
    clearTimeout(prefSyncTimer);
    prefSyncTimer = null;
  }
  const run = async () => {
    const uid = currentUser.uid;
    const path = `users/${uid}`;
    const ref = doc(db, 'users', uid);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, sanitizePrefsPayload(App.state, uid, { includeCreatedAt: false }));
      } else {
        await setDoc(ref, sanitizePrefsPayload(App.state, uid, { includeCreatedAt: true }));
      }
      lastSyncedAt = new Date();
      refreshCloudSyncUI();
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };
  if (immediate) return run();
  prefSyncTimer = setTimeout(() => { run().catch(() => {}); }, 1000);
  return true;
}

async function syncPushSubToCloud(subJson, prefs) {
  if (!authReady || !currentUser || !currentUser.emailVerified || !db || !subJson || !subJson.keys) return false;
  const endpoint = String(subJson.endpoint || '').trim();
  const p256dh = String(subJson.keys.p256dh || '').trim();
  const authKey = String(subJson.keys.auth || '').trim();
  if (!ENDPOINT_RE.test(endpoint) || endpoint.length < 16 || endpoint.length > 1024) return false;
  if (p256dh.length < 60 || p256dh.length > 140 || !BASE64URL_RE.test(p256dh)) return false;
  if (authKey.length < 16 || authKey.length > 48 || !BASE64URL_RE.test(authKey)) return false;

  const uid = currentUser.uid;
  const subId = await hashId(endpoint);
  const path = `users/${uid}/pushSubscriptions/${subId}`;
  const ref = doc(db, 'users', uid, 'pushSubscriptions', subId);
  const p = prefs && typeof prefs === 'object' ? prefs : {};
  const lang = ALLOWED_LANGS.has(App.state && App.state.lang) ? App.state.lang : 'ar';

  try {
    // Ensure parent user doc exists to satisfy Master Gate rule
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, sanitizePrefsPayload(App.state, uid, { includeCreatedAt: true }));
    }
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        endpoint,
        p256dh,
        auth: authKey,
        lang,
        notifGrades: p.grades !== false,
        notifMeals: p.meals !== false,
        notifStudy: p.study !== false,
        notifServices: p.services !== false,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        endpoint,
        p256dh,
        auth: authKey,
        lang,
        notifGrades: p.grades !== false,
        notifMeals: p.meals !== false,
        notifStudy: p.study !== false,
        notifServices: p.services !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    await refreshCloudDeviceCount().catch(() => {});
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function removePushSubFromCloud(endpoint) {
  if (!authReady || !currentUser || !db || !endpoint) return false;
  const uid = currentUser.uid;
  const subId = await hashId(endpoint);
  const path = `users/${uid}/pushSubscriptions/${subId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'pushSubscriptions', subId));
    await refreshCloudDeviceCount().catch(() => {});
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function signInCloudGoogle() {
  if (!auth || !googleProvider) throw new Error(T('خدمة المزامنة السحابية غير جاهزة بعد'));
  const res = await signInWithPopup(auth, googleProvider);
  currentUser = res.user;
  await ensureUserDocAndPull();
  return currentUser;
}

async function signInCloudEmail(email, password) {
  if (!auth) throw new Error(T('خدمة المزامنة السحابية غير جاهزة بعد'));
  const cleanEmail = String(email || '').trim();
  const cleanPass = String(password || '');
  if (!cleanEmail || !cleanPass) {
    throw new Error(T('أدخل البريد الإلكتروني وكلمة المرور'));
  }
  const res = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
  currentUser = res.user;
  if (currentUser && currentUser.emailVerified) {
    await ensureUserDocAndPull();
  } else {
    refreshCloudSyncUI();
  }
  return currentUser;
}

async function signUpCloudEmail(email, password, displayName = '') {
  if (!auth) throw new Error(T('خدمة المزامنة السحابية غير جاهزة بعد'));
  const cleanEmail = String(email || '').trim();
  const cleanPass = String(password || '');
  const cleanName = String(displayName || '').trim().slice(0, 120);
  if (!cleanEmail || !cleanPass) {
    throw new Error(T('أدخل البريد الإلكتروني وكلمة المرور'));
  }
  if (cleanPass.length < 6) {
    throw new Error(T('كلمة المرور يجب أن تكون 6 أحرف على الأقل'));
  }
  const res = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
  currentUser = res.user;
  if (cleanName) {
    await updateProfile(currentUser, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(currentUser).catch(() => {});
  refreshCloudSyncUI();
  return currentUser;
}

async function sendCloudPasswordReset(email) {
  if (!auth) throw new Error(T('خدمة المزامنة السحابية غير جاهزة بعد'));
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail) {
    throw new Error(T('أدخل بريدك الإلكتروني أولاً'));
  }
  await sendPasswordResetEmail(auth, cleanEmail);
  return true;
}

async function resendCloudVerificationEmail() {
  if (!auth || !currentUser) throw new Error(T('سجّل الدخول أولاً'));
  await sendEmailVerification(currentUser);
  return true;
}

async function refreshCloudEmailVerification() {
  if (!auth || !currentUser) throw new Error(T('سجّل الدخول أولاً'));
  await currentUser.reload();
  currentUser = auth.currentUser;
  if (currentUser && currentUser.emailVerified) {
    await currentUser.getIdToken(true);
    await ensureUserDocAndPull();
    return true;
  }
  refreshCloudSyncUI();
  return false;
}

function setCloudAuthMode(mode) {
  authMode = mode === 'signup' ? 'signup' : 'signin';
  refreshCloudSyncUI();
}

async function signOutCloudGoogle() {
  if (!auth) return;
  await signOut(auth);
  currentUser = null;
  lastSyncedAt = null;
  cloudPushCount = null;
  refreshCloudSyncUI();
}

async function copyCloudUid() {
  if (!currentUser || !currentUser.uid) throw new Error(T('سجّل الدخول أولاً'));
  const uid = String(currentUser.uid);
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(uid);
    return uid;
  }
  const ta = document.createElement('textarea');
  ta.value = uid;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return uid;
}

function getCloudSyncStatus() {
  return {
    ready: authReady,
    signedIn: Boolean(currentUser),
    uid: (currentUser && currentUser.uid) || '',
    email: (currentUser && currentUser.email) || '',
    emailVerified: Boolean(currentUser && currentUser.emailVerified),
    displayName: (currentUser && currentUser.displayName) || '',
    photoURL: (currentUser && currentUser.photoURL) || '',
    syncing,
    lastSyncedAt,
    deviceCount: cloudPushCount
  };
}

function renderCloudCardHtml({ compact = false } = {}) {
  const esc = App.escapeHtml;
  if (!authReady) {
    return `
      <div class="settings-row">
        <div class="push-card-copy">
          <div class="sm bold">${esc(T('المزامنة السحابية (Firebase)'))}</div>
          <div class="xs muted">${esc(T('جاري التهيئة...'))}</div>
        </div>
        <span class="tag">${esc(T('جاري الفحص...'))}</span>
      </div>
    `;
  }

  if (currentUser && !currentUser.emailVerified) {
    const label = currentUser.displayName || currentUser.email || T('حساب غير مفعّل');
    return `
      <div class="push-card">
        <div class="push-card-head">
          <div class="push-card-copy">
            <div class="sm bold">${esc(label)}</div>
            <div class="xs muted">${esc(T('أرسلنا رابط تفعيل إلى بريدك الإلكتروني. فعّل حسابك ثم اضغط تحديث الحالة لبدء المزامنة.'))}</div>
          </div>
          <span class="tag tag-warn">${esc(T('غير مفعّل'))}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm push-cta-btn" data-action="cloud-refresh-verification">${esc(T('تحقق من التفعيل'))}</button>
        <div class="push-btn-row">
          <button type="button" class="btn btn-soft btn-sm" data-action="cloud-resend-verification">${esc(T('إعادة إرسال الرابط'))}</button>
          <button type="button" class="btn btn-danger-soft btn-sm" data-action="cloud-sign-out">${esc(T('تسجيل الخروج'))}</button>
        </div>
      </div>
    `;
  }

  if (currentUser) {
    const label = currentUser.displayName || currentUser.email || T('حساب متصل');
    const timeStr = lastSyncedAt
      ? `${String(lastSyncedAt.getHours()).padStart(2, '0')}:${String(lastSyncedAt.getMinutes()).padStart(2, '0')}`
      : '';
    const devHint = typeof cloudPushCount === 'number'
      ? ` • ${T('الأجهزة المرتبطة: {n}', { n: cloudPushCount })}`
      : '';
    const subCopy = syncing
      ? T('جاري المزامنة...')
      : ((timeStr ? T('متزامن الآن • {t}', { t: timeStr }) : T('يتم حفظ تفضيلاتك وإعدادات الإشعارات سحابياً فقط (دون كلمة مرور PROGRES)')) + devHint);
    return `
      <div class="push-card">
        <div class="push-card-head">
          <div class="push-card-copy">
            <div class="sm bold">${esc(label)}</div>
            <div class="xs muted">${esc(subCopy)}</div>
          </div>
          <span class="tag tag-ok">${esc(T('متصل'))}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm push-cta-btn" data-action="cloud-test-push">${esc(T('اختبار كل الأجهزة'))}</button>
        <div class="push-btn-row">
          <button type="button" class="btn btn-soft btn-sm" data-action="cloud-copy-uid">${esc(T('نسخ معرّف الحساب (UID)'))}</button>
          <button type="button" class="btn btn-danger-soft btn-sm" data-action="${compact ? 'cloud-sync-now' : 'cloud-sign-out'}">${esc(T(compact ? 'مزامنة الآن' : 'فصل'))}</button>
        </div>
      </div>
    `;
  }

  const isSignup = authMode === 'signup';
  const idSuffix = compact ? 'Notif' : 'Settings';
  return `
    <div class="push-card">
      <div class="push-card-head">
        <div class="push-card-copy">
          <div class="sm bold">${esc(T(compact ? 'حساب Firebase (البريد وكلمة المرور)' : 'المزامنة السحابية (Firebase)'))}</div>
          <div class="xs muted">${esc(T(compact ? 'سجّل الدخول أو أنشئ حساباً لحفظ اشتراكات Push ومزامنة الإعدادات.' : 'احفظ إعدادات المظهر واللغة وتفضيلات الإشعارات واشتراكات Push عبر أجهزتك. لا يتم حفظ كلمة مرور أو جلسة PROGRES.'))}</div>
        </div>
        <span class="tag tag-warn">${esc(T('اختياري'))}</span>
      </div>
      <form class="cloud-auth-form" data-cloud-auth-form="1" data-cloud-auth-mode="${isSignup ? 'signup' : 'signin'}">
        ${isSignup ? `
        <div class="field">
          <label for="cloudName${idSuffix}">${esc(T('الاسم (اختياري)'))}</label>
          <input id="cloudName${idSuffix}" name="displayName" type="text" class="input" autocomplete="name" placeholder="${esc(T('اسمك المعروض'))}" />
        </div>` : ''}
        <div class="field">
          <label for="cloudEmail${idSuffix}">${esc(T('البريد الإلكتروني'))}</label>
          <input id="cloudEmail${idSuffix}" name="email" type="email" class="input" autocomplete="email" required placeholder="name@example.com" />
        </div>
        <div class="field">
          <label for="cloudPass${idSuffix}">${esc(T('كلمة المرور'))}</label>
          <input id="cloudPass${idSuffix}" name="password" type="password" class="input" autocomplete="${isSignup ? 'new-password' : 'current-password'}" minlength="6" required placeholder="••••••" />
        </div>
        <button type="submit" class="btn btn-primary btn-sm push-cta-btn" data-action="${isSignup ? 'cloud-email-signup' : 'cloud-email-signin'}">${esc(T(isSignup ? 'إنشاء حساب' : 'تسجيل الدخول'))}</button>
      </form>
      <div class="push-btn-row">
        <button type="button" class="btn btn-soft btn-sm" data-action="cloud-toggle-auth-mode" data-mode="${isSignup ? 'signin' : 'signup'}">${esc(T(isSignup ? 'لدي حساب بالفعل' : 'إنشاء حساب جديد'))}</button>
        ${!isSignup ? `<button type="button" class="btn btn-soft btn-sm" data-action="cloud-reset-password">${esc(T('نسيت كلمة المرور؟'))}</button>` : ''}
      </div>
      <button type="button" class="btn btn-soft btn-sm push-cta-btn" data-action="cloud-sign-in">${esc(T('المتابعة بحساب Google'))}</button>
    </div>
  `;
}

function refreshCloudSyncUI() {
  const box = App && App.$ ? App.$('cloudSyncBox') : null;
  if (box) box.innerHTML = renderCloudCardHtml({ compact: false });
  const notifBox = App && App.$ ? App.$('firebaseNotifBox') : null;
  if (notifBox) notifBox.innerHTML = renderCloudCardHtml({ compact: true });
}

async function loadFirebaseConfig() {
  const urls = ['/firebase-applet-config.json', './firebase-applet-config.json'];
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch (_) {}
  }
  return null;
}

async function initFirebase() {
  try {
    const cfg = await loadFirebaseConfig();
    if (!cfg) return;
    app = initializeApp(cfg);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    if (typeof window !== 'undefined') {
      testConnection();
    }

    onAuthStateChanged(auth, (user) => {
      authReady = true;
      currentUser = user || null;
      refreshCloudSyncUI();
      if (typeof App.refreshPushStatusUI === 'function') App.refreshPushStatusUI();
      if (currentUser && currentUser.emailVerified) {
        ensureUserDocAndPull().catch(() => {});
      }
    });
  } catch (err) {
    console.error('Firebase init failed:', err);
  }
}

Object.assign(App, {
  OperationType,
  handleFirestoreError,
  signInCloudGoogle,
  signInCloudEmail,
  signUpCloudEmail,
  sendCloudPasswordReset,
  resendCloudVerificationEmail,
  refreshCloudEmailVerification,
  setCloudAuthMode,
  signOutCloudGoogle,
  signOutCloud: signOutCloudGoogle,
  syncPrefsToCloud,
  syncPushSubToCloud,
  removePushSubFromCloud,
  refreshCloudDeviceCount,
  getCloudIdToken,
  copyCloudUid,
  sendPushToAccount,
  getCloudSyncStatus,
  refreshCloudSyncUI
});

initFirebase();
