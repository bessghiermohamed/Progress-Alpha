/**
 * Cloud academic monitoring — faithful port of BackgroundSyncWorker.checkAcademicUpdates:
 * new exam/CC grades, accepted appeals, transcript (bilans) updates, exam schedule,
 * absences/exclusions/Quitus/housing/transport status changes. Fingerprints live in the account state.
 */
import { WEBETU_INFOS, AuthExpiredError, ServerBusyError, apiRequest, firstNonEmpty } from './mesrs.js';
import { queuePush } from './accounts.js';
import { tr } from './texts.js';

export const GRADES_GAP_MS = 2 * 60 * 60 * 1000;
export const BILANS_GAP_MS = 6 * 60 * 60 * 1000;
export const EXAM_SCHED_GAP_MS = 6 * 60 * 60 * 1000;
export const ADMIN_GAP_MS = 12 * 60 * 60 * 1000;
const enc = (v) => encodeURIComponent(String(v));

async function getJsonOrNull(url, authHeader, fetchImpl) {
  try {
    return await apiRequest('GET', url, { authHeader, fetchImpl });
  } catch (err) {
    if (err instanceof AuthExpiredError || err instanceof ServerBusyError) throw err;
    return null;
  }
}

function asArray(v) {
  return Array.isArray(v) ? v : null;
}

function asObjectOrFirst(v) {
  if (!v) return null;
  if (Array.isArray(v)) return v.length && v[0] && typeof v[0] === 'object' ? v[0] : null;
  return typeof v === 'object' ? v : null;
}

function pickLangField(lang, obj, arKey, frKey) {
  if (!obj) return '';
  return lang === 'ar'
    ? firstNonEmpty(obj, [arKey, frKey])
    : firstNonEmpty(obj, [frKey, arKey]);
}

function scanGrades(lang, arr, prefix, prev, next, hadPrev, out) {
  if (!Array.isArray(arr)) return;
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const id = firstNonEmpty(item, ['id', 'mcId', 'rattachementMcId', 'mcLibelleAr', 'mcLibelleFr']);
    const val = firstNonEmpty(item, ['noteExamen', 'note', 'moyenne']);
    if (!id || !val) continue;
    const key = `${prefix}:${id}`;
    next[key] = val;
    if (hadPrev && val !== (prev[key] || '')) {
      const label = lang === 'ar'
        ? firstNonEmpty(item, ['mcLibelleAr', 'rattachementMcMcLibelleAr', 'mcLibelleFr'])
        : firstNonEmpty(item, ['mcLibelleFr', 'rattachementMcMcLibelleFr', 'mcLibelleAr']);
      const moduleLabel = label || tr(lang, 'مقياس', 'Module', 'Module');
      out.push({
        title: prefix === 'ex'
          ? tr(lang, 'نقطة امتحان جديدة', 'Nouvelle note d’examen', 'New exam grade')
          : tr(lang, 'نقطة مراقبة مستمرة', 'Nouvelle note de CC', 'New continuous assessment grade'),
        body: `${moduleLabel}: ${val}/20`,
        route: { tab: 'study', studySub: 'grades', gradeKind: prefix === 'ex' ? 'exams' : 'cc' }
      });
    }
  }
}

function scanAppeals(lang, arr, prefix, prev, next, hadPrev, queue) {
  if (!Array.isArray(arr)) return;
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const id = firstNonEmpty(item, ['id', 'mcId', 'rattachementMcId', 'mcLibelleAr']);
    if (!id) continue;
    const accepted = item.recoursAccorde === true;
    const pending = item.recoursDemande === true || String(item.recoursEtat || '') !== '';
    const st = accepted ? 'accepted' : (pending ? 'pending' : 'none');
    const key = `${prefix}:${id}`;
    next[key] = st;
    const prevVal = prev[key] || '';
    if (hadPrev && prevVal && prevVal !== st && st === 'accepted') {
      const label = pickLangField(lang, item, 'mcLibelleAr', 'mcLibelleFr') || tr(lang, 'مقياس', 'Module', 'Module');
      const body = prefix === 'cc'
        ? tr(lang, `تمت مراجعة نقطة المراقبة: ${label}`, `Note de CC révisée : ${label}`, `Revised CC grade: ${label}`)
        : tr(lang, `تمت مراجعة نقطة ${label}`, `Note révisée : ${label}`, `Revised grade: ${label}`);
      queuePush(queue, {
        category: 'grades', tone: 'ok',
        title: tr(lang, 'تم قبول الطعن', 'Recours accepté', 'Appeal accepted'),
        body,
        route: { tab: 'study', studySub: 'grades', gradeKind: prefix === 'cc' ? 'cc' : 'exams' }
      });
    }
  }
}

