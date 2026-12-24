(function (global) {
  'use strict';

  const App = global.WebetuApp;

  const T = (s, v) => (global.I18n ? global.I18n.t(s, v) : s);
  const pick = (a, b) => (global.I18n ? global.I18n.pick(a, b) : (a || b || ''));

  function renderWilayaBusBar() {
    const { $, escapeHtml, ui } = App;
    const bar = $('wilayaBusBar');
    if (!bar) return;
    const info = typeof App.getStudentWilayaInfo === 'function' ? App.getStudentWilayaInfo() : null;
    if (!info) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    const wName = pick(info.ar, info.fr);
    bar.classList.remove('hidden');
    bar.innerHTML = `<button type="button" class="wilaya-bus-btn" data-action="load-wilaya-buses" ${ui.busSearching ? 'disabled' : ''}>
      <svg class="svg-ico sm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
      <span>${escapeHtml(ui.busSearching ? T('جاري جلب خطوط ولاية {w}...', { w: wName }) : T('اقتراح خطوط ولايتي تلقائياً (ولاية {w})', { w: wName }))}</span>
    </button>`;
  }

  function renderTransport() {
    const { $, escapeHtml, ICONS, ui, state } = App;
    renderWilayaBusBar();
    document.querySelectorAll('[data-bus-filter]').forEach(b => b.classList.toggle('active', b.dataset.busFilter === ui.busFilter));
    const q = ui.busQuery.trim().toLowerCase();
    let list = App.getAllBuses();
    if (ui.busFilter === 'fav') list = list.filter(b => state.favBusIds.includes(String(b.id)));
    if (q) {
      list = list.filter(b =>
        String(b.name || '').toLowerCase().includes(q) ||
        String(b.name_ar || '').toLowerCase().includes(q) ||
        String(b.name_fr || '').toLowerCase().includes(q) ||
        String(b.code || '').toLowerCase().includes(q) ||
        (b.stops || []).some(s => String(s).toLowerCase().includes(q))
      );
    }

    const box = $('busList');
    if (ui.busSearching) {
      box.innerHTML = `<div class="card empty-state">${escapeHtml(T('جاري البحث وجلب أوقات الانطلاق الرسمية...'))}</div>`;
      return;
    }

    if (!list.length) {
      box.innerHTML = `<div class="card empty-state">${escapeHtml(ui.busFilter === 'fav' ? T('لا توجد خطوط محفوظة بعد') : T('ابحث عن خط جامعي أو اضغط على اقتراح خطوط ولايتك أعلاه'))}</div>`;
      return;
    }

    box.innerHTML = list.map(b => {
      const id = String(b.id);
      const isFav = state.favBusIds.includes(id);
      const next = App.getNextBusDeparture(b);
      const hasTimes = Array.isArray(b.times) && b.times.length > 0;
      const bName = pick(b.name_ar, b.name_fr) || b.name || '';
      return `<div class="card">
        <div class="hero-row">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
            <span class="tag tag-blue">${escapeHtml(b.code || 'BUS')}</span>
            <span class="bold" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(bName)}</span>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn ${isFav ? 'btn-accent-soft' : 'btn-soft'} btn-xs" data-action="toggle-fav-bus" data-id="${escapeHtml(id)}">${isFav ? ICONS.starFilled : ICONS.starOutline}</button>
            ${b.isCustom ? `<button type="button" class="btn btn-danger-soft btn-xs" data-action="del-bus" data-id="${escapeHtml(id)}">${ICONS.trash}</button>` : ''}
          </div>
        </div>
        ${(b.stops && b.stops.length) ? `<div class="stops-list">${b.stops.map(s => `<div class="stop-row">${escapeHtml(s)}</div>`).join('')}</div>` : ''}
        ${hasTimes
          ? `<div class="times-wrap">${b.times.map(t => `<span class="bus-time ${next && next.time === t ? 'next' : ''}">${escapeHtml(t)}</span>`).join('')}</div>
             ${next ? `<div class="bus-next-meta">${escapeHtml(next.tomorrow ? T('الرحلة القادمة غداً ({t})', { t: next.time }) : (next.diffMin <= 0 ? T('الرحلة القادمة الآن') : T('الرحلة القادمة بعد {m} دقيقة', { m: next.diffMin })))}</div>` : ''}`
          : `<div class="xs muted" style="margin-top:8px">${escapeHtml(T('أوقات الانطلاق غير متوفرة من الخادم — يمكنك إضافة خطك يدوياً بأوقاتك'))}</div>`
        }
      </div>`;
    }).join('');
  }

  function mergeApiBuses(found) {
    const { state } = App;
    const keptFavApi = (state.apiBuses || []).filter(b => state.favBusIds.includes(String(b.id)));
    const merged = new Map();
    keptFavApi.forEach(b => merged.set(String(b.id), b));
    found.forEach(b => merged.set(String(b.id), b));
    state.apiBuses = Array.from(merged.values());
    App.saveState();
  }

  async function searchAndLoadBuses() {
    const { $, ui, api, showToast } = App;
    ui.busQuery = $('busSearchInput').value.trim();
    if (ui.busQuery.length < 2) {
      renderTransport();
      return;
    }
    if (App.state.session && App.state.session.isDemo) {
      renderTransport();
      return;
    }
    ui.busSearching = true;
    renderTransport();
    try {
      const found = await api.searchBusLinesWithTimes(ui.busQuery);
      if (Array.isArray(found) && found.length) {
        mergeApiBuses(found);
      } else {
        showToast(T('لم يتم العثور على خطوط مطابقة'), '');
      }
    } catch (err) {
      showToast((err && err.message) || T('تعذّر البحث في خطوط النقل'), 'danger');
    } finally {
      ui.busSearching = false;
      renderTransport();
    }
  }

  async function loadWilayaBuses({ silent = false } = {}) {
    const { $, ui, api, showToast } = App;
    const info = typeof App.getStudentWilayaInfo === 'function' ? App.getStudentWilayaInfo() : null;
    if (!info || ui.busSearching) return;
    if (App.state.session && App.state.session.isDemo) {
      renderTransport();
      return;
    }

    const wName = pick(info.ar, info.fr);
    ui.wilayaBusAutoTried = true;
    ui.busSearching = true;
    ui.busQuery = '';
    const inp = $('busSearchInput');
    if (inp && !silent) inp.value = '';
    renderTransport();
    try {
      let found = [];
      for (const q of info.queries) {
        if (!q || q.length < 2) continue;
        const res = await api.searchBusLinesWithTimes(q);
        if (Array.isArray(res) && res.length) {
          found = res;
          break;
        }
      }
      if (found.length) {
        mergeApiBuses(found);
        if (!silent) showToast(T('تم تحميل {n} خط نقل لولاية {w}', { n: found.length, w: wName }), 'ok');
      } else if (!silent) {
        showToast(T('لم يتم العثور على خطوط مسجّلة باسم {w} — جرّب البحث باسم المحطة', { w: wName }), '');
      }
    } catch (err) {
      if (!silent) showToast((err && err.message) || T('تعذّر جلب خطوط الولاية'), 'danger');
    } finally {
      ui.busSearching = false;
      renderTransport();
    }
  }

  Object.assign(App, { renderTransport, searchAndLoadBuses, loadWilayaBuses });
})(window);
