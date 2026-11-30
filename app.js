/* 원장님 달력 — events.json 기반 개인 달력
 * 일정 데이터는 events.json 한 곳에서만 관리합니다. (피클이 파일을 고치고 push 하면 반영)
 */
(function () {
  'use strict';

  var CAT = {
    academy: { label: '학원', cls: 'academy' },
    personal: { label: '개인', cls: 'personal' }
  };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var CACHE_KEY = 'wondang-calendar-events-v1';

  var state = {
    viewYear: 0,
    viewMonth: 0,
    selected: null,      // 'YYYY-MM-DD'
    filter: 'all',
    events: [],
    byDate: new Map()
  };

  /* ---------- date helpers ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(s) {
    var p = String(s || '').trim().split('-').map(Number);
    if (!p[0] || !p[1] || !p[2]) { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function todayKey() { return keyOf(new Date()); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function dayDiff(a, b) {
    var A = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    var B = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((A - B) / 86400000);
  }
  function isValidTime(s) { return /^\d{2}:\d{2}$/.test(s || ''); }

  /* ---------- data ---------- */
  function normalize(list) {
    var out = [];
    (list || []).forEach(function (raw, i) {
      if (!raw || !raw.start) return;
      var start = parseKey(raw.start);
      var end = raw.end ? parseKey(raw.end) : new Date(start.getTime());
      if (end < start) end = new Date(start.getTime());
      var cat = raw.category === 'academy' ? 'academy' : 'personal';
      out.push({
        id: raw.id || ('ev-' + i),
        title: String(raw.title || '(제목 없음)').trim(),
        start: start,
        end: end,
        category: cat,
        startTime: isValidTime(raw.startTime) ? raw.startTime : '',
        endTime: isValidTime(raw.endTime) ? raw.endTime : '',
        location: String(raw.location || '').trim(),
        memo: String(raw.memo || '').trim()
      });
    });
    return out;
  }

  function buildIndex(events) {
    var map = new Map();
    events.forEach(function (ev) {
      var span = dayDiff(ev.end, ev.start);
      if (span > 400) span = 400;           // 안전장치
      for (var i = 0; i <= span; i++) {
        var k = keyOf(addDays(ev.start, i));
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(ev);
      }
    });
    map.forEach(function (list) { list.sort(sortEvents); });
    return map;
  }

  function sortEvents(a, b) {
    var at = a.startTime ? 1 : 0, bt = b.startTime ? 1 : 0;
    if (at !== bt) return at - bt;
    if (a.startTime !== b.startTime) return a.startTime < b.startTime ? -1 : 1;
    if (+a.start !== +b.start) return a.start - b.start;
    return a.title.localeCompare(b.title, 'ko');
  }

  function visible(ev) { return state.filter === 'all' || ev.category === state.filter; }

  function eventsOn(dateKeyStr) {
    var list = state.byDate.get(dateKeyStr) || [];
    return list.filter(visible);
  }

  function applyData(events) {
    state.events = normalize(events);
    state.byDate = buildIndex(state.events);
  }

  function cacheSave(events) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(events)); } catch (e) {}
  }
  function cacheLoad() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return Array.isArray(obj) ? obj : (obj && obj.events) || null;
    } catch (e) { return null; }
  }

  function loadEvents(opts) {
    var manual = opts && opts.manual;
    var btn = document.getElementById('refreshBtn');
    if (btn) btn.classList.add('spin');
    var url = 'events.json?t=' + Date.now();
    return fetch(url, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var list = Array.isArray(data) ? data : (data && data.events) || [];
        applyData(list);
        cacheSave(list);
        if (manual) toast('최신 일정을 불러왔어요');
        return true;
      })
      .catch(function (err) {
        var cached = cacheLoad();
        if (cached && cached.length) {
          applyData(cached);
          if (manual) toast('오프라인 저장본을 보여드려요');
        } else {
          if (manual) toast('일정을 불러오지 못했어요');
        }
        return false;
      })
      .then(function (ok) {
        if (btn) btn.classList.remove('spin');
        return ok;
      });
  }

  /* ---------- render ---------- */
  function renderAll() {
    renderMonth();
    renderAgenda();
    renderUpcoming();
  }

  function renderMonth() {
    var grid = document.getElementById('grid');
    var y = state.viewYear, m = state.viewMonth;
    document.getElementById('monthTitle').textContent = y + '년 ' + (m + 1) + '월';

    var first = new Date(y, m, 1);
    var offset = first.getDay();
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var rows = Math.ceil((offset + daysInMonth) / 7);
    var startDate = addDays(first, -offset);
    var tKey = todayKey();

    var html = '';
    for (var i = 0; i < rows * 7; i++) {
      var d = addDays(startDate, i);
      var k = keyOf(d);
      var dow = d.getDay();
      var cls = ['cell'];
      if (d.getMonth() !== m) cls.push('dim');
      if (dow === 0) cls.push('sun');
      if (dow === 6) cls.push('sat');
      if (k === tKey) cls.push('is-today');
      if (k === state.selected) cls.push('is-selected');

      var list = eventsOn(k);
      var dots = '';
      if (list.length) {
        var shown = list.slice(0, 3).map(function (ev) {
          return '<i class="' + (ev.category === 'academy' ? 'a' : 'p') + '"></i>';
        }).join('');
        if (list.length > 3) shown += '<i class="more"></i>';
        dots = '<div class="dots">' + shown + '</div>';
      } else {
        dots = '<div class="dots"></div>';
      }

      var label = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WD[dow] + '요일'
        + (list.length ? ', 일정 ' + list.length + '개' : ', 일정 없음');
      html += '<button type="button" class="' + cls.join(' ') + '" data-date="' + k + '" role="gridcell" aria-label="' + label + '"'
        + (k === state.selected ? ' aria-selected="true"' : '') + '>'
        + '<span class="num">' + d.getDate() + '</span>' + dots + '</button>';
    }
    grid.innerHTML = html;
  }

  function timeText(ev) {
    if (!ev.startTime) return '종일';
    return ev.startTime + (ev.endTime ? '~' + ev.endTime : '');
  }

  function rangeText(ev, selKey) {
    var span = dayDiff(ev.end, ev.start);
    if (span <= 0) return timeText(ev);
    var s = (ev.start.getMonth() + 1) + '.' + ev.start.getDate();
    var e = (ev.end.getMonth() + 1) + '.' + ev.end.getDate();
    var idx = dayDiff(parseKey(selKey), ev.start) + 1;
    return s + ' ~ ' + e + ' · ' + (span + 1) + '일' + (idx > 1 ? ' (' + idx + '일째)' : '')
      + (ev.startTime ? ' ' + timeText(ev) : '');
  }

  function renderAgenda() {
    var titleEl = document.getElementById('agendaTitle');
    var countEl = document.getElementById('agendaCount');
    var ul = document.getElementById('agendaList');
    if (!state.selected) { state.selected = todayKey(); }
    var sel = parseKey(state.selected);
    var isToday = state.selected === todayKey();
    titleEl.textContent = (isToday ? '오늘 · ' : '') + (sel.getMonth() + 1) + '월 ' + sel.getDate() + '일 (' + WD[sel.getDay()] + ')';

    var list = eventsOn(state.selected);
    countEl.textContent = list.length ? list.length + '개' : '';

    if (!list.length) {
      ul.innerHTML = '<li style="display:block"><div class="empty"><strong>일정이 없어요</strong>'
        + (state.filter === 'all' ? '이 날은 비어 있어요.' : (CAT[state.filter].label + ' 일정이 없어요.'))
        + '</div></li>';
      return;
    }

    ul.innerHTML = list.map(function (ev) {
      var meta = '<span class="tag ' + ev.category + '">' + CAT[ev.category].label + '</span>'
        + '<span>' + escapeHtml(rangeText(ev, state.selected)) + '</span>';
      if (ev.location) meta += '<span>' + escapeHtml(ev.location) + '</span>';
      return '<li>'
        + '<span class="bar ' + ev.category + '"></span>'
        + '<div class="ev-main">'
        + '<div class="ev-title">' + escapeHtml(ev.title) + '</div>'
        + '<div class="ev-meta">' + meta + '</div>'
        + (ev.memo ? '<div class="ev-memo">' + escapeHtml(ev.memo) + '</div>' : '')
        + '</div></li>';
    }).join('');
  }

  function renderUpcoming() {
    var ul = document.getElementById('upcomingList');
    var today = new Date();
    var tKey = keyOf(today);

    var list = state.events.filter(function (ev) {
      return visible(ev) && dayDiff(ev.end, today) >= 0;
    }).sort(function (a, b) {
      if (+a.start !== +b.start) return a.start - b.start;
      return sortEvents(a, b);
    });

    if (!list.length) {
      ul.innerHTML = '<li style="display:block"><div class="empty"><strong>예정된 일정이 없어요</strong>'
        + '피클에게 일정을 말하면 여기에 쌓여요.</div></li>';
      return;
    }

    ul.innerHTML = list.slice(0, 8).map(function (ev) {
      var d = ev.start;
      var dd = dayDiff(ev.start, today);
      var dday = dd === 0 ? '오늘' : (dd === 1 ? '내일' : 'D-' + dd);
      var span = dayDiff(ev.end, ev.start);
      var when = span > 0 ? ((d.getMonth() + 1) + '.' + d.getDate() + '~' + (ev.end.getMonth() + 1) + '.' + ev.end.getDate())
                          : timeText(ev);
      var meta = '<span class="tag ' + ev.category + '">' + CAT[ev.category].label + '</span>'
        + '<span>' + escapeHtml(when) + '</span>';
      if (ev.location) meta += '<span>' + escapeHtml(ev.location) + '</span>';
      return '<li data-jump="' + keyOf(d) + '">'
        + '<div class="up-date"><b>' + d.getDate() + '</b><span>' + (d.getMonth() + 1) + '월</span></div>'
        + '<div class="ev-main">'
        + '<div class="ev-title">' + escapeHtml(ev.title) + '</div>'
        + '<div class="ev-meta"><span class="tag dday">' + dday + '</span>' + meta.replace(/^<span class="tag [a-z]+">[^<]*<\/span>/, '') + '</div>'
        + '</div></li>';
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- interactions ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  function selectDate(k, scroll) {
    state.selected = k;
    var d = parseKey(k);
    state.viewYear = d.getFullYear();
    state.viewMonth = d.getMonth();
    renderAll();
    if (scroll) {
      var el = document.querySelector('.agenda-card');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function shiftMonth(delta) {
    var d = new Date(state.viewYear, state.viewMonth + delta, 1);
    state.viewYear = d.getFullYear();
    state.viewMonth = d.getMonth();
    renderMonth();
  }

  function bind() {
    document.getElementById('grid').addEventListener('click', function (e) {
      var cell = e.target.closest('.cell');
      if (!cell) return;
      var k = cell.getAttribute('data-date');
      if (state.selected === k) {
        selectDate(k, false);
      } else {
        selectDate(k, false);
      }
    });

    document.getElementById('prevBtn').addEventListener('click', function () { shiftMonth(-1); });
    document.getElementById('nextBtn').addEventListener('click', function () { shiftMonth(1); });

    document.getElementById('todayBtn').addEventListener('click', function () {
      var t = todayKey();
      selectDate(t, true);
    });

    document.querySelectorAll('.chip[data-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip[data-filter]').forEach(function (c) {
          c.classList.remove('is-active');
          c.setAttribute('aria-selected', 'false');
        });
        chip.classList.add('is-active');
        chip.setAttribute('aria-selected', 'true');
        state.filter = chip.getAttribute('data-filter');
        renderAll();
      });
    });

    document.getElementById('refreshBtn').addEventListener('click', function () {
      loadEvents({ manual: true }).then(renderAll);
    });

    document.getElementById('upcomingList').addEventListener('click', function (e) {
      var li = e.target.closest('li[data-jump]');
      if (!li) return;
      selectDate(li.getAttribute('data-jump'), true);
    });

    // 좌우 스와이프로 달 이동
    var x0 = null, y0 = null;
    var grid = document.getElementById('grid');
    grid.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0];
      x0 = t.clientX; y0 = t.clientY;
    }, { passive: true });
    grid.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0];
      var dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        shiftMonth(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  /* ---------- boot ---------- */
  function init() {
    var cached = cacheLoad();
    if (cached && cached.length) applyData(cached);

    var now = new Date();
    state.viewYear = now.getFullYear();
    state.viewMonth = now.getMonth();
    state.selected = keyOf(now);

    bind();
    renderAll();

    loadEvents({ manual: false }).then(function () { renderAll(); });

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
