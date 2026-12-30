/* Disciplina — логика и состояние */
(function () {
  'use strict';

  var KEY = 'disciplina.v1';
  var app = document.getElementById('app');

  var S = load();
  var UI = {
    route: { name: 'program' },
    obStep: 1,
    filter: 'all',
    sheet: null,
    dayKey: null,
    summary: null,
    rest: null,
    detailId: null,
    exId: null,
    exBack: 'history',
    histLimit: 60,
    pickQuery: '',
    tick: null,
    volView: 'plan',
    pendingFeel: null
  };

  /* ---------------- state ---------------- */

  var PROFILE_KEYS = ['experience', 'regularity', 'daysPerWeek', 'goal', 'volumeTolerance', 'strength', 'limitations', 'sessionMinutes', 'history'];

  function defaultProfile() {
    return {
      experience: null, regularity: null, daysPerWeek: null, goal: null,
      volumeTolerance: null, strength: null, limitations: '', sessionMinutes: null, history: ''
    };
  }

  function defaultState() {
    return {
      v: 1,
      onboarded: false,
      goal: 'mass',
      daysPerWeek: 3,
      buildMode: 'auto',
      customDays: [],
      equipment: ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight'],
      selected: [],
      weights: {},
      program: null,
      active: null,
      history: [],
      settings: { rirEnabled: true, rirMode: 'minimal', feelEnabled: true, autoMode: 'recommend', debug: false },
      progress: {},
      blocks: [],
      level: null,
      profile: defaultProfile(),
      priorities: [],
      limitations: [],
      landmarks: null,
      recovery: null,
      mesocycles: [],
      soreness: null,
      pain: [],
      painLog: [],
      adaptLog: [],
      planHistory: [],
      adaptPending: [],
      createdAt: Date.now()
    };
  }

  function load() {
    var base = defaultState();
    var raw = null, parsed = null;
    try {
      raw = localStorage.getItem(KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (e) {
      /* битый JSON не затираем молча: сохраняем сырой текст отдельным ключом */
      if (typeof raw === 'string' && raw.length) {
        try { localStorage.setItem(KEY + '.corrupt.' + Date.now(), raw); } catch (e2) {}
      }
      migrateEngineState(base);
      sanitizeEquipmentState(base);
      safeRefreshQc(base);
      return base;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      migrateEngineState(base);
      sanitizeEquipmentState(base);
      safeRefreshQc(base);
      return base;
    }
    var p = parsed;
    Object.keys(base).forEach(function (k) {
      if (p[k] === undefined) p[k] = base[k];
    });
    if (!Array.isArray(p.selected)) p.selected = [];
    if (!Array.isArray(p.equipment)) p.equipment = base.equipment.slice();
    if (!Array.isArray(p.history)) p.history = [];
    if (!p.weights || typeof p.weights !== 'object') p.weights = {};
    if (p.buildMode !== 'custom') p.buildMode = 'auto';
    if (!Array.isArray(p.customDays)) p.customDays = [];
    if (!p.settings || typeof p.settings !== 'object') p.settings = {};
    p.customDays = p.customDays.map(function (d) {
      return { groups: migrateGroups(d && d.groups) };
    });
    if (p.program && Array.isArray(p.program.days)) {
      p.program.days.forEach(function (d) {
        if (d && Array.isArray(d.groups)) d.groups = migrateGroups(d.groups);
      });
    }
    migrateCatalogState(p);
    sanitizeEquipmentState(p);
    migrateEngineState(p);
    safeRefreshQc(p);
    return p;
  }

  /* Миграция адаптивного слоя (v.1.04): идемпотентна, не меняет состав дней,
     порядок упражнений, веса, историю и активную тренировку. Не вызывает save()
     внутри load(), потому что S в этот момент ещё не инициализирован. */
  function migrateEngineState(p) {
    if (p && Array.isArray(p.customDays)) {
      p.customDays = p.customDays.map(function (d) {
        return { groups: migrateGroups(d && d.groups) };
      });
    }
    if (p && p.program && Array.isArray(p.program.days)) {
      p.program.days.forEach(function (d) {
        if (d && Array.isArray(d.groups)) d.groups = migrateGroups(d.groups);
      });
    }
    DSE.migrateState(p, {
      scheme: function (ex) { return schemeForGoal(ex, (p && p.goal) || 'mass'); }
    });
    if (p.settings) {
      if (['recommend', 'auto', 'manual'].indexOf(p.settings.autoMode) === -1) p.settings.autoMode = 'recommend';
      if (typeof p.settings.debug !== 'boolean') p.settings.debug = false;
    }
    return p;
  }

  /* канонический id упражнения: объединённые дубли ведут на выжившее упражнение */
  function canonId(id) {
    return (D.ALIAS && D.ALIAS[id]) || id;
  }

  function validEquipIds() {
    return D.EQUIP && typeof D.EQUIP === 'object' ? Object.keys(D.EQUIP) : [];
  }

  /* Идемпотентная очистка оборудования, выбранных упражнений и плана:
     нет ни одного недоступного снаряда ни в selected, ни в днях, ни в deloadBackup. */
  function sanitizeEquipmentState(p) {
    if (!p || typeof p !== 'object') return p;
    var eqKeys = validEquipIds();
    var fb = eqKeys.length ? eqKeys : ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight'];
    var eq;
    if (!Array.isArray(p.equipment)) {
      eq = fb.slice();
    } else {
      eq = [];
      p.equipment.forEach(function (id) {
        if (eqKeys.indexOf(id) !== -1 && eq.indexOf(id) === -1) eq.push(id);
      });
      if (!eq.length) eq = fb.slice();
    }
    p.equipment = eq;

    function eqOk(ex) {
      return !!ex && p.equipment.indexOf(ex.eq) !== -1;
    }

    var sel = [];
    if (Array.isArray(p.selected)) {
      p.selected.forEach(function (id) {
        var cid = canonId(id);
        var ex = (D.BY_ID && D.BY_ID[cid]) || byId(cid);
        if (ex && eqOk(ex) && sel.indexOf(ex.id) === -1) sel.push(ex.id);
      });
    }
    p.selected = sel;

    function cleanItems(items) {
      var out = [];
      (Array.isArray(items) ? items : []).forEach(function (it) {
        if (!it || !it.exId) return;
        var cid = canonId(it.exId);
        var ex = (D.BY_ID && D.BY_ID[cid]) || byId(cid);
        if (!eqOk(ex)) return;
        out.push(it);
      });
      return out;
    }

    if (p.program && typeof p.program === 'object') {
      if (Array.isArray(p.program.days)) {
        var nd = [];
        p.program.days.forEach(function (d) {
          if (!d) return;
          d.items = cleanItems(d.items);
          if (d.items.length) nd.push(d);
        });
        p.program.days = nd;
      }
      if (Array.isArray(p.program.deloadBackup)) {
        var nb = [];
        p.program.deloadBackup.forEach(function (b) {
          if (!b || !Array.isArray(b.sets)) return;
          var ns = [], seenB = {};
          b.sets.forEach(function (rec) {
            if (!rec || !rec.exId) return;
            var cidB = canonId(rec.exId);
            if (seenB[cidB]) return;
            var exB = (D.BY_ID && D.BY_ID[cidB]) || byId(cidB);
            if (!eqOk(exB)) return;
            seenB[cidB] = true;
            var outB = {};
            Object.keys(rec).forEach(function (k) { outB[k] = rec[k]; });
            outB.exId = cidB;
            ns.push(outB);
          });
          if (ns.length) nb.push({ key: b.key, sets: ns });
        });
        p.program.deloadBackup = nb;
      }
      if (!p.program.days || !p.program.days.length) {
        p.program = null;
      } else {
        try { DSE.syncAnchors(p.program); } catch (e) {}
      }
    }
    return p;
  }

  /* Перевод сохранённого состояния на почищенный каталог: старые id дублей
     заменяются на канонические, повторы внутри дня/записи сливаются,
     удалённые упражнения вычищаются. */
  function migrateCatalogState(p) {
    function known(id) { return typeof id === 'string' && !!D.BY_ID[canonId(id)]; }
    function cid(id) { return canonId(id); }

    p.selected = p.selected.map(cid).filter(function (id, i, a) {
      return D.BY_ID[id] && a.indexOf(id) === i;
    });

    if (p.weights && typeof p.weights === 'object') {
      var w = {};
      Object.keys(p.weights).forEach(function (k) {
        if (!known(k) || !p.weights[k] || typeof p.weights[k] !== 'object') return;
        var c = cid(k);
        if (!w[c] || k === c) w[c] = p.weights[k];
      });
      p.weights = w;
    }

    if (p.program && typeof p.program === 'object') {
      if (Array.isArray(p.program.days)) {
        p.program.days.forEach(function (d) {
          if (!d || !Array.isArray(d.items)) return;
          var seen = {};
          var items = [];
          d.items.forEach(function (it) {
            if (!it || typeof it !== 'object' || !known(it.exId)) return;
            var id = cid(it.exId);
            if (seen[id]) return;
            seen[id] = true;
            it.exId = id;
            items.push(it);
          });
          d.items = items;
        });
        if (!p.program.days.length || p.program.days.every(function (d) {
          return !d || !Array.isArray(d.items) || !d.items.length;
        })) p.program = null;
      }
      if (p.program && Array.isArray(p.program.deloadBackup)) {
        p.program.deloadBackup.forEach(function (bd) {
          if (!bd || !Array.isArray(bd.sets)) return;
          var seen = {};
          bd.sets = bd.sets.filter(function (s) {
            if (!s || !known(s.exId)) return false;
            s.exId = cid(s.exId);
            if (seen[s.exId]) return false;
            seen[s.exId] = true;
            return true;
          });
        });
      }
    }

    if (p.active && Array.isArray(p.active.entries)) {
      var map = {}, list = [];
      p.active.entries.forEach(function (e) {
        if (!e || !known(e.exId) || !Array.isArray(e.rows)) return;
        var id = cid(e.exId);
        e.exId = id;
        if (map[id]) {
          map[id].rows = map[id].rows.concat(e.rows);
          map[id].sets = map[id].rows.length;
        } else {
          e.sets = e.rows.length;
          map[id] = e;
          list.push(e);
        }
      });
      p.active.entries = list;
      if (!list.length) p.active = null;
    }

    p.history = p.history.filter(function (h) {
      return h && typeof h === 'object' && Array.isArray(h.entries);
    });
    p.history = p.history.map(function (h) {
      var map = {}, list = [];
      h.entries.forEach(function (e) {
        if (!e || !known(e.exId) || !Array.isArray(e.sets)) return;
        var id = cid(e.exId);
        if (map[id]) {
          map[id].sets = map[id].sets.concat(e.sets);
        } else {
          var copy = {};
          Object.keys(e).forEach(function (k) { copy[k] = e[k]; });
          copy.exId = id;
          map[id] = copy;
          list.push(copy);
        }
      });
      var vol = 0;
      list.forEach(function (e) {
        e.sets.forEach(function (s) {
          if (s) vol += (Number(s.w) || 0) * (Number(s.r) || 0);
        });
      });
      h.entries = list;
      if (list.length) h.volume = vol;
      return h;
    }).filter(function (h) { return h.entries.length > 0; });
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      toast('Не удалось сохранить — хранилище переполнено');
    }
  }

  /* ---------------- utils ---------------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function num(v, def) {
    var n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : def;
  }

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function roundW(w) { return Math.round(w * 10) / 10; }

  function kg(w) {
    if (!w) return 'свой вес';
    return (w % 1 === 0 ? String(w) : w.toFixed(1).replace('.', ',')) + ' кг';
  }

  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function mins(sec) { return Math.max(1, Math.round(sec / 60)); }

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  function dateShort(ts) {
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }

  function dateLong(ts) {
    var d = new Date(ts);
    var o = { weekday: 'short', day: 'numeric', month: 'long' };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleDateString('ru-RU', o).replace(' г.', '');
  }

  function sameWeek(ts) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - ((now.getDay() + 6) % 7));
    return ts >= start.getTime();
  }

  function toast(msg) {
    var el = document.querySelector('.toast');
    if (el) el.remove();
    var d = document.createElement('div');
    d.className = 'toast';
    d.textContent = msg;
    document.body.appendChild(d);
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { d.remove(); }, 2600);
  }

  function go(name, extra) {
    UI.route = Object.assign({ name: name }, extra || {});
    UI.sheet = null;
    if (name !== 'session') UI.rest = null;
    render();
    if (name !== 'session') window.scrollTo(0, 0);
  }

  function byId(id) { return D.BY_ID[canonId(id)]; }

  function isPainFree(ex) {
    if (!ex) return false;
    var pl = Array.isArray(S.pain) ? S.pain : [];
    return pl.indexOf(canonId(ex.id)) === -1;
  }

  function pool() {
    return S.selected.map(byId).filter(function (ex) {
      return !!ex && isPainFree(ex) && isAvailable(ex);
    });
  }

  function isAvailable(ex) {
    return S.equipment.indexOf(ex.eq) !== -1;
  }

  function dayCountFor(st) {
    st = st || S;
    var n = st.daysPerWeek;
    if (!isFinite(n) && st.profile) n = st.profile.daysPerWeek;
    if (!isFinite(n)) n = 3;
    return clamp(Math.round(n), 2, 5);
  }

  function dayCount() { return dayCountFor(S); }

  function currentLevelFast(st) {
    st = st || S;
    if (st.level === 'beginner' || st.level === 'intermediate' || st.level === 'advanced') return st.level;
    /* Единый источник уровня — UserProfile.assess (учитывает опыт, регулярность, объём истории),
       чтобы целевой RIR (itemRirFloor) совпадал с уровнем лендмарков и ProgramQuality. */
    try {
      if (window.DSE && DSE.UserProfile && DSE.UserProfile.assess) {
        var lv = DSE.UserProfile.assess(st).level;
        if (lv === 'beginner' || lv === 'intermediate' || lv === 'advanced') return lv;
      }
    } catch (e) {}
    var exp = st.profile && st.profile.experience;
    if (exp === 'novice') return 'beginner';
    if (exp === 'experienced') return 'advanced';
    if (exp === 'some') return 'intermediate';
    return 'beginner';
  }

  function rirForItem(ex, sc, st) {
    var lvl = currentLevelFast(st);
    var r = (sc && isFinite(sc.rir)) ? Math.round(sc.rir) : 2;
    if (lvl === 'beginner') return Math.max(2, Math.min(3, r));
    if (lvl === 'advanced') return clamp(r - 1, 0, 3);
    return clamp(r, 0, 3);
  }

  /* ---------------- program generation ---------------- */

  /* Отдых считаем от повторений, а не от нужной длительности тренировки.
     1–4 повт. → 3–5 мин, 5–7 → 2–3, 8–12 → 1–2, больше 12 → 1 мин. */
  function restFor(lo, hi, base) {
    var mid = Math.floor((lo + hi) / 2);
    var rows = D.RULES.rest;
    for (var i = 0; i < rows.length; i++) {
      if (mid <= rows[i].hi) {
        /* 8–12 повторов: базовые движения отдыхают 2 минуты,
           изоляция — минуту с половиной */
        return mid >= 8 && mid <= 12 && base ? 120 : rows[i].sec;
      }
    }
    return rows[rows.length - 1].sec;
  }

  function isBase(ex) {
    if (!ex) return false;
    if (PAT_RANK) return PAT_RANK[ex.pat] === 0;
    return ['squat', 'hinge', 'lunge', 'hpull', 'vpull', 'hpush', 'vpush'].indexOf(ex.pat) !== -1;
  }

  /* Схема берётся из правил сайта под выбранную цель: масса, сила,
     рельеф, поддерживающая тренировка. Сушка — это рельеф на дефиците:
     те же 12–15 повторов и полный отдых, объём не режется. */
  function scheme(ex) { return schemeForGoal(ex, S.goal); }

  function schemeForGoal(ex, goal) {
    var rules = D.RULES;
    var sc = rules.schemes[goal] || rules.schemes.mass;
    var base = isBase(ex);
    var q = base ? sc.base : sc.iso;
    var s = {
      sets: q.sets, lo: q.lo, hi: q.hi,
      rest: q.rest === undefined ? restFor(q.lo, q.hi, base) : q.rest,
      rir: base ? sc.rir[0] : sc.rir[1]
    };

    var kind = null;
    if (ex.pat === 'core') kind = 'core';
    else if (ex.pat === 'calves') kind = 'calves';
    else if (ex.pat === 'delt_iso' || ex.pat === 'rear_delt') kind = 'delts';
    else if (ex.eq === 'bodyweight' && (ex.pat === 'hpush' || ex.pat === 'vpush')) kind = 'bwPush';

    if (kind && goal === 'cut') {
      var fixed = rules.cutSpecial[kind];
      return { sets: fixed.sets, lo: fixed.lo, hi: fixed.hi, rest: fixed.rest, rir: fixed.rir };
    }
    if (kind) {
      var sp = rules.special[kind];
      /* икры — тоже «база» по числу подходов: 4 подхода дешевле,
         чем шесть мелких; пресс оставляем по схеме изоляции */
      var useBase = kind === 'bwPush' || kind === 'calves';
      var part = useBase ? sc.base : sc.iso;
      return {
        sets: part.sets, lo: sp.lo, hi: sp.hi,
        rest: part.rest === undefined ? restFor(sp.lo, sp.hi) : part.rest,
        rir: useBase ? sc.rir[0] : sc.rir[1]
      };
    }
    return s;
  }

  /* порядок упражнений в дне: вся группа мышцы идёт подряд, без возвратов
     (ноги → спина → грудь → плечи → трапеции → руки → икры → пресс).
     Внутри группы — база → изоляция. */
  var PAT_RANK = {
    squat: 0, hinge: 0, lunge: 0, hpull: 0, vpull: 0, hpush: 0, vpush: 0,
    quad_iso: 1, ham_iso: 1, glute_iso: 1, chest_iso: 1, lat_iso: 1,
    delt_iso: 2, rear_delt: 2, traps: 2,
    biceps: 3, triceps: 3, calves: 4, core: 5
  };
  var GROUP_RANK = {
    quads: 0, ham: 0, glutes: 0,
    back: 1, chest: 2, shoulders: 3, traps: 4,
    biceps: 5, triceps: 6, calves: 7, abs: 8
  };

  function groupRank(ex) {
    if (!ex) return 9;
    /* упражнения на пресс/хват (например, фермерская) уходят в конец,
       даже если в справочнике отнесены к спине */
    if (ex.pat === 'core') return GROUP_RANK.abs;
    var r = GROUP_RANK[ex.g];
    return r === undefined ? 9 : r;
  }

  function orderItems(items) {
    return items.slice().sort(function (a, b) {
      var ea = byId(a.exId), eb = byId(b.exId);
      if (!ea || !eb) return 0;
      var ga = groupRank(ea), gb = groupRank(eb);
      if (ga !== gb) return ga - gb;
      var ra = PAT_RANK[ea.pat], rb = PAT_RANK[eb.pat];
      ra = ra === undefined ? 9 : ra;
      rb = rb === undefined ? 9 : rb;
      if (ra !== rb) return ra - rb;
      /* внутри одного типа движения якоря блока — раньше, но группа и база/изоляция не ломаются */
      return (b.anchor || b.pinned ? 1 : 0) - (a.anchor || a.pinned ? 1 : 0);
    });
  }

  function itemFrom(ex, slotPats) {
    var sc = scheme(ex);
    return {
      exId: ex.id,
      sets: sc.sets, lo: sc.lo, hi: sc.hi, rest: sc.rest,
      rir: rirForItem(ex, sc),
      pats: (slotPats || [ex.pat]).slice(),
      trole: DSE.troleFor(ex),
      anchor: false,
      role: isBase(ex) ? 'base' : 'iso'
    };
  }

  function recentIds(n) {
    var set = {};
    S.history.slice(0, n).forEach(function (h) {
      (h.entries || []).forEach(function (e) { set[e.exId] = true; });
    });
    return set;
  }

  /* когда упражнение делали в последний раз и сколько раз вообще.
     История хранится от новых к старым, поэтому первая встреча — самая свежая. */
  function usageMaps() {
    var last = {}, count = {};
    S.history.forEach(function (h, i) {
      var ts = h.ts || (Date.now() - i * 1000);
      (h.entries || []).forEach(function (e) {
        if (last[e.exId] === undefined) last[e.exId] = ts;
        count[e.exId] = (count[e.exId] || 0) + 1;
      });
    });
    return { last: last, count: count };
  }

  var EQ_PREF = { barbell: 0, smith: 0.3, dumbbell: 0.6, machine: 1, cable: 1.2, kettlebell: 1, bodyweight: 1.6, bands: 2.2 };

  var MIN_SESSION = 50 * 60;   /* тренировка не короче 50 минут */
  var SET_OVERHEAD = 35;       /* подход + переход */
  var MAX_EX = 9;              /* потолок упражнений в дне */

  function daySeconds(items) {
    var s = 0;
    items.forEach(function (it) { s += it.sets * (it.rest + SET_OVERHEAD); });
    return s;
  }

  /* ---------------- недельный объём ----------------
     Ориентиры: 10–20 подходов на мышцу в неделю (Хелмс, Ниппард,
     Шёнфельд), 2 смежные группы за тренировку по методике tvoytrener.com,
     RIR 1–3 на базе и 0–2 на изоляции.
     Косвенная работа от базовых движений считается за 0.4–0.5 подхода. */

  var VOL_TARGET = {
    chest: [10, 20], back: [10, 20], shoulders: [9, 18],
    biceps: [8, 16], triceps: [8, 16],
    quads: [10, 20], ham: [5, 14], glutes: [8, 16],
    /* бицепс бедра и икры получают косвенную нагрузку в базовых днях,
       поэтому их нижняя граница ниже, чем у крупных мышц */
    calves: [4, 14], abs: [5, 12], traps: [4, 10]
  };

  function directMav(m, st) {
    st = st || S;
    try {
      var lm = DSE.Landmarks.forMuscle(st, m, (st && st.program && isFinite(st.program.createdAt)) ? st.program.createdAt : 0);
      if (lm && isFinite(lm.mav) && lm.mav > 0) return lm.mav;
    } catch (e) {}
    var rm = D.METHOD.rp && D.METHOD.rp.muscles ? D.METHOD.rp.muscles[m] : null;
    return rm && rm.mav ? rm.mav[1] : ((VOL_TARGET[m] || [8, 16])[1]);
  }

  function directMev(m, st) {
    st = st || S;
    try {
      var lm = DSE.Landmarks.forMuscle(st, m, (st && st.program && isFinite(st.program.createdAt)) ? st.program.createdAt : 0);
      if (lm && isFinite(lm.mev) && lm.mev >= 0) return lm.mev;
    } catch (e) {}
    var rm = D.METHOD.rp && D.METHOD.rp.muscles ? D.METHOD.rp.muscles[m] : null;
    return rm && rm.mev ? rm.mev[0] : 0;
  }

  var PAT_AFF = {
    squat: { quads: 1, glutes: 0.4, ham: 0.25 },
    lunge: { quads: 1, glutes: 0.4, ham: 0.25 },
    hpush: { chest: 1, shoulders: 0.25, triceps: 0.5 },
    vpush: { shoulders: 1, triceps: 0.5 },
    hpull: { back: 1, biceps: 0.5 },
    vpull: { back: 1, biceps: 0.5 },
    rear_delt: { shoulders: 1, back: 0.25 },
    lat_iso: { back: 1 },
    core: { abs: 1 }
  };

  var PAT_PRIMARY = {
    squat: 'quads', lunge: 'quads', hpush: 'chest', vpush: 'shoulders',
    hpull: 'back', vpull: 'back'
  };

  function muscleAffinity(ex) {
    if (ex && window.DSE && DSE.affinity) return DSE.affinity(ex);
    var a;
    /* пресс/хват (фермерская, ролик) считается прессом, даже если
       в справочнике отнесён к спине */
    if (ex.pat === 'core') return { abs: 1 };
    if (ex.pat === 'hinge') {
      /* таз: ягодичный мост/траст — ягодицы, остальное — бицепс бедра */
      a = ex.g === 'glutes'
        ? { glutes: 1, ham: 0.4, back: 0.25 }
        : { ham: 1, glutes: 0.6, back: 0.4 };
    } else {
      a = {};
      var base = PAT_AFF[ex.pat];
      if (base) Object.keys(base).forEach(function (m) { a[m] = base[m]; });
      a[ex.g] = Math.max(a[ex.g] || 0, 1);
    }
    return a;
  }

  function primaryMuscle(ex) {
    if (ex.pat === 'core') return 'abs';
    if (ex.pat === 'hinge') return ex.g === 'glutes' ? 'glutes' : 'ham';
    return PAT_PRIMARY[ex.pat] || ex.g;
  }

  /* в дне по 2–4 упражнения на группу; пресс — одно упражнение */
  function groupCap(m, cap) {
    if (m === 'abs' || m === 'traps' || m === 'calves') return Math.min(2, cap || 2);
    return cap || 3;
  }

  function addVolume(vol, ex, sets, dirVol) {
    var a = muscleAffinity(ex);
    Object.keys(a).forEach(function (m) { vol[m] = (vol[m] || 0) + sets * a[m]; });
    if (dirVol) {
      var pm = primaryMuscle(ex);
      dirVol[pm] = (dirVol[pm] || 0) + sets;
    }
  }

  function directVolOfDays(days) {
    var vol = {};
    (days || []).forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (ex) vol[primaryMuscle(ex)] = (vol[primaryMuscle(ex)] || 0) + (Number(it.sets) || 0);
      });
    });
    return vol;
  }

  /* Проверяем не один подход, а всё упражнение целиком: иначе последнее
     упражнение дня перескакивает недельный потолок на 3–4 подхода сразу.
     Также держим прямые подходы (primary muscle) внутри MAV по уровню. */
  function overHigh(ex, vol, sets, dirVol) {
    if (!ex) return true;
    var n = (isFinite(sets) && sets > 0) ? sets : 1;
    var pm = primaryMuscle(ex);
    var dv = dirVol;
    if (!dv) dv = directVolOfDays(S.program && Array.isArray(S.program.days) ? S.program.days : []);
    return (dv[pm] || 0) + n > directMav(pm) + 0.01;
  }

  function weekVolume() {
    var vol = {};
    if (!S.program) return vol;
    S.program.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (ex) addVolume(vol, ex, it.sets);
      });
    });
    return vol;
  }

  function weekFrequency() {
    var f = {};
    if (!S.program) return f;
    S.program.days.forEach(function (d) {
      var seen = {};
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex) return;
        var a = muscleAffinity(ex);
        Object.keys(a).forEach(function (m) {
          if (a[m] >= 0.5 && !seen[m]) { seen[m] = true; f[m] = (f[m] || 0) + 1; }
        });
      });
    });
    return f;
  }

  function volTarget(m) {
    var t = VOL_TARGET[m] || [8, 16];
    /* На сушке объём не срезаем: сайт сохраняет рабочие подходы и базу,
       а дефицит калорий делает жиросжигание. Урезанный объём на дефиците
       только ускоряет потерю мышц. */
    /* за 2 тренировки 10+ подходов на все мышцы не влезает: цель ниже,
       но остаётся выше поддерживающего минимума */
    if (dayCount() === 2) {
      return [Math.floor(t[0] * 0.7), Math.round(t[1] * 0.9)];
    }
    return t.slice();
  }

  /* в день берём только упражнения, чья основная мышца есть в плане дня:
     побочная нагрузка (жим на трицепс, подтягивания на бицепс) не делает
     их упражнениями на эти группы */
  function inScope(ex, scope) {
    return !scope || scope.indexOf(primaryMuscle(ex)) !== -1;
  }

  /* ---------------- паттерны и состав дня (анти-дубли движений) ---------------- */

  var FRONT_DELT_IDS = { front_raise: 1, tt_mahi_shtangoi: 1, tt_mahi_vpered3: 1, upright_row: 1, tt_protiajka_petli: 1 };

  function isFrontDelt(ex) {
    return !!(ex && FRONT_DELT_IDS[ex.id]);
  }

  /* Грубый «кластер похожего движения» внутри мышцы: два упражнения из одного
     кластера на бицепс/трицепс в одном дне не ставим (штанга+EZ+обратный или два
     французских жима больше не попадаются вместе). */
  function simCluster(ex) {
    if (!ex) return '';
    if (ex.pat === 'biceps') {
      if (/hammer|molotok/i.test(ex.id)) return 'bi_hammer';
      if (/incline_curl|conc_curl|scott|cable_curl/i.test(ex.id)) return 'bi_iso_bench';
      return 'bi_curl';
    }
    if (ex.pat === 'triceps') {
      if (/french|oh_ext|triceps_v_trenagere/i.test(ex.id)) return 'tri_french';
      if (/kickback/i.test(ex.id)) return 'tri_kickback';
      if (/cg_bench|jim_tricepc|dip_tri|diamond|otjimani|brysiev|lavki_szadi/i.test(ex.id)) return 'tri_press';
      return 'tri_pushdown';
    }
    return ex.pat;
  }

  /* Правила состава дня. Все ограничения монотонны (лимит сверху / запрет пары),
     поэтому проверка по префиксу эквивалентна проверке всего списка. */
  function dayPatternOk(items, ex, opts) {
    if (!ex) return false;
    opts = opts || {};
    if (opts.mine && (opts.mine.indexOf(primaryMuscle(ex)) === -1 || opts.mine.indexOf(ex.g) === -1)) return false;
    var hpull = 0, vpull = 0, latIso = 0, hpush = 0, vpush = 0, chestIso = 0, deltIso = 0, rearDelt = 0, fd = 0,
        hinge = 0, squat = 0, lunge = 0, quadIso = 0, hamIso = 0, gluteIso = 0, calves = 0, traps = 0, core = 0,
        bi = 0, tri = 0, barRow = 0, i, e0;
    var simUsed = {};
    for (i = 0; i < (items || []).length; i++) {
      e0 = byId(items[i].exId);
      if (!e0) continue;
      if (e0.pat === 'hpull') hpull++;
      else if (e0.pat === 'vpull') vpull++;
      else if (e0.pat === 'lat_iso') latIso++;
      else if (e0.pat === 'hpush') hpush++;
      else if (e0.pat === 'vpush') vpush++;
      else if (e0.pat === 'chest_iso') chestIso++;
      else if (e0.pat === 'delt_iso') deltIso++;
      else if (e0.pat === 'rear_delt') rearDelt++;
      else if (e0.pat === 'hinge') hinge++;
      else if (e0.pat === 'squat') squat++;
      else if (e0.pat === 'lunge') lunge++;
      else if (e0.pat === 'quad_iso') quadIso++;
      else if (e0.pat === 'ham_iso') hamIso++;
      else if (e0.pat === 'glute_iso') gluteIso++;
      else if (e0.pat === 'calves') calves++;
      else if (e0.pat === 'traps') traps++;
      else if (e0.pat === 'core') core++;
      if (e0.id === 'bb_row' || e0.id === 'bb_row_rev') barRow++;
      if (isFrontDelt(e0)) fd++;
      if (e0.pat === 'biceps' || e0.pat === 'triceps') {
        if (e0.pat === 'biceps') bi++; else tri++;
        simUsed[simCluster(e0)] = 1;
      }
    }
    var p = ex.pat;
    if (p === 'biceps') {
      if (bi + 1 > (opts.allowBi3 ? 3 : 2)) return false;
      return !simUsed[simCluster(ex)];
    }
    if (p === 'triceps') {
      if (tri + 1 > (opts.allowTri3 ? 3 : 2)) return false;
      return !simUsed[simCluster(ex)];
    }
    if (p === 'hpull' || p === 'vpull') {
      if (hpull + vpull + 1 > (opts.armsDay ? 1 : 2)) return false;
      if ((ex.id === 'bb_row' || ex.id === 'bb_row_rev') && barRow >= 1) return false;
      return true;
    }
    if (p === 'lat_iso') return latIso + 1 <= 1;
    if (p === 'hpush') return hpush + 1 <= 2;
    if (p === 'vpush') return vpush + 1 <= (opts.allowVpush2 ? 2 : 1) && fd === 0;
    if (p === 'chest_iso') return chestIso + 1 <= (opts.chestOnly ? 3 : 2);
    if (p === 'delt_iso') {
      if (deltIso + 1 > 2 || deltIso + rearDelt + 1 > 4) return false;
      if (isFrontDelt(ex) && (fd >= 1 || vpush >= 1 || hpush >= 1)) return false;
      return true;
    }
    if (p === 'rear_delt') return rearDelt + 1 <= 2 && deltIso + rearDelt + 1 <= 4;
    if (p === 'hinge') return hinge + 1 <= 1;
    if (p === 'squat') return squat + 1 <= 2 && squat + lunge + 1 <= 2;
    if (p === 'lunge') return lunge + 1 <= 1 && squat + lunge + 1 <= 2;
    if (p === 'quad_iso') return quadIso + 1 <= 1;
    if (p === 'ham_iso') return hamIso + 1 <= 1;
    if (p === 'glute_iso') return gluteIso + 1 <= 2;
    if (p === 'calves') return calves + 1 <= 1;
    if (p === 'traps') return !opts.armsDay && traps + 1 <= (opts.allowTraps2 ? 2 : 1);
    if (p === 'core') return core + 1 <= (opts.absOnly ? 2 : 1);
    return true;
  }

  function dayItemsPatternOk(items, opts) {
    var acc = [];
    for (var i = 0; i < (items || []).length; i++) {
      var ex = byId(items[i].exId);
      if (!ex) return false;
      if (hasChestShoulderConflict(acc, ex)) return false;
      if (!dayPatternOk(acc, ex, opts || {})) return false;
      acc.push({ exId: ex.id });
    }
    return true;
  }

  function canPlaceInDay(items, ex, opts, scope) {
    if (!ex) return false;
    if (scope && !inScope(ex, scope)) return false;
    if (hasChestShoulderConflict(items, ex)) return false;
    return dayPatternOk(items, ex, opts || {});
  }

  function dayOptsFromSpec(spec) {
    spec = spec || {};
    var nm = spec.name || '';
    var o = {};
    if (nm === 'Бицепс и трицепс') { o.armsDay = true; o.allowBi3 = true; o.allowTri3 = true; }
    else if (nm === 'Руки и пресс') { o.allowBi3 = true; o.allowTri3 = true; }
    else if (nm === 'Спина и бицепс') { o.allowBi3 = true; }
    else if (nm === 'Грудь и трицепс') { o.allowTri3 = true; }
    else if (nm === 'Плечи и трапеции') { o.allowVpush2 = true; o.allowTraps2 = true; }
    if (spec.rp5) o.rp5 = true;
    return o;
  }

  function customDayOpts(groups) {
    var mg = migrateGroups(groups || []);
    var order = CUSTOM_ORDER.filter(function (g) { return mg.indexOf(g) !== -1; });
    var mine = musclesOf(order);
    var main = order.filter(function (g) { return g !== 'abs'; });
    var o = { mine: mine, custom: true };
    if (main.length === 0) o.absOnly = true;
    if (main.length === 1) {
      if (main[0] === 'biceps') o.allowBi3 = true;
      if (main[0] === 'triceps') o.allowTri3 = true;
      if (main[0] === 'chest') o.chestOnly = true;
    }
    return o;
  }

  function customMainGroups(groups) {
    var mg = migrateGroups(groups || []);
    return CUSTOM_ORDER.filter(function (g) { return g !== 'abs' && mg.indexOf(g) !== -1; });
  }

  function customTargetN(groups) {
    var main = customMainGroups(groups);
    if (main.length === 0) return 2;
    if (main.length === 1) {
      if (main[0] === 'legs') return 6;
      if (main[0] === 'back') return 6;
      if (main[0] === 'biceps' || main[0] === 'triceps') return 3;
      return 5;
    }
    if (main.length === 2) return 7;
    return 7;
  }

  function dayOptsFor(d) {
    if (!d) return {};
    if (d.groups && d.groups.length) return customDayOpts(d.groups);
    return dayOptsFromSpec({ name: d.name, scope: scopeForDay(d), rp5: !!d.rp5 });
  }

  function dayAllowsMuscle(d, m) {
    var o = dayOptsFor(d);
    if (o.mine && o.mine.indexOf(m) === -1) return false;
    if (o.armsDay && m === 'traps') return false;
    return true;
  }

  function pickScore(e, items, ctx, dayPrimary, cap) {
    var s = needScore(e, ctx, dayPrimary, cap);
    var hpushN = 0, gluteN = 0;
    (items || []).forEach(function (it) {
      var e0 = byId(it.exId);
      if (!e0) return;
      if (e0.pat === 'hpush') hpushN++;
      if (e0.pat === 'glute_iso') gluteN++;
    });
    if (e.pat === 'triceps' && hpushN >= 1 && simCluster(e) === 'tri_press') s -= 45;
    if (isFrontDelt(e)) s -= 90;
    if (e.pat === 'glute_iso' && gluteN >= 1) s -= 40;
    if (e.id === 'tt_nakloni_v_bok_ganteli') s -= 40;
    return s;
  }

  /* Верхняя граница подходов в упражнении — из схемы цели:
     база и изоляция имеют разные потолки (сайт: 3–5 и 2–4 подхода). */
  function itemCapFor(st, it) {
    var ex = byId(it.exId);
    if (!ex) return 4;
    var sc = D.RULES.schemes[(st && st.goal) || S.goal] || D.RULES.schemes.mass;
    return (isBase(ex) ? sc.base : sc.iso).cap;
  }

  function itemCap(it) {
    return itemCapFor(S, it);
  }

  function sessionMaxSec(st) {
    st = st || S;
    var lc = (D.METHOD.rp.levels && D.METHOD.rp.levels.intermediate) || { sessionMax: 90 };
    try {
      var a = DSE.UserProfile.assess(st, (st && st.program && isFinite(st.program.createdAt)) ? st.program.createdAt : Date.now());
      if (a && a.level && D.METHOD.rp.levels[a.level]) lc = D.METHOD.rp.levels[a.level];
    } catch (e) {}
    return Math.min(lc.sessionMax || 90, 90) * 60;
  }

  function effItemCap(it) {
    /* Потолок подходов в одном упражнении: база до 5 (по схеме цели), изоляция до 4
       (в силовой схеме — до 3). Используется при доборе длительности/MEV. */
    var ex = it && byId(it.exId);
    return ex && (isBase(ex) || ex.pat === 'calves' || ex.pat === 'biceps' || ex.pat === 'triceps') ? 5 : 4;
  }

  function dayDirectMap(items) {
    var out = {};
    D.GORDER.forEach(function (m) { out[m] = 0; });
    (items || []).forEach(function (it) {
      var ex = byId(it.exId);
      if (ex) out[primaryMuscle(ex)] = (out[primaryMuscle(ex)] || 0) + (Number(it.sets) || 0);
    });
    return out;
  }

  /* Начальные подходы нового упражнения — мягкие (2, для пресса 1–2): недельный
     MAV не съедается первым же днём, а подходы до MEV/времени добирает балансировщик. */
  function initSetsFor(ex, qSets, ctx, dayPrimary) {
    if (!ex) return 0;
    var pm = primaryMuscle(ex);
    var cur = (ctx && ctx.dirVol && isFinite(ctx.dirVol[pm])) ? ctx.dirVol[pm] : 0;
    var room = Math.floor(directMav(pm) - cur + 1e-6);
    if (room <= 0) return 0;
    var base = (isFinite(qSets) && qSets > 0) ? qSets : 3;
    /* База стартует с 3 подходов (не выше qSets), изоляция — с 2: объём добирается
       по мере нужды в MEV/длительности, а не «4 подхода ради минут» с первого шага. */
    var init = isBase(ex) ? Math.min(base, 3) : Math.min(base, 2);
    if (pm === 'abs') {
      var nD = (ctx && ctx.totalDays) || dayCount();
      init = nD >= 4 ? 1 : 2;
      if (dayPrimary && (dayPrimary.abs || 0) > 0) init = 1;
    }
    return Math.max(1, Math.min(init, room));
  }

  /* Один лучший подход в массиве items: не выше MAV (baseDir + день), не выше maxSec.
     baseDir — прямые подходы мышц ВНЕ items. */
  function addOneSetToDay(items, baseDir, maxSec, muscleOnly, ceilingFn) {
    if (!items || !items.length) return false;
    baseDir = baseDir || {};
    var dayDir = dayDirectMap(items);
    var curSec = daySeconds(items);
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], ex = byId(it.exId);
      if (!ex) continue;
      var pm = primaryMuscle(ex);
      if (muscleOnly && (Array.isArray(muscleOnly) ? muscleOnly.indexOf(pm) === -1 : pm !== muscleOnly)) continue;
      if (it.sets >= effItemCap(it)) continue;
      if (ceilingFn && it.sets >= ceilingFn(it, pm)) continue;
      if ((baseDir[pm] || 0) + (dayDir[pm] || 0) + 1 > directMav(pm) + 0.01) continue;
      if (curSec + it.rest + SET_OVERHEAD > maxSec + 0.01) continue;
      /* Сначала добираем базу (длиннее отдых и полезнее движение), изоляцию — после
         2 подходов только при необходимости длительности; пресс/икры — в последнюю очередь. */
      var sc = (isBase(ex) ? 30 : 0) + (it.sets < 2 ? 40 : 0)
        - (isBase(ex) ? 0 : Math.max(0, it.sets - 2) * 45) - it.sets * 10
        + Math.max(0, directMav(pm) - (baseDir[pm] || 0) - dayDir[pm]) * 2
        - (pm === 'abs' || pm === 'calves' ? 45 : 0) - (pm === 'traps' ? 10 : 0)
        - (pm === 'shoulders' && !isBase(ex) ? Math.max(0, it.sets - 1) * 40 : 0);
      if (sc > bestScore) { bestScore = sc; best = it; }
    }
    if (!best) return false;
    best.sets++;
    return true;
  }

  function growDaySets(items, minSec, maxSec, baseDir) {
    var guard = 0, added = 0;
    while (daySeconds(items) < minSec && guard++ < 300) {
      if (!addOneSetToDay(items, baseDir, maxSec, null, function (it) { return effItemCap(it); })) break;
      added++;
    }
    return added;
  }

  /* Длительность набирается количеством подходов в рамках MAV и maxSec.
     Отдых не удлиняется. ctx уже содержит объём items. */
  function fitDay(items, ctx, minSec, maxSec) {
    var target = isFinite(minSec) ? minSec : MIN_SESSION;
    var limitSec = isFinite(maxSec) ? maxSec : sessionMaxSec();
    var dayDir = dayDirectMap(items), baseDir = {};
    D.GORDER.forEach(function (m) { baseDir[m] = Math.max(0, ((ctx && ctx.dirVol && ctx.dirVol[m]) || 0) - (dayDir[m] || 0)); });
    var prevSets = items.map(function (it) { return it.sets; });
    growDaySets(items, target, limitSec, baseDir);
    items.forEach(function (it, idx) {
      var ds = it.sets - prevSets[idx];
      if (ds && ctx) {
        var ex = byId(it.exId);
        if (ex) addVolume(ctx.vol, ex, ds, ctx.dirVol);
      }
    });
    return items;
  }

  function topUpForDuration(items, dayIds, dayPrimary, ctx, scope, cap, maxLimit, minSec, maxSec) {
    maxLimit = maxLimit || MAX_EX;
    var target = isFinite(minSec) ? minSec : MIN_SESSION;
    var limitSec = isFinite(maxSec) ? maxSec : sessionMaxSec();
    fitDay(items, ctx, target, limitSec);
    var guard = 0;
    while (daySeconds(items) < target && items.length < maxLimit && guard++ < 10) {
      var beforeN = items.length, beforeSec = daySeconds(items);
      var passes = [
        { freshOnly: true, relaxCap: false, skipExtraAbs: true },
        { freshOnly: true, relaxCap: false, skipExtraAbs: false },
        { freshOnly: true, relaxCap: true, skipExtraAbs: true },
        { freshOnly: false, relaxCap: false, skipExtraAbs: true },
        { freshOnly: false, relaxCap: true, skipExtraAbs: false }
      ];
      for (var p = 0; p < passes.length; p++) {
        var ps = passes[p];
        var cands = ctx.pool.filter(function (e) {
          var pm = primaryMuscle(e);
          if (dayIds[e.id]) return false;
          if (ps.freshOnly && ctx.exUse[e.id]) return false;
          if (!inScope(e, scope)) return false;
          if (ps.skipExtraAbs && pm === 'abs' && (dayPrimary.abs || 0) > 0) return false;
          if (!ps.relaxCap && (dayPrimary[pm] || 0) >= groupCap(pm, cap)) return false;
          if (initSetsFor(e, scheme(e).sets, ctx, dayPrimary) <= 0) return false;
          if (hasChestShoulderConflict(items, e)) return false;
          if (!dayPatternOk(items, e, ctx.dayOpts || {})) return false;
          return true;
        });
        if (pickAndTake(cands, items, dayIds, dayPrimary, ctx, cap, null)) break;
      }
      fitDay(items, ctx, target, limitSec);
      if (items.length === beforeN && daySeconds(items) === beforeSec) break;
    }
    return items;
  }

  function volumeOfDays(days) {
    var vol = {};
    (days || []).forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (ex) addVolume(vol, ex, it.sets);
      });
    });
    return vol;
  }

  function rebuildWeekMaps(days, ctx) {
    ctx.vol = {}; ctx.dirVol = {}; ctx.exUse = {};
    days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex) return;
        ctx.exUse[ex.id] = (ctx.exUse[ex.id] || 0) + 1;
        addVolume(ctx.vol, ex, it.sets, ctx.dirVol);
      });
    });
  }

  /* Срезает прямые подходы выше MAV (никогда не превышаем MAV ради длительности). */
  function trimMavDays(days) {
    var dirVol = directVolOfDays(days);
    D.GORDER.forEach(function (m) {
      var mav = directMav(m);
      var guard = 0;
      while ((dirVol[m] || 0) > mav + 0.01 && guard++ < 200) {
        var best = null, bestScore = -Infinity;
        days.forEach(function (d) {
          (d.items || []).forEach(function (it) {
            var ex = byId(it.exId);
            if (!ex || primaryMuscle(ex) !== m || it.sets <= 1) return;
            var sc = it.sets * 10 + (it.anchor || it.pinned ? -15 : 0);
            if (sc > bestScore) { bestScore = sc; best = it; }
          });
        });
        if (!best) break;
        best.sets--;
        dirVol[m]--;
      }
      guard = 0;
      while ((dirVol[m] || 0) > mav + 0.01 && guard++ < 30) {
        var remDay = null, remIdx = -1;
        for (var di = 0; di < days.length; di++) {
          for (var ii = 0; ii < days[di].items.length; ii++) {
            var ex2 = byId(days[di].items[ii].exId);
            if (ex2 && primaryMuscle(ex2) === m && !days[di].items[ii].anchor && !days[di].items[ii].pinned) {
              remDay = days[di]; remIdx = ii; break;
            }
          }
          if (remDay) break;
        }
        if (!remDay) break;
        remDay.items.splice(remIdx, 1);
        dirVol[m] = directVolOfDays(days)[m] || 0;
      }
    });
  }

  /* Симметричный ограничитель длительности сверху (maxSec = min(sessionMax, 90) мин).
     Сначала срезает сверх MEV и выше itemCap, потом (если всё ещё длиннее maxSec) любые подходы >1.
     Не меняет состав упражнений, RIR и время отдыха. */
  function trimDayToMaxDuration(days, maxSec) {
    if (!days || !days.length) return;
    maxSec = isFinite(maxSec) ? maxSec : sessionMaxSec();
    var dirVol = directVolOfDays(days);
    days.forEach(function (d) {
      for (var phase = 0; phase < 2; phase++) {
        var guard = 0;
        while (daySeconds(d.items) > maxSec + 0.01 && guard++ < 240) {
          var best = null, bestScore = -Infinity;
          d.items.forEach(function (it) {
            if (it.sets <= 1) return;
            var ex = byId(it.exId);
            if (!ex) return;
            var pm = primaryMuscle(ex);
            if (phase === 0 && (dirVol[pm] || 0) - 1 < directMev(pm) - 0.01) return;
            var gain = (it.sets > effItemCap(it) ? 80 : 0) + (it.rest + SET_OVERHEAD) + (dirVol[pm] - directMev(pm)) * 3 - it.sets * 2;
            if (gain > bestScore) { bestScore = gain; best = { it: it, pm: pm }; }
          });
          if (!best) break;
          best.it.sets--;
          dirVol[best.pm] = Math.max(0, (dirVol[best.pm] || 0) - 1);
        }
      }
    });
  }

  function scopeForDay(d) {
    if (d.groups && d.groups.length) return musclesOf(d.groups);
    var n = dayCount();
    if (S.program && S.program.mode === 'auto' && S.program.days && S.program.days.length) n = S.program.days.length;
    var lists = [];
    if (d.rp5 || n === 5) lists.push(rpSplits5());
    lists.push(D.SPLITS[n] || D.SPLITS[3]);
    lists.push(D.SPLITS[dayCount()] || D.SPLITS[3]);
    var i, j;
    for (i = 0; i < lists.length; i++) {
      var arr = lists[i] || [];
      for (j = 0; j < arr.length; j++) if (arr[j].key === d.key && arr[j].name === d.name && arr[j].scope) return arr[j].scope.slice();
    }
    for (i = 0; i < lists.length; i++) {
      var arr2 = lists[i] || [];
      for (j = 0; j < arr2.length; j++) if (arr2[j].key === d.key && arr2[j].scope) return arr2[j].scope.slice();
    }
    return null;
  }

  function dayItemMaxFor(d) {
    if (d.rp5) return 8;
    if (d.groups && d.groups.length) return 8;
    if (!d.groups && dayCount() === 5) return 8;
    return MAX_EX;
  }

  /* Добор недельного MEV только подходами в существующих упражнениях (потолок effItemCap = 4,
     недельный MAV и дневной maxSec соблюдаются). */
  function tryAddMuscleSetInDay(d, m, maxSec, dirVol) {
    var dm = dayDirectMap(d.items), base = {};
    D.GORDER.forEach(function (mm) { base[mm] = (dirVol[mm] || 0) - dm[mm]; });
    var capFn = function (it) { return effItemCap(it); };
    var probe = d.items.map(function (it) { return { exId: it.exId, sets: it.sets, rest: it.rest }; });
    if (addOneSetToDay(probe, base, maxSec, m, capFn)) {
      return addOneSetToDay(d.items, base, maxSec, m, capFn);
    }
    /* день упёрся в maxSec: освобождаем место за счёт 1 подхода мышцы, которая
       остаётся не ниже своего недельного MEV */
    var freeCands = [];
    d.items.forEach(function (it, idx) {
      var ex = byId(it.exId);
      if (!ex || it.sets <= 1) return;
      var mm = primaryMuscle(ex);
      if (mm === m) return;
      if ((dirVol[mm] || 0) - 1 < directMev(mm) - 0.01) return;
      freeCands.push({ idx: idx, exId: it.exId, cost: (mm === 'abs' ? 0 : (mm === 'calves' ? 5 : 20)) - it.sets });
    });
    freeCands.sort(function (a, b) { return a.cost - b.cost; });
    for (var i = 0; i < freeCands.length; i++) {
      var fc = freeCands[i];
      var probe2 = d.items.map(function (it) { return { exId: it.exId, sets: it.sets, rest: it.rest }; });
      probe2[fc.idx].sets--;
      if (addOneSetToDay(probe2, base, maxSec, m, capFn)) {
        /* повторяем ровно на реальных элементах */
        var targetBefore = {};
        d.items.forEach(function (it) { targetBefore[it.exId] = it.sets; });
        d.items[fc.idx].sets--;
        var okReal = addOneSetToDay(d.items, base, maxSec, m, capFn);
        if (!okReal) { d.items[fc.idx].sets++; return false; }
        return true;
      }
    }
    return false;
  }

  function topUpExistingMev(days, maxSec, mevOnlyMuscle) {
    D.GORDER.forEach(function (m) {
      if (mevOnlyMuscle && mevOnlyMuscle !== m) return;
      var mev = directMev(m);
      if (mev <= 0) return;
      var guard = 0;
      while (guard++ < 60) {
        var dirVol = directVolOfDays(days);
        if ((dirVol[m] || 0) >= mev - 0.01) break;
        var bestDay = null, bestScore = -Infinity;
        days.forEach(function (d) {
          var scM = scopeForDay(d);
          if (scM && scM.indexOf(m) === -1) return;
          if (!dayAllowsMuscle(d, m)) return;
          var dm = dayDirectMap(d.items);
          if (!dm[m]) return;
          var sec = daySeconds(d.items);
          if (sec >= maxSec - 0.01) return;
          var base = {};
          D.GORDER.forEach(function (mm) { base[mm] = (dirVol[mm] || 0) - dm[mm]; });
          var canAdd = d.items.some(function (it) { var e = byId(it.exId); return e && primaryMuscle(e) === m && it.sets < effItemCap(it); });
          if (!canAdd) return;
          var probe = d.items.map(function (it) { return { exId: it.exId, sets: it.sets, rest: it.rest }; });
          var directFit = addOneSetToDay(probe, base, maxSec, m, function (it) { return effItemCap(it); });
          if (!directFit && sec > maxSec - 700) {
            /* проверим, поможет ли срез 1 подхода свободной мышцы */
            for (var ii = 0; ii < d.items.length && !directFit; ii++) {
              var e0 = byId(d.items[ii].exId);
              if (!e0 || d.items[ii].sets <= 1 || primaryMuscle(e0) === m) continue;
              if ((dirVol[primaryMuscle(e0)] || 0) - 1 < directMev(primaryMuscle(e0)) - 0.01) continue;
              var p2 = d.items.map(function (it) { return { exId: it.exId, sets: it.sets, rest: it.rest }; });
              p2[ii].sets--;
              if (addOneSetToDay(p2, base, maxSec, m, function (it) { return effItemCap(it); })) directFit = true;
            }
          }
          if (directFit) {
            var sc = (dm[m] < 4 ? 10 : 0) - sec * 0.01;
            if (sc > bestScore) { bestScore = sc; bestDay = d; }
          }
        });
        if (!bestDay) break;
        if (!tryAddMuscleSetInDay(bestDay, m, maxSec, dirVol)) break;
      }
    });
  }

  function mevTotalDeficit(days) {
    var dirVol = directVolOfDays(days), sum = 0;
    D.GORDER.forEach(function (m) {
      var mev = directMev(m);
      if (mev > 0 && (dirVol[m] || 0) < mev) sum += (mev - dirVol[m]);
    });
    return sum;
  }

  function mevOthersSafe(days, protectedM) {
    var dirVol = directVolOfDays(days);
    for (var i = 0; i < D.GORDER.length; i++) {
      var mm = D.GORDER[i];
      if (mm === protectedM) continue;
      var mev = directMev(mm);
      if (mev > 0 && (dirVol[mm] || 0) < mev - 0.01) return false;
      if ((dirVol[mm] || 0) > directMav(mm) + 0.01) return false;
    }
    return (dirVol[protectedM] || 0) <= directMav(protectedM) + 0.01;
  }

  /* RP-баланс прямого объёма: direct не ниже MEV (где MEV > 0) и не выше MAV. */
  function balanceVolume(days, ctx) {
    if (!days || !days.length) return;
    ctx = ctx || newContext();
    var maxSec = sessionMaxSec();
    trimMavDays(days);
    rebuildWeekMaps(days, ctx);

    /* 1) подходы в существующих упражнениях */
    topUpExistingMev(days, maxSec, null);

    /* 2) новое упражнение в свободный слот дня (до dayItemMaxFor, в рамках паттернов дня) */
    D.GORDER.forEach(function (m) {
      var mev = directMev(m);
      if (mev <= 0) return;
      var guard = 0;
      while (guard++ < 8) {
        var dirVol = directVolOfDays(days);
        if ((dirVol[m] || 0) >= mev - 0.01) break;
        var bestPick = null, bestPickScore = -Infinity;
        days.forEach(function (d) {
          if (d.items.length >= dayItemMaxFor(d)) return;
          if (!dayAllowsMuscle(d, m)) return;
          var inScopeM = scopeForDay(d);
          if (inScopeM && inScopeM.indexOf(m) === -1) return;
          var ids = {};
          d.items.forEach(function (it) { ids[it.exId] = true; });
          var optsD = dayOptsFor(d);
          ctx.pool.forEach(function (e) {
            if (primaryMuscle(e) !== m || ids[e.id] || ctx.exUse[e.id]) return;
            if (!canPlaceInDay(d.items, e, optsD, inScopeM)) return;
            var q = scheme(e);
            var room = Math.floor(directMav(m) - (dirVol[m] || 0) + 1e-6);
            var want = Math.max(1, Math.min(q.sets || 2, isBase(e) ? 3 : 2, mev - (dirVol[m] || 0), room));
            var sps = q.rest + SET_OVERHEAD;
            var setsOk = want;
            if (daySeconds(d.items) + setsOk * sps > maxSec + 0.01) setsOk = Math.floor((maxSec - daySeconds(d.items)) / sps);
            if (setsOk < 1 || (dirVol[m] || 0) + setsOk > directMav(m) + 0.01) return;
            var sc = -daySeconds(d.items) * 0.01 + setsOk * 10 + (isBase(e) ? 6 : 0) - (e.pat === 'glute_iso' && d.items.some(function (x) { var xx = byId(x.exId); return xx && xx.pat === 'glute_iso'; }) ? 8 : 0);
            if (sc > bestPickScore) { bestPickScore = sc; bestPick = { d: d, e: e, sets: setsOk }; }
          });
        });
        if (!bestPick) break;
        var nit = itemFrom(bestPick.e, [bestPick.e.pat]);
        nit.sets = Math.max(1, Math.min(effItemCap(nit), bestPick.sets));
        nit.rir = clamp(Math.round(nit.rir || 0), 0, 3);
        bestPick.d.items.push(nit);
        ctx.exUse[nit.exId] = (ctx.exUse[nit.exId] || 0) + 1;
        topUpExistingMev(days, maxSec, m);
      }
    });

    /* 3) если дни уже полны по числу упражнений — обмен не-якорного/не-pinned пункта
          на упражнение нужной мышцы с проверкой паттернов дня и MEV/MAV всех мышц. */
    for (var iter = 0; iter < 30; iter++) {
      var curDir = directVolOfDays(days), curDef = mevTotalDeficit(days);
      if (curDef <= 0.01) break;
      var targetM = null, bestMDef = -1;
      D.GORDER.forEach(function (m) {
        var mev = directMev(m), def = mev > 0 ? mev - (curDir[m] || 0) : 0;
        if (def > bestMDef + 1e-6) { bestMDef = def; targetM = m; }
      });
      if (!targetM) break;
      var m = targetM, accepted = null;

      for (var di = 0; di < days.length && !accepted; di++) {
        var d = days[di], scM = scopeForDay(d), optsD = dayOptsFor(d);
        if (scM && scM.indexOf(m) === -1) continue;
        if (!dayAllowsMuscle(d, m)) continue;
        var ids = {};
        d.items.forEach(function (it) { ids[it.exId] = true; });
        var idxOrder = [];
        for (var ii0 = 0; ii0 < d.items.length; ii0++) idxOrder.push(ii0);
        idxOrder.sort(function (ia, ib) {
          function cost(ix) {
            var itx = d.items[ix], exx = byId(itx.exId);
            if (!exx || itx.anchor || itx.pinned) return 1e9;
            var pmm = primaryMuscle(exx);
            return (isBase(exx) ? 40 : 0) + Math.max(0, (curDir[pmm] || 0) - directMev(pmm)) * -2 + itx.sets * 3 + (pmm === 'abs' ? -5 : 0);
          }
          return cost(ia) - cost(ib);
        });
        for (var iiPos = 0; iiPos < idxOrder.length && !accepted; iiPos++) {
          var ii = idxOrder[iiPos];
          var old = d.items[ii];
          if (old.anchor || old.pinned) continue;
          var oldEx = byId(old.exId);
          if (!oldEx || primaryMuscle(oldEx) === m) continue;
          var restItems = d.items.filter(function (x) { return x !== old; });
          var cands = ctx.pool.filter(function (e) {
            return primaryMuscle(e) === m && !ids[e.id] && !ctx.exUse[e.id] && canPlaceInDay(restItems, e, optsD, scM);
          });
          if (!cands.length) continue;
          var poolC = cands.slice().sort(function (a, b) { return pickScore(b, restItems, ctx, {}, 3) - pickScore(a, restItems, ctx, {}, 3); });
          for (var pi = 0; pi < poolC.length && !accepted; pi++) {
            var trial = days.map(function (dd) {
              return {
                key: dd.key, name: dd.name, groups: dd.groups, rp5: dd.rp5,
                items: dd.items.map(function (x) { return { exId: x.exId, sets: x.sets, rir: x.rir, lo: x.lo, hi: x.hi, rest: x.rest, pats: x.pats ? x.pats.slice() : [byId(x.exId).pat], anchor: x.anchor, pinned: x.pinned, role: x.role, trole: x.trole }; })
              };
            });
            var ePick = poolC[pi];
            var nit = itemFrom(ePick, [ePick.pat]);
            var roomMavM = Math.max(1, Math.floor(directMav(m) - (curDir[m] || 0) + 1e-6));
            var deficitM = Math.max(1, Math.round(directMev(m) - (curDir[m] || 0)));
            nit.sets = Math.max(1, Math.min(effItemCap(nit), isBase(ePick) ? 3 : 2, deficitM, roomMavM));
            nit.rir = clamp(Math.round(nit.rir || 0), 0, 3);
            nit.anchor = false; nit.pinned = false;
            trial[di].items[ii] = nit;
            if (!dayItemsPatternOk(trial[di].items, optsD)) continue;
            var scopeOk = trial[di].items.every(function (x) {
              var xe = byId(x.exId);
              return xe && (!scM || scM.indexOf(primaryMuscle(xe)) !== -1) && dayAllowsMuscle(d, primaryMuscle(xe));
            });
            if (!scopeOk) continue;
            trimDayToMaxDuration([trial[di]], maxSec);
            topUpExistingMev(trial, maxSec, m);
            topUpExistingMev(trial, maxSec, null);
            var newDef = mevTotalDeficit(trial);
            if (newDef < curDef - 0.01 && mevOthersSafe(trial, m) && (directVolOfDays(trial)[m] || 0) <= directMav(m) + 0.01 &&
                dayItemsPatternOk(trial[di].items, optsD)) {
              accepted = trial.map(function (td) { return td.items; });
            }
          }
        }
      }
      if (!accepted) break;
      days.forEach(function (dd, idx) { dd.items = accepted[idx]; });
      trimMavDays(days);
      rebuildWeekMaps(days, ctx);
    }

    trimMavDays(days);
    rebuildWeekMaps(days, ctx);
    days.forEach(function (d) { d.items = orderItems(d.items); });
  }

  /* Минимальная длительность дня (сек) — инженерный порог, НЕ правило Майка Исраэтела.
     50 мин — общий целевой ориентир. У новичка на части сплитов 3–5 дней математический
     потолок длительности при одновременном соблюдении direct <= MAV, <=4 подходов на упражнение
     и maxSec <= sessionMax (75 мин) ниже 50 мин (LP-расчёт и цифры — в V1_06_AUDIT.md).
     Таблица строго не выше проверенного минимума генератора и LP-потолка. */
  var MIN_DUR_FLOOR_MIN = {
    beginner: {
      mass:     { 2: 50, 3: 50, 4: 46, 5: 34 },
      strength: { 2: 50, 3: 50, 4: 50, 5: 40 },
      relief:   { 2: 50, 3: 47, 4: 45, 5: 33 },
      cut:      { 2: 50, 3: 50, 4: 49, 5: 38 },
      maintain: { 2: 50, 3: 50, 4: 46, 5: 34 }
    }
  };
  function minDurationFloorSec(goal, nDays, level) {
    var lv = level;
    if (!lv) {
      try { lv = DSE.UserProfile.assess(S).level; } catch (e) { lv = 'beginner'; }
    }
    var n = Number(nDays) || dayCount();
    var byLv = MIN_DUR_FLOOR_MIN[lv];
    if (!byLv) return MIN_SESSION;
    var byGoal = byLv[goal] || byLv.mass;
    var m = byGoal[n] || byGoal[3] || 50;
    return m * 60;
  }

  function shortestDayIndex(days, targetSec) {
    var bi = -1, bSec = Infinity;
    for (var i = 0; i < days.length; i++) {
      var s = daySeconds(days[i].items);
      if (s < targetSec - 0.01 && s < bSec) { bSec = s; bi = i; }
    }
    return bi;
  }

  function otherDaysDirect(days, selfIdx) {
    var out = {};
    D.GORDER.forEach(function (m) { out[m] = 0; });
    for (var i = 0; i < days.length; i++) {
      if (i === selfIdx) continue;
      var dm = dayDirectMap(days[i].items);
      D.GORDER.forEach(function (m) { out[m] += dm[m]; });
    }
    return out;
  }

  function exUseCountInDays(days, id) {
    var n = 0;
    days.forEach(function (d) { (d.items || []).forEach(function (it) { if (it.exId === id) n++; }); });
    return n;
  }

  function forceItemOne(items, dayIds, dayPrimary, ctx, ex, slotPats, allowUsed) {
    if (!ex || dayIds[ex.id]) return false;
    if (!allowUsed && ctx && ctx.exUse && ctx.exUse[ex.id]) return false;
    if (!canPlaceInDay(items, ex, (ctx && ctx.dayOpts) || {}, (ctx && ctx.dayScope) || null)) return false;
    var pm = primaryMuscle(ex);
    var cnt = 0;
    for (var k in ctx.exUse) if (ctx.exUse[k] && byId(k) && primaryMuscle(byId(k)) === pm) cnt += ctx.exUse[k];
    if (cnt + 1 > directMav(pm)) return false;
    var item = itemFrom(ex, slotPats || [ex.pat]);
    item.sets = 1;
    dayIds[ex.id] = true;
    dayPrimary[pm] = (dayPrimary[pm] || 0) + 1;
    ctx.exUse[ex.id] = (ctx.exUse[ex.id] || 0) + 1;
    addVolume(ctx.vol, ex, 1, ctx.dirVol);
    items.push(item);
    return true;
  }

  function addItemForDuration(d, dayIdx, days, dirVol, maxSec, freshOnly, relaxCap, durExtra) {
    if (d.items.length >= dayItemMaxFor(d)) return false;
    var scope = scopeForDay(d), optsD = dayOptsFor(d);
    if (durExtra) optsD.durExtra = true;
    var ids = {};
    d.items.forEach(function (it) { ids[it.exId] = true; });
    var cap = 3;
    var dayPrimary = {};
    d.items.forEach(function (it) {
      var ex0 = byId(it.exId);
      if (ex0) { var pm0 = primaryMuscle(ex0); dayPrimary[pm0] = (dayPrimary[pm0] || 0) + 1; }
    });
    var cands = pool().filter(function (e) {
      var pm = primaryMuscle(e);
      if (ids[e.id] || !canPlaceInDay(d.items, e, optsD, scope)) return false;
      if ((freshOnly || (!d.groups && !d.rp5) || d.rp5) && exUseCountInDays(days, e.id) > 0) return false;
      if (!relaxCap && (dayPrimary[pm] || 0) >= groupCap(pm, cap)) return false;
      if (pm === 'abs' && !durExtra && (dayPrimary.abs || 0) >= 1) return false;
      if ((dirVol[pm] || 0) + 1 > directMav(pm) + 0.01) return false;
      var nForM = 0;
      days.forEach(function (dd) { (dd.items || []).forEach(function (it) { var x = byId(it.exId); if (x && primaryMuscle(x) === pm) nForM++; }); });
      if (nForM + 1 > directMav(pm)) return false;
      return true;
    });
    var ordered = cands.slice().sort(function (a, b) {
      var pa = primaryMuscle(a), pb = primaryMuscle(b);
      var ra = directMav(pa) - (dirVol[pa] || 0), rb = directMav(pb) - (dirVol[pb] || 0);
      var sa = scheme(a), sb = scheme(b);
      return (isBase(b) ? 1 : 0) - (isBase(a) ? 1 : 0) || (sb.rest + SET_OVERHEAD) - (sa.rest + SET_OVERHEAD) || rb - ra;
    });
    for (var i = 0; i < ordered.length; i++) {
      var e = ordered[i], q = scheme(e), pm = primaryMuscle(e);
      var sps = q.rest + SET_OVERHEAD;
      var roomSets = Math.floor(directMav(pm) - (dirVol[pm] || 0) + 1e-6);
      var maxFit = Math.floor((maxSec - daySeconds(d.items)) / sps + 1e-6);
      var addSets = Math.min(isBase(e) ? 3 : 2, q.sets || 2, roomSets, maxFit, effItemCap({ exId: e.id }));
      if (addSets < 1) continue;
      var it = itemFrom(e, [e.pat]);
      it.sets = addSets;
      it.rir = clamp(Math.round(it.rir || 0), 0, 3);
      d.items.push(it);
      dirVol[pm] = (dirVol[pm] || 0) + addSets;
      return true;
    }
    return false;
  }

  /* Поиск донора: перенос 1 подхода мышцы m из дня donor в целевой день.
     Недельный direct[m] не меняется — MEV/MAV сохраняются автоматически. */
  /* Перенос 1 подхода мышцы pm от дня-донора к короткому дню: недельный direct[pm],
      weekVolume, MEV, MAV и частота не меняются (подход не теряется, а переезжает). */
  function findDonorTransfer(days, targetIdx, maxSec, ceilingFn, floorSec, allowNewItem) {
    var target = days[targetIdx];
    var tSec = daySeconds(target.items);
    var scope = scopeForDay(target);
    var optsT = dayOptsFor(target);
    optsT.durExtra = true;
    var targetIds = {};
    target.items.forEach(function (it) { targetIds[it.exId] = true; });
    var best = null, bestGain = -Infinity;
    var poolArr = pool();

    function newCandFor(pm) {
      var found = null, bestSc = -Infinity;
      for (var k = 0; k < poolArr.length; k++) {
        var e2 = poolArr[k];
        if (primaryMuscle(e2) !== pm || targetIds[e2.id]) continue;
        if (exUseCountInDays(days, e2.id) > 0) continue;
        if (!canPlaceInDay(target.items, e2, optsT, scope)) continue;
        var sps2 = scheme(e2).rest + SET_OVERHEAD;
        var sc2 = sps2 - (e2.pat === 'calves' || e2.pat === 'core' ? 40 : 0);
        if (sc2 > bestSc) { bestSc = sc2; found = e2; }
      }
      return found;
    }

    for (var di = 0; di < days.length; di++) {
      if (di === targetIdx) continue;
      var donor = days[di];
      var dSec = daySeconds(donor.items);
      if (dSec < floorSec - 0.01) continue;
      for (var ii = 0; ii < donor.items.length; ii++) {
        var it = donor.items[ii];
        if (it.sets <= 1) continue;
        var ex = byId(it.exId);
        if (!ex) continue;
        var pm = primaryMuscle(ex);
        if (scope && scope.indexOf(pm) === -1) continue;
        if (!dayAllowsMuscle(target, pm)) continue;
        if (!canPlaceInDay(target.items.concat([]), ex, optsT, scope) && target.items.every(function (tit) { return primaryMuscle(byId(tit.exId)) !== pm; })) {
          /* проверим ниже через newCandFor */
        }
        var spsD = it.rest + SET_OVERHEAD;
        var afterDonor = dSec - spsD;
        if (afterDonor < floorSec - 0.01) continue;

        var tItem = null;
        for (var ti = 0; ti < target.items.length; ti++) {
          var tit = target.items[ti], tex = byId(tit.exId);
          if (tex && primaryMuscle(tex) === pm && tit.sets < ceilingFn(tit, pm) &&
              daySeconds(target.items) + tit.rest + SET_OVERHEAD <= maxSec + 0.01) {
            if (!tItem || (tit.rest + SET_OVERHEAD) > (tItem.rest + SET_OVERHEAD)) tItem = tit;
          }
        }
        if (!tItem && (!allowNewItem || target.rp5 || target.items.length >= dayItemMaxFor(target))) continue;
        var newEx = null;
        if (!tItem) {
          newEx = newCandFor(pm);
          if (!newEx) continue;
        }
        var spsT = tItem ? (tItem.rest + SET_OVERHEAD) : (scheme(newEx).rest + SET_OVERHEAD);
        if (tSec + spsT > maxSec + 0.01) continue;
        var afterTarget = tSec + spsT;
        var newMin = Math.min(afterDonor, afterTarget);
        if (newMin < tSec + 5 - 0.01) continue;
        var gain = (afterTarget - tSec) * 10 + (dSec - floorSec) * 0.05 + (tItem ? 0 : 15);
        if (gain > bestGain) { bestGain = gain; best = { donorIt: it, tItem: tItem, newEx: newEx, spsD: spsD }; }
      }
    }
    return best;
  }

  function waterFillPass(days, maxSec, ceilingFn, allowTransfer, allowBelowMinDonor, allowItems, doneAbove, targetSec, durExtra) {
    var steps = 0, moved = 0;
    targetSec = isFinite(targetSec) ? targetSec : minDurationFloorSec(S.goal, days.length, null);
    while (steps++ < 900) {
      /* день, больше всего отстающий от своего порога (по доле порога) */
      var bi = -1, bRatio = Infinity;
      for (var i = 0; i < days.length; i++) {
        if (doneAbove && doneAbove[i]) continue;
        var s = daySeconds(days[i].items);
        if (s < targetSec - 0.01) {
          var r = s / targetSec;
          if (r < bRatio - 1e-9) { bRatio = r; bi = i; }
        }
      }
      if (bi < 0) break;
      var d = days[bi];
      var other = otherDaysDirect(days, bi);
      var grew = addOneSetToDay(d.items, other, maxSec, null, ceilingFn);
      if (!grew && allowItems && d.items.length < dayItemMaxFor(d)) {
        var dirVol = directVolOfDays(days);
        grew = addItemForDuration(d, bi, days, dirVol, maxSec, true, false, durExtra) ||
               addItemForDuration(d, bi, days, dirVol, maxSec, true, true, durExtra) ||
               addItemForDuration(d, bi, days, dirVol, maxSec, false, true, durExtra);
      }
      if (!grew && allowTransfer) {
        var tr = findDonorTransfer(days, bi, maxSec, ceilingFn, targetSec, d.items.length < dayItemMaxFor(d));
        if (tr) {
          tr.donorIt.sets--;
          if (tr.tItem) {
            tr.tItem.sets++;
          } else if (tr.newEx && d.items.length < dayItemMaxFor(d)) {
            var nit = itemFrom(tr.newEx, [tr.newEx.pat]);
            nit.sets = 1;
            nit.anchor = false; nit.pinned = false;
            nit.rir = clamp(Math.round(nit.rir || 0), 0, 3);
            d.items.push(nit);
          } else {
            tr.donorIt.sets++;
            grew = false;
            if (doneAbove) doneAbove[bi] = true;
            continue;
          }
          grew = true;
        }
      }
      if (!grew) {
        if (doneAbove) doneAbove[bi] = true;
        else break;
      } else {
        moved++;
      }
    }
    return moved;
  }


  /* Финальный точечный добор дней до порога длительности без нарушения паттернов,
     scope, групп custom (ex.g и pm), глобальных дублей exId и недельных MEV/MAV.
     Переносы подходов идут через снимок: любой шаг, ломающий инвариант, откатывается. */
  function repairFloorDays(days, maxSec, floorSec) {
    if (!days || !days.length) return;
    function capIt(it) {
      var ex = byId(it.exId);
      if (!ex) return 1;
      if (ex.pat === 'core') return 6;
      if (ex.pat === 'traps') return 5;
      if (isBase(ex) || ex.pat === 'biceps' || ex.pat === 'triceps' || ex.pat === 'calves') return 5;
      return 4;
    }
    function snap() { return days.map(function (d) { return d.items.map(function (it) { return Object.assign({}, it); }); }); }
    function rest(s) { for (var i = 0; i < days.length; i++) days[i].items = s[i].map(function (it) { return Object.assign({}, it); }); }
    function maxN(d) { return d.rp5 ? 8 : Math.min(d.groups ? 8 : 9, dayItemMaxFor(d)); }
    function localOk(d) {
      if (!d.items.length || d.items.length > maxN(d)) return false;
      if (d.rp5 && d.items.length !== 8) return false;
      if (!dayItemsPatternOk(d.items, dayOptsFor(d))) return false;
      var scope = scopeForDay(d), mine = d.groups && d.groups.length ? musclesOf(d.groups) : null;
      var seen = {};
      for (var i = 0; i < d.items.length; i++) {
        var it = d.items[i], ex = byId(it.exId);
        if (!ex || !Number.isInteger(it.sets) || it.sets < 1 || seen[it.exId]) return false;
        seen[it.exId] = true;
        if (scope && scope.indexOf(primaryMuscle(ex)) === -1) return false;
        if (mine && (mine.indexOf(ex.g) === -1 || mine.indexOf(primaryMuscle(ex)) === -1)) return false;
        if (!dayAllowsMuscle(d, primaryMuscle(ex))) return false;
      }
      return true;
    }
    function idCounts() {
      var c = {};
      days.forEach(function (d) { d.items.forEach(function (it) { c[it.exId] = (c[it.exId] || 0) + 1; }); });
      return c;
    }
    function postOk(dirB, cntB) {
      var dirA = directVolOfDays(days);
      for (var i = 0; i < D.GORDER.length; i++) {
        var m = D.GORDER[i], mev = directMev(m);
        if ((dirA[m] || 0) > directMav(m) + 0.01) return false;
        if ((dirB[m] || 0) >= mev - 0.01) { if ((dirA[m] || 0) < mev - 0.01) return false; }
        else if ((dirA[m] || 0) < (dirB[m] || 0) - 0.01) return false;
      }
      var cntA = idCounts();
      Object.keys(cntA).forEach(function (id) {});
      for (var id in cntA) {
        if (cntA[id] > Math.max(1, cntB[id] || 0)) return false;
      }
      for (var k = 0; k < days.length; k++) {
        if (!localOk(days[k])) return false;
        if (daySeconds(days[k].items) > maxSec + 0.01) return false;
      }
      return true;
    }
    function growSets(di, skipIdx, minGainOnly) {
      var d = days[di], added = 0;
      while (added++ < 60) {
        var baseDir = otherDaysDirect(days, di), curSec = daySeconds(d.items);
        var best = null, bestSc = -1e9;
        for (var i = 0; i < d.items.length; i++) {
          if (i === skipIdx) continue;
          var it = d.items[i], ex = byId(it.exId);
          if (!ex || it.sets >= capIt(it)) continue;
          var pm = primaryMuscle(ex);
          if ((baseDir[pm] || 0) + dayDirectMap(d.items)[pm] + 1 > directMav(pm) + 0.01) continue;
          var sps = it.rest + SET_OVERHEAD;
          if (curSec + sps > maxSec + 0.01) continue;
          var sc = sps - (pm === 'abs' ? 30 : 0) - (pm === 'calves' ? 15 : 0) - (pm === 'traps' ? 10 : 0) - it.sets * 3;
          if (sc > bestSc) { bestSc = sc; best = it; }
        }
        if (!best) break;
        best.sets++;
        if (minGainOnly && daySeconds(d.items) >= floorSec) break;
      }
    }
    function newItemCandidates(di) {
      var d = days[di];
      if (d.rp5 || d.items.length >= maxN(d)) return [];
      var scope = scopeForDay(d), opts = dayOptsFor(d), mine = d.groups && d.groups.length ? musclesOf(d.groups) : null;
      var dir = directVolOfDays(days), out = [];
      pool().forEach(function (e) {
        var pm = primaryMuscle(e);
        if (exUseCountInDays(days, e.id) > 0) return;
        if (scope && scope.indexOf(pm) === -1) return;
        if (mine && (mine.indexOf(e.g) === -1 || mine.indexOf(pm) === -1)) return;
        if (!dayAllowsMuscle(d, pm)) return;
        if (!canPlaceInDay(d.items, e, opts, scope)) return;
        var room = Math.floor(directMav(pm) - (dir[pm] || 0) + 1e-6);
        if (room < 1) return;
        var sps = scheme(e).rest + SET_OVERHEAD;
        out.push({ e: e, pm: pm, sps: sps, sets: Math.min(2, room), sc: sps * Math.min(2, room) - (pm === 'abs' ? 40 : 0) - (pm === 'calves' ? 20 : 0) });
      });
      out.sort(function (a, b) { return b.sc - a.sc; });
      return out;
    }
    function addNewItem(di, cand) {
      var d = days[di];
      var it = itemFrom(cand.e, [cand.e.pat]);
      it.sets = cand.sets;
      it.rir = clamp(Math.round(it.rir || 0), 0, 3);
      d.items.push(it);
      d.items = orderItems(d.items);
    }
    function growViaNew(di, minTarget) {
      var d = days[di];
      for (var round = 0; round < 4 && daySeconds(d.items) < minTarget - 0.01; round++) {
        var cands = newItemCandidates(di), done = false;
        for (var i = 0; i < cands.length && i < 12; i++) {
          var s0 = snap(), dirB = directVolOfDays(days), cntB = idCounts();
          addNewItem(di, cands[i]);
          if (daySeconds(d.items) <= maxSec + 0.01 && postOk(dirB, cntB)) { done = true; break; }
          rest(s0);
        }
        if (!done) break;
        growSets(di, -1, true);
      }
    }

    for (var iter = 0; iter < 45; iter++) {
      var bi = -1, bDef = 0.01;
      for (var i = 0; i < days.length; i++) {
        var def = floorSec - daySeconds(days[i].items);
        if (def > bDef + 0.01) { bDef = def; bi = i; }
      }
      if (bi < 0) break;
      var d = days[bi];

      /* 1. Добор подходами в существующих упражнениях цели */
      growSets(bi, -1, true);
      if (daySeconds(d.items) >= floorSec - 0.01) continue;

      /* 2. Сдвиг подходов внутри дня в более длинные по отдыху базовые движения (та же мышца) */
      var shifted = true, shGuard = 0;
      while (shifted && shGuard++ < 20) {
        shifted = false;
        for (var a = 0; a < d.items.length && !shifted; a++) {
          var ia = d.items[a];
          if (ia.sets <= 1) continue;
          for (var b = 0; b < d.items.length; b++) {
            if (a === b) continue;
            var ib = d.items[b], ea = byId(ia.exId), eb = byId(ib.exId);
            if (!ea || !eb || primaryMuscle(ea) !== primaryMuscle(eb)) continue;
            var sa = ia.rest + SET_OVERHEAD, sb = ib.rest + SET_OVERHEAD;
            if (sb <= sa || ib.sets >= capIt(ib)) continue;
            if (daySeconds(d.items) - sa + sb > maxSec + 0.01) continue;
            ia.sets--; ib.sets++;
            shifted = true; break;
          }
        }
      }
      if (daySeconds(d.items) >= floorSec - 0.01) continue;

      /* 3. Новое упражнение в короткий день (в пределах MAV и паттернов) */
      growViaNew(bi, floorSec);
      growSets(bi, -1, true);
      if (daySeconds(d.items) >= floorSec - 0.01) continue;

      /* 4. Перенос 1 подхода мышцы от донора к цели с восстановлением длительности донора */
      for (var round = 0; round < 30 && daySeconds(days[bi].items) < floorSec - 0.01; round++) {
        var tSec0 = daySeconds(days[bi].items), committed = false, tried = 0;
        var donorPairs = [];
        for (var di = 0; di < days.length; di++) {
          if (di === bi) continue;
          var dd = days[di], dSec = daySeconds(dd.items);
          for (var ii = 0; ii < dd.items.length; ii++) {
            var dit = dd.items[ii];
            if (dit.sets >= 2) donorPairs.push({ di: di, ii: ii, slack: dSec - floorSec, sps: dit.rest + SET_OVERHEAD });
          }
        }
        donorPairs.sort(function (x, y) { return (y.slack - x.slack) || (x.sps - y.sps); });
        for (var dp = 0; dp < donorPairs.length && dp < 80 && !committed && tried < 48; dp++) {
          var pr = donorPairs[dp];
          var donIt0 = days[pr.di].items[pr.ii];
          if (!donIt0 || donIt0.sets < 2) continue;
          var dex = byId(donIt0.exId);
          if (!dex) continue;
          var pm = primaryMuscle(dex);
          var tOpts = [];
          for (var ti = 0; ti < days[bi].items.length; ti++) {
            var tit = days[bi].items[ti], tex = byId(tit.exId);
            if (tex && primaryMuscle(tex) === pm && tit.sets < capIt(tit)) tOpts.push({ exId: tit.exId, spsT: tit.rest + SET_OVERHEAD });
          }
          if (!tOpts.length) {
            var td = days[bi], tScope = scopeForDay(td), tMine = td.groups && td.groups.length ? musclesOf(td.groups) : null;
            var poolArr = pool(), foundN = 0;
            for (var pi = 0; pi < poolArr.length && foundN < 3; pi++) {
              var e2 = poolArr[pi];
              if (primaryMuscle(e2) !== pm || exUseCountInDays(days, e2.id) > 0) continue;
              if (tScope && tScope.indexOf(pm) === -1) continue;
              if (tMine && (tMine.indexOf(e2.g) === -1 || tMine.indexOf(pm) === -1)) continue;
              if (!dayAllowsMuscle(td, pm)) continue;
              if (!canPlaceInDay(td.items, e2, dayOptsFor(td), tScope)) continue;
              tOpts.push({ newCand: { e: e2, sets: 1 }, spsT: scheme(e2).rest + SET_OVERHEAD });
              foundN++;
            }
          }
          for (var to = 0; to < tOpts.length && !committed && tried < 48; to++) {
            var tOpt = tOpts[to];
            if (tSec0 + tOpt.spsT > maxSec + 0.01 || tOpt.spsT <= 0) continue;
            tried++;
            var s0 = snap(), dirB = directVolOfDays(days), cntB = idCounts();
            days[pr.di].items[pr.ii].sets--;
            if (tOpt.exId) {
              for (var q = 0; q < days[bi].items.length; q++) if (days[bi].items[q].exId === tOpt.exId) days[bi].items[q].sets++;
            } else if (tOpt.newCand) {
              addNewItem(bi, { e: tOpt.newCand.e, sets: 1 });
            }
            if (daySeconds(days[bi].items) > tSec0 + 0.01 && daySeconds(days[bi].items) <= maxSec + 0.01) {
              if (daySeconds(days[pr.di].items) < floorSec - 0.01) {
                growSets(pr.di, pr.ii, true);
                if (daySeconds(days[pr.di].items) < floorSec - 0.01) growViaNew(pr.di, floorSec);
                if (daySeconds(days[pr.di].items) < floorSec - 0.01) growSets(pr.di, -1, true);
              }
              if (daySeconds(days[pr.di].items) >= floorSec - 0.01 && postOk(dirB, cntB)) {
                days[bi].items = orderItems(days[bi].items);
                days[pr.di].items = orderItems(days[pr.di].items);
                committed = true;
                break;
              }
            }
            rest(s0);
          }
        }
        if (!committed) break;
      }
    }
    days.forEach(function (d) { d.items = orderItems(d.items); });
  }

  function ensureMinDurationDays(days) {
    if (!days || !days.length) return;
    var maxSec = sessionMaxSec();
    var floorSec = minDurationFloorSec(S.goal, days.length, null);
    var capEff = function (it) { return effItemCap(it); };

    waterFillPass(days, maxSec, capEff, false, false, true, [], floorSec, false);
    waterFillPass(days, maxSec, capEff, true, false, true, [], floorSec, true);
    waterFillPass(days, maxSec, capEff, true, true, true, [], floorSec, true);
    topUpExistingMev(days, maxSec, null);
    trimMavDays(days);
    repairFloorDays(days, maxSec, floorSec);
    trimMavDays(days);

    days.forEach(function (d) { d.items = orderItems(d.items); });
  }

  function finalizeWeekVolumeAndDuration(days) {
    if (!days || !days.length) return;
    var ctx = newContext();
    trimMavDays(days);
    balanceVolume(days, ctx);
    trimDayToMaxDuration(days, sessionMaxSec());
    ensureMinDurationDays(days);
    trimDayToMaxDuration(days, sessionMaxSec());
    trimMavDays(days);
    days.forEach(function (d) { d.items = orderItems(d.items); });
  }

  /* regenerateDay не трогает остальные дни: правит только sets пересобранного дня */
  function adjustSingleDayVolumeDuration(day, allDays) {
    var others = allDays.filter(function (d) { return d !== day; });
    var otherDir = directVolOfDays(others);
    var maxSec = sessionMaxSec();
    /* срез выше MAV относительно остальных дней */
    var guard = 0;
    while (guard++ < 200) {
      var dDir = dayDirectMap(day.items), overM = null;
      for (var i = 0; i < D.GORDER.length; i++) {
        var m = D.GORDER[i];
        if ((otherDir[m] || 0) + (dDir[m] || 0) > directMav(m) + 0.01) { overM = m; break; }
      }
      if (!overM) break;
      var cand = null;
      day.items.forEach(function (it) {
        var ex = byId(it.exId);
        if (ex && primaryMuscle(ex) === overM && it.sets > 1 && (!cand || it.sets > cand.sets)) cand = it;
      });
      if (!cand) break;
      cand.sets--;
    }
    /* добор до MEV внутри дня, затем до 50 минут — в пределах остатка MAV и maxSec */
    D.GORDER.forEach(function (m) {
      var mev = directMev(m);
      if (mev <= 0 || (otherDir[m] || 0) >= mev) return;
      var g2 = 0;
      while ((otherDir[m] || 0) + (dayDirectMap(day.items)[m] || 0) < mev - 0.01 && g2++ < 20) {
        if (!addOneSetToDay(day.items, otherDir, maxSec, m, function (it) { return effItemCap(it); })) break;
      }
    });
    var flSec = minDurationFloorSec(S.goal, allDays.length, null);
    growDaySets(day.items, flSec, maxSec, otherDir);
    var guardF = 0;
    while (daySeconds(day.items) < flSec - 0.01 && guardF++ < 8) {
      var beforeN = day.items.length, beforeS = daySeconds(day.items);
      var dirAll = directVolOfDays(allDays);
      if (!addItemForDuration(day, 0, allDays, dirAll, maxSec, true, true, true) &&
          !addItemForDuration(day, 0, allDays, dirAll, maxSec, false, true, true)) break;
      growDaySets(day.items, flSec, maxSec, otherDir);
      if (day.items.length === beforeN && daySeconds(day.items) === beforeS) break;
    }
    trimDayToMaxDuration([day], maxSec);
    day.items = orderItems(day.items);
  }

  /* контекст недели: пул, уже использованные упражнения и объём */
  function newContext() {
    var use = usageMaps();
    var order = {};
    D.EXERCISES.forEach(function (e, i) { order[e.id] = i; });
    return {
      pool: pool(), exUse: {}, vol: {}, dirVol: {}, recent: recentIds(3),
      lastUse: use.last, useCount: use.count, order: order
    };
  }

  function rotJitter(exId, seq) {
    var hsh = 0, s = String(exId) + ':' + String(seq), i;
    for (i = 0; i < s.length; i++) hsh = ((hsh << 5) - hsh + s.charCodeAt(i)) | 0;
    return ((Math.abs(hsh) % 100) / 100) * 14;
  }

  function rotSeenPenalty(ex, wr) {
    if (!wr.seen || wr.seen[ex.id] === undefined) return 0;
    var ago = (wr.seq - 1) - wr.seen[ex.id]; /* 0 — на экране сейчас, 1 — показывали клик назад */
    if (ago <= 0) return isBase(ex) ? 175 : 190;
    if (ago === 1) return isBase(ex) ? 115 : 130;
    if (ago === 2) return 70;
    if (ago <= 4) return 30;
    return 0;
  }

  function needScore(ex, ctx, dayPrimary, cap) {
    if (!ex) return -1e9;
    var pm = primaryMuscle(ex);
    var mev = directMev(pm), mav = directMav(pm);
    var curDir = ctx.dirVol ? (ctx.dirVol[pm] || 0) : 0;
    var qSets = scheme(ex).sets;
    var s = isBase(ex) ? 16 : 0;
    if (mev > 0) {
      if (curDir < mev) s += (mev - curDir) * 14 + 20;
      else s += Math.max(0, mav - curDir) * 0.6;
    } else {
      s += 18 + Math.max(0, mav - curDir) * 1.2;
    }
    if (curDir + Math.min(qSets, 2) > mav) s -= (curDir + Math.min(qSets, 2) - mav) * 20;
    if (curDir >= mav) s -= 500;
    if ((dayPrimary && dayPrimary[pm] || 0) >= groupCap(pm, cap)) s -= 1000;
    if (dayPrimary && pm === 'abs' && (dayPrimary.abs || 0) >= 1) s -= 45;
    if (ctx.exUse && ctx.exUse[ex.id]) s -= 120;
    if (ctx.recent && ctx.recent[ex.id]) s -= 8;
    if (ctx.weekRotate) {
      var wr = ctx.weekRotate;
      var wlu = ctx.lastUse && ctx.lastUse[ex.id];
      if (!wlu) s += 22;
      else s += Math.min(20, Math.max(0, (wr.now - wlu) / 86400000) * 1.4);
      if (wr.manual && wr.seen) s -= rotSeenPenalty(ex, wr);
      else if (wr.usedLast && wr.usedLast[ex.id]) s -= isBase(ex) ? 95 : 120;
      if (wr.manual && wr.seq) s += rotJitter(ex.id, wr.seq);
    }
    if (ex.lvl > 2) s -= 2.5;
    s -= (EQ_PREF[ex.eq] || 0) * 1.5;
    s -= ((ctx.order && ctx.order[ex.id]) || 0) * 0.001;
    return s;
  }

  function fresh(cands, ctx) {
    var out = cands.filter(function (e) { return !ctx.exUse[e.id]; });
    return out.length ? out : cands;
  }

  function bestByScore(cands, ctx, dayPrimary, dayIds, cap) {
    var best = null, bestScore = -Infinity;
    cands.forEach(function (e) {
      if (dayIds && dayIds[e.id]) return;
      var sc = needScore(e, ctx, dayPrimary || {}, cap);
      if (sc > bestScore) { bestScore = sc; best = e; }
    });
    return best;
  }

  /* Перебирает кандидатов по убыванию очков, пока один не добавится */
  function pickAndTake(cands, items, dayIds, dayPrimary, ctx, cap, slotPats) {
    if (!cands || !cands.length) return false;
    var order = (ctx.order || {});
    var sorted = cands.slice().sort(function (a, b) {
      return pickScore(b, items, ctx, dayPrimary, cap) - pickScore(a, items, ctx, dayPrimary, cap) ||
        (order[a.id] || 0) - (order[b.id] || 0);
    });
    for (var i = 0; i < sorted.length; i++) {
      var e = sorted[i];
      if (dayIds[e.id]) continue;
      if (ctx && ctx.strictFresh && ctx.exUse && ctx.exUse[e.id]) continue;
      if (!canPlaceInDay(items, e, (ctx && ctx.dayOpts) || {}, (ctx && ctx.dayScope) || null)) continue;
      if (takeScored(items, dayIds, dayPrimary, ctx, e, slotPats || [e.pat])) return true;
    }
    return false;
  }

  /* Ротация «Таза»: из подходящих вариантов берём тот, который
     делали давнее всех. Иначе один вариант всегда выигрывает по объёму,
     а «Гиперэкстензия» и другие не появляются. Свежие упражнения уходят
     в конец, неиспользованные — в начало. */
  function lruPick(cands, ctx) {
    if (!cands.length) return null;
    var safe = cands.filter(function (e) { return initSetsFor(e, scheme(e).sets, ctx, null) > 0; });
    if (!safe.length) return null;
    cands = safe;
    var best = null, bestKey = null;
    cands.forEach(function (e) {
      var lu = ctx.lastUse[e.id] || 0;
      if (ctx.weekRotate) {
        var wr = ctx.weekRotate, penDays = 0;
        if (wr.manual && wr.seen) {
          if (wr.seen[e.id] !== undefined) {
            var ago = (wr.seq - 1) - wr.seen[e.id];
            penDays = ago <= 0 ? 30 : (ago === 1 ? 20 : (ago === 2 ? 10 : (ago <= 4 ? 4 : 0)));
          }
        } else if (wr.usedLast && wr.usedLast[e.id]) penDays = 12;
        lu += penDays * 86400000 + (wr.manual && wr.seq ? (rotJitter(e.id, wr.seq) * 360000) : 0);
      }
      var key = [lu, ctx.useCount[e.id] || 0, ctx.order[e.id] || 0];
      if (!bestKey || key[0] < bestKey[0] ||
          (key[0] === bestKey[0] && key[1] < bestKey[1]) ||
          (key[0] === bestKey[0] && key[1] === bestKey[1] && key[2] < bestKey[2])) {
        best = e; bestKey = key;
      }
    });
    return best;
  }

  function hingeOptions(cands, slot) {
    if (!slot.pats || slot.pats.indexOf('hinge') === -1) return null;
    var hs = cands.filter(function (e) { return e.pat === 'hinge'; });
    return hs.length ? hs : null;
  }

  function hasChestShoulderConflict(items, ex) {
    var gs = {};
    (items || []).forEach(function (it) { var e = byId(it.exId); if (e) gs[e.g] = true; });
    if (ex) gs[ex.g] = true;
    return !!(gs.chest && gs.shoulders);
  }

  function takeScored(items, dayIds, dayPrimary, ctx, ex, slotPats) {
    if (!ex || dayIds[ex.id]) return false;
    if (ctx && ctx.strictFresh && ctx.exUse && ctx.exUse[ex.id]) return false;
    if (!canPlaceInDay(items, ex, (ctx && ctx.dayOpts) || {}, (ctx && ctx.dayScope) || null)) return false;
    var item = itemFrom(ex, slotPats);
    item.sets = initSetsFor(ex, item.sets, ctx, dayPrimary);
    if (item.sets < 1 || overHigh(ex, ctx.vol, item.sets, ctx.dirVol)) return false;
    dayIds[ex.id] = true;
    var pm = primaryMuscle(ex);
    dayPrimary[pm] = (dayPrimary[pm] || 0) + 1;
    ctx.exUse[ex.id] = (ctx.exUse[ex.id] || 0) + 1;
    addVolume(ctx.vol, ex, item.sets, ctx.dirVol);
    items.push(item);
    return true;
  }

  function slotCandidates(ctx, slot, dayIds, dayPrimary, scope, relaxCap, cap, allowUsed, items) {
    return ctx.pool.filter(function (e) {
      if (slot.pats.indexOf(e.pat) === -1) return false;
      if (!inScope(e, scope)) return false;
      if (dayIds[e.id]) return false;
      if (!allowUsed && ctx.exUse[e.id]) return false;
      var pm = primaryMuscle(e);
      if (!relaxCap && (dayPrimary[pm] || 0) >= groupCap(pm, cap)) return false;
      if (initSetsFor(e, scheme(e).sets, ctx, dayPrimary) <= 0) return false;
      if (hasChestShoulderConflict(items || [], e)) return false;
      if (!dayPatternOk(items || [], e, (ctx && ctx.dayOpts) || {})) return false;
      return true;
    });
  }

  /* какие мышцы закрывает слот — для замены упражнения без повтора */
  function slotMuscles(slot) {
    var map = {
      hinge: ['ham', 'glutes'], core: ['abs'], calves: ['calves'],
      quad_iso: ['quads'], ham_iso: ['ham'], glute_iso: ['glutes'],
      chest_iso: ['chest'], delt_iso: ['shoulders'], rear_delt: ['shoulders'],
      biceps: ['biceps'], triceps: ['triceps']
    };
    var out = [];
    (slot.pats || []).forEach(function (p) {
      var ms = map[p] || (PAT_PRIMARY[p] ? [PAT_PRIMARY[p]] : []);
      ms.forEach(function (m) { if (out.indexOf(m) === -1) out.push(m); });
    });
    return out;
  }

  /* Якоря блока (и вручную закреплённые упражнения) ставятся в свои слоты первыми:
     дальше день добирается обычным механизмом вокруг них, а не поверх них.
     Слот «таз» (hinge) намеренно не фиксируем — он продолжает ротацию по LRU. */
  function seedAnchors(items, dayIds, dayPrimary, ctx, scope, cap, slotFinder) {
    var map = ctx.anchors || {};
    var keys = D.GORDER.slice();
    Object.keys(map).forEach(function (m) { if (keys.indexOf(m) === -1) keys.push(m); });
    keys.forEach(function (pm) {
      var ex = byId(map[pm]);
      if (!ex || ex.pat === 'hinge' || dayIds[ex.id]) return;
      if (ctx.exUse[ex.id]) return;
      if (!ctx.pool.some(function (e) { return e.id === ex.id; })) return;
      if (!isAvailable(ex) || !isPainFree(ex)) return;
      var slotPats = slotFinder(ex, scope);
      if (!slotPats) return;
      if (primaryMuscle(ex) !== pm) return;
      if ((dayPrimary[pm] || 0) >= groupCap(pm, cap)) return;
      if (hasChestShoulderConflict(items, ex)) return;
      takeScored(items, dayIds, dayPrimary, ctx, ex, slotPats);
    });
  }

  function buildSplitDay(spec, ctx) {
    var items = [], dayIds = {}, dayPrimary = {};
    var scope = spec.scope || null;
    var maxEx = spec.maxEx || 8;
    var topCap = spec.rp5 ? 8 : Math.min(MAX_EX, 7);
    var minSlotN = spec.rp5 ? 8 : 7;
    var cap = spec.cap || 3;

    var prevOpts = ctx.dayOpts, prevScope = ctx.dayScope, prevFresh = ctx.strictFresh;
    ctx.dayOpts = dayOptsFromSpec(spec);
    ctx.dayScope = scope;
    ctx.strictFresh = true;

    seedAnchors(items, dayIds, dayPrimary, ctx, scope, cap, function (ex) {
      var slots = spec.slots || [];
      for (var i = 0; i < slots.length; i++) {
        if (slots[i].pats.indexOf(ex.pat) !== -1 && inScope(ex, scope)) return slots[i].pats;
      }
      return !slots.length && inScope(ex, scope) ? [ex.pat] : null;
    });

    (spec.slots || []).forEach(function (slot) {
      if (items.length >= maxEx) return;
      var attempts = [
        { rc: false, au: false, fb: false },
        { rc: false, au: false, fb: true },
        { rc: true, au: false, fb: false },
        { rc: true, au: false, fb: true },
        { rc: false, au: true, fb: false },
        { rc: true, au: true, fb: false }
      ];
      for (var a = 0; a < attempts.length; a++) {
        var at = attempts[a];
        if (at.au) {
          if (items.length >= minSlotN) continue;
          ctx.strictFresh = false;
        } else {
          ctx.strictFresh = true;
        }
        var cands;
        if (!at.fb) {
          cands = slotCandidates(ctx, slot, dayIds, dayPrimary, scope, at.rc, cap, at.au, items);
        } else {
          var ms = slotMuscles(slot);
          cands = ctx.pool.filter(function (e) {
            var pm = primaryMuscle(e);
            return !dayIds[e.id] && (at.au || !ctx.exUse[e.id]) && inScope(e, scope) &&
              ms.indexOf(pm) !== -1 && (at.rc || (dayPrimary[pm] || 0) < groupCap(pm, cap)) &&
              initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0 &&
              canPlaceInDay(items, e, ctx.dayOpts, scope);
          });
        }
        if (cands.length) {
          var h = hingeOptions(cands, slot);
          if (h && h.length) {
            var hp = lruPick(h, ctx);
            if (hp && !dayIds[hp.id] && !hasChestShoulderConflict(items, hp) && takeScored(items, dayIds, dayPrimary, ctx, hp, slot.pats)) { ctx.strictFresh = true; return; }
          }
          if (pickAndTake(cands, items, dayIds, dayPrimary, ctx, cap, slot.pats)) { ctx.strictFresh = true; return; }
        }
      }
      ctx.strictFresh = true;
      if (items.length < minSlotN && items.length < maxEx) {
        var slotAll = ctx.pool.filter(function (e) {
          return !dayIds[e.id] && slot.pats.indexOf(e.pat) !== -1 && canPlaceInDay(items, e, ctx.dayOpts, scope);
        });
        var slotSorted = slotAll.slice().sort(function (a, b) { return pickScore(b, items, ctx, dayPrimary, cap) - pickScore(a, items, ctx, dayPrimary, cap); });
        var fi;
        for (fi = 0; fi < slotSorted.length; fi++) {
          if (!ctx.exUse[slotSorted[fi].id] && forceItemOne(items, dayIds, dayPrimary, ctx, slotSorted[fi], slot.pats, false)) break;
        }
        if (items.length < minSlotN) {
          for (fi = 0; fi < slotSorted.length; fi++) {
            if (forceItemOne(items, dayIds, dayPrimary, ctx, slotSorted[fi], slot.pats, true)) break;
          }
        }
      }
    });
    ctx.strictFresh = true;

    /* добиваем до минимума (7 в 2–4д, 8 в rp5) свежими упражнениями отстающих мышц в рамках паттернов */
    var exGuard = 0;
    while (items.length < topCap && exGuard++ < 24) {
      var beforeN = items.length;
      var modes = [
        { freshOnly: true, relaxCap: false },
        { freshOnly: true, relaxCap: true },
        { freshOnly: false, relaxCap: false },
        { freshOnly: false, relaxCap: true }
      ];
      for (var mi = 0; mi < modes.length; mi++) {
        var md = modes[mi];
        var extra = ctx.pool.filter(function (e) {
          var pm = primaryMuscle(e);
          return !dayIds[e.id] && (!md.freshOnly || !ctx.exUse[e.id]) &&
            (!md.relaxCap || (dayPrimary[pm] || 0) < groupCap(pm, cap)) &&
            initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0 &&
            canPlaceInDay(items, e, ctx.dayOpts, scope);
        });
        if (!extra.length) continue;
        var nonAbs = extra.filter(function (e) { return primaryMuscle(e) !== 'abs'; });
        if (nonAbs.length) extra = nonAbs;
        if (pickAndTake(extra, items, dayIds, dayPrimary, ctx, cap, null)) break;
      }
      if (items.length === beforeN) {
        ctx.strictFresh = items.length >= minSlotN ? prevFresh : false;
        var fbAll = ctx.pool.filter(function (e) {
          return !dayIds[e.id] && primaryMuscle(e) !== 'abs' && canPlaceInDay(items, e, ctx.dayOpts, scope);
        });
        var fbSorted = fbAll.slice().sort(function (a, b) { return pickScore(b, items, ctx, dayPrimary, cap) - pickScore(a, items, ctx, dayPrimary, cap); });
        for (var fi = 0; fi < fbSorted.length; fi++) {
          if (forceItemOne(items, dayIds, dayPrimary, ctx, fbSorted[fi], [fbSorted[fi].pat], !ctx.strictFresh)) break;
        }
        if (items.length === beforeN) {
          var fbAbs = ctx.pool.filter(function (e) {
            return !dayIds[e.id] && canPlaceInDay(items, e, ctx.dayOpts, scope);
          });
          for (var ai = 0; ai < fbAbs.length; ai++) {
            if (forceItemOne(items, dayIds, dayPrimary, ctx, fbAbs[ai], [fbAbs[ai].pat], true)) break;
          }
        }
      }
      ctx.strictFresh = true;
      if (items.length === beforeN) break;
    }

    ctx.dayOpts = prevOpts;
    ctx.dayScope = prevScope;
    ctx.strictFresh = prevFresh;
    return orderItems(items);
  }

  /* ---------------- конструктор дней по группам ---------------- */

  var CUSTOM_ORDER = ['legs', 'back', 'chest', 'shoulders', 'biceps', 'triceps', 'abs'];
  var CUSTOM_CAP = { legs: 3, back: 3, chest: 2, shoulders: 2, biceps: 2, triceps: 2, abs: 2 };
  /* Значения конструктора тоже подчиняются правилам сайта:
     не больше трёх групп в дне и никогда «плечи + грудь». */
  var DEFAULT_SPLITS = {
    2: [['legs', 'shoulders', 'triceps', 'abs'], ['back', 'chest', 'biceps', 'abs']],
    3: [['legs', 'abs'], ['back', 'chest', 'abs'], ['shoulders', 'biceps', 'triceps', 'abs']],
    /* 4 дня: «низ спины → плечи» — как в таблице сплитов сайта */
    4: [['legs', 'abs'], ['back', 'biceps', 'abs'], ['chest', 'triceps', 'abs'], ['shoulders', 'back', 'abs']],
    /* 5 дней конструктора: без «плечи + грудь» и не более 3 основных групп в дне */
    5: [['legs', 'abs'], ['back', 'biceps', 'abs'], ['chest', 'triceps', 'abs'], ['shoulders', 'back', 'abs'], ['legs', 'shoulders', 'abs']]
  };

  /* «Руки» из старых сохранений раскладываются на бицепс и трицепс */
  function migrateGroups(groups) {
    var out = [];
    function add(k) { if (out.indexOf(k) === -1) out.push(k); }
    (Array.isArray(groups) ? groups : []).forEach(function (k) {
      if (k === 'arms') { add('biceps'); add('triceps'); }
      else if (groupDef(k)) add(k);
    });
    return out;
  }

  function groupDef(k) {
    for (var i = 0; i < D.BUILD_GROUPS.length; i++) {
      if (D.BUILD_GROUPS[i].k === k) return D.BUILD_GROUPS[i];
    }
    return null;
  }

  function groupTitle(k) {
    var g = groupDef(k);
    return g ? g.t : k;
  }

  function groupMuscles(k) {
    var g = groupDef(k);
    return g ? g.g : [];
  }

  function musclesOf(groups) {
    var out = [];
    groups.forEach(function (k) {
      groupMuscles(k).forEach(function (m) {
        if (out.indexOf(m) === -1) out.push(m);
      });
    });
    return out;
  }

  function customDayName(groups) {
    return groups.map(groupTitle).join(' · ');
  }

  /* Проверка кастомного дня по правилам сайта: не больше трёх групп,
     плечи никогда не соединяются с грудью, пресс — где угодно. */
  function validateGroups(groups) {
    var g = migrateGroups(groups);
    var r = D.RULES.splitRules;
    var issues = [];
    r.forbidden.forEach(function (pair) {
      if (g.indexOf(pair[0]) !== -1 && g.indexOf(pair[1]) !== -1) {
        issues.push(groupTitle(pair[0]) + ' и ' + groupTitle(pair[1]) +
          ' в одном дне: при усталости одна группа мешает другой.');
      }
    });
    var main = g.filter(function (k) { return r.absAnywhere.indexOf(k) === -1; });
    if (main.length > r.maxGroups) {
      issues.push('Не больше ' + r.maxGroups + ' мышечных групп в дне (пресс не считается).');
    }
    return issues;
  }

  function normalizeCustomDays(fillDefaults) {
    var n = dayCount();
    var prev = Array.isArray(S.customDays) ? S.customDays : [];
    var arr = [];
    for (var i = 0; i < n; i++) {
      var d = prev[i];
      arr.push({ groups: d && Array.isArray(d.groups) ? migrateGroups(d.groups) : [] });
    }
    if (fillDefaults) {
      var split = DEFAULT_SPLITS[n] || DEFAULT_SPLITS[3];
      arr.forEach(function (d, i) {
        if (!d.groups.length) d.groups = (split[i] || ['legs']).slice();
      });
    }
    S.customDays = arr;
    return arr;
  }

  function customDaysPlan() { return normalizeCustomDays(false); }

  function ensureCustomDays() { return normalizeCustomDays(true); }

  function buildCustomDay(groups, ctx) {
    groups = migrateGroups(groups);
    var order = CUSTOM_ORDER.filter(function (g) { return groups.indexOf(g) !== -1; });
    if (!order.length) return [];

    var optsC = customDayOpts(order);
    var mine = optsC.mine;
    var targetN = customTargetN(order);
    var cap = 3;
    var counts = {}, seq = [], guard = 0;
    order.forEach(function (g) { counts[g] = 0; });
    while (seq.length < targetN && guard < 80) {
      var g = order[seq.length % order.length];
      if (counts[g] < groupCap(g, CUSTOM_CAP[g] || 2)) { counts[g]++; seq.push(g); }
      guard++;
    }

    var prevOpts = ctx.dayOpts, prevScope = ctx.dayScope, prevFresh = ctx.strictFresh;
    ctx.dayOpts = optsC;
    ctx.dayScope = mine;

    var items = [], dayIds = {}, dayPrimary = {};
    seedAnchors(items, dayIds, dayPrimary, ctx, mine, cap, function (ex) {
      var pm = primaryMuscle(ex);
      if (mine.indexOf(pm) !== -1 && mine.indexOf(ex.g) !== -1) return [ex.pat];
      return null;
    });

    /* Каждая выбранная группа получает упражнение (покрытие мышц с MEV > 0),
       но только внутри выбранных групп и в рамках паттернов дня. */
    var covMuscles = mine.slice().filter(function (m) { return directMev(m) > 0; }).sort(function (a, b) {
      return (directMev(b) - directMev(a)) || ((dayPrimary[a] || 0) - (dayPrimary[b] || 0));
    });
    covMuscles.forEach(function (m) {
      if ((dayPrimary[m] || 0) > 0 || items.length >= targetN) return;
      var mc = ctx.pool.filter(function (e) {
        return primaryMuscle(e) === m && !dayIds[e.id] &&
          initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0 &&
          canPlaceInDay(items, e, ctx.dayOpts, mine);
      });
      if (!mc.length) return;
      var fMc = fresh(mc, ctx);
      if (!pickAndTake(fMc, items, dayIds, dayPrimary, ctx, cap, null)) {
        if (!pickAndTake(mc, items, dayIds, dayPrimary, ctx, cap, null)) {
          var sorted = mc.slice().sort(function (a, b) { return pickScore(b, items, ctx, dayPrimary, cap) - pickScore(a, items, ctx, dayPrimary, cap); });
          for (var ci = 0; ci < sorted.length; ci++) {
            if (forceItemOne(items, dayIds, dayPrimary, ctx, sorted[ci], [sorted[ci].pat], true)) break;
          }
        }
      }
    });

    var giCounter = {};
    seq.forEach(function (group) {
      if (items.length >= targetN) return;
      var idx = giNext(group);
      var pats = D.GROUP_PATS[group] || [];
      var pat = pats.length ? pats[idx % pats.length] : null;
      var muscles = groupMuscles(group);

      var inGroup = ctx.pool.filter(function (e) {
        return muscles.indexOf(primaryMuscle(e)) !== -1 && !dayIds[e.id] &&
          initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0 &&
          canPlaceInDay(items, e, ctx.dayOpts, mine);
      });
      var cands = pat ? inGroup.filter(function (e) { return e.pat === pat; }) : [];
      var f1 = fresh(cands, ctx);
      var cTry = f1.length ? f1 : cands;
      var okTry = pickAndTake(cTry, items, dayIds, dayPrimary, ctx, cap, pat ? [pat] : null);
      if (!okTry) {
        var cTry2 = fresh(inGroup, ctx);
        if (!pickAndTake(cTry2, items, dayIds, dayPrimary, ctx, cap, null)) {
          pickAndTake(inGroup, items, dayIds, dayPrimary, ctx, cap, null);
        }
      }
    });
    function giNext(group) {
      var n = giCounter[group] || 0;
      giCounter[group] = n + 1;
      return n;
    }

    /* Добор только до целевого числа упражнений и только выбранными группами. */
    var topGuard = 0;
    while (items.length < targetN && topGuard++ < 16) {
      var beforeN = items.length;
      var extra = ctx.pool.filter(function (e) {
        var pm = primaryMuscle(e);
        return !dayIds[e.id] && mine.indexOf(pm) !== -1 && mine.indexOf(e.g) !== -1 &&
          (dayPrimary[pm] || 0) < groupCap(pm, cap) &&
          initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0 &&
          canPlaceInDay(items, e, ctx.dayOpts, mine);
      });
      var nonAbsExtra = extra.filter(function (e) { return primaryMuscle(e) !== 'abs'; });
      if (nonAbsExtra.length) extra = nonAbsExtra;
      var fExtra = fresh(extra, ctx);
      if (!pickAndTake(fExtra, items, dayIds, dayPrimary, ctx, cap, null) &&
          !pickAndTake(extra, items, dayIds, dayPrimary, ctx, cap, null)) {
        var extraAny = ctx.pool.filter(function (e) {
          return !dayIds[e.id] && canPlaceInDay(items, e, ctx.dayOpts, mine) &&
            initSetsFor(e, scheme(e).sets, ctx, dayPrimary) > 0;
        });
        var anySorted = extraAny.slice().sort(function (a, b) { return pickScore(b, items, ctx, dayPrimary, cap) - pickScore(a, items, ctx, dayPrimary, cap); });
        for (var ai = 0; ai < anySorted.length; ai++) {
          if (forceItemOne(items, dayIds, dayPrimary, ctx, anySorted[ai], [anySorted[ai].pat], true)) break;
        }
      }
      if (items.length === beforeN) break;
    }

    ctx.dayOpts = prevOpts;
    ctx.dayScope = prevScope;
    ctx.strictFresh = prevFresh;
    return orderItems(items);
  }

  function templateSpec(tpl, key) {
    return { key: key, name: tpl.name, scope: null, maxEx: 8, cap: tpl.cap || 2, slots: tpl.slots };
  }

  function anchorsFromDayItems(items) {
    var out = {};
    (items || []).forEach(function (it) {
      var ex = byId(it.exId);
      if (!ex || ex.pat === 'hinge') return;
      if (!it.anchor && !it.pinned) return;
      var pm = primaryMuscle(ex);
      if (!out[pm]) out[pm] = ex.id;
    });
    return out;
  }

  function rpSplits5() {
    var src = (D.METHOD.rp && D.METHOD.rp.splits5) || [];
    var slotPats = {
      A: [['hpush'], ['hpush'], ['chest_iso'], ['chest_iso'], ['triceps'], ['triceps'], ['triceps'], ['core']],
      B: [['vpull', 'hpull'], ['hpull', 'vpull'], ['lat_iso'], ['biceps'], ['biceps'], ['biceps'], ['traps'], ['core']],
      C: [['squat', 'lunge'], ['squat', 'lunge'], ['quad_iso'], ['hinge'], ['ham_iso'], ['glute_iso'], ['calves'], ['core']],
      D: [['vpush'], ['vpush'], ['delt_iso'], ['delt_iso'], ['rear_delt'], ['rear_delt'], ['traps'], ['core']]
    };
    return src.map(function (sp) {
      var c = JSON.parse(JSON.stringify(sp));
      c.rp5 = true;
      c.maxEx = 8;
      var sm = slotPats[c.key];
      if (sm) {
        c.slots = sm.map(function (pats, i) {
          var old = (c.slots && c.slots[i]) || {};
          return { pats: pats.slice(), t: old.t || '' };
        });
      }
      return c;
    });
  }

  /* Сборка недели: существующие основные (якорные) упражнения сохраняются
     в своих днях на весь блок (4–6 недель), остальные места добираются вокруг них.
     opts.newBlock — начать новый блок (старый архивируется в S.blocks);
     opts.fresh — собрать без переноса якорей (полная очистка блока). */
  function generateProgram(opts) {
    opts = opts || {};
    var p = pool();
    if (!p.length) return;
    if (S.program && S.program.deload) endDeload();

    var now = Date.now();
    var prev = opts.fresh ? null : S.program;
    var prevBlock = prev && prev.block ? JSON.parse(JSON.stringify(prev.block)) : null;
    var oldChanges = prevBlock && Array.isArray(prevBlock.anchorChanges) ? prevBlock.anchorChanges : [];
    var prevMode = prev ? (prev.mode || 'auto') : 'auto';

    if (opts.newBlock && prevBlock) {
      if (!Array.isArray(S.blocks)) S.blocks = [];
      prevBlock.endedAt = now;
      prevBlock.sessions = DSE.ProgramGenerator.blockInfo(S, now).sessions;
      S.blocks.unshift(prevBlock);
      if (S.blocks.length > 12) S.blocks.length = 12;
      prevBlock = null;
      oldChanges = [];
      if (opts.freshAnchors) prev = null;
    }

    function anchorsFor(key, name, groups, mode) {
      if (!prev || opts.fresh || prevMode !== mode) return {};
      var oldDay = prev.days.filter(function (d) { return d.key === key; })[0];
      if (!oldDay) return {};
      if (mode === 'auto' && oldDay.name !== name) return {};
      if (mode === 'custom' && (oldDay.groups || []).join(',') !== (groups || []).join(',')) return {};
      return anchorsFromDayItems(oldDay.items);
    }

    function carryPins(daysArr) {
      if (!prev) return;
      daysArr.forEach(function (nd) {
        var od = prev.days.filter(function (x) { return x.key === nd.key; })[0];
        if (!od) return;
        var pinnedIds = [];
        (od.items || []).forEach(function (o) {
          if (o && o.pinned && pinnedIds.indexOf(o.exId) === -1) pinnedIds.push(o.exId);
        });
        nd.items.forEach(function (it) {
          if (it.pinned && pinnedIds.indexOf(it.exId) === -1) pinnedIds.push(it.exId);
          var o0 = od.items.filter(function (x) { return x.exId === it.exId; })[0];
          if (o0 && o0.pinned) it.pinned = true;
        });
        var poolIds = {};
        ctx.pool.forEach(function (e) { poolIds[e.id] = true; });
        pinnedIds.forEach(function (id) {
          var ex = byId(id);
          if (!ex || !poolIds[id] || !isAvailable(ex) || !isPainFree(ex)) return;
          if (nd.items.some(function (it) { return it.exId === id; })) return;
          /* не тащим упражнение, которое уже закреплено/выбрано в другой день недели */
          var usedOtherDay = daysArr.some(function (other) {
            return other !== nd && other.items.some(function (it) { return it.exId === id; });
          });
          if (usedOtherDay) return;
          var item = itemFrom(ex, [ex.pat]);
          item.pinned = true;
          /* сначала пытаемся заменить незакреплённый слот той же мышцы */
          var repIdx = -1;
          for (var i = nd.items.length - 1; i >= 0; i--) {
            var cand = nd.items[i], cex = byId(cand.exId);
            if (!cex || cand.anchor || cand.pinned) continue;
            if (primaryMuscle(cex) === primaryMuscle(ex)) { repIdx = i; break; }
          }
          var maxPinEx = daysArr.length === 5 && daysArr[0] && daysArr[0].rp5 ? 8 : MAX_EX;
          if (repIdx === -1 && nd.items.length >= maxPinEx) {
            for (var j = nd.items.length - 1; j >= 0; j--) {
              if (!nd.items[j].anchor && !nd.items[j].pinned) { repIdx = j; break; }
            }
          }
          if (repIdx !== -1) nd.items[repIdx] = item;
          else if (nd.items.length < maxPinEx) nd.items.push(item);
        });
        nd.items = orderItems(nd.items);
      });
    }

    var ctx = newContext();
    var count = dayCount();
    ctx.totalDays = count;
    var days = [];

    if (S.buildMode === 'custom') {
      var plan = customDaysPlan();
      var hasGroups = plan.some(function (d) { return d.groups.length > 0; });
      if (hasGroups) {
        var used = {};
        plan.forEach(function (d, i) {
          if (!d.groups.length) return;
          var key = 'ABCDE'[i];
          var cname = customDayName(d.groups) || ('День ' + (i + 1));
          ctx.anchors = anchorsFor(key, cname, d.groups, 'custom');
          var citems = buildCustomDay(d.groups, ctx);
          ctx.anchors = null;
          if (!citems.length) return;
          used[key] = true;
          days.push({ key: key, name: cname, groups: d.groups.slice(), items: citems });
        });
        for (var j = 0; j < count && days.length < count; j++) {
          var keyF = 'ABCDE'[j];
          if (used[keyF]) continue;
          var tplF = D.DAY_TEMPLATES[j % D.DAY_TEMPLATES.length];
          var specF = templateSpec(tplF, keyF);
          ctx.anchors = anchorsFor(keyF, tplF.name, null, 'custom');
          var itemsF = buildSplitDay(specF, ctx);
          ctx.anchors = null;
          if (itemsF.length) days.push({ key: keyF, name: tplF.name, items: itemsF });
        }
        if (days.length) {
          days.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
          carryPins(days);
          finalizeWeekVolumeAndDuration(days);
          S.program = finishProgramObject(days, 'custom', prev, prevBlock, oldChanges, now);
          refreshQc(now);
          pushPlanSnapshot('Новая сборка программы (конструктор, ' + S.program.days.length + ' дн.)', now);
          save();
          return;
        }
      }
    }

    /* авто: по методике tvoytrener.com — 2 смежные группы в день,
       по 2–4 упражнения на группу; объём 10–20 подходов в неделю */
    var split = count === 5 ? rpSplits5() : (D.SPLITS[count] || D.SPLITS[3]);
    split.forEach(function (spec, i) {
      if (i >= count) return;
      ctx.anchors = anchorsFor(spec.key, spec.name, null, 'auto');
      ctx.dayIndex = i;
      var items = buildSplitDay(spec, ctx);
      ctx.anchors = null;
      if (items.length) {
        var dObj = { key: spec.key, name: spec.name, items: items };
        if (spec.rp5) dObj.rp5 = true;
        days.push(dObj);
      }
    });
    /* Пересборка без fresh при неизменных входных данных должна быть детерминирована:
       если все упражнения дня из прошлой программы всё ещё доступны, в scope дня и без
       дублей за неделю — сохраняем этот состав (а не перетасовываем слоты по новым якорям). */
    if (!opts.fresh && prev && S.buildMode === 'auto' && prev.mode === 'auto' && prev.goal === S.goal &&
        Array.isArray(prev.days) && days.length && prev.days.length === days.length) {
      var layoutSame = days.every(function (nd, i0) {
        var od0 = prev.days[i0];
        return od0 && od0.key === nd.key && od0.name === nd.name;
      });
      if (layoutSame) {
        var poolArr = pool(), poolOkIds = {};
        poolArr.forEach(function (e) { poolOkIds[e.id] = true; });
        var useLast = usageMaps().last;
        var hingePool = poolArr.filter(function (e) { return e.pat === 'hinge'; });
        var committedSeen = {}, nextItems = [];
        days.forEach(function (nd, i1) {
          var od1 = prev.days[i1], scM = scopeForDay(nd), reused = [], okAll = true, dayIdsN = {}, weekSeen = committedSeen;
          var optsR = dayOptsFromSpec({ name: od1.name, scope: scM, rp5: od1.rp5 });
          (od1.items || []).forEach(function (o) {
            var ex = byId(o.exId);
            if (!ex || ex.pat === 'hinge') return;
            if (weekSeen[ex.id] || dayIdsN[ex.id] || !poolOkIds[ex.id] || !isAvailable(ex) || !isPainFree(ex)) { okAll = false; return; }
            if (!canPlaceInDay(reused, ex, optsR, scM)) { okAll = false; return; }
            dayIdsN[ex.id] = true;
            var nit = JSON.parse(JSON.stringify(o));
            nit.sets = Math.min(effItemCap(nit), Math.max(1, Math.round(isFinite(o.sets) ? o.sets : 1)));
            nit.rir = clamp(Math.round(isFinite(o.rir) ? o.rir : 2), 0, 3);
            reused.push(nit);
          });
          /* hinge не закрепляем: выбираем по LRU из истории — при той же истории выбор
             детерминирован, после новой тренировки наименее использованный вариант меняется. */
          var hpList = hingePool.filter(function (e) {
            return !dayIdsN[e.id] && !weekSeen[e.id] && isAvailable(e) && isPainFree(e) &&
              canPlaceInDay(reused, e, optsR, scM);
          }).sort(function (a, b) {
            var la = isFinite(useLast[a.id]) ? useLast[a.id] : -1e15;
            var lb = isFinite(useLast[b.id]) ? useLast[b.id] : -1e15;
            if (la !== lb) return la - lb;
            return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
          });
          var hpIdx = 0;
          (od1.items || []).forEach(function (o) {
            var ex = byId(o.exId);
            if (!ex || ex.pat !== 'hinge') return;
            while (hpIdx < hpList.length && dayIdsN[hpList[hpIdx].id]) hpIdx++;
            var hp = hpList[hpIdx++];
            if (!hp) { okAll = false; return; }
            dayIdsN[hp.id] = true;
            if (!canPlaceInDay(reused, hp, optsR, scM)) { okAll = false; return; }
            var nitH = itemFrom(hp, [hp.pat]);
            nitH.sets = Math.min(effItemCap(nitH), Math.max(1, Math.round(isFinite(o.sets) ? o.sets : nitH.sets)));
            nitH.rir = clamp(Math.round(isFinite(o.rir) ? o.rir : nitH.rir), 0, 3);
            reused.push(nitH);
          });
          if (!dayItemsPatternOk(reused, optsR)) okAll = false;
          var nonHingeN = (od1.items || []).filter(function (x) { var e0 = byId(x.exId); return e0 && e0.pat !== 'hinge'; }).length;
          if (okAll && reused.length >= 4 && nonHingeN >= 3 && reused.length === (od1.items || []).length) {
            reused.forEach(function (x) { committedSeen[x.exId] = true; });
            nextItems.push(orderItems(reused));
          } else {
            nextItems.push(null);
          }
        });
        days.forEach(function (nd, i2) { if (nextItems[i2]) nd.items = nextItems[i2]; });
      }
    }
    carryPins(days);
    finalizeWeekVolumeAndDuration(days);
    S.program = finishProgramObject(days, 'auto', prev, prevBlock, oldChanges, now);
    refreshQc(now);
    pushPlanSnapshot('Новая сборка программы (авто, ' + S.program.days.length + ' дн.)', now);
    save();
  }

  function finishProgramObject(days, mode, prev, prevBlock, oldChanges, now) {
    var weekMs = 7 * 86400000;
    var bid = 'b' + now, bSeq = 1;
    var blockIds = {};
    (S.blocks || []).forEach(function (b) { if (b && b.id) blockIds[b.id] = true; });
    while (blockIds[bid] || (prev && prev.block && prev.block.id === bid)) bid = 'b' + now + '_' + (bSeq++);
    var block = prevBlock || {
      id: bid, startedAt: now, goal: S.goal,
      anchors: {}, anchorChanges: oldChanges.slice(), reviewSnoozeUntil: 0
    };
    block.goal = S.goal;
    var nextReview = now + D.METHOD.block.minWeeks * weekMs;
    var revAt = prevBlock && prev && prev.reviewAt && prev.reviewAt > now ? prev.reviewAt : nextReview;
    var prog = {
      createdAt: prev && prevBlock ? prev.createdAt : now,
      mode: mode,
      goal: S.goal,
      days: days,
      reviewAt: revAt,
      block: block
    };
    if (prev && isFinite(prev.lastDeloadAt)) prog.lastDeloadAt = prev.lastDeloadAt;
    if (prevBlock && prev && prev.cycle && isFinite(prev.cycle.startedAt)) {
      prog.cycle = { startedAt: prev.cycle.startedAt, weekNum: prev.cycle.weekNum || 1 };
    } else {
      prog.cycle = { startedAt: mondayStart(now), weekNum: 1 };
    }
    /* Восстанавливаем настоящие якоря прошлого состава (не путая их с pinned),
       затем assignAnchors помечает якоря для оставшихся мышц дня. */
    if (prev && prev.mode === mode && Array.isArray(prev.days)) {
      prog.days.forEach(function (d) {
        var od = prev.days.filter(function (x) { return x.key === d.key; })[0];
        if (!od || (mode === 'auto' && od.name !== d.name)) return;
        if (mode === 'custom' && (od.groups || []).join(',') !== (d.groups || []).join(',')) return;
        var map = {};
        (od.items || []).forEach(function (o) {
          var oex = byId(o.exId);
          if (o.anchor && oex && oex.pat !== 'hinge') map[primaryMuscle(oex)] = o.exId;
        });
        d.items.forEach(function (it) {
          var ex = byId(it.exId);
          if (!ex || ex.pat === 'hinge') { it.anchor = false; return; }
          it.anchor = map[primaryMuscle(ex)] === it.exId;
        });
      });
    }
    var rirFloor = 1;
    try {
      var lvF = DSE.UserProfile.assess(S).level;
      rirFloor = lvF === 'beginner' ? 2 : (lvF === 'intermediate' ? 1 : 0);
    } catch (eR) {}
    prog.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!DSE.validTrole(it.trole)) it.trole = DSE.troleFor(ex);
        if (!isFinite(it.rir)) it.rir = rirForItem(ex, null, S);
        it.rir = clamp(Math.max(Math.round(it.rir), rirFloor), 0, 3);
      });
    });
    DSE.ProgramGenerator.assignAnchors(prog, true);
    prog.days.forEach(function (d) { d.items = orderItems(d.items); });
    return prog;
  }


  /* ---- Ротация недели (новый круг) ----
     Закреплённые булавкой упражнения остаются всегда. Из обычных упражнений
     переносится максимум ОДНА база дня — и только иногда (около 40% случаев,
     никогда два раза подряд). Всё остальное заменяется на давно не делавшееся. */
  var ROT_MAIN_BASE_PATS = ['squat', 'lunge', 'hpull', 'vpull', 'hpush', 'vpush'];

  function shouldKeepBaseThisTime(seedNum, dayIndex) {
    var ph = (((seedNum + (dayIndex || 0) * 2) % 5) + 5) % 5;
    return ph === 1 || ph === 3; /* {1,3} mod 5 — никогда не соседние значения */
  }

  function specForRotatedDay(d, allDays) {
    var n = allDays.length;
    if (d.rp5 || n === 5) {
      var r5 = rpSplits5();
      for (var i = 0; i < r5.length; i++) if (r5[i].key === d.key) return r5[i];
      if (n === 5) return r5[0];
    }
    var list = D.SPLITS[n] || D.SPLITS[3];
    for (var j = 0; j < list.length; j++) if (list[j].key === d.key && list[j].name === d.name) return list[j];
    for (var k = 0; k < list.length; k++) if (list[k].key === d.key) return list[k];
    return {
      key: d.key, name: d.name, scope: scopeForDay(d), maxEx: 8, cap: 3,
      slots: (d.items || []).map(function (it) { var ex = byId(it.exId); return { pats: ex ? [ex.pat] : ['core'], t: '' }; })
    };
  }

  function pickKeptForDay(d, opts, scope, poolIds, keepBaseFlag) {
    var keep = [], keepIds = {};
    function tryAdd(it, asAnchor) {
      if (!it || keepIds[it.exId]) return;
      var ex = byId(it.exId);
      if (!ex || !poolIds[ex.id] || !isAvailable(ex) || !isPainFree(ex)) return;
      if (scope && !inScope(ex, scope)) return;
      if (opts.mine && (opts.mine.indexOf(ex.g) === -1 || opts.mine.indexOf(primaryMuscle(ex)) === -1)) return;
      var copy = JSON.parse(JSON.stringify(it));
      if (asAnchor && ex.pat !== 'hinge') { copy.anchor = true; copy.role = 'anchor'; }
      keep.push(copy);
      keepIds[it.exId] = true;
    }
    (d.items || []).forEach(function (it) { if (it.pinned) tryAdd(it, false); });
    if (keepBaseFlag) {
      var best = null, bestRank = null;
      (d.items || []).forEach(function (it, idx) {
        if (keepIds[it.exId]) return;
        var ex = byId(it.exId);
        if (!ex || !isBase(ex) || ROT_MAIN_BASE_PATS.indexOf(ex.pat) === -1) return;
        var rank = [(it.anchor ? 0 : 1), idx];
        if (!bestRank || rank[0] < bestRank[0] || (rank[0] === bestRank[0] && rank[1] < bestRank[1])) {
          best = it; bestRank = rank;
        }
      });
      if (best) tryAdd(best, true);
    }
    return keep;
  }

  function ensureKeptInItems(items, keep, opts, scope) {
    var keepMap = {};
    keep.forEach(function (k) { keepMap[k.exId] = true; });
    keep.forEach(function (k) {
      var kEx = byId(k.exId);
      if (!kEx) return;
      if (scope && !inScope(kEx, scope)) return;
      if (opts.mine && (opts.mine.indexOf(kEx.g) === -1 || opts.mine.indexOf(primaryMuscle(kEx)) === -1)) return;
      var foundIdx = -1;
      items.forEach(function (it, i) { if (it.exId === k.exId) foundIdx = i; });
      if (foundIdx !== -1) {
        if (k.pinned) items[foundIdx].pinned = true;
        if (k.anchor && kEx.pat !== 'hinge') { items[foundIdx].anchor = true; items[foundIdx].role = 'anchor'; }
        return;
      }
      var nk = itemFrom(kEx, [kEx.pat]);
      nk.sets = clamp(Math.round(isFinite(k.sets) ? k.sets : nk.sets), 1, effItemCap(nk));
      nk.rir = clamp(Math.round(isFinite(k.rir) ? k.rir : nk.rir), 0, 3);
      nk.pinned = !!k.pinned;
      nk.anchor = !!k.anchor && kEx.pat !== 'hinge';
      nk.role = nk.anchor ? 'anchor' : (isBase(kEx) ? 'base' : 'iso');
      if (!items.length) { items.push(nk); return; }
      var slots = [];
      items.forEach(function (it, idx) {
        if (keepMap[it.exId]) return;
        var ex = byId(it.exId);
        if (!ex) return;
        var s = 0;
        if (ex.pat === kEx.pat) s -= 40;
        if (primaryMuscle(ex) === primaryMuscle(kEx)) s -= 25;
        else if (ex.g === kEx.g) s -= 10;
        if (isBase(ex) === isBase(kEx)) s -= 5;
        if (it.anchor && !it.pinned) s += 3;
        slots.push({ idx: idx, s: s });
      });
      slots.sort(function (a, b) { return a.s - b.s || a.idx - b.idx; });
      for (var si = 0; si < slots.length; si++) {
        var idx2 = slots[si].idx;
        var trial = items.slice();
        trial.splice(idx2, 1);
        var full = items.slice();
        full.splice(idx2, 1, nk);
        if (!canPlaceInDay(trial, kEx, opts, scope)) continue;
        if (!dayItemsPatternOk(full, opts)) continue;
        items = full;
        break;
      }
    });
    return items;
  }

  function buildRotatedDayItems(d, allDays, mode, ctx) {
    var isCustom = mode === 'custom' && d.groups && d.groups.length;
    var opts, scope, spec = null;
    if (isCustom) {
      opts = customDayOpts(d.groups);
      scope = musclesOf(migrateGroups(d.groups));
    } else {
      spec = specForRotatedDay(d, allDays);
      opts = dayOptsFromSpec(spec);
      scope = spec.scope || scopeForDay(d);
    }
    var poolIds = {};
    ctx.pool.forEach(function (e) { poolIds[e.id] = true; });
    var wr = ctx.weekRotate || {};
    var keepBaseFlag = shouldKeepBaseThisTime(wr.seedNum !== undefined ? wr.seedNum : 0, ctx.dayIndex || 0);
    var keep = pickKeptForDay(d, opts, scope, poolIds, keepBaseFlag);

    var prevAnch = ctx.anchors, prevIdx = ctx.dayIndex;
    ctx.anchors = {};
    if (ctx.dayIndex === undefined || ctx.dayIndex === null) ctx.dayIndex = 0;
    var items;
    if (isCustom) items = buildCustomDay(d.groups, ctx);
    else items = buildSplitDay(spec, ctx);
    ctx.anchors = prevAnch;
    ctx.dayIndex = prevIdx;

    var builderItems = items.slice();
    items = ensureKeptInItems(items, keep, opts, scope);
    if (!dayItemsPatternOk(items, opts)) items = builderItems;

    var keepMap = {};
    keep.forEach(function (k) { keepMap[k.exId] = k; });
    items.forEach(function (it) {
      var ex = byId(it.exId);
      var k = keepMap[it.exId];
      if (k && ex) {
        it.pinned = !!k.pinned || !!it.pinned;
        it.anchor = !!(k.anchor && ex.pat !== 'hinge');
        it.role = it.anchor ? 'anchor' : (isBase(ex) ? 'base' : 'iso');
      } else {
        it.pinned = false;
        it.anchor = false;
        if (ex) it.role = isBase(ex) ? 'base' : 'iso';
      }
      ctx.exUse[it.exId] = Math.max(1, ctx.exUse[it.exId] || 0);
    });
    return items;
  }

  function applyRirAndAnchorsAfterRotate(ts) {
    var prog = S.program;
    var rirFloor = 1;
    try {
      var lv = DSE.UserProfile.assess(S).level;
      rirFloor = lv === 'beginner' ? 2 : (lv === 'intermediate' ? 1 : 0);
    } catch (e) {}
    prog.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!DSE.validTrole(it.trole)) it.trole = DSE.troleFor(ex);
        if (!isFinite(it.rir)) it.rir = rirForItem(ex, null, S);
        it.rir = clamp(Math.max(Math.round(it.rir), rirFloor), 0, 3);
      });
    });
    if (window.DSE && DSE.ProgramGenerator) {
      DSE.ProgramGenerator.assignAnchors(prog, true);
    }
    prog.days.forEach(function (d) { d.items = orderItems(d.items); });
  }

  function rotateCurrentWeek(ts, advanceWeek, opts) {
    opts = opts || {};
    var manual = !!opts.manual;
    var prev = S.program;
    if (!prev || !Array.isArray(prev.days) || !prev.days.length) return null;
    var oldCyc = ensureCycle(ts);
    var fromWeek = oldCyc.weekNum || 1;
    var mode = prev.mode || S.buildMode || 'auto';
    var seq = (prev.rotSeq || 0) + 1;
    var ctx = newContext();
    var usedLast = {};
    prev.days.forEach(function (d) { (d.items || []).forEach(function (it) { usedLast[it.exId] = true; }); });
    S.history.forEach(function (h) {
      if (h.ts >= oldCyc.startedAt - 7 * 86400000) (h.entries || []).forEach(function (e) { usedLast[e.exId] = true; });
    });
    ctx.weekRotate = { now: ts, usedLast: usedLast, manual: manual, seq: seq, seedNum: manual ? seq : fromWeek, seen: null };

    var rotSeenNext = manual ? {} : (prev.rotSeen || null);
    var oldItemsByKey = {};
    prev.days.forEach(function (d) { oldItemsByKey[d.key] = d.items.map(function (it) { return it.exId; }); });
    var days = prev.days.map(function (d, i) {
      var nd = { key: d.key, name: d.name, items: [] };
      if (d.groups) nd.groups = d.groups.slice();
      if (d.rp5) nd.rp5 = true;
      ctx.dayIndex = i;
      var seenForDay = null;
      if (manual) {
        seenForDay = JSON.parse(JSON.stringify((prev.rotSeen && prev.rotSeen[d.key]) || {}));
        (d.items || []).forEach(function (it) { seenForDay[it.exId] = seq - 1; });
        for (var sk in seenForDay) if (Object.prototype.hasOwnProperty.call(seenForDay, sk) && (seq - seenForDay[sk]) > 5) delete seenForDay[sk];
        ctx.weekRotate.seen = seenForDay;
      } else {
        ctx.weekRotate.seen = null;
      }
      nd.items = buildRotatedDayItems(d, prev.days, mode, ctx);
      if (manual) {
        nd.items.forEach(function (it) { seenForDay[it.exId] = seq; });
        rotSeenNext[d.key] = seenForDay;
      }
      return nd;
    });
    ctx.dayIndex = null;
    ctx.weekRotate = null;
    finalizeWeekVolumeAndDuration(days);

    S.program.days = days;
    if (manual) {
      S.program.rotSeq = seq;
      S.program.rotSeen = rotSeenNext;
    }
    if (advanceWeek) {
      S.program.cycle = { startedAt: ts + 1, weekNum: fromWeek + 1 };
    }
    applyRirAndAnchorsAfterRotate(ts);

    var changes = days.map(function (d) {
      var before = {};
      (oldItemsByKey[d.key] || []).forEach(function (id) { before[id] = true; });
      var added = d.items.filter(function (it) { return !before[it.exId]; }).map(function (it) { var ex = byId(it.exId); return ex ? ex.n : it.exId; });
      return { key: d.key, name: d.name, added: added, count: added.length };
    });
    return { fromWeek: fromWeek, toWeek: advanceWeek ? fromWeek + 1 : fromWeek, days: days.length, changes: changes };
  }

  function rotateWeekNow() {
    if (!S.program || !S.program.days || !S.program.days.length) return false;
    if (S.program.deload) { generateProgram({ preserveAnchors: true }); return true; }
    rotateCurrentWeek(Date.now(), false, { manual: true });
    refreshQc(Date.now());
    save();
    return true;
  }

  function rotateDayNow(key) {
    if (!S.program || !S.program.days) return false;
    var d = S.program.days.filter(function (x) { return x.key === key; })[0];
    if (!d) return false;
    if (S.program.deload) { regenerateDay(key); return true; }
    var mode = S.program.mode || S.buildMode || 'auto';
    var seq = (S.program.rotSeq || 0) + 1;
    var ctx = newContext();
    var usedLast = {};
    (d.items || []).forEach(function (it) { usedLast[it.exId] = true; });
    var seenForDay = JSON.parse(JSON.stringify((S.program.rotSeen && S.program.rotSeen[key]) || {}));
    (d.items || []).forEach(function (it) { seenForDay[it.exId] = seq - 1; });
    for (var sk in seenForDay) if (Object.prototype.hasOwnProperty.call(seenForDay, sk) && (seq - seenForDay[sk]) > 5) delete seenForDay[sk];
    ctx.weekRotate = { now: Date.now(), usedLast: usedLast, manual: true, seq: seq, seedNum: seq, seen: seenForDay };
    S.program.days.forEach(function (o) {
      if (o === d) return;
      (o.items || []).forEach(function (it) { ctx.exUse[it.exId] = (ctx.exUse[it.exId] || 0) + 1; });
    });
    ctx.dayIndex = S.program.days.indexOf(d);
    var items = buildRotatedDayItems(d, S.program.days, mode, ctx);
    items.forEach(function (it) { seenForDay[it.exId] = seq; });
    if (!S.program.rotSeen) S.program.rotSeen = {};
    S.program.rotSeen[key] = seenForDay;
    S.program.rotSeq = seq;
    ctx.weekRotate = null;
    ctx.dayIndex = null;
    d.items = items;
    adjustSingleDayVolumeDuration(d, S.program.days);
    d.items = orderItems(d.items);
    applyRirAndAnchorsAfterRotate(Date.now());
    refreshQc(Date.now());
    save();
    return true;
  }

  function regenerateDay(key) {
    if (!S.program) return;
    var day = S.program.days.filter(function (d) { return d.key === key; })[0];
    if (!day) return;
    var ctx = newContext();
    ctx.anchors = anchorsFromDayItems(day.items);
    S.program.days.forEach(function (d) {
      if (d.key === key) return;
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex) return;
        ctx.exUse[ex.id] = (ctx.exUse[ex.id] || 0) + 1;
        addVolume(ctx.vol, ex, it.sets, ctx.dirVol);
      });
    });
    var items;
    if (S.program.mode === 'custom' && day.groups && day.groups.length) {
      items = buildCustomDay(day.groups, ctx);
    } else {
      var useRp5 = day.rp5 || (S.program.mode === 'auto' && dayCount() === 5);
      var split = useRp5 ? rpSplits5() : (D.SPLITS[dayCount()] || D.SPLITS[3]);
      var spec = split.filter(function (s) { return s.key === key && s.name === day.name; })[0] ||
        split.filter(function (s) { return s.key === key; })[0] ||
        { key: key, name: day.name, scope: null, maxEx: 8, slots: [] };
      items = buildSplitDay(spec, ctx);
    }
    ctx.anchors = null;
    var prevAnch = {};
    (day.items || []).forEach(function (oldIt) {
      var oex = byId(oldIt.exId);
      if (oldIt.anchor && oex && oex.pat !== 'hinge') prevAnch[primaryMuscle(oex)] = oldIt.exId;
      items.forEach(function (it) { if (it.exId === oldIt.exId && oldIt.pinned) it.pinned = true; });
    });
    items.forEach(function (it) {
      var ex = byId(it.exId);
      it.anchor = !!(ex && ex.pat !== 'hinge' && prevAnch[primaryMuscle(ex)] === it.exId);
    });
    if (items.length) {
      day.items = orderItems(items);
      if (S.program.deload) {
        /* В разгрузке balanceVolume не запускаем — он вернул бы срезанные подходы.
           В deloadBackup пишем НЕсрезанные значения нового состава дня, чтобы
           endDeload вернул рабочий объём именно этих упражнений. */
        var bkp = Array.isArray(S.program.deloadBackup) ? S.program.deloadBackup : [];
        S.program.deloadBackup = bkp;
        var bd = bkp.filter(function (x) { return x && x.key === day.key; })[0];
        var uncut = day.items.map(function (it) {
          var o = { exId: it.exId, sets: it.sets };
          if (isFinite(it.rir)) o.rir = it.rir;
          return o;
        });
        if (bd) bd.sets = uncut; else bkp.push({ key: day.key, sets: uncut });
        day.items.forEach(function (it) {
          it.sets = DSE.cutSetsFor(it.sets, S.program.deload.pct);
          it.rir = Math.min(5, Math.max(isFinite(it.rir) ? it.rir : 0, D.METHOD.deload.minRir));
        });
      }
      DSE.ProgramGenerator.assignAnchors(S.program, true);
      if (!S.program.deload) {
        adjustSingleDayVolumeDuration(day, S.program.days);
      }
    }
    refreshQc();
    save();
  }

  function pruneProgram() {
    if (!S.program) return;
    var sel = {};
    S.selected.forEach(function (id) { sel[id] = true; });
    S.program.days.forEach(function (d) {
      d.items = d.items.filter(function (it) {
        var ex = byId(it.exId);
        return !!ex && sel[it.exId] && isPainFree(ex) && isAvailable(ex);
      });
    });
    S.program.days = S.program.days.filter(function (d) { return d.items.length; });
    if (!S.program.days.length) S.program = null;
    else DSE.ProgramGenerator.syncAnchors(S.program);
    refreshQc();
    save();
  }

  /* ---------------- разгрузка и обзор блока (адаптивная методика v.1.04) ----------------
     Разгрузка запускается по накопленной усталости (DSE.DeloadEngine), а не по
     календарю; срез подходов 30–50% (по умолчанию 40%), ручной запуск всегда доступен.
     Обзор блока мягкий: через 4–6 недель с учётом тренировок, без принуждения. */

  function reviewAt() {
    return Date.now() + D.METHOD.block.minWeeks * 7 * 86400000;
  }

  function needsReview() {
    if (!S.program) return false;
    var base = (S.program.block && S.program.block.startedAt) || S.program.createdAt || Date.now();
    var at = S.program.reviewAt || (base + D.METHOD.block.minWeeks * 7 * 86400000);
    if (Date.now() >= at) {
      /* если пользователь отложил обзор — уважаем отсрочку */
      if (S.program.block && isFinite(S.program.block.reviewSnoozeUntil) &&
          Date.now() < S.program.block.reviewSnoozeUntil) return false;
      return true;
    }
    return DSE.ProgramGenerator.needsBlockReview(S, Date.now());
  }

  function needsDeload() {
    if (!S.program) return false;
    return DSE.DeloadEngine.evaluate(S, Date.now()).needed;
  }

  function deloadState() {
    return DSE.DeloadEngine.state(S, Date.now());
  }

  function startDeload(opts) {
    DSE.DeloadEngine.start(S, opts || {}, Date.now());
    refreshQc();
    save();
  }

  function endDeload() {
    var r = DSE.DeloadEngine.end(S, Date.now());
    if (r) { refreshQc(); save(); }
    return r;
  }

  /* ---------------- progression ---------------- */

  function stepFor(ex) { return D.STEP[ex.eq] || 0; }

  function lastEntry(exId) {
    var id = canonId(exId);
    for (var i = 0; i < S.history.length; i++) {
      var es = (S.history[i].entries || []).filter(function (e) { return canonId(e.exId) === id; });
      if (es.length) return es[0];
    }
    return null;
  }

  function weightFor(exId) {
    var w = S.weights[canonId(exId)];
    return w && typeof w.w === 'number' ? w.w : 0;
  }

  function exerciseSeries(exId) {
    var id = canonId(exId), out = [];
    for (var i = S.history.length - 1; i >= 0; i--) {
      var es = (S.history[i].entries || []).filter(function (e) {
        return canonId(e.exId) === id && Array.isArray(e.sets) && e.sets.length;
      });
      if (es.length) {
        var maxW = Math.max.apply(null, es[0].sets.map(function (s) { return Number(s.w) || 0; }));
        out.push(isFinite(maxW) ? maxW : 0);
      }
    }
    return out;
  }

  function mondayStart(now) {
    var d = new Date(isFinite(now) ? now : Date.now());
    var start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start.getTime();
  }

  function ensureCycle(now) {
    if (!S.program) return null;
    if (!S.program.cycle || !isFinite(S.program.cycle.startedAt)) {
      S.program.cycle = { startedAt: mondayStart(now), weekNum: 1 };
    }
    if (!isFinite(S.program.cycle.weekNum) || S.program.cycle.weekNum < 1) S.program.cycle.weekNum = 1;
    return S.program.cycle;
  }

  function weekCount() {
    var dk = doneKeysThisWeek(), n = 0;
    if (S.program && Array.isArray(S.program.days) && S.program.days.length) {
      var keys = {};
      S.program.days.forEach(function (d) {
        if (!keys[d.key]) { keys[d.key] = true; if (dk[d.key]) n++; }
      });
      return n;
    }
    Object.keys(dk).forEach(function (k) { if (dk[k]) n++; });
    return n;
  }

  function doneKeysThisWeek() {
    var seen = {};
    var c = S.program && S.program.cycle;
    if (c && isFinite(c.startedAt)) {
      S.history.forEach(function (h) { if (h.ts >= c.startedAt) seen[h.dayKey] = true; });
    } else {
      S.history.forEach(function (h) { if (sameWeek(h.ts)) seen[h.dayKey] = true; });
    }
    return seen;
  }

  function nextDay() {
    if (!S.program || !S.program.days.length) return null;
    var dk = doneKeysThisWeek();
    for (var i = 0; i < S.program.days.length; i++) {
      if (!dk[S.program.days[i].key]) return S.program.days[i];
    }
    return S.program.days[0];
  }

  /* ---------------- session ---------------- */

  function startSession(day, now) {
    if (typeof day === 'string' && S.program && Array.isArray(S.program.days)) {
      var dk = day;
      day = S.program.days.filter(function (d) { return d.key === dk; })[0];
    }
    if (!day || !Array.isArray(day.items)) return;
    var ts = isFinite(now) ? now : Date.now();
    var dst = deloadState();
    var isDl = !!(dst && dst.active);
    var bw = null;
    try { bw = DSE.AdaptationEngine.beforeWorkout(S, day, ts, {}); } catch (e) { bw = null; }
    var rawItems = (bw && Array.isArray(bw.items)) ? bw.items : day.items;
    var seenEx = {}, items = [];
    rawItems.forEach(function (it) {
      if (!it || seenEx[it.exId]) return;
      var ex = byId(it.exId);
      if (!ex || !isAvailable(ex) || !isPainFree(ex)) return;
      seenEx[it.exId] = true;
      items.push(it);
    });
    var entries = items.map(function (it) {
      var ex = byId(it.exId);
      var cid = canonId(it.exId);
      var wRec = S.weights[cid] || S.weights[it.exId];
      var w = (wRec && typeof wRec.w === 'number' && isFinite(wRec.w)) ? wRec.w : (D.DEFAULT_W[ex.eq] || 0);
      var startR = DSE.ProgressionEngine.nextReps(S, it.exId, it);
      if (!isFinite(startR) || startR <= 0) startR = isFinite(it.lo) ? it.lo : 8;
      var lo = isFinite(it.lo) ? it.lo : 6;
      var hi = isFinite(it.hi) ? it.hi : Math.max(lo, 12);
      var rest = isFinite(it.rest) ? it.rest : restFor(lo, hi, isBase(ex));
      var sets = isFinite(it.sets) && it.sets > 0 ? Math.round(it.sets) : 3;
      var itRir = isFinite(it.rir) ? clamp(Math.round(it.rir), 0, 3) : 2;
      var tRir = isFinite(it.targetRir) ? it.targetRir : (isFinite(it.rir) ? it.rir : 2);
      var eDl = !!(isDl || it.deload || (it.sets && S.program && S.program.deload));
      return {
        exId: it.exId,
        sets: sets, plannedSets: sets, lo: lo, hi: hi, rest: rest,
        rir: itRir,
        targetRir: tRir,
        trole: DSE.validTrole(it.trole) ? it.trole : DSE.troleFor(ex),
        role: it.role || (ex && isBase(ex) ? 'base' : 'iso'),
        anchor: !!it.anchor,
        startReps: startR,
        prev: w,
        weight: w,
        comment: '',
        deload: eDl,
        rows: Array.apply(null, Array(sets)).map(function () {
          return { w: w, r: startR, done: false };
        })
      };
    });
    var notes = [];
    if (bw && Array.isArray(bw.notes)) {
      bw.notes.forEach(function (n0) {
        var n = String(n0 || '');
        if (!n) return;
        if (S.settings && S.settings.rirEnabled === false) n = n.replace(/RIR/g, 'запас');
        if (notes.indexOf(n) === -1) notes.push(n);
      });
    }
    S.active = {
      dayKey: day.key, name: day.name, startedAt: ts, deload: isDl, feel: null,
      comment: '', recovery: null, soreness: null, adaptNotes: notes,
      adaptDecisions: bw && Array.isArray(bw.decisions) ? bw.decisions.slice() : [],
      entries: entries
    };
    UI.pendingFeel = null;
    save();
    go('session');
  }

  function sessionStats() {
    var total = 0, done = 0;
    if (!S.active) return { total: 0, done: 0 };
    S.active.entries.forEach(function (e) {
      total += (e.plannedSets || e.sets || e.rows.length);
      done += e.rows.filter(function (r) { return r.done; }).length;
    });
    return { total: total, done: done };
  }

  var histSeq = 0;

  function finishSession(now) {
    var a = S.active;
    if (!a || !Array.isArray(a.entries)) return;
    var doneAll = [];
    a.entries.forEach(function (e) {
      (e.rows || []).forEach(function (r) { if (r.done) doneAll.push(r); });
    });
    if (!doneAll.length) {
      if (!confirm('Ни одного подхода не отмечено. Выйти без сохранения?')) return;
      S.active = null; UI.pendingFeel = null; UI.rest = null; save(); go('program'); return;
    }

    var ts = isFinite(now) ? now : Date.now();
    var feel = DSE.validFeel(UI.pendingFeel) ? UI.pendingFeel : (DSE.validFeel(a.feel) ? a.feel : null);
    var bumps = [], backoffs = [], holds = [], volume = 0, entries = [], painfulIds = [];

    a.entries.forEach(function (e) {
      var rows = Array.isArray(e.rows) ? e.rows : [];
      var doneRows = rows.filter(function (r) { return r.done; });
      if (!doneRows.length) return;
      var ex = byId(e.exId);
      var maxW = Math.max.apply(null, doneRows.map(function (r) { return Number(r.w) || 0; }));
      var maxR = Math.max.apply(null, doneRows.map(function (r) { return Number(r.r) || 0; }));
      doneRows.forEach(function (r) { volume += (Number(r.w) || 0) * (Number(r.r) || 0); });

      var planned = (typeof e.plannedSets === 'number' && e.plannedSets > 0) ? e.plannedSets :
        (typeof e.sets === 'number' && e.sets > 0 ? e.sets : doneRows.length);
      var step = ex ? stepFor(ex) : 0;
      var isBw = step === 0;
      var wRec0 = (S.weights[e.exId] && typeof S.weights[e.exId] === 'object') ? S.weights[e.exId] :
        ((S.weights[canonId(e.exId)] && typeof S.weights[canonId(e.exId)] === 'object') ? S.weights[canonId(e.exId)] : {});
      var prevW = (typeof wRec0.w === 'number' && isFinite(wRec0.w)) ? wRec0.w : maxW;
      var targetRir = (typeof e.targetRir === 'number' && isFinite(e.targetRir)) ? e.targetRir :
        (typeof e.rir === 'number' && isFinite(e.rir) ? e.rir : (ex ? DSE.TrainingMethod.targetRirFor(ex, S.goal) : 2));
      var lo = typeof e.lo === 'number' && isFinite(e.lo) ? e.lo : 1;
      var hi = typeof e.hi === 'number' && isFinite(e.hi) && e.hi >= lo ? e.hi : lo;

      var hSets = doneRows.map(function (r) { return DSE.WorkoutLogger.cleanSet(r); });

      var res = DSE.ProgressionEngine.decide({
        ex: ex, prevW: prevW, workW: maxW, lo: lo, hi: hi,
        plannedSets: planned, targetRir: targetRir,
        doneRows: hSets, feel: feel, deload: !!e.deload || !!a.deload,
        manualW: !!(wRec0 && wRec0.manual) || !!e.manualW,
        priorBelowLo: step > 0 ? DSE.ProgressionEngine.priorBelowLo(S, e.exId, maxW, lo) : 0,
        blockId: S.program && S.program.block && S.program.block.id,
        now: ts
      });

      var entryPain = !!e.pain || (Array.isArray(S.pain) && S.pain.indexOf(e.exId) !== -1);
      var manualProtected = !!(wRec0 && wRec0.manual) || !!e.manualW;
      var deloadNow = !!e.deload || !!a.deload || !!(S.program && S.program.deload);
      var recEval = null;
      try { recEval = DSE.RecoveryMonitor.evaluate(S, ts); } catch (eRec) {}
      var recBad = !(recEval && (recEval.code === 'good' || recEval.code === 'normal'));
      var autoModeNow = (S.settings && S.settings.autoMode) === 'auto';
      var confirmedBump = res.action === 'bump' && !manualProtected && !deloadNow && !entryPain && !recBad && step > 0 && !isBw;
      if (res.action === 'bump' && !confirmedBump) {
        res = Object.assign({}, res, {
          action: 'hold',
          state: entryPain ? 'pain' : (deloadNow ? 'deload' : (recBad ? 'fatigued' : 'stable')),
          w: prevW,
          to: prevW,
          nextReps: (typeof res.nextReps === 'number' && isFinite(res.nextReps)) ? res.nextReps : lo,
          reason: (res.reason || 'Повышение веса отложено.') + ' Повышение веса не применено: ' +
            (manualProtected ? 'вес отмечен как ручной' : (deloadNow ? 'разгрузка/делоад' : (entryPain ? 'отмечена боль/дискомфорт' : (recBad ? 'восстановление недостаточное' : 'нет подтверждения безопасной прогрессии')))) + '.'
        });
      }
      /* В auto безопасное повышение веса применяет AdaptationEngine.applyDecision после assess().
         Здесь фиксируем только удержание/откат, чтобы не было двойного +шаг. */
      if (autoModeNow && res.action === 'bump' && confirmedBump) {
        res = Object.assign({}, res, { action: 'hold', w: prevW, to: prevW, state: res.state || 'stable' });
      }

      var savedW = isBw ? 0 : (typeof res.w === 'number' && isFinite(res.w) ? res.w : maxW);
      var histW = Array.isArray(wRec0.history) ? wRec0.history.slice() : [];
      histW.push({ ts: ts, from: res.from, to: savedW, action: res.action, reason: res.reason });
      var capLog = (D.METHOD.progression && D.METHOD.progression.maxWeightLog) || 40;
      if (histW.length > capLog) histW = histW.slice(histW.length - capLog);
      var wObj = {
        w: savedW, r: maxR, wave: 0, targetR: res.nextReps, history: histW
      };
      if (wRec0 && wRec0.manual) wObj.manual = true;
      S.weights[e.exId] = wObj;
      if (!S.progress || typeof S.progress !== 'object') S.progress = {};
      S.progress[e.exId] = { targetR: res.nextReps, state: res.state, updatedAt: ts };

      if (res.action === 'bump') {
        bumps.push({ exId: e.exId, from: res.from, to: savedW, reason: res.reason });
      } else if (res.action === 'backoff') {
        backoffs.push({ exId: e.exId, from: res.from, to: savedW, reason: res.reason });
      } else {
        holds.push({ exId: e.exId, from: res.from, to: savedW, nextReps: res.nextReps, action: res.action, reason: res.reason });
      }

      var he = {
        exId: e.exId,
        plannedSets: planned,
        sets: hSets,
        targetRir: targetRir,
        lo: lo,
        hi: hi,
        role: e.role || (ex && isBase(ex) ? 'base' : 'iso'),
        trole: DSE.validTrole(e.trole) ? e.trole : DSE.troleFor(ex),
        doneSets: hSets.length,
        completedAll: doneRows.length >= planned,
        comment: String(e.comment || '')
      };
      if (e.pain === true) { he.pain = true; if (painfulIds.indexOf(e.exId) === -1) painfulIds.push(e.exId); }
      if (e.manualW === true || (wRec0 && wRec0.manual)) he.manualW = true;
      entries.push(he);
    });

    var dur = Math.max(0, Math.round((ts - (a.startedAt || ts)) / 1000));
    var h = {
      id: 'h' + ts + '_' + (++histSeq),
      ts: ts,
      dayKey: a.dayKey,
      dayName: a.name,
      duration: dur,
      volume: Math.round(volume),
      entries: entries,
      prog: { bumps: bumps, holds: holds, backoffs: backoffs },
      feel: feel,
      doneSets: doneAll.length,
      comment: String(a.comment || '')
    };
    if (isFinite(a.recovery)) h.recovery = a.recovery;
    if (isFinite(a.soreness)) h.soreness = a.soreness;
    S.history.unshift(h);
    if (S.history.length > 500) S.history.length = 500;

    S.active = null;
    UI.pendingFeel = null;
    UI.rest = null;
    if (isFinite(a.soreness)) S.soreness = a.soreness;

    painfulIds.forEach(function (pid) {
      addPain(pid, { reason: 'Отмечено в тренировке' }, ts);
    });

    try { DSE.MesocycleTracker.recordSession(S, h, ts); } catch (e1) {}
    var ar = { mode: (S.settings && S.settings.autoMode) || 'recommend', decisions: [], pending: S.adaptPending || [], applied: [] };
    try {
      ar = DSE.AdaptationEngine.afterWorkout(S, ts, { source: 'workout' }) || ar;
    } catch (e2) {}
    var recEv = null;
    try { recEv = DSE.RecoveryMonitor.evaluate(S, ts); } catch (e3) {}
    if (!recEv) recEv = { code: 'normal', label: 'Норма', reasons: [], actions: [] };
    S.recovery = { code: recEv.code, label: recEv.label, score: recEv.score, at: ts };

    var circleSummary = null;
    try {
      if (S.program && Array.isArray(S.program.days) && S.program.days.length && a.dayKey) {
        var cyc = ensureCycle(ts);
        var dks = doneKeysThisWeek();
        var allDone = S.program.days.every(function (d) { return !!dks[d.key]; });
        if (allDone) {
          var fromW = cyc.weekNum || 1;
          var dlSt = deloadState();
          var isDl = !!(S.program.deload && dlSt && dlSt.active);
          if (isDl) {
            cyc.startedAt = ts + 1;
            cyc.weekNum = fromW + 1;
            circleSummary = { fromWeek: fromW, toWeek: fromW + 1, deloadKept: true, days: S.program.days.length, changes: [] };
          } else {
            circleSummary = rotateCurrentWeek(ts, true);
          }
        }
      }
    } catch (eCyc) { circleSummary = null; }

    refreshQc(ts);
    save();
    UI.summary = {
      duration: dur, volume: Math.round(volume), sets: doneAll.length,
      bumps: bumps, holds: holds, backoffs: backoffs, name: a.name,
      historyId: h.id, feel: feel,
      comment: String(a.comment || ''),
      deloadAdvice: DSE.DeloadEngine.evaluate(S, ts),
      blockInfo: DSE.ProgramGenerator.blockInfo(S, ts),
      decisions: ar.decisions || [],
      pending: ar.pending || [],
      applied: ar.applied || [],
      mode: ar.mode || 'recommend',
      recovery: recEv,
      circle: circleSummary,
      adaptNotes: a.adaptNotes || []
    };
    if (navigator.vibrate) { try { navigator.vibrate([18, 45, 22]); } catch (e) {} }
    go('finish');
  }

  function setSetRpe(si, ri, val) {
    if (!S.active || !S.active.entries[si] || !S.active.entries[si].rows[ri]) return;
    var row = S.active.entries[si].rows[ri];
    if (val === null || val === undefined || val === '' || val === -1 ||
        typeof val !== 'number' || !isFinite(val)) {
      delete row.rpe;
    } else {
      row.rpe = clamp(Math.round(val), 1, 10);
    }
    delete row._rpeRir;
    save();
    render();
  }

  function cycleSetRpe(si, ri) {
    if (!S.active || !S.active.entries[si] || !S.active.entries[si].rows[ri]) return;
    var cur = S.active.entries[si].rows[ri].rpe;
    if (typeof cur !== 'number' || !isFinite(cur)) setSetRpe(si, ri, 6);
    else if (cur >= 10) setSetRpe(si, ri, null);
    else setSetRpe(si, ri, Math.round(cur) + 1);
  }

  /* ---------------- адаптивные действия (RIR, ощущения, разгрузка, блок, якоря) ---------------- */

  function setSetRir(si, ri, val) {
    if (!S.active || !S.active.entries[si] || !S.active.entries[si].rows[ri]) return;
    var row = S.active.entries[si].rows[ri];
    if (val === null || val === undefined || val === '' || val === -1 ||
        typeof val !== 'number' || !isFinite(val)) {
      delete row.rir;
    } else {
      row.rir = clamp(Math.round(val), 0, 5);
    }
    delete row._rpeRir;
    save();
    render();
  }

  function cycleSetRir(si, ri) {
    if (!S.active || !S.active.entries[si] || !S.active.entries[si].rows[ri]) return;
    var cur = S.active.entries[si].rows[ri].rir;
    if (typeof cur !== 'number' || !isFinite(cur)) setSetRir(si, ri, 0);
    else if (cur >= 5) setSetRir(si, ri, null);
    else setSetRir(si, ri, Math.round(cur) + 1);
  }

  function setPendingFeel(feel) {
    UI.pendingFeel = DSE.validFeel(feel) ? feel : null;
    if (S.active) S.active.feel = UI.pendingFeel;
    save();
    render();
  }

  function setSessionFeel(feel, historyId) {
    feel = DSE.validFeel(feel) ? feel : null;
    if (UI.route.name === 'session' || (!historyId && S.active)) {
      UI.pendingFeel = feel;
      if (S.active) S.active.feel = feel;
      save();
      render();
      return;
    }
    var h = historyId ? DSE.TrainingHistory.findById(S, historyId) : S.history[0];
    if (h) {
      if (feel) h.feel = feel; else delete h.feel;
    }
    if (UI.summary && (!historyId || UI.summary.historyId === historyId)) {
      UI.summary.feel = feel;
      UI.summary.deloadAdvice = DSE.DeloadEngine.evaluate(S, Date.now());
    }
    save();
    render();
  }

  function acceptDeload() {
    var ev = DSE.DeloadEngine.evaluate(S, Date.now());
    startDeload({ reason: 'fatigue', decisionStatus: 'accepted', reasonText: (ev.reasons || []).join(' ') });
    if (UI.summary) UI.summary.deloadAdvice = DSE.DeloadEngine.evaluate(S, Date.now());
    render();
  }

  function postponeDeload() {
    DSE.DeloadEngine.postpone(S, Date.now());
    save();
    if (UI.summary) UI.summary.deloadAdvice = DSE.DeloadEngine.evaluate(S, Date.now());
    render();
  }

  function declineDeload() {
    DSE.DeloadEngine.decline(S, Date.now());
    save();
    if (UI.summary) UI.summary.deloadAdvice = DSE.DeloadEngine.evaluate(S, Date.now());
    render();
  }

  function refreshPlan() {
    if (!S.program) return;
    var now = Date.now();
    if (S.program.deload) generateProgram({ preserveAnchors: true });
    else rotateCurrentWeek(now, false, { manual: true });
    if (!S.program) return;
    var nextReview = now + D.METHOD.block.minWeeks * 7 * 86400000;
    S.program.reviewAt = nextReview;
    if (S.program.block) S.program.block.reviewSnoozeUntil = nextReview;
    refreshQc(now);
    save();
    render();
  }

  function keepBlock() {
    if (!S.program) return;
    var now = Date.now();
    var until = now + D.METHOD.block.snoozeDays * 86400000;
    if (S.program.block) S.program.block.reviewSnoozeUntil = until;
    S.program.reviewAt = until;
    save();
    render();
  }

  function startNewBlock(opts) {
    opts = opts || {};
    generateProgram({ newBlock: true, fresh: !!opts.fresh, freshAnchors: !!opts.freshAnchors });
    save();
  }

  /* Ручная замена упражнения: якорь переходит новому exId с записью причины
     в block.anchorChanges, веса и история старого exId не переносятся и не стираются. */
  function manualSwapItem(day, idx, newExId, reason, now) {
    if (!day || !Array.isArray(day.items) || !day.items[idx]) return null;
    var old = day.items[idx];
    var ex = byId(newExId);
    if (!ex || !isAvailable(ex) || !isPainFree(ex)) return null;
    if (canonId(old.exId) === canonId(ex.id)) return old;
    for (var di = 0; di < day.items.length; di++) {
      if (di !== idx && day.items[di] && canonId(day.items[di].exId) === canonId(ex.id)) return null;
    }
    var it = itemFrom(ex, old && old.pats ? old.pats : [ex.pat]);
    if (old && isFinite(old.rir)) it.rir = old.rir;
    if (old && isFinite(old.sets) && !(S.program && S.program.deload)) it.sets = old.sets;
    if (old && old.anchor && ex.pat !== 'hinge') { it.anchor = true; it.role = 'anchor'; }
    if (old && old.pinned) it.pinned = true;
    if (S.program && S.program.deload) {
      var uncutS = it.sets, uncutR = it.rir;
      it.sets = DSE.cutSetsFor(it.sets, S.program.deload.pct);
      it.rir = Math.min(5, Math.max(it.rir, D.METHOD.deload.minRir));
      var bkp = Array.isArray(S.program.deloadBackup) ? S.program.deloadBackup : [];
      S.program.deloadBackup = bkp;
      var bd = bkp.filter(function (x) { return x && x.key === day.key; })[0];
      var rec = { exId: it.exId, sets: uncutS, rir: uncutR };
      if (bd) {
        var ri = bd.sets.map(function (s) { return s.exId; }).indexOf(old.exId);
        if (ri !== -1) bd.sets[ri] = rec; else bd.sets.push(rec);
      } else bkp.push({ key: day.key, sets: [rec] });
    }
    day.items[idx] = it;
    if (old && old.anchor && S.program) {
      DSE.ProgramGenerator.recordSwap(S.program, day, old.exId, ex.id, reason || 'Ручная замена пользователем', now);
    }
    if (S.program) DSE.ProgramGenerator.syncAnchors(S.program);
    day.items = orderItems(day.items);
    refreshQc();
    save();
    return it;
  }

  function togglePin(day, idx) {
    if (!day || !Array.isArray(day.items) || !day.items[idx]) return;
    day.items[idx].pinned = !day.items[idx].pinned;
    save();
    render();
  }

  function setRirMode(mode) {
    if (mode !== 'minimal' && mode !== 'extended') return;
    S.settings.rirMode = mode;
    save();
    render();
  }

  function toggleSetting(k) {
    if (['rirEnabled', 'feelEnabled', 'debug'].indexOf(k) === -1) return;
    if (!S.settings || typeof S.settings !== 'object') S.settings = {};
    S.settings[k] = S.settings[k] === false;
    refreshQc();
    save();
    render();
  }

  /* ---------------- v.1.05: QC, снимки, режимы, профиль, боль ---------------- */

  function recordAdapt(entry) {
    if (!Array.isArray(S.adaptLog)) S.adaptLog = [];
    S.adaptLog.push(entry);
    var maxN = (D.METHOD.rp.logs && D.METHOD.rp.logs.adaptMax) || 300;
    if (S.adaptLog.length > maxN) S.adaptLog.splice(0, S.adaptLog.length - maxN);
  }

  function pushPainLog(entry) {
    if (!Array.isArray(S.painLog)) S.painLog = [];
    S.painLog.push(entry);
    var maxN = (D.METHOD.rp.logs && D.METHOD.rp.logs.painLogMax) || 300;
    if (S.painLog.length > maxN) S.painLog.splice(0, S.painLog.length - maxN);
  }

  function uniqList(arr) {
    var out = [];
    (arr || []).forEach(function (x) {
      if (typeof x !== 'string' || !x) return;
      if (out.indexOf(x) === -1) out.push(x);
    });
    return out;
  }

  function volTargetForDays(m, nDays) {
    var t = VOL_TARGET[m] || [8, 16];
    if (nDays === 2) return [Math.floor(t[0] * 0.7), Math.round(t[1] * 0.9)];
    return t.slice();
  }

  function refreshQcFor(st, now) {
    if (!st || !st.program || !Array.isArray(st.program.days)) return;
    now = isFinite(now) ? now : (isFinite(st.program.createdAt) ? st.program.createdAt : 0);
    var prog = st.program;
    prog.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!DSE.validTrole(it.trole)) it.trole = DSE.troleFor(ex);
        if (!isFinite(it.rir)) it.rir = rirForItem(ex, null, st);
      });
    });

    var assess = DSE.UserProfile.assess(st, now);
    var lm = null;
    try { lm = DSE.Landmarks.all(st, { now: now }); } catch (e) { lm = null; }
    var recEv = null;
    try { recEv = DSE.RecoveryMonitor.evaluate(st, now, {}); } catch (e2) { recEv = null; }
    var qc = DSE.ProgramQuality.evaluate(prog, st, {
      now: now,
      assess: assess,
      landmarks: lm || undefined,
      recovery: recEv || undefined,
      daySeconds: daySeconds,
      itemCap: function (it) { return itemCapFor(st, it); }
    });

    var daysN = prog.days.length;
    var vol = volumeOfDays(prog.days);
    var freq = {};
    D.GORDER.forEach(function (m) { freq[m] = (qc.frequency && qc.frequency[m]) || 0; });

    /* warnings — только реальные предупреждения ProgramQuality (RP MEV/MAV/MRV и длительность).
       Расхождения с legacy volTarget и компромиссы частоты — в qc.notes. */
    var notes = (qc.notes || []).slice();
    D.GORDER.forEach(function (m) {
      var t = volTargetForDays(m, daysN);
      var v = Math.round((vol[m] || 0) * 10) / 10;
      if (daysN > 0 && (v < t[0] - 0.01 || v > t[1] + 2.01)) {
        notes.push('Взвешенный объём на «' + m + '» (' + v + ') отличается от legacy-цели ' + t[0] + '–' + t[1] + ', но прямые подходы (' + (qc.perMuscle[m] ? qc.perMuscle[m].direct : 0) + ') учитываются по RP MEV/MAV.');
      }
    });
    qc.notes = uniqList(notes);

    var uncertainty = uniqList((qc.uncertainty || []).concat(assess.uncertainty || []));
    var lc = (D.METHOD.rp.levels && D.METHOD.rp.levels[qc.level]) || D.METHOD.rp.levels.intermediate;
    var wave = (D.METHOD.rp.rirWaves && D.METHOD.rp.rirWaves[qc.level]) ? D.METHOD.rp.rirWaves[qc.level].slice() : [];
    var mode = (st.settings && st.settings.autoMode) || 'recommend';

    qc.directVsWeighted = {};
    var wFreq = {};
    D.GORDER.forEach(function (m) { wFreq[m] = 0; });
    prog.days.forEach(function (d) {
      var seen = {};
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex) return;
        var a = muscleAffinity(ex);
        Object.keys(a).forEach(function (m) {
          if (a[m] >= 0.5 && !seen[m]) { seen[m] = true; wFreq[m] = (wFreq[m] || 0) + 1; }
        });
      });
    });
    D.GORDER.forEach(function (m) {
      qc.directVsWeighted[m] = { direct: qc.perMuscle[m].direct, indirect: qc.perMuscle[m].indirect, weighted: Math.round((vol[m] || 0) * 10) / 10, directFrequency: qc.perMuscle[m].frequency || 0, weightedFrequency: wFreq[m] || 0 };
    });
    qc.warnings = uniqList(qc.warnings || []);

    prog.qc = qc;
    prog.rpTargetDirect = qc.rpTargetDirect;
    prog.rpSetCap = qc.rpSetCap;
    prog.warnings = qc.warnings;
    prog.uncertainty = uncertainty;
    prog.debug = {
      directSets: qc.directSets,
      indirectSets: qc.indirectSets,
      totalSets: qc.totalSets,
      minutes: qc.minutes,
      autoMode: mode,
      debugEnabled: !!(st.settings && st.settings.debug),
      legacyTargets: D.GORDER.reduce(function (o, m) { o[m] = volTargetForDays(m, daysN); return o; }, {}),
      weightedVolume: qc.directVsWeighted
    };
    prog.mesocyclePlan = {
      level: qc.level,
      weeksRange: lc.mesoWeeks.slice(),
      rirWave: wave,
      startRir: lc.rirStart,
      endRir: lc.rirEnd,
      deloadAfter: true,
      note: 'Справочная волна запаса (RIR) по уровню «' + lc.label + '»: подходы и it.rir в плане автоматически не перезаписываются, разгрузка — по усталости.'
    };
    prog.rp = {
      version: D.METHOD.rp.rulesVersion || D.METHOD.rp.version || 'rp-1.06',
      priorities: { rp: 70, helms: 20, other: 10 },
      autoMode: mode
    };
  }

  function safeRefreshQc(st, now) {
    try { refreshQcFor(st, now); } catch (e) {
      if (st && st.program && !st.program.qc) {
        try {
          st.program.qc = DSE.ProgramQuality.evaluate(st.program, st, { now: isFinite(now) ? now : 0 });
          st.program.warnings = st.program.qc.warnings || [];
        } catch (e2) {}
      }
    }
  }

  function refreshQc(now) {
    safeRefreshQc(S, isFinite(now) ? now : Date.now());
  }

  function pushPlanSnapshot(reason, now) {
    var ts = isFinite(now) ? now : Date.now();
    return DSE.pushPlanSnapshot(S, reason, ts);
  }

  function restorePlanVersion(versionId, now) {
    if (!Array.isArray(S.planHistory)) return false;
    var snap = S.planHistory.filter(function (x) { return x && x.id === versionId; })[0];
    if (!snap || !Array.isArray(snap.days)) return false;
    var ts = isFinite(now) ? now : Date.now();
    if (!S.program) {
      S.program = { createdAt: ts, mode: S.buildMode || 'auto', goal: S.goal, days: [], reviewAt: reviewAt(), block: null };
    }
    var days = JSON.parse(JSON.stringify(snap.days));
    S.program.days = days;
    days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!DSE.validTrole(it.trole)) it.trole = DSE.troleFor(ex);
        if (!isFinite(it.rir)) it.rir = rirForItem(ex, null, S);
      });
      if (S.program.deload) {
        (d.items || []).forEach(function (it) {
          it.sets = DSE.cutSetsFor(it.sets, S.program.deload.pct);
          it.rir = Math.min(5, Math.max(isFinite(it.rir) ? it.rir : 3, D.METHOD.deload.minRir));
        });
      }
    });
    DSE.ProgramGenerator.assignAnchors(S.program, true);
    refreshQc(ts);
    pushPlanSnapshot('Восстановление версии от ' + dateLong(snap.at || ts), ts);
    recordAdapt({
      kind: 'no_change', scenario: 'none', scenarioRu: '',
      at: ts, date: new Date(ts).toISOString(),
      reason: 'Восстановлена версия плана от ' + dateLong(snap.at || ts) + ' (пользователь; веса и история не менялись)',
      appliedAutomatically: false, appliedByUser: true,
      data: { restoredVersionId: versionId }
    });
    save();
    render();
    return true;
  }

  function findPending(pid) {
    var arr = Array.isArray(S.adaptPending) ? S.adaptPending : [];
    for (var i = 0; i < arr.length; i++) {
      var d = arr[i] || {};
      var id = d.id || ('apidx' + i);
      if (id === pid || d.id === pid) return { d: d, idx: i, id: id };
    }
    return null;
  }

  function applyRecommendation(pendingId, now) {
    var hit = findPending(pendingId);
    if (!hit) return false;
    var d = hit.d, ts = isFinite(now) ? now : Date.now();
    S.adaptPending.splice(hit.idx, 1);
    var kind = d.kind || (d.decision && d.decision.action) || '';
    var exId = d.exId || (d.data && d.data.exId) || (d.decision && d.decision.exId) || null;
    var ok = false;

    if (kind === 'increase_weight') {
      var cid = exId ? canonId(exId) : null;
      var wRec = cid ? S.weights[cid] : null;
      var ex = cid ? byId(cid) : null;
      if (wRec && !wRec.manual && ex) {
        var toW = d.toWeight;
        if (!isFinite(toW) && d.data) toW = d.data.toWeight;
        if (!isFinite(toW) && d.decision) toW = d.decision.toWeight;
        var baseW = isFinite(wRec.w) ? wRec.w : (D.DEFAULT_W[ex.eq] || 0);
        var step = stepFor(ex);
        if (!isFinite(toW)) toW = baseW + step;
        var ceilW = baseW + Math.max(step * 4, 15);
        if (isFinite(toW) && toW > 0 && toW > baseW && toW <= ceilW + 1e-6) {
          pushPlanSnapshot('Перед принятием рекомендации веса', ts);
          var itLo = null;
          if (S.program && Array.isArray(S.program.days)) {
            S.program.days.some(function (day) {
              return (day.items || []).some(function (it) {
                if (canonId(it.exId) === cid) { itLo = it.lo; return true; }
                return false;
              });
            });
          }
          var histW = Array.isArray(wRec.history) ? wRec.history.slice() : [];
          histW.push({ ts: ts, from: wRec.w, to: roundW(toW), action: 'bump', reason: 'Пользователь принял рекомендацию: ' + (d.reason || '') });
          if (histW.length > 40) histW = histW.slice(histW.length - 40);
          S.weights[cid] = Object.assign({}, wRec, {
            w: roundW(toW),
            r: isFinite(itLo) ? itLo : wRec.r,
            targetR: isFinite(itLo) ? itLo : wRec.targetR,
            wave: 0,
            history: histW
          });
          pushPlanSnapshot('После принятия рекомендации веса', ts);
          ok = true;
        }
      }
    } else {
      try { ok = DSE.AdaptationEngine.applyDecision(S, d, ts) === true; } catch (e) { ok = false; }
    }

    recordAdapt({
      kind: kind || d.kind || 'no_change', scenario: d.scenario || 'none', scenarioRu: d.scenarioRu || '',
      exId: exId, at: ts, date: new Date(ts).toISOString(),
      reason: (ok ? 'Пользователь применил рекомендацию: ' : 'Не удалось применить рекомендацию: ') + (d.reason || kind),
      expected: d.expected || '',
      appliedAutomatically: false, appliedByUser: true, ok: ok,
      data: Object.assign({}, d.data || {}, { sourcePendingId: hit.id })
    });
    refreshQc(ts);
    save();
    render();
    return ok !== false;
  }

  function dismissRecommendation(pendingId, now) {
    var hit = findPending(pendingId);
    if (!hit) return false;
    var d = hit.d, ts = isFinite(now) ? now : Date.now();
    S.adaptPending.splice(hit.idx, 1);
    recordAdapt({
      kind: 'dismiss_recommendation', scenario: d.scenario || 'none', scenarioRu: d.scenarioRu || '',
      exId: d.exId || (d.data && d.data.exId) || null,
      at: ts, date: new Date(ts).toISOString(),
      reason: 'Рекомендация отклонена пользователем (' + (d.reason || d.kind || '') + ')',
      appliedAutomatically: false, loggedOnly: true,
      data: { sourcePendingId: hit.id, dismissedKind: d.kind }
    });
    save();
    render();
    return true;
  }

  function setAutoMode(mode) {
    if (['recommend', 'auto', 'manual'].indexOf(mode) === -1) return false;
    if (!S.settings || typeof S.settings !== 'object') S.settings = {};
    S.settings.autoMode = mode;
    refreshQc();
    save();
    render();
    return true;
  }

  function setLevel(lvl) {
    if (lvl === '' || lvl === null || lvl === undefined) lvl = null;
    if (['beginner', 'intermediate', 'advanced', null].indexOf(lvl) === -1) return false;
    S.level = lvl;
    refreshQc();
    save();
    render();
    return true;
  }

  var PROFILE_CYCLE = {
    experience: [null, 'novice', 'some', 'experienced'],
    regularity: [null, 'low', 'medium', 'high'],
    daysPerWeek: [null, 2, 3, 4, 5],
    goal: [null, 'mass', 'strength', 'relief', 'maintain', 'cut'],
    volumeTolerance: [null, 'low', 'normal', 'high'],
    sessionMinutes: [null, 45, 60, 75, 90, 120]
  };

  function cleanProfileVal(field, val) {
    if (field === 'daysPerWeek') {
      if (val === null || val === undefined || val === '') return null;
      var n = Number(val);
      return isFinite(n) ? clamp(Math.round(n), 2, 5) : null;
    }
    if (field === 'sessionMinutes') {
      if (val === null || val === undefined || val === '') return null;
      var m = Number(val);
      return isFinite(m) ? clamp(Math.round(m), 30, 120) : null;
    }
    if (field === 'goal') return (typeof val === 'string' && D.GOALS[val]) ? val : null;
    if (field === 'experience') return ['novice', 'some', 'experienced'].indexOf(val) !== -1 ? val : null;
    if (field === 'regularity') return ['low', 'medium', 'high'].indexOf(val) !== -1 ? val : null;
    if (field === 'volumeTolerance') return ['low', 'normal', 'high'].indexOf(val) !== -1 ? val : null;
    if (field === 'strength') return (typeof val === 'string' && val.length) ? val : null;
    if (field === 'limitations' || field === 'history') return String(val === null || val === undefined ? '' : val);
    return null;
  }

  function setProfile(field, val) {
    if (PROFILE_KEYS.indexOf(field) === -1) return false;
    if (!S.profile || typeof S.profile !== 'object') S.profile = defaultProfile();
    var v = cleanProfileVal(field, val);
    S.profile[field] = v;
    if (field === 'daysPerWeek' && v !== null) {
      S.daysPerWeek = v;
      if (S.buildMode === 'custom') ensureCustomDays();
    }
    if (field === 'goal' && v !== null) S.goal = v;
    refreshQc();
    save();
    render();
    return true;
  }

  function profileCycle(field, values) {
    if (PROFILE_KEYS.indexOf(field) === -1) return false;
    var list = Array.isArray(values) && values.length ? values : (PROFILE_CYCLE[field] || [null]);
    if (!S.profile || typeof S.profile !== 'object') S.profile = defaultProfile();
    var cur = S.profile[field];
    var idx = list.findIndex(function (x) { return x === cur; });
    if (idx === -1 && typeof cur === 'number') idx = list.findIndex(function (x) { return Number(x) === Number(cur); });
    var next = list[(idx + 1) % list.length];
    return setProfile(field, next);
  }

  function setProfileNote(field, val) {
    if (PROFILE_KEYS.indexOf(field) === -1) return false;
    if (!S.profile || typeof S.profile !== 'object') S.profile = defaultProfile();
    if (field === 'limitations' || field === 'history') S.profile[field] = String(val == null ? '' : val);
    else if (field === 'strength') S.profile[field] = val ? String(val) : null;
    else return setProfile(field, val);
    refreshQc();
    save();
    return true;
  }

  function togglePriority(m) {
    if (D.GORDER.indexOf(m) === -1) return false;
    if (!Array.isArray(S.priorities)) S.priorities = [];
    var i = S.priorities.indexOf(m);
    if (i === -1) S.priorities.push(m); else S.priorities.splice(i, 1);
    save();
    render();
    return true;
  }

  function setDays(n) {
    n = Number(n);
    if (!isFinite(n)) return false;
    n = clamp(Math.round(n), 2, 5);
    S.daysPerWeek = n;
    if (!S.profile || typeof S.profile !== 'object') S.profile = defaultProfile();
    S.profile.daysPerWeek = n;
    if (S.buildMode === 'custom') ensureCustomDays();
    if (S.onboarded && S.selected && S.selected.length) generateProgram();
    else { refreshQc(); save(); }
    render();
    return true;
  }

  function setActiveRecovery(v) {
    if (!S.active) return false;
    if (v === null || v === undefined || v === '' || v === 'null') S.active.recovery = null;
    else {
      var n = Math.round(Number(v));
      S.active.recovery = (isFinite(n) && n >= 1 && n <= 5) ? n : null;
    }
    save();
    render();
    return true;
  }

  function setActiveSoreness(v) {
    if (!S.active) return false;
    if (v === null || v === undefined || v === '' || v === 'null') S.active.soreness = null;
    else {
      var n = Math.round(Number(v));
      S.active.soreness = (isFinite(n) && n >= 0 && n <= 3) ? n : null;
    }
    save();
    render();
    return true;
  }

  function setHistRecovery(hid, v) {
    hid = hid || UI.detailId;
    var h = (S.history || []).filter(function (x) { return x && x.id === hid; })[0];
    if (!h) return false;
    if (v === null || v === undefined || v === '' || v === 'null') delete h.recovery;
    else {
      var n = Math.round(Number(v));
      if (isFinite(n) && n >= 1 && n <= 5) h.recovery = n; else delete h.recovery;
    }
    save();
    render();
    return true;
  }

  function setHistSoreness(hid, v) {
    hid = hid || UI.detailId;
    var h = (S.history || []).filter(function (x) { return x && x.id === hid; })[0];
    if (!h) return false;
    if (v === null || v === undefined || v === '' || v === 'null') delete h.soreness;
    else {
      var n = Math.round(Number(v));
      if (isFinite(n) && n >= 0 && n <= 3) h.soreness = n; else delete h.soreness;
    }
    save();
    render();
    return true;
  }

  function markManualWeight(exId, w, r) {
    var cid = canonId(exId);
    if (!byId(cid)) return false;
    var prev = (S.weights[cid] && typeof S.weights[cid] === 'object') ? S.weights[cid] : {};
    var numW = isFinite(Number(w)) ? Number(w) : (isFinite(prev.w) ? prev.w : 0);
    var numR = isFinite(Number(r)) ? Math.max(0, Math.round(Number(r))) : (isFinite(prev.r) ? prev.r : 0);
    S.weights[cid] = Object.assign({}, prev, { w: numW, r: numR, manual: true, wave: 0 });
    if (S.active && Array.isArray(S.active.entries)) {
      S.active.entries.forEach(function (e) {
        if (canonId(e.exId) === cid) e.manualW = true;
      });
    }
    save();
    return true;
  }

  function replacePainInPlan(ts) {
    if (!S.program || !Array.isArray(S.program.days) || !S.program.days.length) return false;
    if (!Array.isArray(S.pain) || !S.pain.length) return false;
    var painCids = S.pain.map(canonId);
    var toSwap = {};
    S.program.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var cid = canonId(it.exId);
        if (painCids.indexOf(cid) !== -1) toSwap[cid] = true;
      });
    });
    var ids = Object.keys(toSwap);
    if (!ids.length) return false;
    var changed = false;
    ids.forEach(function (cid) {
      var ok = false;
      try {
        ok = DSE.AdaptationEngine.applyDecision(S, {
          kind: 'swap_pain_exercise', scenario: 'pain', exId: cid,
          reason: 'боль — не усталость: упражнение убрано из плана из-за боли (объём автоматически не повышается)',
          data: { exId: cid }
        }, ts) === true;
      } catch (e) { ok = false; }
      if (ok) changed = true;
    });
    S.program.days.slice().forEach(function (d) {
      if (!(d.items || []).length) regenerateDay(d.key);
    });
    if (S.program.block && Array.isArray(S.program.block.anchorChanges)) {
      S.program.block.anchorChanges.forEach(function (ac) {
        if (ac && ac.reason && ac.reason.toLowerCase().indexOf('боль — не усталость') === -1 &&
            toSwap[canonId(ac.from)]) {
          ac.reason = 'боль — не усталость: ' + ac.reason;
        }
      });
    }
    return changed;
  }

  function addPain(exId, meta, now) {
    var rawId = exId && typeof exId === 'object' ? (exId.exId || exId.id) : exId;
    var cid = canonId(rawId);
    if (!cid || !byId(cid)) return false;
    meta = meta || {};
    var ts = isFinite(now) ? now : Date.now();
    if (!Array.isArray(S.pain)) S.pain = [];
    var already = S.pain.indexOf(cid) !== -1;
    var addedNow = !already;
    if (!already) S.pain.push(cid);

    var changedPlan = replacePainInPlan(ts);
    if (addedNow) {
      pushPainLog({
        id: 'pl' + ts + '_' + cid, exId: cid, type: 'add',
        reason: String(meta.reason || 'Боль — не усталость: отмечена пользователем'),
        at: ts, date: new Date(ts).toISOString()
      });
      recordAdapt({
        kind: 'swap_pain_exercise', scenario: 'pain', scenarioRu: 'Боль',
        exId: cid, at: ts, date: new Date(ts).toISOString(),
        reason: 'боль — не усталость: ' + (changedPlan ? 'упражнение заменено в плане, веса и история сохранены' : 'добавлено в список боли, объём не повышается'),
        expected: 'Болезненное упражнение больше не предлагается до снятия отметки боли',
        appliedAutomatically: false,
        data: { exId: cid, changedPlan: changedPlan }
      });
    }
    if (S.active && Array.isArray(S.active.entries)) {
      S.active.entries.forEach(function (e) {
        if (canonId(e.exId) === cid) e.pain = true;
      });
    }
    refreshQc(ts);
    save();
    return addedNow || changedPlan;
  }

  function clearPain(exId, now) {
    var rawId = exId && typeof exId === 'object' ? (exId.exId || exId.id) : exId;
    var cid = canonId(rawId);
    if (!Array.isArray(S.pain)) S.pain = [];
    var i = S.pain.indexOf(cid);
    if (i === -1) return false;
    var ts = isFinite(now) ? now : Date.now();
    S.pain.splice(i, 1);
    pushPainLog({
      id: 'pl' + ts + '_' + cid + '_c', exId: cid, type: 'clear',
      reason: 'Отметка боли снята пользователем (упражнение не возвращается в план автоматически)',
      at: ts, date: new Date(ts).toISOString()
    });
    refreshQc(ts);
    save();
    render();
    return true;
  }

  function toggleEntryPain(si, now) {
    if (!S.active || !Array.isArray(S.active.entries) || !S.active.entries[si]) return false;
    var e = S.active.entries[si];
    if (e.pain === true) delete e.pain;
    else e.pain = true;
    save();
    render();
    return true;
  }

  function toggleHistPain(hid, exId, now) {
    var cid = canonId(exId);
    if (!byId(cid)) return false;
    var isP = Array.isArray(S.pain) && S.pain.indexOf(cid) !== -1;
    if (isP) return clearPain(cid, now);
    return addPain(cid, { reason: 'Отмечена боль по записи истории' }, now);
  }

  function sanitizeProgramPain(now) {
    if (!S.program || !Array.isArray(S.program.days) || !Array.isArray(S.pain) || !S.pain.length) return false;
    var changed = replacePainInPlan(isFinite(now) ? now : Date.now());
    if (changed) {
      refreshQc(now);
      save();
    }
    return changed;
  }

  function explainItem(exId, dayKey) {
    return DSE.ExplanationEngine.explainItem(exId, S, dayKey || (S.program && S.program.days[0] && S.program.days[0].key));
  }

  function explainMuscle(m) {
    return DSE.ExplanationEngine.explainMuscle(m, S);
  }

  /* ---------------- boot ---------------- */

  (function boot() {
    if (S.program && Array.isArray(S.pain) && S.pain.length) sanitizeProgramPain();
    refreshQc();
    var h = location.hash;
    var demo = h.indexOf('#demo') === 0 && !S.onboarded && !S.history.length;
    if (demo) {
      seedDemo(h);
      UI.route = h === '#demo-pick' ? { name: 'onboarding', step: 1 }
        : h === '#demo-session' ? { name: 'session' }
        : { name: 'program' };
    } else if (S.active) {
      UI.route = { name: 'session' };
    } else if (!S.onboarded) {
      UI.route = { name: 'onboarding', step: 1 };
    }
  })();

  window.addEventListener('load', function () {
    render();
  });

  function seedDemo(mode) {
    var ids = ['bench', 'db_bench', 'db_incline', 'pushup', 'bb_row', 'db_row', 'pulldown', 'pullup', 'seated_row',
      'ohp', 'db_ohp', 'lat_raise', 'bb_curl', 'hammer', 'pushdown', 'cg_bench', 'squat', 'leg_press', 'lunge',
      'leg_ext', 'rdl', 'leg_curl', 'hip_thrust', 'calf_stand', 'plank', 'crunch_cable',
      'hack_squat', 'hyperext', 'bb_curl_rev'];
    S.selected = ids.slice();
    S.equipment = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight'];
    ids.forEach(function (id) {
      var ex = byId(id);
      S.weights[id] = { w: D.DEFAULT_W[ex.eq] || 0, r: 10 };
    });
    S.weights.bench.w = 62.5; S.weights.squat.w = 80; S.weights.rdl.w = 70;
    S.weights.db_row.w = 26; S.weights.ohp.w = 40; S.weights.lat_raise.w = 8;
    S.weights.pulldown.w = 55; S.weights.leg_press.w = 120; S.weights.bb_curl.w = 25;

    if (mode === '#demo-pick') { S.onboarded = false; save(); return; }

    S.buildMode = 'auto';
    S.customDays = [];
    S.onboarded = true;
    generateProgram();

    if (mode === '#demo-session') {
      startSession(S.program.days[0]);
      save();
      return;
    }

    var d = new Date();
    var demoDays = ['Грудь и спина', 'Ноги и плечи', 'Бицепс и трицепс'];
    var backs = [3, 6, 9, 14, 21, 30, 44, 60];
    var acc = ['rdl', 'ohp', 'bb_curl', 'leg_press', 'db_row', 'pushdown', 'lat_raise', 'plank'];
    S.history = backs.map(function (back, i) {
      var benchW = Math.max(40, 62.5 - i * 2.5);
      var squatW = Math.max(50, 80 - i * 2.5);
      var entries = [
        { exId: 'bench', sets: [{ w: benchW, r: 10 }, { w: benchW, r: 9 }, { w: benchW, r: 8 }] },
        { exId: 'squat', sets: [{ w: squatW, r: 8 }, { w: squatW, r: 8 }, { w: squatW, r: 7 }] }
      ];
      var accId = acc[i % acc.length], accEx = byId(accId);
      var accW = accEx.pat === 'core' ? 0 : Math.max(0, (D.DEFAULT_W[accEx.eq] || 0) + (6 - i) * 2);
      entries.push({ exId: accId, sets: [{ w: accW, r: 12 }, { w: accW, r: 10 }] });
      var vol = 0;
      entries.forEach(function (e) { e.sets.forEach(function (s) { vol += (s.w || 0) * s.r; }); });
      return {
        id: 'hd' + i, ts: d.getTime() - back * 86400000,
        dayKey: 'ABC'[i % 3], dayName: demoDays[i % 3],
        duration: 3000 + (i % 4) * 300, volume: vol, entries: entries
      };
    });
    refreshQc();
    save();
  }

  /* expose for ui.js */
  window.DS = {
    get S() { return S; },
    get UI() { return UI; },
    save: save, go: go, toast: toast, render: render, esc: esc, num: num, clamp: clamp,
    kg: kg, mmss: mmss, mins: mins, plural: plural, dateShort: dateShort, dateLong: dateLong,
    byId: byId, canonId: canonId, migrateCatalogState: migrateCatalogState,
    sanitizeEquipmentState: sanitizeEquipmentState,
    pool: pool, isAvailable: isAvailable, scheme: scheme, itemFrom: itemFrom,
    restFor: restFor, isBase: isBase, itemCap: itemCap,
    orderItems: orderItems, groupRank: groupRank, PAT_RANK: PAT_RANK,
    generateProgram: generateProgram, regenerateDay: regenerateDay, pruneProgram: pruneProgram,
    rotateDayNow: rotateDayNow, rotateWeekNow: rotateWeekNow,
    weekVolume: weekVolume, weekFrequency: weekFrequency, volTarget: volTarget,
    VOL_TARGET: VOL_TARGET, muscleAffinity: muscleAffinity,
    needsDeload: needsDeload, deloadState: deloadState, startDeload: startDeload, endDeload: endDeload,
    customDaysPlan: customDaysPlan, ensureCustomDays: ensureCustomDays,
    customDayName: customDayName, groupTitle: groupTitle, validateGroups: validateGroups,
    needsReview: needsReview, reviewAt: reviewAt,
    stepFor: stepFor, lastEntry: lastEntry, weightFor: weightFor, exerciseSeries: exerciseSeries,
    weekCount: weekCount, doneKeysThisWeek: doneKeysThisWeek, nextDay: nextDay,
    daySeconds: daySeconds, MIN_SESSION: MIN_SESSION, minDurationFloorSec: minDurationFloorSec,
    startSession: startSession, sessionStats: sessionStats, finishSession: finishSession,
    roundW: roundW, startTick: startTick,
    migrateEngineState: migrateEngineState, DSE: window.DSE, schemeForGoal: schemeForGoal,
    cycleSetRir: cycleSetRir, setSetRir: setSetRir,
    setSessionFeel: setSessionFeel, setPendingFeel: setPendingFeel,
    acceptDeload: acceptDeload, postponeDeload: postponeDeload, declineDeload: declineDeload,
    refreshPlan: refreshPlan, keepBlock: keepBlock, startNewBlock: startNewBlock,
    manualSwapItem: manualSwapItem, togglePin: togglePin, orderItems: orderItems,
    setRirMode: setRirMode, toggleSetting: toggleSetting,
    isPainFree: isPainFree, dayCount: dayCount, refreshQc: refreshQc,
    pushPlanSnapshot: pushPlanSnapshot, restorePlanVersion: restorePlanVersion,
    applyRecommendation: applyRecommendation, dismissRecommendation: dismissRecommendation,
    setAutoMode: setAutoMode, setLevel: setLevel,
    setProfile: setProfile, profileCycle: profileCycle, setProfileNote: setProfileNote, PROFILE_CYCLE: PROFILE_CYCLE,
    togglePriority: togglePriority, setDays: setDays,
    setActiveRecovery: setActiveRecovery, setActiveSoreness: setActiveSoreness,
    setHistRecovery: setHistRecovery, setHistSoreness: setHistSoreness,
    markManualWeight: markManualWeight, setSetRpe: setSetRpe, cycleSetRpe: cycleSetRpe,
    addPain: addPain, clearPain: clearPain, toggleEntryPain: toggleEntryPain,
    toggleHistPain: toggleHistPain, sanitizeProgramPain: sanitizeProgramPain,
    explainItem: explainItem, explainMuscle: explainMuscle
  };

  /* renders are defined in ui.js, which loads after this file */
  function render() {
    if (window.UIrender) window.UIrender();
  }

  function startTick() {
    if (UI.tick) return;
    UI.tick = setInterval(function () {
      var el = document.getElementById('elapsed');
      if (el && S.active) el.textContent = mmss((Date.now() - S.active.startedAt) / 1000);
      if (UI.rest) {
        var left = (UI.rest.end - Date.now()) / 1000;
        var fill = document.getElementById('restfill');
        var time = document.getElementById('resttime');
        if (time) time.textContent = mmss(left);
        if (fill) fill.style.width = Math.max(0, Math.min(100, (left / UI.rest.total) * 100)) + '%';
        if (left <= 0) {
          UI.rest = null;
          if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
          render();
        }
      }
    }, 250);
  }
})();
