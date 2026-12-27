import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const NotifCore = require('../www/js/notif-core.js');

test('normalizePrefs defaults missing categories to true and preserves explicit false', () => {
  assert.deepEqual(NotifCore.normalizePrefs(null), {
    grades: true,
    meals: true,
    study: true,
    services: true
  });
  assert.deepEqual(NotifCore.normalizePrefs({ meals: false, study: false }), {
    grades: true,
    meals: false,
    study: false,
    services: true
  });
});

test('inferCategory classifies Arabic/French/English titles accurately', () => {
  assert.equal(NotifCore.inferCategory('تم تأكيد حجز الوجبات'), 'meals');
  assert.equal(NotifCore.inferCategory('نقطة امتحان جديدة'), 'grades');
  assert.equal(NotifCore.inferCategory('تحديث كشف النقاط'), 'grades');
  assert.equal(NotifCore.inferCategory('تم قبول الطعن'), 'grades');
  assert.equal(NotifCore.inferCategory('تسجيل غياب إداري جديد'), 'study');
  assert.equal(NotifCore.inferCategory('تحديث روزنامة الامتحانات'), 'study');
  assert.equal(NotifCore.inferCategory('تحديث طلب النقل الجامعي'), 'services');
  assert.equal(NotifCore.inferCategory('تحديث تبرئة الذمة (Quitus)'), 'services');
  assert.equal(NotifCore.inferCategory('أي عنوان', 'meals'), 'meals');
});

test('inferTone returns semantic status tone', () => {
  assert.equal(NotifCore.inferTone('تم حجز 2 وجبة بنجاح'), 'ok');
  assert.equal(NotifCore.inferTone('تعذّر الحجز التلقائي'), 'danger');
  assert.equal(NotifCore.inferTone('تنبيه إقصاء إداري'), 'danger');
  assert.equal(NotifCore.inferTone('تم إلغاء حجز وجبة'), 'warn');
  assert.equal(NotifCore.inferTone('انتهت فترة الحجز التلقائي'), 'warn');
  assert.equal(NotifCore.inferTone('تحديث جدول الحصص'), 'info');
});

test('inferRoute maps notifications to correct target views', () => {
  assert.deepEqual(NotifCore.inferRoute('meals', 'حجز الوجبات التلقائي'), { tab: 'meals', mealMode: 'auto' });
  assert.deepEqual(NotifCore.inferRoute('meals', 'تم تأكيد حجز الوجبات'), { tab: 'meals', mealMode: 'manual' });
  assert.deepEqual(NotifCore.inferRoute('grades', 'تحديث كشف النقاط'), { tab: 'study', studySub: 'bilan' });
  assert.deepEqual(NotifCore.inferRoute('grades', 'نقطة مراقبة مستمرة'), { tab: 'study', studySub: 'grades', gradeKind: 'cc' });
  assert.deepEqual(NotifCore.inferRoute('study', 'تحديث روزنامة الامتحانات'), { tab: 'study', studySub: 'timetable', ttMode: 'exams' });
  assert.deepEqual(NotifCore.inferRoute('services', 'تحديث طلب النقل الجامعي'), { tab: 'transport' });
});

test('shouldPushInApp and shouldFireOs honor master switch and per-category preferences', () => {
  const prefs = { grades: true, meals: false, study: true, services: true };
  assert.equal(NotifCore.shouldPushInApp(prefs, 'grades', false), true);
  assert.equal(NotifCore.shouldPushInApp(prefs, 'meals', false), false);
  assert.equal(NotifCore.shouldPushInApp(prefs, 'meals', true), true);
  assert.equal(NotifCore.shouldFireOs(prefs, true, 'grades', false), true);
  assert.equal(NotifCore.shouldFireOs(prefs, false, 'grades', false), false);
  assert.equal(NotifCore.shouldFireOs(prefs, true, 'meals', false), false);
  assert.equal(NotifCore.shouldFireOs(prefs, false, 'meals', true), true);
});

test('filterNotifications, countUnread, and formatBadgeCount work cleanly', () => {
  const sample = [
    { id: '1', title: 'نقطة امتحان جديدة', category: 'grades', read: false },
    { id: '2', title: 'تم حجز الوجبة', category: 'meals', read: true },
    { id: '3', title: 'إشعار قديم', read: false }
  ];
  assert.equal(NotifCore.filterNotifications(sample, 'all').length, 3);
  assert.equal(NotifCore.filterNotifications(sample, 'grades').length, 1);
  assert.equal(NotifCore.filterNotifications(sample, 'meals').length, 1);
  assert.equal(NotifCore.countUnread(sample), 2);
  assert.equal(NotifCore.formatBadgeCount(0), '');
  assert.equal(NotifCore.formatBadgeCount(4), '4');
  assert.equal(NotifCore.formatBadgeCount(12), '9+');
});