/** ≤2 changes → individual pushes; more → one summary push. */
function emitGrouped(queue, lang, changes, groupTitle, groupRoute) {
  if (!changes.length) return;
  if (changes.length <= 2) {
    for (const ch of changes) {
      queuePush(queue, { category: 'grades', tone: 'ok', title: ch.title, body: ch.body, route: ch.route || groupRoute });
    }
    return;
  }
  const n = changes.length;
  queuePush(queue, {
    category: 'grades', tone: 'ok', title: groupTitle,
    body: tr(lang,
      `تم رصد ${n} تحديثات جديدة — افتح التطبيق للتفاصيل`,
      `${n} nouvelles mises à jour détectées — ouvrez l’application`,
      `${n} new updates detected — open the app for details`),
    route: groupRoute
  });
}

/**
 * @param record account (needs diaId/ofId/nivId, lang, state.fp*)
 * @returns pushes into `queue`; mutates fingerprints; throws AuthExpiredError/ServerBusyError.
 */
export async function runAcademicCheck(record, queue, { now = Date.now(), fetchImpl } = {}) {
  const lang = record.lang;
  const token = record.token;
  const st = record.state;
  const diaId = record.diaId;
  if (!diaId) return;
  const ofId = record.ofId || '';
  const nivId = record.nivId || '';
  const u = enc(record.uuid);
  const d = enc(diaId);

  const exams = asArray(await getJsonOrNull(`${WEBETU_INFOS}/planningSession/dia/${d}/noteExamens`, token, fetchImpl));
  const cc = asArray(await getJsonOrNull(`${WEBETU_INFOS}/controleContinue/dia/${d}/notesCC`, token, fetchImpl));

  let bilans = null;
  let bilanAnnuel = null;
  let checkedBilans = false;
  if (now - (st.lastBilansAt || 0) >= BILANS_GAP_MS) {
    bilans = asArray(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/dias/${d}/periode/bilans`, token, fetchImpl));
    bilanAnnuel = asObjectOrFirst(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/dia/${d}/annuel/bilan`, token, fetchImpl));
    checkedBilans = true;
  }

  let examSchedule = null;
  let checkedExamSched = false;
  if (ofId && nivId && now - (st.lastExamSchedAt || 0) >= EXAM_SCHED_GAP_MS) {
    examSchedule = asArray(await getJsonOrNull(`${WEBETU_INFOS}/Examens/${enc(ofId)}/niveau/${enc(nivId)}/examens`, token, fetchImpl));
    checkedExamSched = true;
  }

  let absences = null;
  let exclusions = null;
  let quitus = null;
  let hebergements = null;
  let transport = null;
  let checkedAdmin = false;
  if (now - (st.lastAdminAt || 0) >= ADMIN_GAP_MS) {
    absences = asArray(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/absences`, token, fetchImpl));
    exclusions = asArray(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/exclusions`, token, fetchImpl));
    quitus = asObjectOrFirst(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/quitus`, token, fetchImpl));
    hebergements = asArray(await getJsonOrNull(`${WEBETU_INFOS}/bac/${u}/demandesHebregement`, token, fetchImpl));
    transport = asObjectOrFirst(await getJsonOrNull(`${WEBETU_INFOS}/demandeTransport/${u}/${d}`, token, fetchImpl));
    checkedAdmin = true;
  }

  const hadPrev = st.baselineReady === true;
  const prevGrades = st.fpGrades || {};
  const nextGrades = { ...prevGrades };
  const prevAppeals = st.fpAppeals || {};
  const nextAppeals = { ...prevAppeals };
  const prevChanges = st.fpChanges || {};
  const nextChanges = { ...prevChanges };

  const gradeChanges = [];
  scanGrades(lang, exams, 'ex', prevGrades, nextGrades, hadPrev, gradeChanges);
  scanGrades(lang, cc, 'cc', prevGrades, nextGrades, hadPrev, gradeChanges);
  emitGrouped(queue, lang, gradeChanges,
    tr(lang, 'نقاط جديدة في PROGRES', 'Nouvelles notes sur PROGRES', 'New grades on PROGRES'),
    { tab: 'study', studySub: 'grades' });

  scanAppeals(lang, exams, 'ex', prevAppeals, nextAppeals, hadPrev, queue);
  scanAppeals(lang, cc, 'cc', prevAppeals, nextAppeals, hadPrev, queue);

  const bilanChanges = [];
  if (bilans) {
    for (const b of bilans) {
      if (!b || typeof b !== 'object') continue;
      const id = firstNonEmpty(b, ['id', 'periodeId', 'periodeLibelleAr', 'periodeLibelleFr']);
      if (!id) continue;
      const moy = firstNonEmpty(b, ['moyenne', 'moyenneSn']);
      const cred = firstNonEmpty(b, ['creditAcquis', 'credit']);
      const dec = String(b.typeDecisionLibelleAr ?? '');
      const sig = `${moy}|${cred}|${dec}`;
      const key = `bilan:${id}`;
      nextChanges[key] = sig;
      if (hadPrev && sig !== (prevChanges[key] || '')) {
        let lbl = pickLangField(lang, b, 'periodeLibelleAr', 'periodeLibelleFr');
        if (!lbl) lbl = tr(lang, 'سداسي', 'Semestre', 'Semester');
        bilanChanges.push({
          title: tr(lang, 'تحديث كشف النقاط', 'Relevé de notes mis à jour', 'Transcript updated'),
          body: `${lbl}${moy ? `${tr(lang, ' • المعدل ', ' • Moyenne ', ' • Avg ')}${moy}` : ''}`
        });
      }
    }
  }
  if (bilanAnnuel) {
    const moy = firstNonEmpty(bilanAnnuel, ['moyenne', 'moyenneGenerale']);
    if (moy) {
      const cred = firstNonEmpty(bilanAnnuel, ['creditAcquis', 'credit']);
      const dec = String(bilanAnnuel.typeDecisionLibelleAr ?? '');
      const sig = `${moy}|${cred}|${dec}`;
      nextChanges.bilanAnn = sig;
      if (hadPrev && sig !== (prevChanges.bilanAnn || '')) {
        const decDisp = pickLangField(lang, bilanAnnuel, 'typeDecisionLibelleAr', 'typeDecisionLibelleFr');
        bilanChanges.push({
          title: tr(lang, 'صدور/تحديث الكشف السنوي', 'Bilan annuel publié / mis à jour', 'Annual transcript updated'),
          body: `${tr(lang, 'المعدل ', 'Moyenne ', 'Average ')}${moy}${decDisp ? ` • ${decDisp}` : ''}`
        });
      }
    }
  }
  bilanChanges.forEach((ch) => {
    queuePush(queue, { category: 'grades', tone: 'ok', title: ch.title, body: ch.body, route: { tab: 'study', studySub: 'bilan' } });
  });
  emitGrouped(queue, lang, bilanChanges,
    tr(lang, 'تحديث في كشوف النقاط', 'Mise à jour des relevés', 'Transcripts updated'),
    { tab: 'study', studySub: 'bilan' });

  if (examSchedule && examSchedule.length) {
    const sig = JSON.stringify(examSchedule.map((ex) => {
      if (!ex || typeof ex !== 'object') return null;
      const dt = firstNonEmpty(ex, ['dateExamen', 'date']);
      const tm = firstNonEmpty(ex, ['heureDebut', 'heure']);
      return [
        firstNonEmpty(ex, ['mcLibelleAr', 'mcLibelleFr', 'libelle']),
        dt.length > 10 ? dt.slice(0, 10) : dt,
        tm.length > 5 ? tm.slice(0, 5) : tm,
        firstNonEmpty(ex, ['salle', 'refLieuDesignation'])
      ];
    }));
    nextChanges.examSched = sig;
    if (hadPrev && sig !== (prevChanges.examSched || '')) {
      const cnt = examSchedule.length;
      queuePush(queue, {
        category: 'study', tone: 'info',
        title: tr(lang, 'تحديث روزنامة الامتحانات', 'Calendrier des examens mis à jour', 'Exam schedule updated'),
        body: tr(lang, `تم نشر أو تعديل ${cnt} موعد امتحان`, `${cnt} date(s) d’examen publiée(s)`, `${cnt} exam date(s) published or updated`),
        route: { tab: 'study', studySub: 'timetable', ttMode: 'exams' }
      });
    }
  }

  if (checkedAdmin) {
    if (absences) {
      const absCount = absences.length;
      const prevAbsStr = prevChanges.absCount;
      nextChanges.absCount = String(absCount);
      if (hadPrev && prevAbsStr && absCount > Number(prevAbsStr)) {
        const lastAbs = absCount > 0 && absences[absCount - 1] ? absences[absCount - 1] : null;
        let mod = pickLangField(lang, lastAbs, 'mcLibelleAr', 'mcLibelleFr');
        if (!mod && lastAbs) mod = firstNonEmpty(lastAbs, ['matiere']);
        const body = mod
          ? tr(lang, `${mod} (الإجمالي: ${absCount})`, `${mod} (total : ${absCount})`, `${mod} (total: ${absCount})`)
          : tr(lang, `إجمالي الغيابات المسجلة: ${absCount}`, `Total des absences enregistrées : ${absCount}`, `Total recorded absences: ${absCount}`);
        queuePush(queue, {
          category: 'study', tone: 'warn',
          title: tr(lang, 'تسجيل غياب إداري جديد', 'Nouvelle absence enregistrée', 'New official absence'),
          body, route: { tab: 'study', studySub: 'status' }
        });
      }
    }
    if (exclusions) {
      const excCount = exclusions.length;
      const prevExcStr = prevChanges.excCount;
      nextChanges.excCount = String(excCount);
      if (hadPrev && prevExcStr && excCount > Number(prevExcStr)) {
        const lastExc = excCount > 0 && exclusions[excCount - 1] ? exclusions[excCount - 1] : null;
        let mod = pickLangField(lang, lastExc, 'mcLibelleAr', 'mcLibelleFr');
        if (!mod && lastExc) mod = firstNonEmpty(lastExc, ['matiere']);
        const body = mod
          ? tr(lang, `تم تسجيل إقصاء في: ${mod}`, `Exclusion enregistrée en : ${mod}`, `Exclusion recorded in: ${mod}`)
          : tr(lang, `تم تسجيل حالة إقصاء جديدة (${excCount})`, `Nouvelle exclusion enregistrée (${excCount})`, `New exclusion recorded (${excCount})`);
        queuePush(queue, {
          category: 'study', tone: 'danger',
          title: tr(lang, 'تنبيه إقصاء إداري', 'Alerte d’exclusion', 'Administrative exclusion alert'),
          body, route: { tab: 'study', studySub: 'status' }
        });
      }
    }
    if (quitus) {
      const qArr = ['sit_dep', 'sit_bf', 'sit_bc', 'sit_ru', 'sit_brs'].map((k) => (quitus[k] === undefined ? null : quitus[k]));
      const qSig = JSON.stringify(qArr);
      nextChanges.quitus = qSig;
      if (hadPrev && prevChanges.quitus && prevChanges.quitus !== qSig) {
        queuePush(queue, {
          category: 'study', tone: 'info',
          title: tr(lang, 'تحديث تبرئة الذمة (Quitus)', 'Mise à jour du Quitus', 'Clearance (Quitus) updated'),
          body: tr(lang, 'تم تغيير حالة إحدى مصالح تبرئة الذمة', 'Le statut d’un service du quitus a changé', 'One of your clearance services changed status'),
          route: { tab: 'study', studySub: 'status' }
        });
      }
    }
    if (hebergements) {
      let curH = null;
      for (let i = hebergements.length - 1; i >= 0; i--) {
        const h = hebergements[i];
        if (h && typeof h === 'object' && firstNonEmpty(h, ['idResidance'])) { curH = h; break; }
      }
      if (!curH && hebergements.length) curH = hebergements[hebergements.length - 1];
      const hebSig = [
        hebergements.length,
        curH ? firstNonEmpty(curH, ['idResidance']) : '',
        curH ? firstNonEmpty(curH, ['decisionAr', 'decision', 'accepte']) : '',
        curH ? firstNonEmpty(curH, ['situationAr', 'etatAr', 'etat', 'statut']) : '',
        curH ? firstNonEmpty(curH, ['llAffectation']) : '',
        curH ? firstNonEmpty(curH, ['pavillon', 'bloc']) : '',
        curH ? firstNonEmpty(curH, ['chambre', 'numeroChambre']) : ''
      ].join('|');
      nextChanges.hebSig = hebSig;
      if (hadPrev && prevChanges.hebSig && prevChanges.hebSig !== hebSig) {
        const dec = curH
          ? (lang === 'ar'
            ? firstNonEmpty(curH, ['decisionAr', 'situationAr', 'etatAr', 'decision'])
            : firstNonEmpty(curH, ['decision', 'situation', 'etat', 'decisionAr', 'situationAr']))
          : '';
        queuePush(queue, {
          category: 'services', tone: 'info',
          title: tr(lang, 'تحديث طلب الإيواء الجامعي', 'Mise à jour de l’hébergement', 'Housing status updated'),
          body: dec
            ? tr(lang, `الحالة الجديدة: ${dec}`, `Nouveau statut : ${dec}`, `New status: ${dec}`)
            : tr(lang, 'طرأ تحديث على وضعية الإيواء والإقامة الجامعية', 'Votre dossier d’hébergement a été mis à jour', 'Your university housing status was updated'),
          route: { tab: 'study', studySub: 'status' }
        });
      }
    }
    if (transport) {
      const transSig = [
        firstNonEmpty(transport, ['id']),
        firstNonEmpty(transport, ['decisionAr', 'decision', 'accepte']),
        firstNonEmpty(transport, ['etatAr', 'etat', 'statut']),
        firstNonEmpty(transport, ['valide']),
        firstNonEmpty(transport, ['paye'])
      ].join('|');
      nextChanges.transSig = transSig;
      if (hadPrev && prevChanges.transSig && prevChanges.transSig !== transSig) {
        const dec = lang === 'ar'
          ? firstNonEmpty(transport, ['decisionAr', 'etatAr', 'decision', 'etat'])
          : firstNonEmpty(transport, ['decision', 'etat', 'decisionAr', 'etatAr']);
        queuePush(queue, {
          category: 'services', tone: 'info',
          title: tr(lang, 'تحديث طلب النقل الجامعي', 'Mise à jour du transport', 'Campus transport updated'),
          body: dec
            ? tr(lang, `الحالة الجديدة: ${dec}`, `Nouveau statut : ${dec}`, `New status: ${dec}`)
            : tr(lang, 'طرأ تحديث على وضعية اشتراك النقل الجامعي', 'Votre abonnement au transport a été mis à jour', 'Your campus transport subscription was updated'),
          route: { tab: 'transport' }
        });
      }
    }
  }

  st.fpGrades = nextGrades;
  st.fpAppeals = nextAppeals;
  st.fpChanges = nextChanges;
  st.baselineReady = true;
  if (checkedBilans) st.lastBilansAt = now;
  if (checkedExamSched) st.lastExamSchedAt = now;
  if (checkedAdmin) st.lastAdminAt = now;
}
