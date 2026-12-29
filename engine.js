/* Disciplina — адаптивная методика (чистые, детерминированные движки).
   Загружается между data.js и app.js. Не трогает DOM, хранилище браузера и генератор случайных чисел.
   Все пороги берутся из D.METHOD, упражнения — из D.BY_ID / D.STEP. */
window['DSE'] = (function () {
  'use strict';

  var DAY_MS = 86400000;
  var PRIMARY_BY_PAT = {
    squat: 'quads', lunge: 'quads', hpush: 'chest', vpush: 'shoulders',
    hpull: 'back', vpull: 'back'
  };

  function M() { return window.D.METHOD; }
  function byId(id) { return id && window.D.BY_ID ? window.D.BY_ID[canonId(id)] || null : null; }
  function canonId(id) {
    return (window.D.ALIAS && window.D.ALIAS[id]) || id;
  }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function roundW(w) { return Math.round(w * 10) / 10; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function RP() { return M().rp || {}; }
  function deepCopy(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }

  var PAT_RANK = { squat: 0, hinge: 0, lunge: 0, hpull: 0, vpull: 0, hpush: 0, vpush: 0, quad_iso: 1, ham_iso: 1, glute_iso: 1, chest_iso: 1, lat_iso: 1, delt_iso: 2, rear_delt: 2, traps: 2, biceps: 3, triceps: 3, calves: 4, core: 5 };
  var GROUP_RANK = { quads: 0, ham: 0, glutes: 0, back: 1, chest: 2, shoulders: 3, traps: 4, biceps: 5, triceps: 6, calves: 7, abs: 8 };
  var TROLE_ORDER = ['compound_base', 'secondary_compound', 'isolation_single', 'isolation_multi', 'lengthened_bias', 'shortened_bias', 'stability_core', 'high_rep_pump'];
  var TROLE_LABELS = {
    compound_base: 'Базовое многосуставное',
    secondary_compound: 'Многосуставное в тренажёре',
    isolation_single: 'Изоляция односуставная целевая',
    isolation_multi: 'Изоляция многофункциональной группы',
    lengthened_bias: 'Акцент на растянутой позиции',
    shortened_bias: 'Акцент на сокращённой позиции',
    stability_core: 'Стабильность и кор',
    high_rep_pump: 'Высокоповторный памп/добор'
  };
  var SCENARIO_LABELS = { A: 'Сценарий А', B: 'Сценарий Б', V: 'Сценарий В', G: 'Сценарий Г' };

  function groupRankOf(ex) {
    if (!ex) return 9;
    if (ex.pat === 'core') return 8;
    return GROUP_RANK[ex.g] !== undefined ? GROUP_RANK[ex.g] : 9;
  }

  function troleFor(ex) {
    if (!ex || typeof ex !== 'object') return 'isolation_single';
    var tr = RP().troleRules || { lengthenedIds: [], shortenedIds: [], multiPats: [] };
    if (ex.pat === 'core' || ex.g === 'core' || ex.g === 'abs') return 'stability_core';
    if (ex.pat === 'hinge') return 'lengthened_bias';
    if (PAT_RANK[ex.pat] === 0 && (ex.eq === 'machine' || ex.eq === 'smith')) return 'secondary_compound';
    if (PAT_RANK[ex.pat] === 0) return 'compound_base';
    if (ex.pat === 'chest_iso' && ex.eq === 'cable') return 'high_rep_pump';
    if ((tr.lengthenedIds || []).indexOf(ex.id) !== -1) return 'lengthened_bias';
    if ((tr.shortenedIds || []).indexOf(ex.id) !== -1) return 'shortened_bias';
    if ((tr.multiPats || []).indexOf(ex.pat) !== -1) return 'isolation_multi';
    return 'isolation_single';
  }

  function validTrole(t) { return typeof t === 'string' && TROLE_ORDER.indexOf(t) !== -1; }

  function effRir(s) {
    if (!s || typeof s !== 'object') return undefined;
    if (isNum(s.rir)) return s.rir;
    if (isNum(s.rpe)) return clamp(Math.round(10 - s.rpe), 0, 10);
    return undefined;
  }

  function rpeToRir(rpe) { return isNum(rpe) ? clamp(Math.round(10 - rpe), 0, 10) : null; }
  function rirToRpe(rir) { return isNum(rir) ? clamp(10 - rir, 0, 10) : null; }
  function stepOf(ex) { return ex ? (window.D.STEP[ex.eq] || 0) : 0; }

  function raisesVolume(d) {
    if (!d) return false;
    var k = typeof d === 'string' ? d : (d.kind || (d.decision && d.decision.action) || d.action);
    if (k === 'increase_volume' || k === 'add_sets' || k === 'auto_mrv_target') return true;
    if (k === 'reduce_volume' || k === 'reduce_intensity' || k === 'reduce_load' || k === 'backoff_weight' ||
        k === 'start_deload' || k === 'hold_weight' || k === 'no_change' || k === 'manual_weight_respect') return false;
    var dec = (d.decision && typeof d.decision === 'object') ? d.decision : d;
    if (dec.addSets === true || dec.increaseSets === true) return true;
    return false;
  }

  function schemeLite(ex, goal, level) {
    goal = goal || 'mass';
    var sc = (window.D.RULES.schemes[goal] || window.D.RULES.schemes.mass);
    var base = isBasePat(ex);
    var q = base ? sc.base : sc.iso;
    var rest = q.rest;
    if (!isNum(rest)) {
      var rt = window.D.RULES.rest || [];
      rest = 90;
      for (var i = 0; i < rt.length; i++) {
        if (q.hi <= rt[i].hi) { rest = rt[i].sec; break; }
      }
    }
    var rir = isNum(q.rir) ? q.rir : (sc.rir ? sc.rir[base ? 0 : 1] : defaultTargetRir(ex, goal));
    if (level === 'beginner') rir = Math.max(2, Math.min(3, Math.round(rir)));
    else rir = clamp(Math.round(rir), 0, 3);
    return { lo: q.lo, hi: q.hi, rir: rir, rest: rest };
  }

  function ensureItemTroles(program) {
    if (!program || !Array.isArray(program.days)) return;
    program.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        it.trole = validTrole(it.trole) ? it.trole : troleFor(ex);
      });
    });
  }

  var snapSeq = 0, adaptSeq = 0;

  function pushPlanSnapshot(state, reason, now) {
    if (!state || !state.program || !Array.isArray(state.program.days)) return null;
    if (!Array.isArray(state.planHistory)) state.planHistory = [];
    var days = deepCopy(state.program.days);
    var last = state.planHistory.length ? state.planHistory[state.planHistory.length - 1] : null;
    if (last && JSON.stringify(last.days) === JSON.stringify(days)) return last;
    var at = isNum(now) ? now : 0;
    snapSeq++;
    var snap = { id: 'pv' + at + '_' + snapSeq, at: at, reason: String(reason || ''), days: days };
    state.planHistory.push(snap);
    var maxN = (RP().logs && RP().logs.planHistoryMax) || 40;
    if (state.planHistory.length > maxN) state.planHistory.splice(0, state.planHistory.length - maxN);
    return snap;
  }

  function recordAdaptLog(state, entry) {
    if (!state || !entry) return entry;
    if (!Array.isArray(state.adaptLog)) state.adaptLog = [];
    state.adaptLog.push(entry);
    var maxN = (RP().logs && RP().logs.adaptMax) || 300;
    if (state.adaptLog.length > maxN) state.adaptLog.splice(0, state.adaptLog.length - maxN);
    return entry;
  }

  function makeDecision(fields, now) {
    var at = isNum(now) ? now : 0;
    var d = Object.assign({
      scenario: 'none', reason: '', inputs: {}, data: {}, expected: '',
      actions: [], autoSafe: false, appliedAutomatically: false
    }, fields || {});
    adaptSeq++;
    d.id = 'ad' + at + '_' + adaptSeq;
    d.at = at;
    d.date = new Date(at).toISOString();
    if (!d.inputs || typeof d.inputs !== 'object') d.inputs = {};
    if (!d.data || typeof d.data !== 'object') d.data = {};
    if (!d.scenarioRu) {
      d.scenarioRu = d.scenario === 'A' ? 'А' : d.scenario === 'B' ? 'Б' : d.scenario === 'V' ? 'В' : d.scenario === 'G' ? 'Г' : String(d.scenario || '');
    }
    return d;
  }

  function primaryMuscle(ex) {
    if (!ex) return '';
    if (ex.pat === 'core') return 'abs';
    if (ex.pat === 'hinge') return ex.g === 'glutes' ? 'glutes' : 'ham';
    return PRIMARY_BY_PAT[ex.pat] || ex.g;
  }

  function affinity(ex, m) {
    if (!ex) return m ? 0 : {};
    if (m) return affinity(ex)[m] || 0;
    if (ex.pat === 'core') return { abs: 1 };
    var vm = M().volume;
    var a;
    if (ex.pat === 'hinge') {
      a = {};
      var src = ex.g === 'glutes' ? vm.hingeGlute : vm.hingeHam;
      Object.keys(src).forEach(function (m) { a[m] = src[m]; });
    } else {
      a = {};
      var base = vm.patAff[ex.pat];
      if (base) Object.keys(base).forEach(function (m) { a[m] = base[m]; });
      a[ex.g] = Math.max(a[ex.g] || 0, 1);
    }
    return a;
  }

  function isBasePat(ex) {
    if (!ex) return false;
    return ['squat', 'hinge', 'lunge', 'hpull', 'vpull', 'hpush', 'vpush'].indexOf(ex.pat) !== -1;
  }

  function defaultTargetRir(ex, goal) {
    var sc = (window.D.RULES.schemes[goal] || window.D.RULES.schemes.mass);
    return isBasePat(ex) ? sc.rir[0] : sc.rir[1];
  }

  /* ================= TrainingMethod ================= */

  var TrainingMethod = {
    goalProfile: function (goal) {
      return M().goals[goal] || M().goals.mass;
    },
    goalLabel: function (goal) {
      return (M().goals[goal] || M().goals.mass).label;
    },
    isBodyweightLike: function (ex) {
      if (!ex) return false;
      return ex.eq === 'bodyweight' || !(window.D.STEP[ex.eq] || 0);
    },
    primaryMuscle: primaryMuscle,
    affinity: affinity,
    isBase: isBasePat,
    targetRirFor: defaultTargetRir
  };

  /* ================= TrainingHistory ================= */

  function validRir(v) { return isNum(v) && v >= 0 && v <= 5; }

  var TrainingHistory = {
    canonId: canonId,
    findById: function (state, id) {
      var list = (state && state.history) || [];
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
      return null;
    },
    /* все вхождения конкретного exId — никогда не склеиваем разные упражнения.
       Возвращает новые сверху: [{ h, e, ts }] */
    entriesFor: function (state, exId, limit) {
      var id = canonId(exId), out = [];
      var list = (state && state.history) || [];
      for (var i = 0; i < list.length; i++) {
        var h = list[i];
        if (!h || !Array.isArray(h.entries)) continue;
        for (var j = 0; j < h.entries.length; j++) {
          var e = h.entries[j];
          if (e && canonId(e.exId) === id && Array.isArray(e.sets) && e.sets.length) {
            out.push({ h: h, e: e, ts: h.ts || 0 });
            break;
          }
        }
        if (limit && out.length >= limit) break;
      }
      return out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    },
    chronological: function (state, exId, limit) {
      return TrainingHistory.entriesFor(state, exId, limit).slice().reverse();
    }
  };

  /* ================= VolumeCalculator =================
     План: подходы из program.days с коэффициентами muscleAffinity.
     Факт: только выполненные подходы (done !== false и r > 0).
     Разделяем прямую работу (основная мышца упражнения) и косвенную (a[m]). */

  function isDoneSet(s) {
    return !!s && s.done !== false && (Number(s.r) || 0) > 0;
  }

  function emptyMuscleMap(fn) {
    var out = {};
    window.D.GORDER.forEach(function (m) { out[m] = fn(m); });
    return out;
  }

  function addItemVolume(acc, ex, sets) {
    if (!ex || !(sets > 0)) return;
    var a = affinity(ex), pm = primaryMuscle(ex);
    Object.keys(a).forEach(function (m) {
      var v = sets * a[m];
      if (!acc[m]) acc[m] = { direct: 0, indirect: 0, total: 0 };
      if (m === pm) acc[m].direct += v;
      else acc[m].indirect += v;
      acc[m].total += v;
    });
  }

  function roundMuscleMap(acc, digits) {
    var k = Math.pow(10, digits == null ? 1 : digits);
    var out = emptyMuscleMap(function () { return { direct: 0, indirect: 0, total: 0 }; });
    Object.keys(acc).forEach(function (m) {
      out[m] = {
        direct: Math.round(acc[m].direct * k) / k,
        indirect: Math.round(acc[m].indirect * k) / k,
        total: Math.round(acc[m].total * k) / k
      };
    });
    return out;
  }

  var VolumeCalculator = {
    isDoneSet: isDoneSet,
    /* Плановый недельный объём (совместим с weekVolume() по .total) */
    plan: function (program) {
      var acc = {};
      if (program && Array.isArray(program.days)) {
        program.days.forEach(function (d) {
          (d.items || []).forEach(function (it) {
            addItemVolume(acc, byId(it.exId), Number(it.sets) || 0);
          });
        });
      }
      return roundMuscleMap(acc, 2);
    },
    /* Факт из списка записей [{ts, entries}] в диапазоне [since, until] */
    factFromRecords: function (records, since, until) {
      var acc = {}, freq = {}, sessions = 0;
      var lo = isNum(since) ? since : 0;
      var hi = isNum(until) ? until : Infinity;
      (records || []).forEach(function (r) {
        if (!r || (isNum(r.ts) && (r.ts < lo || r.ts > hi))) return;
        if (!Array.isArray(r.entries)) return;
        sessions++;
        var seen = {};
        r.entries.forEach(function (e) {
          var ex = byId(e && e.exId);
          if (!ex || !Array.isArray(e.sets)) return;
          var n = 0;
          e.sets.forEach(function (s) { if (isDoneSet(s)) n++; });
          if (!n) return;
          addItemVolume(acc, ex, n);
          var a = affinity(ex);
          Object.keys(a).forEach(function (m) {
            if (a[m] >= 0.5 && !seen[m]) { seen[m] = true; freq[m] = (freq[m] || 0) + 1; }
          });
        });
      });
      return {
        muscles: roundMuscleMap(acc, 2),
        frequency: freq,
        sessions: sessions,
        since: lo,
        until: hi
      };
    },
    /* Сводка: план недели, факт за 7 дней (скользящее окно) и за текущий блок */
    report: function (state, now) {
      now = isNum(now) ? now : 0;
      var hist = (state && state.history) || [];
      var weekMs = M().volume.windowsDays * DAY_MS;
      var weekFact = VolumeCalculator.factFromRecords(hist, now - weekMs, now);
      var blockStart = state && state.program && state.program.block && state.program.block.startedAt;
      if (!isNum(blockStart)) blockStart = state && state.program && state.program.createdAt;
      var blockSince = isNum(blockStart) ? Math.min(blockStart, now) : now - weekMs;
      var blockFact = VolumeCalculator.factFromRecords(hist, blockSince, now);
      var blockDays = Math.max(1, (now - blockSince) / DAY_MS);
      var plan = VolumeCalculator.plan(state && state.program);
      var target = {};
      D_GORDEREach(function (m) { target[m] = (state.volTargetFn ? state.volTargetFn(m) : null); });

      var muscles = {};
      window.D.GORDER.forEach(function (m) {
        var p = plan[m] || { direct: 0, indirect: 0, total: 0 };
        var w = weekFact.muscles[m] || { direct: 0, indirect: 0, total: 0 };
        muscles[m] = {
          plan: p,
          fact7: w,
          block: blockFact.muscles[m] || { direct: 0, indirect: 0, total: 0 },
          blockWeeklyTotal: Math.round(((blockFact.muscles[m] || {}).total || 0) / (blockDays / 7) * 10) / 10,
          delta7: Math.round((w.total - p.total) * 10) / 10
        };
      });
      return {
        now: now,
        since7: now - weekMs,
        until: now,
        plan: plan,
        fact7: weekFact,
        block: blockFact,
        blockSince: blockSince,
        blockWeeks: Math.round((blockDays / 7) * 10) / 10,
        muscles: muscles
      };
    },
    /* Понятная подпись без автоматического повышения плана */
    note: function (state, now) {
      var r = VolumeCalculator.report(state, now);
      if (!state || !state.program) return 'Программа ещё не собрана — факт считаем по выполненным подходам.';
      if (!r.fact7.sessions) return 'За последние 7 дней выполненных подходов нет (пропущенная тренировка = 0). План не повышаем.';
      return 'Факт за 7 дней: ' + r.fact7.sessions + ' ' + pluralRu(r.fact7.sessions, 'тренировка', 'тренировки', 'тренировок') +
        '. План за неделю фиксирован и не повышается автоматически, даже если факт ниже плана.';
    },
    dailyLast7: function (history, now) {
      now = isNum(now) ? now : 0;
      var out = [];
      for (var d = 6; d >= 0; d--) {
        var dayStart = new Date(now - d * DAY_MS);
        dayStart.setHours(0, 0, 0, 0);
        var t0 = dayStart.getTime(), t1 = t0 + DAY_MS - 1;
        var vol = 0, sets = 0, sess = 0;
        (history || []).forEach(function (h) {
          if (!h || h.ts < t0 || h.ts > t1 || !Array.isArray(h.entries)) return;
          sess++;
          h.entries.forEach(function (e) {
            (e.sets || []).forEach(function (s) {
              if (isDoneSet(s)) { sets++; vol += (Number(s.w) || 0) * (Number(s.r) || 0); }
            });
          });
        });
        out.push({ date: t0, volume: Math.round(vol), sets: sets, sessions: sess });
      }
      return out;
    }
  };

  function D_GORDEREach(fn) { window.D.GORDER.forEach(fn); }

  function pluralRu(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  /* ================= ProgressionEngine =================
     Двойная прогрессия:
     - вес растёт на шаг инвентаря, когда все плановые подходы сделаны на рабочем весе,
       все подходы достигли верхней границы hi, RIR (если указан) >= целевого и нет «тяжело».
     - RIR неизвестен (!== 0): вес повышаем только при верхнем диапазоне во всех подходах
       и явном самочувствии «нормально»/«легко». Без RIR и без ощущений — держим вес.
     - после повышения стартовые повторы сбрасываются к lo; при удержании цель —
       повторить/прибавить повторы внутри диапазона.
     - свой вес / шаг 0: вес не выдумываем, прогресс идёт через повторы.
     - неполная тренировка: невыполненные подходы не засчитываются; вес не растёт.
     - волны «после 2 повышений шаг назад» нет. Шаг назад — только при явной просадке. */

  function validFeel(f) { return f === 'easy' || f === 'normal' || f === 'hard'; }

  /* метрики одной записи тренировки (h — запись истории, e — упражнение в ней) */
  function entryMetrics(h, e) {
    var sets = (e && Array.isArray(e.sets) ? e.sets : []).filter(function (s) {
      return s && (Number(s.r) || 0) > 0;
    });
    var n = sets.length;
    var maxW = 0, minR = Infinity, maxR = 0, sumR = 0, bestE1 = 0;
    var rirs = [], rirBelow = 0;
    var targetRir = e && isNum(e.targetRir) ? e.targetRir : null;
    sets.forEach(function (s) {
      var w = Number(s.w) || 0, r = Number(s.r) || 0;
      if (w > maxW) maxW = w;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      sumR += r;
      var e1 = w > 0 ? w * (1 + r / M().analysis.e1rmDiv) : r;
      if (e1 > bestE1) bestE1 = e1;
      var er = effRir(s);
      if (isNum(er)) {
        rirs.push(er);
        if (targetRir !== null && er < targetRir) rirBelow++;
      }
    });
    var planned = e && isNum(e.plannedSets) && e.plannedSets > 0 ? e.plannedSets : n;
    var minRir = rirs.length ? Math.min.apply(null, rirs) : null;
    return {
      count: n,
      plannedSets: planned,
      completedAll: planned > 0 && n >= planned,
      missed: Math.max(0, planned - n),
      maxW: roundW(maxW),
      minR: n ? minR : 0,
      maxR: maxR,
      sumR: sumR,
      meanR: n ? Math.round((sumR / n) * 100) / 100 : 0,
      e1rm: Math.round(bestE1 * 10) / 10,
      hasRir: rirs.length > 0,
      minRir: minRir,
      meanRir: rirs.length ? Math.round((rirs.reduce(function (a, b) { return a + b; }, 0) / rirs.length) * 100) / 100 : null,
      rirBelowTarget: rirBelow,
      targetRir: targetRir,
      feel: h && validFeel(h.feel) ? h.feel : null,
      lo: e && isNum(e.lo) ? e.lo : null,
      hi: e && isNum(e.hi) ? e.hi : null
    };
  }

  var ProgressionEngine = {
    entryMetrics: entryMetrics,

    /* чистое решение по упражнению на одну сессию.
       ctx: { ex, prevW, workW, lo, hi, plannedSets, targetRir, doneRows:[{w,r,rir?}], feel, deload,
              priorBelowLo (сколько подряд прошлых сессий было ниже lo на этом весе), blockId, now } */
    decide: function (ctx) {
      var ex = ctx.ex || null;
      var step = ex ? (window.D.STEP[ex.eq] || 0) : 0;
      var prevW = isNum(ctx.prevW) ? ctx.prevW : 0;
      var done = (ctx.doneRows || []).filter(function (r) { return r && (Number(r.r) || 0) > 0; });
      var planned = isNum(ctx.plannedSets) && ctx.plannedSets > 0 ? ctx.plannedSets : (done.length || 1);
      var lo = isNum(ctx.lo) ? ctx.lo : 1;
      var hi = isNum(ctx.hi) && ctx.hi >= lo ? ctx.hi : Math.max(lo, 1);
      var targetRir = isNum(ctx.targetRir) ? ctx.targetRir : (ex ? defaultTargetRir(ex, 'mass') : 2);
      var feel = validFeel(ctx.feel) ? ctx.feel : null;

      var workW = isNum(ctx.workW) && ctx.workW > 0 ? ctx.workW :
        (done.length ? Math.max.apply(null, done.map(function (r) { return r.w || 0; })) : prevW);

      if (!done.length) {
        return {
          action: 'none', state: 'insufficient', w: prevW, from: prevW, to: prevW,
          nextReps: lo, rir: null, reason: 'Нет выполненных подходов — вес и ориентир не меняем.',
          completedAll: false
        };
      }
      var workRows = done.filter(function (r) { return (r.w || 0) >= workW - 1e-6; });
      var nW = workRows.length;
      var allDone = done.length >= planned && nW >= planned;
      var minR = Math.min.apply(null, workRows.map(function (r) { return r.r; }));
      var maxR = Math.max.apply(null, done.map(function (r) { return r.r; }));
      var rirs = workRows.map(function (r) { return effRir(r); }).filter(isNum);
      var hasRir = rirs.length > 0;
      var minRir = hasRir ? Math.min.apply(null, rirs) : null;
      var rirOk = hasRir ? minRir >= targetRir : null;

      var common = {
        from: roundW(prevW), rir: minRir, hasRir: hasRir, completedAll: allDone,
        minR: minR, maxR: maxR, workW: roundW(workW), nextReps: lo, blockId: ctx.blockId || null
      };

      if (ctx.manualW) {
        var mwHold = roundW(workW);
        return Object.assign({}, common, {
          action: 'hold', state: 'manual', manualProtected: true,
          w: mwHold, to: mwHold,
          nextReps: lo,
          reason: 'Вес задан вами вручную — автоматика его не меняет'
        });
      }

      if (ctx.deload) {
        var holdW = roundW(workW);
        return Object.assign({}, common, {
          action: 'hold', state: 'deload', w: holdW, to: holdW,
          nextReps: lo,
          reason: 'Разгрузочная неделя: вес держим, повторы от нижней границы (' + lo + '), запас не меньше цели.'
        });
      }

      /* Свой вес или шаг инвентаря = 0: вес не меняем и не придумываем */
      if (step <= 0) {
        var goodBw = allDone && minR >= hi && rirOk !== false && feel !== 'hard';
        var nextBw = lo;
        if (minR >= hi) nextBw = hi;
        else if (minR >= lo && rirOk !== false && feel !== 'hard') nextBw = Math.min(hi, minR + 1);
        else nextBw = Math.max(lo, Math.min(hi, minR));
        return Object.assign({}, common, {
          action: goodBw ? 'reps' : 'hold',
          state: goodBw ? 'progress' : (feel === 'hard' || rirOk === false ? 'fatigued' : 'stable'),
          w: roundW(workW), to: roundW(workW), nextReps: nextBw,
          reason: goodBw
            ? 'Свой вес: все ' + planned + ' подходов на ' + hi + ' повт. — закрепляем верх диапазона и качество.'
            : (feel === 'hard' || rirOk === false
              ? 'Свой вес: ощущения тяжёлые или RIR ниже цели — повторы не наращиваем.'
              : 'Свой вес: цель по повторам ' + nextBw + ' (диапазон ' + lo + '–' + hi + '), вес не придумываем.')
        });
      }

      /* Повышение веса */
      var whyNoBump = null;
      if (!allDone) {
        whyNoBump = 'Выполнено ' + Math.min(done.length, nW) + ' из ' + planned + ' подходов на рабочем весе — вес не повышаем.';
      } else if (minR < hi) {
        whyNoBump = 'Выполнено ' + done.length + '/' + planned + ' подходов, минимум ' + minR + ' повт. при верхней границе ' + hi + ' — закрепляем вес.';
      } else if (rirOk === false) {
        whyNoBump = 'Все подходы по ' + hi + ' повт., но RIR ' + minRir + ' ниже целевого ' + targetRir + ' — вес держим.';
      } else if (feel === 'hard') {
        whyNoBump = 'Повторы есть, но тренировка отмечена как тяжёлая — вес пока держим.';
      } else if (!hasRir && !feel) {
        whyNoBump = 'Все подходы по ' + hi + ' повт. Без RIR или оценки ощущений вес не повышаем автоматически — укажите RIR или отметьте «Нормально».';
      }

      if (!whyNoBump) {
        var bumped = roundW(workW + step);
        return Object.assign({}, common, {
          action: 'bump', state: 'progress',
          w: bumped, to: bumped, from: roundW(workW), nextReps: lo,
          reason: 'Все ' + planned + ' подходов на ' + hi + ' повт.' +
            (hasRir ? ' при RIR ' + minRir + ' (цель ' + targetRir + ')' : '') +
            (feel === 'easy' ? ', ощущения лёгкие' : feel === 'normal' ? ', ощущения нормальные' : '') +
            ' — вес +' + String(step).replace('.', ',') + ' кг, повторы снова от ' + lo + '.' +
            (ex && ex.eq === 'dumbbell' ? ' Гантели — не чаще чем раз в 1–2 недели, малыми шагами.' : '')
        });
      }

      /* Шаг назад только при устойчивой или выраженной просадке ниже lo (не волна!) */
      var hardLow = minR < lo && ((minRir !== null && minRir === 0) || feel === 'hard');
      var severe = minR <= Math.max(1, lo - 3) && (minRir === null || minRir === 0 || feel === 'hard');
      var chronic = (ctx.priorBelowLo || 0) >= 1; /* эта сессия — уже вторая подряд ниже lo */
      if (allDone && hardLow && (chronic || severe)) {
        var downW = Math.max(0, roundW(workW - step));
        return Object.assign({}, common, {
          action: 'backoff', state: 'decline', w: downW, to: downW,
          from: roundW(workW), nextReps: lo,
          reason: 'Повторы просели ниже нижней границы (' + minR + ' при цели от ' + lo + ') и запас на нуле/тяжело — временно снижаем вес на шаг, чтобы вернуть технику.'
        });
      }

      /* Удержание с умным стартовым ориентиром повторов */
      var nextR = lo;
      if (minR >= lo && rirOk !== false && feel !== 'hard') nextR = Math.min(hi, minR + 1);
      else nextR = Math.max(lo, Math.min(hi, minR));

      return Object.assign({}, common, {
        action: 'hold', state: feel === 'hard' || rirOk === false ? 'fatigued' : 'stable',
        w: roundW(workW), to: roundW(workW), nextReps: nextR,
        reason: whyNoBump + ' Ориентир повторов на следующую тренировку: ' + nextR + '.'
      });
    },

    /* ориентир стартовых повторов для новой тренировки по сохранённому состоянию */
    nextReps: function (state, exId, item) {
      var id = canonId(exId);
      var wRec = state.weights && state.weights[id];
      var pRec = state.progress && (state.progress[id] || state.progress[exId]);
      var lo = item.lo, hi = item.hi;
      var isDeload = !!(state.program && state.program.deload);
      if (isDeload) return lo;
      if (pRec && isNum(pRec.targetR) && pRec.targetR >= lo && pRec.targetR <= hi) return pRec.targetR;
      if (wRec && isNum(wRec.targetR) && wRec.targetR >= lo && wRec.targetR <= hi) return wRec.targetR;
      var entries = TrainingHistory.entriesFor(state, id, 1);
      if (entries.length) {
        var m = entryMetrics(entries[0].h, entries[0].e);
        if (m.minR >= lo && m.minR < hi) return Math.min(hi, m.minR);
        if (m.minR >= hi) return Math.min(hi, Math.max(lo, (pRec && isNum(pRec.targetR) ? pRec.targetR : (wRec && isNum(wRec.targetR) ? wRec.targetR : lo))));
      }
      return lo;
    },

    /* сколько прошлых тренировок подряд на сопоставимом весе были ниже lo */
    priorBelowLo: function (state, exId, workW, lo) {
      var entries = TrainingHistory.entriesFor(state, exId, 8);
      var n = 0;
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i].e;
        var w = Number(e.sets[0] && e.sets[0].w) || 0;
        var maxW = Math.max.apply(null, e.sets.map(function (s) { return Number(s.w) || 0; }));
        if (maxW > 0 && Math.abs(maxW - workW) > Math.max(1, workW * 0.03)) break;
        var minR = Math.min.apply(null, e.sets.map(function (s) { return Number(s.r) || 0; }));
        if (minR < lo) n++;
        else break;
      }
      return n;
    }
  };

  /* ================= ProgressAnalyzer =================
     Состояния: insufficient, progress, stable, possible_stall, stall, decline.
     Никогда не ставит «стагнацию» по 2 тренировкам и не смешивает разные exId. */

  var ProgressAnalyzer = {
    /* анализ одного exId. opts.now — для подписей */
    analyzeEx: function (state, exId, opts) {
      opts = opts || {};
      var P = M().analysis;
      var id = canonId(exId);
      var hist = TrainingHistory.entriesFor(state, id, 8);
      var n = hist.length;
      if (n < 2) {
        return {
          exId: id, state: 'insufficient', sessions: n, comparable: n, reasons: [
            n === 1 ? 'По этому упражнению только 1 тренировка — данных для вывода мало.' : 'По этому упражнению пока нет истории.'
          ]
        };
      }

      var ms = hist.map(function (x) { return entryMetrics(x.h, x.e); }); /* новые сверху */
      var last = ms[0];
      var isBw = last.maxW === 0 || TrainingMethod.isBodyweightLike(byId(id));

      /* сопоставимые сессии: близкий рабочий вес (± loadTolerancePct) или свой вес */
      var compIdx = [0];
      for (var i = 1; i < ms.length; i++) {
        var sameLoad = isBw ? true :
          Math.abs(ms[i].maxW - last.maxW) <= Math.max(1, last.maxW * P.loadTolerancePct / 100);
        if (sameLoad) compIdx.push(i);
      }
      var comp = compIdx.map(function (i) { return ms[i]; }); /* новые сверху, внутри сопоставимого веса */
      var k = comp.length;

      var reasons = [];
      var tolPct = P.loadTolerancePct;

      /* 1. Рост веса относительно предыдущих тренировок (для железа) */
      if (!isBw) {
        var prevW = ms[1].maxW;
        if (last.maxW > prevW && last.minR >= (last.lo || 0)) {
          reasons.push('Рабочий вес вырос: ' + prevW + ' → ' + last.maxW + ' кг при ' + last.minR + ' повт. минимум.');
          return { exId: id, state: 'progress', sessions: n, comparable: k, reasons: reasons };
        }
      }

      /* 2. Прогресс внутри сопоставимого веса: повторы или запас RIR растут */
      if (k >= 2) {
        var older = comp[1];
        var rGain = last.sumR - older.sumR;
        var rirGain = last.hasRir && older.hasRir ? (last.meanRir - older.meanRir) : null;
        if (rGain > 0) {
          reasons.push('На том же весе сумма повторений растёт: ' + older.sumR + ' → ' + last.sumR +
            (isBw ? '' : ' (' + last.maxW + ' кг)'));
          return { exId: id, state: 'progress', sessions: n, comparable: k, reasons: reasons };
        }
        if (rGain === 0 && rirGain !== null && rirGain > 0.2) {
          reasons.push('Вес и повторы те же, но запас RIR вырос (' + older.meanRir + ' → ' + last.meanRir + ') — техника/мышцы адаптируются.');
          return { exId: id, state: 'progress', sessions: n, comparable: k, reasons: reasons };
        }
      }

      /* 3. Просадка (decline): заметное падение e1RM или повторений на сопоставимой нагрузке */
      var recent = ms.slice(0, P.declineWindow);
      var e1Drop = false, rDrop = false, missedRecent = 0;
      if (!isBw && recent.length >= 2) {
        var prevE1 = recent[1].e1rm;
        if (prevE1 > 0 && last.e1rm < prevE1 * 0.95 && last.minR < recent[1].minR) e1Drop = true;
      }
      if (k >= 2) {
        var bestMinR = Math.max.apply(null, comp.slice(0, P.declineWindow).map(function (m) { return m.minR; }));
        var olderMinR = comp[1].minR;
        if (last.minR <= bestMinR - 2 && last.minR < olderMinR) rDrop = true;
      }
      recent.forEach(function (m) { if (!m.completedAll) missedRecent++; });

      if (e1Drop || (rDrop && missedRecent >= 1) || (rDrop && last.feel === 'hard')) {
        if (e1Drop) reasons.push('Расчётный максимум (e1RM) упал больше чем на 5% к прошлой тренировке (' + recent[1].e1rm + ' → ' + last.e1rm + ').');
        if (rDrop) reasons.push('Повторы на сопоставимом весе снизились с ' + comp[1].minR + ' до ' + last.minR + ' в минимальном подходе.');
        if (missedRecent) reasons.push('Неполное выполнение плана в ' + missedRecent + ' из последних ' + recent.length + ' тренировок.');
        if (last.feel === 'hard') reasons.push('Последняя тренировка оценена как тяжёлая.');
        return { exId: id, state: 'decline', sessions: n, comparable: k, reasons: reasons };
      }

      /* 4. Плато / стагнация — только на длинной серии сопоставимых тренировок.
            Допускаем малый разброс (±2 повт. или 3% суммы), важно отсутствие прироста к первой сессии серии. */
      var tolSum = Math.max(1, Math.round(comp[0].sumR * 0.03));
      var sameW = comp.every(function (m) { return isBw ? m.maxW === 0 : Math.abs(m.maxW - comp[0].maxW) <= 1; });
      var sumSpread = Math.max.apply(null, comp.map(function (m) { return m.sumR; })) -
                      Math.min.apply(null, comp.map(function (m) { return m.sumR; }));
      var noGrowth = comp[0].sumR <= comp[k - 1].sumR + tolSum && last.minR <= comp[k - 1].minR + 1;
      var nearFlat = sameW && sumSpread <= Math.max(2, tolSum * 2) && noGrowth;

      if (k >= P.minSessionsForStall && nearFlat) {
        reasons.push('На одном рабочем весе (' + (isBw ? 'свой вес' : last.maxW + ' кг') + ') уже ' + k +
          ' сопоставимых тренировки без прироста повторений (сумма ' + last.sumR + ' повт., колебания в пределах ±' + Math.max(2, tolSum * 2) + '). Это вероятный застой, а не приговор: проверьте сон, питание, объём и усталость — менять упражнение первым делом не нужно.');
        if (last.hasRir) reasons.push('Средний RIR последней сессии: ' + last.meanRir + '.');
        return { exId: id, state: 'stall', sessions: n, comparable: k, reasons: reasons };
      }
      if (k >= P.possibleStallSessions && nearFlat) {
        reasons.push('Пока плато на ' + k + ' сопоставимых тренировках (' + last.sumR + ' повт. суммарно). Для вывода о застое нужно минимум ' + P.minSessionsForStall + ' — продолжаем двойную прогрессию.');
        return { exId: id, state: 'possible_stall', sessions: n, comparable: k, reasons: reasons };
      }

      if (k < 3 && nearFlat) {
        reasons.push('Всего ' + k + ' сопоставимые тренировки на одном весе (' + last.sumR + ' повт. суммарно) — мало данных для вывода о застое, продолжаем двойную прогрессию.');
      } else if (k >= 2) {
        reasons.push('Серия не является ровным плато: сопоставимых сессий ' + k + ', сумма повторов колеблется (' + last.sumR + ' в последней).');
      } else {
        reasons.push('Рабочий вес недавно менялся (сопоставимых тренировок ' + k + ', всего ' + n + ') — сравнение корректно только по близким весам (±' + tolPct + '%).');
      }
      if (last.hasRir) reasons.push('Последний RIR в среднем ' + last.meanRir + ', ощущения: ' + feelLabel(last.feel) + '.');
      return { exId: id, state: 'stable', sessions: n, comparable: k, reasons: reasons };
    },

    analyze: function (state, exIdOrOpts, opts) {
      if (typeof exIdOrOpts === 'string') return ProgressAnalyzer.analyzeEx(state, exIdOrOpts, opts || {});
      var o = exIdOrOpts || {};
      var summary = ProgressAnalyzer.programSummary(state);
      var muscles = {};
      window.D.GORDER.forEach(function (m) { muscles[m] = ProgressAnalyzer.analyzeMuscle(state, m, o); });
      return { state: (summary.counts.stall || summary.counts.decline) ? 'attention' : 'ok', summary: summary, muscles: muscles };
    },

    analyzeMuscle: function (state, muscle, opts) {
      opts = opts || {};
      var now = isNum(opts.now) ? opts.now : 0;
      var sessions = [];
      var hist = (state && Array.isArray(state.history)) ? state.history.slice().sort(function (a, b) {
        return (a.ts || 0) - (b.ts || 0);
      }) : [];
      hist.forEach(function (h, hi) {
        var setsCount = 0, sumR = 0, maxW = 0, rirs = [], vol = 0;
        (h.entries || []).forEach(function (e) {
          var ex = byId(e.exId);
          if (!ex || primaryMuscle(ex) !== muscle) return;
          (e.sets || []).forEach(function (s) {
            if (!s || (Number(s.r) || 0) <= 0) return;
            setsCount++;
            sumR += Number(s.r) || 0;
            var w = Number(s.w) || 0;
            if (w > maxW) maxW = w;
            vol += w * (Number(s.r) || 0);
            var er = effRir(s);
            if (isNum(er)) rirs.push(er);
          });
        });
        if (setsCount > 0) {
          sessions.push({ idx: hi, id: h.id || ('h' + hi), ts: h.ts || 0, sets: setsCount, sumR: sumR, maxW: roundW(maxW), vol: Math.round(vol), meanRir: rirs.length ? rirs.reduce(function (a, b) { return a + b; }, 0) / rirs.length : null });
        }
      });

      var n = sessions.length;
      var directSets = sessions.reduce(function (acc, x) { return acc + x.sets; }, 0);
      var spanDays = n >= 2 ? Math.max(7, ((sessions[n - 1].ts || now) - (sessions[0].ts || now)) / DAY_MS + 1) : 7;
      var freqPerWeek = n >= 2 ? Math.round((n / (spanDays / 7)) * 100) / 100 : n;
      var last7Sets = 0;
      if (now > 0) {
        sessions.forEach(function (x) { if (x.ts >= now - 7 * DAY_MS) last7Sets += x.sets; });
      }

      var st = 'insufficient', localMrv = false, reasons = [];
      if (n < 2) {
        reasons.push(n === 0 ? 'Прямых подходов на эту мышцу в истории пока нет.' : 'Прямая работа на мышцу отмечена только в 1 тренировке — мало данных для вывода.');
      } else {
        var last = sessions[n - 1], prev = sessions[n - 2];
        var tol = Math.max(1, last.maxW * M().analysis.loadTolerancePct / 100);
        var sameW = Math.abs(last.maxW - prev.maxW) <= tol;
        var simpleDrops = 0;
        for (var j = n - 1; j >= 1; j--) {
          var c1 = sessions[j], p1 = sessions[j - 1];
          var tolJ = Math.max(1, c1.maxW * M().analysis.loadTolerancePct / 100);
          if (Math.abs(c1.maxW - p1.maxW) <= tolJ && (c1.sumR < p1.sumR || c1.maxW < p1.maxW - tolJ)) simpleDrops++;
          else break;
        }
        if (simpleDrops >= 2) {
          localMrv = true;
          st = 'decline';
          reasons.push('В сопоставимом весе (' + last.maxW + ' кг) сумма повторов падает уже ' + simpleDrops + ' сессии подряд — возможен локальный MRV мышцы или недовосстановление.');
        } else if (n >= 4) {
          var slice4 = sessions.slice(n - 4);
          var flat = slice4.every(function (x) { return Math.abs(x.maxW - slice4[3].maxW) <= Math.max(1, slice4[3].maxW * 0.03); }) &&
            slice4[3].sumR <= slice4[0].sumR + Math.max(1, Math.round(slice4[0].sumR * 0.03));
          var slice3 = sessions.slice(n - 3);
          var flat3 = slice3.every(function (x) { return Math.abs(x.maxW - slice3[2].maxW) <= Math.max(1, slice3[2].maxW * 0.03); }) &&
            slice3[2].sumR <= slice3[0].sumR + Math.max(1, Math.round(slice3[0].sumR * 0.03));
          if (flat) { st = 'stall'; reasons.push('По прямой работе на мышцу нет прироста уже 4+ сопоставимые тренировки — вероятный застой.'); }
          else if (flat3) { st = 'possible_stall'; reasons.push('Наблюдается плато на 3 сессиях — пока наблюдение, не стагнация.'); }
          else if (last.sumR > slice4[0].sumR || last.maxW > slice4[0].maxW) { st = 'progress'; reasons.push('По прямым подходам на мышцу наблюдается прогресс объёма или веса.'); }
          else { st = 'stable'; reasons.push('Прямая работа на мышцу идёт без выраженного плато или спада.'); }
        } else {
          if (last.sumR > prev.sumR || last.maxW > prev.maxW) { st = 'progress'; reasons.push('Прямая работа на мышцу растёт (сумма повторов ' + prev.sumR + ' → ' + last.sumR + ').'); }
          else { st = 'stable'; reasons.push('Прямая работа выполняется стабильно (' + n + ' тренировки — мало для вывода о стагнации).'); }
        }
        if (!sameW) reasons.push('Вес последней тренировки (' + last.maxW + ' кг) отличается от предыдущего (' + prev.maxW + ' кг) — сравнение частично несопоставимо.');
      }

      var rpM = (RP().muscles || {})[muscle];
      return {
        muscle: muscle,
        label: (rpM && rpM.label) || muscle,
        state: st,
        sessions: n,
        directSets: directSets,
        last7Sets: last7Sets,
        weeklySets: Math.round((directSets / (spanDays / 7)) * 10) / 10,
        freqPerWeek: freqPerWeek,
        localMrv: localMrv,
        reasons: reasons,
        localMrvProtocol: (RP().landmarks && RP().landmarks.localMrvText) || '',
        sessionSeries: sessions.slice(-10)
      };
    },

    /* сводка по основным упражнениям программы для обзора блока */
    programSummary: function (state) {
      var counts = { progress: 0, stable: 0, possible_stall: 0, stall: 0, decline: 0, insufficient: 0 };
      var seen = {}, items = [];
      if (state.program && Array.isArray(state.program.days)) {
        state.program.days.forEach(function (d) {
          (d.items || []).forEach(function (it) {
            if (seen[it.exId]) return;
            seen[it.exId] = true;
            var a = ProgressAnalyzer.analyzeEx(state, it.exId);
            counts[a.state] = (counts[a.state] || 0) + 1;
            items.push(a);
          });
        });
      }
      return { counts: counts, items: items };
    }
  };

  function feelLabel(f) {
    return f === 'easy' ? 'легко' : f === 'hard' ? 'тяжело' : f === 'normal' ? 'нормально' : 'не указаны';
  }

  /* ================= FatigueAnalyzer =================
     Считает сигналы накопленной усталости по последним тренировкам.
     Старые записи без feel и RIR не дают ложных баллов за «тяжело». */

  var FatigueAnalyzer = {
    evaluate: function (state, now) {
      var F = M().fatigue;
      var hist = ((state && state.history) || []).slice().sort(function (a, b) {
        return (b.ts || 0) - (a.ts || 0);
      }).slice(0, F.windowSessions);
      var score = 0, hardCount = 0, streak = 0, maxStreak = 0, signalSessions = 0;
      var missedSets = 0, missedSessions = 0, repDropEx = 0, repDropSessions = 0, lowRirSets = 0, lowRirSessions = 0;

      /* справочно: лучшие минимальные повторы на близком весе внутри окна */
      hist.forEach(function (h, idx) {
        if (!h) return;
        var sessMissed = 0, sessDrop = 0, sessLowRir = 0;
        (h.entries || []).forEach(function (e) {
          var sets = (e.sets || []).filter(function (s) { return isDoneSet(s); });
          var planned = isNum(e.plannedSets) && e.plannedSets > 0 ? e.plannedSets : null;
          if (planned !== null && sets.length < planned) {
            var m = planned - sets.length;
            sessMissed += m;
            missedSets += m;
          }
          if (!sets.length) return;
          var minR = Math.min.apply(null, sets.map(function (s) { return Number(s.r) || 0; }));
          var maxW = Math.max.apply(null, sets.map(function (s) { return Number(s.w) || 0; }));
          var targetRir = isNum(e.targetRir) ? e.targetRir : null;
          sets.forEach(function (s) {
            var er0 = effRir(s); if (isNum(er0) && targetRir !== null && er0 < targetRir) sessLowRir++;
          });

          /* сравниваем с другими тренировками окна на близком весе */
          var bestOther = -1;
          hist.forEach(function (h2, idx2) {
            if (idx2 === idx || !h2 || !Array.isArray(h2.entries)) return;
            for (var j = 0; j < h2.entries.length; j++) {
              var e2 = h2.entries[j];
              if (!e2 || canonId(e2.exId) !== canonId(e.exId) || !Array.isArray(e2.sets) || !e2.sets.length) continue;
              var s2 = e2.sets.filter(isDoneSet);
              if (!s2.length) continue;
              var w2 = Math.max.apply(null, s2.map(function (s) { return Number(s.w) || 0; }));
              if (maxW > 0 && Math.abs(w2 - maxW) > Math.max(1, maxW * M().analysis.loadTolerancePct / 100)) continue;
              var minR2 = Math.min.apply(null, s2.map(function (s) { return Number(s.r) || 0; }));
              if (minR2 > bestOther) bestOther = minR2;
            }
          });
          if (bestOther >= 0 && bestOther - minR >= 2) sessDrop++;
        });

        if (validFeel(h.feel) && h.feel === 'hard') {
          hardCount++;
          score += F.hardFeelPoints;
          streak++;
          if (streak > maxStreak) maxStreak = streak;
        } else {
          streak = 0;
        }
        if (sessMissed > 0) {
          missedSessions++;
          score += Math.min(2, sessMissed) * F.missedSetPoints;
        }
        if (sessDrop > 0) {
          repDropSessions++;
          repDropEx += sessDrop;
          score += F.repDropPoints;
        }
        if (sessLowRir > 0) {
          lowRirSessions++;
          lowRirSets += sessLowRir;
          score += F.lowRirPoints;
        }
        var sessScore = 0;
        if (validFeel(h.feel) && h.feel === 'hard') sessScore += F.hardFeelPoints;
        if (sessMissed > 0) sessScore += Math.min(2, sessMissed) * F.missedSetPoints;
        if (sessDrop > 0) sessScore += F.repDropPoints;
        if (sessLowRir > 0) sessScore += F.lowRirPoints;
        if (sessScore > 0) signalSessions++;
      });

      var signals = [];
      if (hardCount) signals.push('Тяжёлых тренировок за последние ' + hist.length + ': ' + hardCount +
        (maxStreak >= 2 ? ' (подряд до ' + maxStreak + ')' : '') + '.');
      if (missedSessions) signals.push('Плановые подходы не добраны в ' + missedSessions + ' тренировках (всего ' + missedSets + ' подх.).');
      if (repDropEx) signals.push('Повторы просели на 2+ на сопоставимом весе в ' + repDropSessions + ' тренировках (' + repDropEx + ' упражн.).');
      if (lowRirSets) signals.push('Запас RIR опускался ниже целевого в ' + lowRirSessions + ' тренировках (' + lowRirSets + ' подх.).');

      return {
        score: score,
        level: score >= F.recommendScore ? 'high' : score > 0 ? 'watch' : 'normal',
        window: hist.length,
        hardCount: hardCount,
        hardStreak: maxStreak,
        missedSets: missedSets,
        missedSessions: missedSessions,
        repDropEx: repDropEx,
        lowRirSets: lowRirSets,
        signals: signals,
        signalSessions: signalSessions,
        /* никогда не рекомендуем разгрузку по одной-единственной неудачной тренировке */
        deloadRecommended: score >= F.recommendScore && signalSessions >= 2 && hist.length >= 3
      };
    }
  };

  /* ================= DeloadEngine ================= */

  function cutSetsFor(n, pct) {
    var Dl = M().deload;
    pct = clamp(isNum(pct) ? pct : Dl.cutPct, Dl.cutPctMin, Dl.cutPctMax);
    n = isNum(n) && n > 0 ? Math.round(n) : 1;
    return Math.max(Dl.minSets, Math.round(n * (1 - pct / 100)));
  }

  var DeloadEngine = {
    cutSetsFor: cutSetsFor,

    state: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p || !p.deload) return null;
      return {
        active: now < p.deload.until,
        at: p.deload.at,
        until: p.deload.until,
        pct: p.deload.pct || M().deload.cutPct,
        reason: p.deload.reason || 'manual',
        reasonText: p.deload.reasonText || ''
      };
    },

    evaluate: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      var fat = FatigueAnalyzer.evaluate(state, now);
      var res = {
        needed: false, score: fat.score, level: fat.level, reasons: fat.signals,
        fatigue: fat, suppressedBy: null
      };
      if (!p || !p.days || p.deload) return res;

      var ds = p.deloadSnooze;
      var hLen = (state.history || []).length;
      if (ds && now < ds.until && hLen < ds.untilHistoryLen) {
        res.suppressedBy = 'postponed';
        return res;
      }
      var dd = p.deloadDeclined;
      if (dd && fat.score <= dd.score) {
        res.suppressedBy = 'declined';
        return res;
      }
      res.needed = fat.deloadRecommended;
      return res;
    },

    start: function (state, opts, now) {
      opts = opts || {};
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p || !Array.isArray(p.days)) return null;
      if (p.deload) return p.deload; /* уже идёт разгрузка — повторно не режем */

      var Dl = M().deload;
      var pct = clamp(isNum(opts.cutPct) ? opts.cutPct : Dl.cutPct, Dl.cutPctMin, Dl.cutPctMax);
      var backup = p.days.map(function (d) {
        return {
          key: d.key,
          sets: d.items.map(function (it) {
            var s = { exId: it.exId, sets: it.sets };
            if (isNum(it.rir)) s.rir = it.rir;
            return s;
          })
        };
      });
      p.days.forEach(function (d) {
        d.items.forEach(function (it) {
          it.sets = cutSetsFor(it.sets, pct);
          if (isNum(it.rir)) it.rir = Math.min(5, Math.max(it.rir, Dl.minRir));
          else it.rir = Dl.minRir;
        });
      });
      p.deload = {
        at: now,
        until: now + Dl.durationDays * DAY_MS,
        pct: pct,
        reason: opts.reason || 'manual',
        reasonText: opts.reasonText || ''
      };
      p.deloadBackup = backup;
      p.lastDeloadAt = now;
      p.deloadDecision = {
        status: opts.decisionStatus || (opts.reason === 'fatigue' ? 'accepted' : 'manual'),
        at: now, pct: pct
      };
      delete p.deloadSnooze;
      delete p.deloadDeclined;
      if (p.block) p.block.lastDeloadAt = now;
      return p.deload;
    },

    end: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p || !p.deload) return false;
      var backup = p.deloadBackup;
      if (Array.isArray(backup)) {
        p.days.forEach(function (d) {
          var bd = backup.filter(function (x) { return x && x.key === d.key; })[0];
          if (!bd || !Array.isArray(bd.sets)) return;
          d.items.forEach(function (it) {
            var old = bd.sets.filter(function (x) { return x && x.exId === it.exId; })[0];
            if (old) {
              it.sets = old.sets;
            }
            if (old && isNum(old.rir)) it.rir = old.rir;
            else it.rir = clamp(Math.round(isNum(it.rir) ? it.rir : 2), 0, 3);
          });
        });
      }
      delete p.deload;
      delete p.deloadBackup;
      p.deloadDecision = { status: 'completed', at: now };
      if (p.block) p.block.lastCompletedDeloadAt = now;
      return true;
    },

    postpone: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p) return false;
      var F = M().fatigue;
      p.deloadSnooze = {
        at: now,
        until: now + F.postponeDays * DAY_MS,
        untilHistoryLen: ((state.history || []).length) + F.postponeWorkouts
      };
      p.deloadDecision = { status: 'postponed', at: now };
      return true;
    },

    decline: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p) return false;
      var fat = FatigueAnalyzer.evaluate(state, now);
      p.deloadDeclined = { at: now, score: fat.score };
      p.deloadDecision = { status: 'declined', at: now };
      return true;
    }
  };

  /* ================= ProgramGenerator (блок, якоря, обзор) ================= */

  function dayGroupsKey(d) {
    return (d.groups && d.groups.length) ? d.groups.join(',') : '';
  }

  function slotKeyOf(dayKey, ex) {
    return dayKey + ':' + primaryMuscle(ex);
  }

  /* синхронизируем block.anchors и it.anchor/it.role с текущими днями, не трогая состав дней */
  function syncAnchors(program) {
    if (!program || !Array.isArray(program.days)) return;
    if (!program.block || typeof program.block !== 'object') {
      program.block = {
        id: 'b' + (program.createdAt || 0),
        startedAt: program.createdAt || 0,
        goal: null, anchors: {}, anchorChanges: [], reviewSnoozeUntil: 0
      };
    }
    var b = program.block;
    if (!isNum(b.startedAt)) b.startedAt = program.createdAt || 0;
    if (!Array.isArray(b.anchorChanges)) b.anchorChanges = [];
    if (typeof b.anchors !== 'object' || !b.anchors) b.anchors = {};
    var map = {};
    program.days.forEach(function (d) {
      var seen = {};
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex || ex.pat === 'hinge') {
          /* «таз» (hinge) ротируется по LRU — никогда не становится якорем */
          it.anchor = false;
          it.role = isBasePat(ex) ? 'base' : 'iso';
          return;
        }
        it.anchor = it.anchor === true;
        it.role = it.anchor ? 'anchor' : (isBasePat(ex) ? 'base' : 'iso');
        var k = slotKeyOf(d.key, ex);
        if (it.anchor && !seen[k]) {
          seen[k] = true;
          map[k] = it.exId;
        } else if (it.anchor && seen[k]) {
          it.anchor = false; /* один якорь на мышцу в дне */
          it.role = isBasePat(ex) ? 'base' : 'iso';
        }
      });
    });
    b.anchors = map;
  }

  /* пометить якоря после сборки дней: по одному на основную мышцу в дне, база приоритетно */
  function assignAnchors(program, keepExisting) {
    if (!program || !Array.isArray(program.days)) return;
    var oldFlags = {};
    program.days.forEach(function (d) {
      (d.items || []).forEach(function (it) {
        var ex0 = byId(it.exId);
        if (it.anchor && ex0 && ex0.pat !== 'hinge') oldFlags[slotKeyOf(d.key, ex0)] = it.exId;
      });
    });
    program.days.forEach(function (d) {
      var doneMuscle = {};
      /* сначала явно сохранённые якоря (если упражнение осталось в этом дне) */
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex || ex.pat === 'hinge') { it.anchor = false; return; }
        var pm = primaryMuscle(ex);
        var k = slotKeyOf(d.key, ex);
        it.anchor = false;
        if (keepExisting && !doneMuscle[pm] && oldFlags[k] === it.exId) {
          it.anchor = true;
          doneMuscle[pm] = true;
        }
      });
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex || ex.pat === 'hinge') return;
        var pm = primaryMuscle(ex);
        if (!doneMuscle[pm] && isBasePat(ex)) {
          it.anchor = true;
          doneMuscle[pm] = true;
        }
      });
      (d.items || []).forEach(function (it) {
        var ex = byId(it.exId);
        if (!ex || ex.pat === 'hinge') return;
        var pm = primaryMuscle(ex);
        if (!doneMuscle[pm]) {
          it.anchor = true;
          doneMuscle[pm] = true;
        }
      });
    });
    syncAnchors(program);
  }

  var ProgramGenerator = {
    slotKeyOf: slotKeyOf,
    syncAnchors: syncAnchors,
    assignAnchors: assignAnchors,

    /* Список предпочтительных якорей для конкретного собираемого дня spec (совместимость по имени/группам) */
    anchorsForDay: function (state, spec, mode) {
      var out = {};
      var p = state.program;
      if (!p || !Array.isArray(p.days) || !Array.isArray(p.days) || !spec) return out;
      var b = p.block;
      if (!b || !b.anchors) return out;
      /* якорь привязан к ключу дня и типу дня (авто-шаблон по имени, кастом — по группам) */
      p.days.forEach(function (oldDay) {
        if (oldDay.key !== spec.key) return;
        if ((mode || p.mode) !== (p.mode || 'auto')) {
          /* при переключении auto ↔ custom не перетаскиваем чужие якоря в новый тип дней */
          if (mode && p.mode && mode !== p.mode) return;
        }
        var sk = spec.groupsKey !== undefined ? spec.groupsKey : (spec.groups || []).join(',');
        if (dayGroupsKey(oldDay) !== sk) return;
        if (oldDay.name && spec.name && oldDay.name !== spec.name) return;
        (oldDay.items || []).forEach(function (it) {
          if (!it.anchor) return;
          var ex = byId(it.exId);
          if (!ex || ex.pat === 'hinge') return;
          var pm = primaryMuscle(ex);
          /* якорь переиспользуем только если он подходит слотам этого дня */
          out[pm] = it.exId;
        });
      });
      return out;
    },

    blockInfo: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p) return null;
      var b = p.block || {};
      var start = isNum(b.startedAt) ? b.startedAt : (p.createdAt || now);
      var days = Math.max(0, (now - start) / DAY_MS);
      var weeks = Math.round((days / 7) * 10) / 10;
      var wkNum = Math.max(1, Math.floor(days / 7) + 1);
      var sess = ((state.history || [])).filter(function (h) { return h && (h.ts || 0) >= start; }).length;
      var B = M().block;
      var anchorCount = Object.keys(b.anchors || {}).length;
      return {
        startedAt: start, days: Math.floor(days), weeks: weeks, week: wkNum,
        minWeeks: B.minWeeks, maxWeeks: B.maxWeeks,
        sessions: sess, anchorCount: anchorCount,
        inWindow: weeks >= B.minWeeks && weeks <= B.maxWeeks,
        pastWindow: weeks > B.maxWeeks
      };
    },

    /* мягкий обзор блока: только когда есть и срок (4–6 нед.), и реальные тренировки.
       Никогда не принудителен — пользователь выбирает «Оставить», «Новый блок» и т.д. */
    needsBlockReview: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state && state.program;
      if (!p || !p.block) return false;
      var b = p.block, B = M().block;
      if (isNum(b.reviewSnoozeUntil) && now < b.reviewSnoozeUntil) return false;
      var info = ProgramGenerator.blockInfo(state, now);
      if (!info) return false;
      if (info.weeks >= B.reviewMinWeeks && info.sessions >= B.reviewMinSessions) return true;
      if (info.weeks >= B.reviewLateWeeks && info.sessions >= B.reviewLateMinSessions) return true;
      return false;
    },

    startNewBlock: function (state, now) {
      now = isNum(now) ? now : 0;
      var p = state.program;
      if (p && p.block) {
        if (!Array.isArray(state.blocks)) state.blocks = [];
        var old = JSON.parse(JSON.stringify(p.block));
        old.endedAt = now;
        old.sessions = ProgramGenerator.blockInfo(state, now).sessions;
        state.blocks.unshift(old);
        if (state.blocks.length > 12) state.blocks.length = 12;
      }
      if (p) {
        p.block = {
          id: 'b' + now, startedAt: now, goal: state.goal,
          anchors: {}, anchorChanges: [], reviewSnoozeUntil: 0, fresh: true
        };
        delete p.deloadSnooze;
        delete p.deloadDeclined;
        /* завершённый обзор: время следующего напоминания сдвигаем от нового блока */
        p.reviewAt = now + M().block.minWeeks * 7 * DAY_MS;
      }
      return p ? p.block : null;
    },

    /* Ручная замена упражнения: якорь переносится на новый exId с записью причины,
       история и веса старого exId никогда не смешиваются с новым. */
    recordSwap: function (program, day, oldExId, newExId, reason, now) {
      if (!program || !program.block) return;
      var b = program.block;
      if (!Array.isArray(b.anchorChanges)) b.anchorChanges = [];
      b.anchorChanges.push({
        at: isNum(now) ? now : 0,
        dayKey: day.key, from: oldExId, to: newExId,
        anchor: true,
        reason: reason || 'Ручная замена якоря'
      });
      if (b.anchorChanges.length > 50) b.anchorChanges.splice(0, b.anchorChanges.length - 50);
      syncAnchors(program);
    }
  };

  /* ================= Миграция состояния (безопасная, идемпотентная) =================
     Время не читает извне — повторный вызов даёт ровно тот же результат.
     Не меняет состав и порядок упражнений, веса, историю, активную тренировку. */

  function migrateState(p, helpers) {
    if (!p || typeof p !== 'object') return p;
    helpers = helpers || {};

    var ds = M().settings;
    if (!p.settings || typeof p.settings !== 'object') p.settings = {};
    if (typeof p.settings.rirEnabled !== 'boolean') p.settings.rirEnabled = ds.rirEnabled;
    if (p.settings.rirMode !== 'extended') p.settings.rirMode = 'minimal';
    if (typeof p.settings.feelEnabled !== 'boolean') p.settings.feelEnabled = ds.feelEnabled;

    if (!p.progress || typeof p.progress !== 'object' || Array.isArray(p.progress)) p.progress = {};
    if (!Array.isArray(p.blocks)) p.blocks = [];

    if (!p.weights || typeof p.weights !== 'object') p.weights = {};
    Object.keys(p.weights).forEach(function (k) {
      var w = p.weights[k];
      if (!w || typeof w !== 'object') {
        if (typeof w === 'number') p.weights[k] = { w: w, r: 10 };
      }
    });

    /* историю и активную сессию не обогащаем выдуманными RIR/plannedSets:
       отсутствие поля = «неизвестно», а не 0 и не пропуск */
    if (!Array.isArray(p.history)) p.history = [];

    var prog = p.program;
    if (prog && typeof prog === 'object' && Array.isArray(prog.days)) {
      var goal = p.goal || prog.goal || 'mass';
      prog.days.forEach(function (d) {
        if (!Array.isArray(d.items)) { d.items = []; return; }
        d.items.forEach(function (it) {
          var ex = byId(it.exId);
          if (!ex) return;
          var sc = typeof helpers.scheme === 'function' ? helpers.scheme(ex) :
            (function () {
              var s = window.D.RULES.schemes[goal] || window.D.RULES.schemes.mass;
              var base = isBasePat(ex);
              var q = base ? s.base : s.iso;
              var rest = q.rest;
              if (!isNum(rest)) {
                var rt = window.D.RULES.rest || [];
                rest = 90;
                for (var ri = 0; ri < rt.length; ri++) {
                  if (q.hi <= rt[ri].hi) { rest = rt[ri].sec; break; }
                }
              }
              return {
                lo: q.lo, hi: q.hi,
                rir: s.rir[base ? 0 : 1],
                rest: rest
              };
            })();
          if (!isNum(it.lo)) it.lo = sc.lo;
          if (!isNum(it.hi)) it.hi = sc.hi;
          if (!isNum(it.rir)) it.rir = isNum(sc.rir) ? sc.rir : defaultTargetRir(ex, goal);
          it.rir = clamp(Math.round(it.rir), 0, 3);
          if (prog.deload) it.rir = Math.min(5, Math.max(it.rir, M().deload.minRir));
          if (!isNum(it.rest)) it.rest = isNum(sc.rest) ? sc.rest : 90;
          it.trole = validTrole(it.trole) ? it.trole : troleFor(ex);
          if (typeof it.anchor !== 'boolean') it.anchor = false;
        });
      });
      if (!prog.block || typeof prog.block !== 'object') {
        var st = isNum(prog.createdAt) ? prog.createdAt : 0;
        prog.block = {
          id: 'b' + st, startedAt: st, goal: goal,
          anchors: {}, anchorChanges: [], reviewSnoozeUntil: 0
        };
        assignAnchors(prog, false);
      } else {
        if (!isNum(prog.block.startedAt)) prog.block.startedAt = isNum(prog.createdAt) ? prog.createdAt : 0;
        if (!prog.block.id) prog.block.id = 'b' + prog.block.startedAt;
        if (!prog.block.anchors || typeof prog.block.anchors !== 'object' || Object.keys(prog.block.anchors).length === 0) {
          prog.block.anchors = {};
          assignAnchors(prog, false);
        } else {
          syncAnchors(prog);
        }
      }
    }

    /* ---- поля v.1.05: идемпотентно, не трогая history/active ---- */
    if (p.level !== 'beginner' && p.level !== 'intermediate' && p.level !== 'advanced') p.level = null;

    var pr0 = (p.profile && typeof p.profile === 'object' && !Array.isArray(p.profile)) ? p.profile : {};
    var goalKeys = Object.keys(window.D.GOALS || {});
    p.profile = {
      experience: ['novice', 'some', 'experienced'].indexOf(pr0.experience) !== -1 ? pr0.experience : null,
      regularity: ['low', 'medium', 'high'].indexOf(pr0.regularity) !== -1 ? pr0.regularity : null,
      daysPerWeek: isNum(pr0.daysPerWeek) && Math.round(pr0.daysPerWeek) >= 2 && Math.round(pr0.daysPerWeek) <= 5 ? Math.round(pr0.daysPerWeek) : null,
      goal: typeof pr0.goal === 'string' && goalKeys.indexOf(pr0.goal) !== -1 ? pr0.goal : null,
      volumeTolerance: ['low', 'normal', 'high'].indexOf(pr0.volumeTolerance) !== -1 ? pr0.volumeTolerance : null,
      strength: typeof pr0.strength === 'string' && pr0.strength.length ? pr0.strength : null,
      limitations: typeof pr0.limitations === 'string' ? pr0.limitations : '',
      sessionMinutes: isNum(pr0.sessionMinutes) && pr0.sessionMinutes >= 30 && pr0.sessionMinutes <= 120 ? Math.round(pr0.sessionMinutes) : null,
      history: typeof pr0.history === 'string' ? pr0.history : ''
    };

    var prios = [];
    if (Array.isArray(p.priorities)) {
      p.priorities.forEach(function (m) {
        if (typeof m === 'string' && window.D.GORDER.indexOf(m) !== -1 && prios.indexOf(m) === -1) prios.push(m);
      });
    }
    p.priorities = prios;

    p.limitations = Array.isArray(p.limitations) ? p.limitations.filter(function (x) { return typeof x === 'string'; }) : [];

    if (!p.landmarks || typeof p.landmarks !== 'object' || Array.isArray(p.landmarks)) {
      p.landmarks = null;
    } else {
      var lmClean = {};
      window.D.GORDER.forEach(function (m) {
        var l = p.landmarks[m];
        if (!l || typeof l !== 'object' || !isNum(l.mev) || !isNum(l.mav) || !isNum(l.mrv) || !isNum(l.working)) return;
        var o = deepCopy(l);
        o.mev = Math.round(o.mev);
        o.mav = Math.max(o.mev, Math.round(o.mav));
        o.mrv = Math.max(o.mav + 1, Math.round(o.mrv));
        o.working = clamp(Math.round(o.working), o.mev, o.mav);
        if (o.working >= o.mrv) o.working = Math.max(o.mev, o.mrv - 1);
        if (!isNum(o.mv)) o.mv = 0;
        o.cycles = isNum(o.cycles) ? Math.max(0, Math.round(o.cycles)) : 0;
        o.confidence = ['low', 'medium', 'high'].indexOf(o.confidence) !== -1 ? o.confidence : 'low';
        if (typeof o.source !== 'string' || !o.source) o.source = 'rp_table_start';
        o.updatedAt = isNum(o.updatedAt) ? o.updatedAt : 0;
        o.note = typeof o.note === 'string' ? o.note : '';
        lmClean[m] = o;
      });
      p.landmarks = lmClean;
    }

    if (!p.recovery || typeof p.recovery !== 'object' || Array.isArray(p.recovery)) p.recovery = null;
    p.mesocycles = Array.isArray(p.mesocycles) ? p.mesocycles.slice(-24) : [];
    p.soreness = isNum(p.soreness) && p.soreness >= 0 && p.soreness <= 3 ? p.soreness : null;

    var painIds = [];
    if (Array.isArray(p.pain)) {
      p.pain.forEach(function (id) {
        var cid = canonId(id);
        if (cid && byId(cid) && painIds.indexOf(cid) === -1) painIds.push(cid);
      });
    }
    p.pain = painIds;

    p.painLog = Array.isArray(p.painLog) ? p.painLog.slice(-((RP().logs && RP().logs.painLogMax) || 300)) : [];
    p.adaptLog = Array.isArray(p.adaptLog) ? p.adaptLog.slice(-((RP().logs && RP().logs.adaptMax) || 300)) : [];
    p.planHistory = Array.isArray(p.planHistory) ? p.planHistory.slice(-((RP().logs && RP().logs.planHistoryMax) || 40)) : [];
    if (!p.planHistory.length && prog && Array.isArray(prog.days) && prog.days.length) {
      var createdAt = isNum(prog.createdAt) ? prog.createdAt : 0;
      p.planHistory.push({ id: 'pv' + createdAt + '_init', at: createdAt, reason: 'Начальный план (миграция)', days: deepCopy(prog.days) });
    }
    p.adaptPending = Array.isArray(p.adaptPending) ? p.adaptPending : [];

    var am = p.settings.autoMode;
    p.settings.autoMode = ['recommend', 'auto', 'manual'].indexOf(am) !== -1 ? am : 'recommend';
    p.settings.debug = typeof p.settings.debug === 'boolean' ? p.settings.debug : false;

    return p;
  }

  function targetRirVal(it, ex, goal) {
    if (it && isNum(it.targetRir)) return it.targetRir;
    if (it && isNum(it.rir)) return it.rir;
    return defaultTargetRir(ex, goal || 'mass');
  }

  /* ================= WorkoutLogger (нормализация подходов/записей) ================= */

  var WorkoutLogger = {
    normalizeRow: function (row) {
      row = row || {};
      var o = { w: Number(row.w) || 0, r: Number(row.r) || 0, done: Boolean(row.done) };
      if (isNum(row.rir)) o.rir = row.rir;
      if (isNum(row.rpe)) o.rpe = row.rpe;
      return o;
    },
    cleanSet: function (s) {
      s = s || {};
      var o = { w: Number(s.w) || 0, r: Number(s.r) || 0 };
      if (isNum(s.rir)) o.rir = s.rir;
      if (isNum(s.rpe)) o.rpe = s.rpe;
      return o;
    },
    buildEntry: function (e) {
      e = e || {};
      var raw = Array.isArray(e.rows) ? e.rows : (Array.isArray(e.sets) ? e.sets : []);
      var doneRows = raw.filter(function (r) { return isDoneSet(r); }).map(WorkoutLogger.cleanSet);
      var plannedSets = isNum(e.plannedSets) && e.plannedSets > 0 ? e.plannedSets :
        (isNum(e.sets) ? e.sets : (isNum(e.planned) ? e.planned : raw.length));
      var targetRir = isNum(e.targetRir) ? e.targetRir : (isNum(e.rir) ? e.rir : 2);
      var ex = byId(e.exId);
      var out = {
        exId: canonId(e.exId),
        plannedSets: plannedSets,
        sets: doneRows,
        doneSets: doneRows.length,
        completedAll: doneRows.length >= plannedSets,
        targetRir: targetRir,
        lo: isNum(e.lo) ? e.lo : 6,
        hi: isNum(e.hi) ? e.hi : 12,
        role: e.role || (ex && isBasePat(ex) ? 'base' : 'iso'),
        trole: validTrole(e.trole) ? e.trole : troleFor(ex),
        comment: String(e.comment || '')
      };
      if (e.pain === true) out.pain = true;
      if (e.manualW === true) out.manualW = true;
      return out;
    },
    buildRecord: function (opts) {
      opts = opts || {};
      var entries = (opts.entries || []).map(WorkoutLogger.buildEntry);
      var doneSets = entries.reduce(function (a, e) { return a + e.doneSets; }, 0);
      var vol = 0;
      entries.forEach(function (e) {
        e.sets.forEach(function (s) { vol += s.w * s.r; });
      });
      var ts = isNum(opts.ts) ? opts.ts : 0;
      var out = {
        id: opts.id || ('h' + ts),
        ts: ts,
        dayKey: opts.dayKey || '',
        dayName: opts.dayName || '',
        duration: isNum(opts.duration) ? opts.duration : 0,
        volume: isNum(opts.volume) ? Math.round(opts.volume) : Math.round(vol),
        entries: entries,
        prog: opts.prog || { bumps: [], holds: [], backoffs: [] },
        feel: validFeel(opts.feel) ? opts.feel : null,
        doneSets: doneSets,
        comment: String(opts.comment || '')
      };
      if (isNum(opts.recovery)) out.recovery = opts.recovery;
      if (isNum(opts.soreness)) out.soreness = opts.soreness;
      return out;
    }
  };

  /* ================= UserProfile (оценка профиля и уровня) ================= */

  var LEVELS_3 = ['beginner', 'intermediate', 'advanced'];

  function levelCfg(level) {
    return (RP().levels && RP().levels[level]) || (RP().levels && RP().levels.intermediate) || { mrvShare: 0.65, startFraction: 0.4, mesoWeeks: [4, 7], sessionMin: 50, sessionMax: 90 };
  }

  var UserProfile = {
    assess: function (state, now) {
      state = state || {};
      now = isNum(now) ? now : (isNum(state.now) ? state.now : 0);
      var pr = (state.profile && typeof state.profile === 'object') ? state.profile : {};
      var hist = Array.isArray(state.history) ? state.history : [];
      var uncertainty = [];
      function unc(msg) { if (uncertainty.indexOf(msg) === -1) uncertainty.push(msg); }

      /* регулярность */
      var regularity = (['low', 'medium', 'high'].indexOf(pr.regularity) !== -1) ? pr.regularity : null;
      if (regularity === null) {
        var refTs = now > 0 ? now : (hist.length ? Math.max.apply(null, hist.map(function (h) { return h.ts || 0; })) : 0);
        var recentN = 0;
        hist.forEach(function (h) { if (refTs > 0 && (h.ts || 0) >= refTs - 28 * DAY_MS && (h.ts || 0) <= refTs + DAY_MS) recentN++; });
        regularity = recentN >= 10 ? 'high' : recentN >= 4 ? 'medium' : recentN >= 1 ? 'low' : 'medium';
        unc('Регулярность в профиле не указана — оценена по истории за последние 28 дней (' + regularity + ').');
      }

      /* волатильность/толерантность к объёму */
      var volumeTolerance = ['low', 'normal', 'high'].indexOf(pr.volumeTolerance) !== -1 ? pr.volumeTolerance : null;
      if (volumeTolerance === null) {
        volumeTolerance = 'normal';
        unc('Переносимость объёма не указана — принята нормальная с консервативным стартом.');
      }

      var daysPerWeek = isNum(pr.daysPerWeek) && pr.daysPerWeek >= 2 && pr.daysPerWeek <= 5 ? Math.round(pr.daysPerWeek) :
        (isNum(state.daysPerWeek) && state.daysPerWeek >= 2 && state.daysPerWeek <= 5 ? Math.round(state.daysPerWeek) : 3);
      var goal = (typeof pr.goal === 'string' && pr.goal) ? pr.goal : (state.goal || 'mass');

      /* уровень */
      var rawLevel = null, level = null;
      var sLevel = LEVELS_3.indexOf(state.level) !== -1 ? state.level : null;
      if (pr.experience === 'novice') {
        rawLevel = 'beginner';
        level = sLevel === 'advanced' ? 'intermediate' : 'beginner';
        if (sLevel === 'advanced') unc('В профиле указан новичок при сохранённом продвинутом уровне — старт ограничен средним уровнем (консервативно).');
      } else if (sLevel && pr.experience == null) {
        rawLevel = sLevel;
        level = sLevel;
      } else if (pr.experience === 'experienced' && (regularity === 'high' || hist.length >= 40)) {
        rawLevel = 'advanced';
        level = 'advanced';
      } else if (pr.experience === 'some' || pr.experience === 'experienced' || hist.length >= 12) {
        rawLevel = 'intermediate';
        level = 'intermediate';
      } else if (pr.experience == null && sLevel === null && hist.length >= 12) {
        rawLevel = 'intermediate';
        level = 'intermediate';
      } else {
        rawLevel = 'beginner';
        level = 'beginner';
        if (pr.experience == null && sLevel == null) unc('Опыт и сохранённый уровень не заданы — принят старт новичка.');
      }

      /* возврат после перерыва */
      var lastTs = 0;
      hist.forEach(function (h) { if (isNum(h && h.ts) && h.ts > lastTs && h.ts <= now + DAY_MS) lastTs = h.ts; });
      var returnFromBreak = false;
      if (now > 0 && lastTs > 0 && now - lastTs >= 14 * DAY_MS) {
        returnFromBreak = { daysSince: Math.floor((now - lastTs) / DAY_MS) };
        unc('Перерыв ' + returnFromBreak.daysSince + ' дн. — первая неделя возвращения с повышенным запасом.');
      }

      var lc = levelCfg(level);
      var capBase = goal === 'cut' ? 90 : 75;
      var sm = isNum(pr.sessionMinutes) && pr.sessionMinutes >= 30 && pr.sessionMinutes <= 120 ? pr.sessionMinutes : null;
      var sessionCapMin = Math.min(capBase, sm || capBase);

      /* неопределённости по весам и запасу — ничего не выдумываем */
      var missingW = 0, totalIt = 0, noRirSess = 0;
      if (state.program && Array.isArray(state.program.days)) {
        state.program.days.forEach(function (d) {
          (d.items || []).forEach(function (it) {
            totalIt++;
            if (!state.weights || !state.weights[it.exId] || !isNum(state.weights[it.exId].w)) missingW++;
          });
        });
      }
      if (missingW > 0) unc('Для ' + missingW + ' из ' + totalIt + ' позиций рабочий вес ещё не задан — используются стартовые веса инвентаря по умолчанию, а не личный максимум.');
      hist.slice(0, 5).forEach(function (h) {
        var anyRir = false;
        (h.entries || []).forEach(function (e) {
          (e.sets || []).forEach(function (s) { if (isNum(effRir(s))) anyRir = true; });
        });
        if (!anyRir && (h.entries || []).length) noRirSess++;
      });
      if (noRirSess > 0) unc('В ' + noRirSess + ' последних тренировках запас (RIR/RPE) не вводился — оценка интенсивности неполная.');
      if (pr.strength == null || pr.strength === '') {
        /* силовые показатели не выдумываем — отсутствие не блокирует, но отмечаем */
        unc('Силовые ориентиры в профиле не заполнены — веса не рассчитываются из предполагаемого 1ПМ.');
      }

      var confidence = 'high';
      if (uncertainty.length >= 4 || (pr.experience == null && sLevel == null)) confidence = 'low';
      else if (uncertainty.length >= 1) confidence = 'medium';

      var inputs = {
        experience: pr.experience || null,
        regularity: pr.regularity || null,
        daysPerWeek: isNum(pr.daysPerWeek) ? pr.daysPerWeek : null,
        goal: pr.goal || null,
        volumeTolerance: pr.volumeTolerance || null,
        strength: typeof pr.strength === 'string' && pr.strength.length ? pr.strength : null,
        limitations: typeof pr.limitations === 'string' ? pr.limitations : '',
        sessionMinutes: sm,
        history: typeof pr.history === 'string' ? pr.history : ''
      };

      return {
        level: level,
        rawLevel: rawLevel,
        inputs: inputs,
        conservativeStart: level === 'beginner' || uncertainty.length > 0 || !!returnFromBreak,
        uncertainty: uncertainty,
        confidence: confidence,
        returnFromBreak: returnFromBreak,
        factors: {
          volumeScale: volumeTolerance === 'low' ? 0.8 : 1,
          rirOffset: level === 'beginner' ? 1 : 0,
          sessionCapMin: sessionCapMin
        },
        resolved: {
          experience: pr.experience || null, regularity: regularity, daysPerWeek: daysPerWeek, goal: goal,
          volumeTolerance: volumeTolerance, sessionMinutes: sm
        }
      };
    }
  };

  /* ================= Landmarks (MV/MEV/MAV/MRV и уточнение по мезоциклам) ================= */

  function landmarkNote(m, rm) {
    var parts = [];
    if (rm && rm.note) parts.push(rm.note);
    if (rm && rm.mrv && /\+\s*$/.test(String(rm.mrv[1]))) { /* note уже содержит фразу */ }
    if (m === 'shoulders' && rm && rm.deltDetail) {
      parts.push('Средняя дельта — основная цель прямых подходов: передняя получает нагрузку в жимах (MEV близок к 0–2), задняя — в тягах.');
    }
    parts.push('Показатели — прямые недельные подходы (primaryMuscle = мышца); косвенная работа жимов/тяг учитывается отдельно.');
    return parts.join(' ').replace(/\.\./g, '.');
  }

  function buildStartLandmark(state, m, now, ap) {
    var rm = (RP().muscles || {})[m];
    if (!rm) return null;
    ap = ap || UserProfile.assess(state || {}, now);
    var level = ap.level || 'intermediate';
    var lc = levelCfg(level);
    var mev = Math.round(rm.mev[0]);
    var mrvHi = Math.round(rm.mrv[1]);
    var mavHi = Math.round(rm.mav[1]);
    /* потолок MRV для уровня: у новичка доля mrvShare не даёт прыгать сразу к верху продвинутых */
    var mrv = Math.min(mrvHi, Math.max(mev + 2, Math.round(mrvHi * lc.mrvShare)));
    mrv = Math.min(mrv, mrvHi);
    var mav = Math.min(mavHi, Math.max(mev, mrv - 1));
    var frac = lc.startFraction;
    var working = Math.round(mev + (mav - mev) * frac);
    working = clamp(working, mev, Math.max(mev, Math.min(mav, mrv - 1)));
    var profileFilled = !!(state && state.profile && state.profile.experience != null);
    var note = landmarkNote(m, rm);
    if (level === 'beginner') note += ' Старт новичка — нижняя часть к MV/MEV, потолок объёма ограничен долей MRV уровня.';
    return {
      mv: rm.mv[0],
      mev: mev,
      mav: mav,
      working: working,
      mrv: mrv,
      confidence: profileFilled ? 'medium' : 'low',
      cycles: 0,
      source: 'rp_table_start',
      updatedAt: now,
      note: note
    };
  }

  function normalizeExistingLandmark(l, m, state, now, ap) {
    if (!l || typeof l !== 'object' || !isNum(l.mev) || !isNum(l.mav) || !isNum(l.mrv) || !isNum(l.working)) {
      return buildStartLandmark(state, m, now, ap);
    }
    var o = deepCopy(l);
    var rm = (RP().muscles || {})[m] || {};
    var mrvHi = isNum(rm.mrv && rm.mrv[1]) ? rm.mrv[1] : o.mrv;
    o.mev = Math.max(0, Math.round(o.mev));
    o.mrv = Math.min(mrvHi, Math.max(o.mev + 1, Math.round(o.mrv)));
    o.mav = clamp(Math.round(o.mav), o.mev, Math.max(o.mev, o.mrv - 1));
    o.working = clamp(Math.round(o.working), o.mev, Math.min(o.mav, o.mrv - 1));
    if (!isNum(o.mv)) o.mv = rm.mv ? rm.mv[0] : 0;
    o.cycles = isNum(o.cycles) ? Math.max(0, Math.round(o.cycles)) : 0;
    o.confidence = ['low', 'medium', 'high'].indexOf(o.confidence) !== -1 ? o.confidence : 'low';
    o.source = o.source || 'rp_table_start';
    o.updatedAt = isNum(o.updatedAt) ? o.updatedAt : now;
    if (typeof o.note !== 'string' || !o.note) o.note = landmarkNote(m, rm);
    return o;
  }

  function refineOne(lm, mesocycles, m, opts) {
    opts = opts || {};
    var rm = (RP().muscles || {})[m] || {};
    var mrvHi = isNum(rm.mrv && rm.mrv[1]) ? rm.mrv[1] : lm.mrv;
    var cycles = (mesocycles || []).filter(function (c) {
      if (!c || c.status !== 'completed') return false;
      if (c.muscle === m) return true;
      if (c.muscleSets && isNum(c.muscleSets[m]) && c.muscleSets[m] > 0) return true;
      if (c.volumeByMuscle && c.volumeByMuscle[m] && (c.volumeByMuscle[m].avgWeeklyDirect > 0 || c.volumeByMuscle[m].lastWeeklyDirect > 0)) return true;
      return false;
    });
    var n = cycles.length;
    if (n < 2) {
      /* меняем ТОЛЬКО cycles — числа и confidence не трогаем */
      return Object.assign({}, lm, { cycles: n });
    }
    var o = Object.assign({}, lm);
    var last2 = cycles.slice(-2);
    var negCount = last2.filter(function (c) {
      if (c.responseToLoad === 'negative') return true;
      if (c.performance && c.performance.declinedEx > c.performance.progressedEx && c.performance.declinedEx >= 1) return true;
      if (c.recovery && c.recovery.decliningSessions + c.recovery.insufficientSessions > c.recovery.goodSessions + c.recovery.normalSessions) return true;
      return false;
    }).length;
    var posCount = last2.filter(function (c) { return c.responseToLoad === 'positive'; }).length;
    var stepUpConf = function (c) { return c === 'low' ? 'medium' : 'high'; };
    var stepDownConf = function (c) { return c === 'high' ? 'medium' : 'low'; };

    o.cycles = n;
    o.updatedAt = isNum(opts.now) ? opts.now : (lm.updatedAt || 0);
    o.source = 'mesocycle_history';

    if (negCount >= 1) {
      /* недовосстановление / застой с негативным откликом: working вниз к mev */
      o.working = o.mev;
      o.confidence = stepDownConf(o.confidence);
      if (negCount >= 2 || last2[1].responseToLoad === 'negative') {
        o.mrv = Math.max(o.mev + 1, Math.min(o.mrv, o.working + Math.max(2, Math.round((o.mrv - o.working) * 0.8))));
        o.nearFatigueThreshold = true;
        o.note = String(o.note || '') + ' Порог усталости: MRV помечен близким к пределу по итогам 2+ мезоциклов с негативным откликом — рабочий объём уведён к MEV, автодобавление подходов запрещено.';
      } else {
        o.note = String(o.note || '') + ' Отклик на объём смешанный/негативный — рабочая цель снижена к MEV, объём не повышается.';
      }
      o.mav = Math.min(o.mav, Math.max(o.mev, o.mrv - 1));
      o.working = Math.min(o.working, o.mav);
    } else if (posCount >= 1) {
      /* прогресс на текущем (в т.ч. малом) объёме НЕ повышает working — растёт только confidence и мягко mrv */
      o.confidence = stepUpConf(o.confidence);
      o.mrv = Math.min(mrvHi, o.mrv + 1);
      o.mav = clamp(Math.max(o.mav, Math.min(Math.round(rm.mav ? rm.mav[1] : o.mav), o.mrv - 1)), o.mev, Math.max(o.mev, o.mrv - 1));
      o.working = clamp(o.working, o.mev, Math.min(o.mav, o.mrv - 1));
      o.note = String(o.note || '') + ' Прогресс на текущем объёме подтверждён мезоциклами: рабочая цель не завышена, растёт только уверенность в оценке.';
    } else {
      o.note = String(o.note || '') + ' Смешанный отклик по мезоциклам: рабочий объём удерживается без повышения.';
    }
    return o;
  }

  var Landmarks = {
    forMuscle: function (a, b, c) {
      var state, m, nowOrOpts;
      if (typeof a === 'string') { m = a; state = b || {}; nowOrOpts = c; }
      else { state = a || {}; m = b; nowOrOpts = c; }
      var now = isNum(nowOrOpts) ? nowOrOpts : (nowOrOpts && isNum(nowOrOpts.now) ? nowOrOpts.now : 0);
      var ap = UserProfile.assess(state, now);
      if (state.landmarks && state.landmarks[m]) return normalizeExistingLandmark(state.landmarks[m], m, state, now, ap);
      return buildStartLandmark(state, m, now, ap);
    },
    all: function (state, nowOrOpts) {
      state = state || {};
      var now = isNum(nowOrOpts) ? nowOrOpts : (nowOrOpts && isNum(nowOrOpts.now) ? nowOrOpts.now : 0);
      var ap = UserProfile.assess(state, now);
      var out = {};
      window.D.GORDER.forEach(function (m) {
        out[m] = (state.landmarks && state.landmarks[m])
          ? normalizeExistingLandmark(state.landmarks[m], m, state, now, ap)
          : buildStartLandmark(state, m, now, ap);
      });
      return out;
    },
    refineFromMesocycle: function (landmarks, mesocycles, m, opts) {
      if (landmarks && typeof landmarks === 'object' && isNum(landmarks.mev) && typeof m === 'string') {
        return refineOne(landmarks, mesocycles, m, opts || {});
      }
      /* поддержка (mesocycles, landmarksMap, m) порядка аргументов */
      if (Array.isArray(landmarks) && mesocycles && typeof mesocycles === 'object' && typeof m === 'string') {
        var mapIn = mesocycles;
        var mapOut = Object.assign({}, mapIn);
        mapOut[m] = refineOne(mapIn[m] || {}, landmarks, m, opts || {});
        return mapOut;
      }
      var mapIn2 = (landmarks && typeof landmarks === 'object') ? landmarks : {};
      var mapOut2 = Object.assign({}, mapIn2);
      if (typeof m === 'string') mapOut2[m] = refineOne(mapIn2[m] || {}, mesocycles, m, opts || {});
      return mapOut2;
    }
  };

  /* ================= RecoveryMonitor (восстановление ≠ боль ≠ одиночный биомаркер) ================= */

  var RecoveryMonitor = {
    evaluate: function (state, now, opts) {
      state = state || {};
      opts = opts || {};
      now = isNum(now) ? now : 0;
      var statesCfg = (RP().recovery && RP().recovery.states) || {};
      var hist = (Array.isArray(state.history) ? state.history : []).slice().sort(function (a, b) {
        return (b.ts || 0) - (a.ts || 0);
      });
      var win = hist.slice(0, 6);
      var last5 = win.slice(0, 5);
      var last3 = win.slice(0, 3);

      var readiness = (opts.readiness && typeof opts.readiness === 'object') ? opts.readiness : {};
      var recVal = isNum(readiness.recovery) ? readiness.recovery :
        (state.active && isNum(state.active.recovery) ? state.active.recovery :
          (isNum(readiness) ? readiness : null));
      if (!isNum(recVal)) {
        for (var ri = 0; ri < win.length; ri++) {
          if (isNum(win[ri].recovery)) { recVal = win[ri].recovery; break; }
        }
      }
      var soreVal = isNum(readiness.soreness) ? readiness.soreness :
        (state.active && isNum(state.active.soreness) ? state.active.soreness :
          (isNum(state.soreness) ? state.soreness : null));
      var sleep = readiness.sleep || opts.sleep || (state.active && state.active.sleep) || null;
      var nutrition = readiness.nutrition || opts.nutrition || (state.active && state.active.nutrition) || null;
      var illness = readiness.illness === true || opts.illness === true || (state.active && state.active.illness === true);

      var signals = [], reasons = [];
      function addSig(kind, label, weight, why) {
        signals.push({ kind: kind, label: label, weight: weight });
        if (why) reasons.push(why);
      }

      /* 1. серия feel==='hard' */
      var hard5 = last5.filter(function (h) { return h.feel === 'hard'; }).length;
      var hardStreak = 0;
      for (var i = 0; i < last5.length; i++) { if (last5[i].feel === 'hard') hardStreak++; else break; }
      if ((last5.length >= 2 && hardStreak >= 2) || (last3.length >= 3 && hardStreak >= 2 && last3[0].feel === 'hard' && last3[1].feel === 'hard') || hard5 >= 3 || (last5.length >= 2 && last5[0].feel === 'hard' && last5[1].feel === 'hard')) {
        addSig('hard_series', 'Серия тяжёлых тренировок', 2, 'Две и более тяжёлых тренировки подряд или ≥3 из последних 5.');
      }

      /* 2. недобор плановых подходов ≥2 из 3 */
      var missedSess = 0;
      last3.forEach(function (h) {
        var missed = false;
        (h.entries || []).forEach(function (e) {
          var m = entryMetrics(h, e);
          if (m.missed > 0) missed = true;
        });
        if (missed) missedSess++;
      });
      if (missedSess >= 2) {
        addSig('missed_sets', 'Недобор плановых подходов в ≥2 из 3 сессий', 1, 'Плановые подходы не выполнены в ' + missedSess + ' из последних 3 тренировок.');
      }

      /* 3. effRir ниже targetRir (RPE 9–10 при цели 2–3 учитывается через effRir) */
      var lowRirSess = 0, lowRirSets = 0, totRirSets = 0;
      last3.forEach(function (h) {
        var sessLow = 0;
        (h.entries || []).forEach(function (e) {
          var tR = isNum(e.targetRir) ? e.targetRir : null;
          (e.sets || []).forEach(function (s) {
            var er = effRir(s);
            if (isNum(er)) {
              totRirSets++;
              if (tR !== null && er < tR) { lowRirSets++; sessLow++; }
            }
          });
        });
        if (sessLow > 0) lowRirSess++;
      });
      var lowRirShare = totRirSets ? lowRirSets / totRirSets : 0;
      if (lowRirSess >= 2) {
        addSig('low_rir', 'Запас ниже целевого в серии сессий', 1, 'Фактический запас (RIR или 10−RPE) ниже целевого в ' + lowRirSess + ' из последних 3 тренировок.');
      }

      /* 4. падение повторов ≥2 на том же весе: на 2+ упражнениях или повторно на одном (разные exId не склеиваем) */
      var byEx = {};
      var chrono = hist.slice().reverse();
      chrono.forEach(function (h) {
        (h.entries || []).forEach(function (e) {
          var id = canonId(e.exId);
          if (!byEx[id]) byEx[id] = [];
              byEx[id].push(entryMetrics(h, e));
        });
      });
      var dropExCount = 0, repeatDropEx = 0, dropMuscles = {};
      var decliningExIds = [];
      Object.keys(byEx).forEach(function (id) {
        var arr = byEx[id];
        var n = arr.length;
        if (n < 2) return;
        var dropsRecent = 0;
        for (var j = n - 1; j >= Math.max(1, n - 3); j--) {
          var cur = arr[j], pre = arr[j - 1];
          var tol = Math.max(1, cur.maxW * M().analysis.loadTolerancePct / 100);
          var sameW = Math.abs(cur.maxW - pre.maxW) <= tol;
          if (sameW && (pre.minR - cur.minR >= 2 || (cur.minR < pre.minR && (cur.sumR / Math.max(1, cur.count)) <= (pre.sumR / Math.max(1, pre.count)) - 2))) dropsRecent++;
        }
        if (dropsRecent >= 1) {
          dropExCount++;
          var ex0 = byId(id);
          if (ex0) dropMuscles[primaryMuscle(ex0)] = true;
          if (dropsRecent >= 2) repeatDropEx++;
        }
        /* падение ≥4 сессий подряд (устойчивый тренд) */
        if (n >= 4) {
          var last4 = arr.slice(n - 4);
          var same4 = last4.every(function (x) { return Math.abs(x.maxW - last4[3].maxW) <= Math.max(1, last4[3].maxW * 0.03); });
          var falling = last4[0].sumR > last4[1].sumR && last4[1].sumR >= last4[2].sumR && last4[3].sumR < last4[1].sumR && last4[3].sumR < last4[0].sumR - 2;
          var overallFall = last4[3].sumR <= last4[0].sumR - Math.max(3, Math.round(last4[0].sumR * 0.1)) && last4[3].minR < last4[0].minR;
          if (same4 && (falling || overallFall)) decliningExIds.push(id);
        }
      });
      if (dropExCount >= 2 || repeatDropEx >= 1) {
        addSig('rep_drop', 'Падение повторов на сопоставимом весе', 2,
          repeatDropEx >= 1 ? 'Повторное падение повторов ≥2 на том же упражнении на сопоставимом весе.' : 'Падение повторов ≥2 на том же весе сразу в нескольких упражнениях (' + dropExCount + ').');
      }

      /* 5. сон/питание/восстановление/болезнь — суммарно максимум +2 один раз */
      var habitBad = (isNum(recVal) && recVal <= 2) || sleep === 'bad' || nutrition === 'low' || illness;
      if (habitBad) {
        addSig('recovery_habits', 'Низкое восстановление/сон/питание или болезнь', 2,
          'Внешние факторы восстановления (оценка ≤2, сон, питание или недомогание) учтены однократно (+2, не суммируются между собой).');
      }

      /* 6. крепатура ≥3 в ≥2 подряд — необязательна, 0 при отсутствии */
      var sorSeq = [];
      if (isNum(soreVal)) sorSeq.push(soreVal);
      win.forEach(function (h) { if (isNum(h.soreness)) sorSeq.push(h.soreness); });
      if (sorSeq.length >= 2 && sorSeq[0] >= 3 && sorSeq[1] >= 3) {
        addSig('soreness', 'Выраженная крепатура в 2+ отметках подряд', 1, 'Крепатура ≥3/3 отмечена повторно (учитывается только при серии, одиночная крепатура — 0 баллов).');
      }

      var score = signals.reduce(function (a, s) { return a + s.weight; }, 0);
      var signalKinds = signals.length;

      var fat = FatigueAnalyzer.evaluate(state, now);
      var dropMuscleN = Object.keys(dropMuscles).length;

      var isDeclining = (decliningExIds.length >= 2 && signalKinds >= 1) ||
        (illness && (decliningExIds.length >= 1 || (dropExCount >= 2 && dropMuscleN >= 2)));
      var code = 'normal';
      if (isDeclining) code = 'declining';
      else if ((score >= 3 && signalKinds >= 2) || fat.deloadRecommended) code = 'insufficient';
      else {
        var hardShare = last5.length ? last5.filter(function (h) { return h.feel === 'hard'; }).length / last5.length : 0;
        var hasRepDrop = signals.some(function (s) { return s.kind === 'rep_drop'; });
        var recOk = isNum(recVal) ? recVal >= 4 : (last5.length >= 3 && score === 0);
        if (win.length >= 1 && hardShare <= 0.2 && lowRirShare < 0.2 && !hasRepDrop && recOk && !habitBad) code = 'good';
        else code = 'normal';
      }

      var cfg = statesCfg[code] || { label: code, actions: [] };
      var actions = (cfg.actions || []).slice();
      var missing = [];
      if (!win.some(function (h) { return validFeel(h.feel); })) missing.push('Оценка ощущений тренировки (легко/нормально/тяжело) пока не указана.');
      if (!isNum(recVal) && sleep !== 'bad' && nutrition !== 'low') missing.push('Субъективное восстановление (1–5) и сон/питание не заполнены — вывод основан только на тренировочных сигналах.');
      if (totRirSets === 0) missing.push('RIR/RPE в последних подходах не указан — точность оценки запаса снижена.');

      /* боль — отдельный контур, в score не входит */
      var painEx = [];
      if (Array.isArray(state.pain)) state.pain.forEach(function (id) { if (painEx.indexOf(canonId(id)) === -1) painEx.push(canonId(id)); });
      if (win[0]) (win[0].entries || []).forEach(function (e) { if (e.pain === true && painEx.indexOf(canonId(e.exId)) === -1) painEx.push(canonId(e.exId)); });
      var painFlag = painEx.length > 0;
      if (painFlag) actions.push('Боль — не усталость: болезненные упражнения (' + painEx.join(', ') + ') убрать/заменить по контуру боли, не маскировать разгрузкой.');

      return {
        code: code,
        state: code,
        label: cfg.label || code,
        score: score,
        signalKinds: signalKinds,
        signals: signals,
        actions: actions.filter(function (a, i, arr) { return typeof a === 'string' && arr.indexOf(a) === i; }),
        missing: missing,
        painSeparate: true,
        painFlag: painFlag,
        painExercises: painEx,
        reasons: reasons.length ? reasons : ['Совокупность сигналов не указывает на критическое недовосстановление (объём автоматически не повышается).'],
        fatigueScore: fat.score,
        fatigueDeloadRecommended: !!fat.deloadRecommended
      };
    }
  };

  /* ================= MesocycleTracker ================= */

  function programDirectByMuscle(state) {
    var out = {};
    window.D.GORDER.forEach(function (m) { out[m] = 0; });
    if (state && state.program && Array.isArray(state.program.days)) {
      state.program.days.forEach(function (d) {
        (d.items || []).forEach(function (it) {
          var ex = byId(it.exId);
          if (ex) out[primaryMuscle(ex)] += (Number(it.sets) || 0);
        });
      });
    }
    return out;
  }

  function makeMeso(now, state) {
    var ap = UserProfile.assess(state || {}, now);
    var lc = levelCfg(ap.level);
    return {
      id: 'm' + now,
      status: 'active',
      startedAt: now,
      endedAt: null,
      weeksTarget: lc.mesoWeeks[0],
      level: ap.level,
      daysPerWeek: ap.resolved ? ap.resolved.daysPerWeek : (state && state.daysPerWeek) || 3,
      sessions: [],
      muscleSets: {},
      startVolume: programDirectByMuscle(state || {}),
      fatigueSignals: [],
      adjustments: [],
      reasons: [],
      exStats: {},
      weekSets: {},
      recoveryLog: []
    };
  }

  var MesocycleTracker = {
    current: function (a, b, c) {
      if (Array.isArray(a)) {
        var arr = a, st = b || {}, nw = isNum(c) ? c : 0;
        var act = null;
        for (var i = arr.length - 1; i >= 0; i--) {
          if (arr[i] && arr[i].status === 'active') { act = arr[i]; break; }
        }
        return act || makeMeso(nw, st);
      }
      var state = a || {}, now = isNum(b) ? b : (b && isNum(b.now) ? b.now : 0);
      if (!Array.isArray(state.mesocycles)) state.mesocycles = [];
      for (var j = state.mesocycles.length - 1; j >= 0; j--) {
        if (state.mesocycles[j] && state.mesocycles[j].status === 'active') return state.mesocycles[j];
      }
      var m = makeMeso(now, state);
      state.mesocycles.push(m);
      if (state.mesocycles.length > 24) state.mesocycles.splice(0, state.mesocycles.length - 24);
      return m;
    },
    recordSession: function (state, h, now) {
      if (!state || !h) return null;
      now = isNum(now) ? now : (isNum(h.ts) ? h.ts : 0);
      var m = MesocycleTracker.current(state, now);
      var sid = h.id || ('h' + now);
      if (m.sessions.indexOf(sid) !== -1 || m.sessions.some(function (x) { return x && x.id === sid; })) return m;

      var tsRaw = isNum(h.ts) ? h.ts : now;
      var tsSafe = now > 0 && tsRaw > now ? now : tsRaw; /* мягко к ts в будущем */
      m.sessions.push(sid);
      if (!m.weekSets) m.weekSets = {};
      if (!m.exStats) m.exStats = {};
      if (!Array.isArray(m.recoveryLog)) m.recoveryLog = [];

      var wk = Math.max(0, Math.floor((tsSafe - (m.startedAt || tsSafe)) / (7 * DAY_MS)));
      if (!m.weekSets[wk]) m.weekSets[wk] = {};

      (h.entries || []).forEach(function (e) {
        var ex = byId(e && e.exId);
        if (!ex) return;
        var pm = primaryMuscle(ex);
        var nSets = 0;
        (e.sets || []).forEach(function (s) { if (isDoneSet(s)) nSets++; });
        if (!nSets) return;
        m.muscleSets[pm] = (m.muscleSets[pm] || 0) + nSets;
        m.weekSets[wk][pm] = (m.weekSets[wk][pm] || 0) + nSets;

        var sumR = 0, maxW = 0;
        (e.sets || []).forEach(function (s) {
          if (!isDoneSet(s)) return;
          sumR += Number(s.r) || 0;
          maxW = Math.max(maxW, Number(s.w) || 0);
        });
        var es = m.exStats[e.exId];
        if (!es) m.exStats[e.exId] = { firstSumR: sumR, lastSumR: sumR, firstW: maxW, lastW: maxW, count: 1 };
        else { es.lastSumR = sumR; es.lastW = maxW; es.count++; }
      });

      if (h.feel === 'hard') {
        m.fatigueSignals.push({ ts: tsSafe, kind: 'feel_hard' });
        m.recoveryLog.push({ code: 'insufficient', score: 3 });
      } else if (isNum(h.recovery) && h.recovery <= 2) {
        m.fatigueSignals.push({ ts: tsSafe, kind: 'low_recovery', value: h.recovery });
        m.recoveryLog.push({ code: 'insufficient', score: 3 });
      } else {
        m.recoveryLog.push({ code: h.feel === 'easy' ? 'good' : 'normal', score: 0 });
      }
      return m;
    },
    complete: function (state, now, extra) {
      state = state || {};
      now = isNum(now) ? now : 0;
      extra = extra || {};
      if (!Array.isArray(state.mesocycles)) state.mesocycles = [];
      var m = null;
      for (var i = state.mesocycles.length - 1; i >= 0; i--) {
        if (state.mesocycles[i] && state.mesocycles[i].status === 'active') { m = state.mesocycles[i]; break; }
      }
      if (!m) {
        m = makeMeso(now, state);
        state.mesocycles.push(m);
      }
      m.status = 'completed';
      m.endedAt = now;
      var rawWeeks = m.startedAt > 0 && now > m.startedAt ? (now - m.startedAt) / DAY_MS / 7 : (m.weeksTarget || 4);
      m.weeks = Math.max(0.5, Math.round(rawWeeks * 10) / 10);

      m.volumeByMuscle = {};
      window.D.GORDER.forEach(function (mus) {
        var tot = m.muscleSets[mus] || 0;
        var lastWk = 0;
        if (m.weekSets) {
          Object.keys(m.weekSets).map(Number).sort(function (a, b) { return b - a; }).some(function (k) {
            if (m.weekSets[k][mus] !== undefined) { lastWk = m.weekSets[k][mus]; return true; }
            return false;
          });
        }
        m.volumeByMuscle[mus] = {
          avgWeeklyDirect: Math.round((tot / m.weeks) * 10) / 10,
          lastWeeklyDirect: Math.round(lastWk * 10) / 10
        };
      });

      var progressedEx = 0, stableEx = 0, declinedEx = 0;
      var exStats = m.exStats || {};
      Object.keys(exStats).forEach(function (id) {
        var s = exStats[id];
        if (s.count < 2) { stableEx++; return; }
        if (s.lastSumR > s.firstSumR + 1 || (s.firstW > 0 && s.lastW > s.firstW)) progressedEx++;
        else if (s.lastSumR < s.firstSumR - 2 && s.lastW <= s.firstW) declinedEx++;
        else stableEx++;
      });
      var perfSummary = 'Рост в ' + progressedEx + ' упр., стабильно в ' + stableEx + ', спад в ' + declinedEx + '.';
      m.performance = { progressedEx: progressedEx, stableEx: stableEx, declinedEx: declinedEx, summary: perfSummary };

      var planned = Math.max(1, Math.round(m.weeks * (m.daysPerWeek || 3)));
      var completed = m.sessions.length;
      m.frequency = { planned: planned, completed: completed, skipped: Math.max(0, planned - completed) };

      var rl = m.recoveryLog || [];
      var g = 0, nrm = 0, ins = 0, dec = 0, scoreSum = 0;
      rl.forEach(function (r) {
        scoreSum += r.score || 0;
        if (r.code === 'good') g++;
        else if (r.code === 'insufficient') ins++;
        else if (r.code === 'declining') dec++;
        else nrm++;
      });
      m.recovery = {
        goodSessions: g, normalSessions: nrm, insufficientSessions: ins, decliningSessions: dec,
        avgScore: rl.length ? Math.round((scoreSum / rl.length) * 10) / 10 : 0
      };

      m.responseToLoad = (progressedEx > declinedEx && progressedEx > 0) ? 'positive' :
        ((declinedEx >= 2 && declinedEx >= progressedEx) || (dec >= 1 && ins + dec > g + nrm)) ? 'negative' : 'mixed';

      m.adjustments = (m.adjustments || []).concat(Array.isArray(extra.adjustments) ? extra.adjustments : []);
      m.reasons = (m.reasons || []).concat([
        'Отклик на нагрузку: ' + m.responseToLoad + ' (' + perfSummary + ')',
        'Выполнено ' + completed + ' из ~' + planned + ' плановых сессий за ' + m.weeks + ' нед.'
      ]);
      if (Array.isArray(extra.reasons)) m.reasons = m.reasons.concat(extra.reasons);
      if (extra.responseToLoad && ['positive', 'mixed', 'negative'].indexOf(extra.responseToLoad) !== -1) m.responseToLoad = extra.responseToLoad;

      /* не оставляем активный дубликат: все остальные active закрываем не нужно — активный был один */
      if (state.mesocycles.length > 24) state.mesocycles.splice(0, state.mesocycles.length - 24);
      return m;
    }
  };

  /* ================= ProgramQuality ================= */

  var ProgramQuality = {
    evaluate: function (program, state, opts) {
      opts = opts || {};
      program = program || { days: [] };
      state = state || {};
      var now = isNum(opts.now) ? opts.now : (isNum(program.createdAt) ? program.createdAt : 0);
      var days = Array.isArray(program.days) ? program.days : [];
      var daysPerWeek = days.length;

      var assess = typeof opts.assess === 'function' ? opts.assess(state, now) :
        (opts.assess && typeof opts.assess === 'object' ? opts.assess : UserProfile.assess(state, now));
      var level = assess.level || 'intermediate';
      var lc = levelCfg(level);
      var goal = program.goal || state.goal || 'mass';

      var lmIn = opts.landmarks || null;
      if (lmIn && typeof lmIn.all === 'function') lmIn = lmIn.all(state, { now: now });
      var landmarks = {};
      window.D.GORDER.forEach(function (m) {
        landmarks[m] = lmIn && lmIn[m] ? lmIn[m] : Landmarks.forMuscle(state, m, now);
      });

      var rec = null;
      if (typeof opts.recovery === 'function') rec = opts.recovery(state, now);
      else if (opts.recovery && typeof opts.recovery === 'object' && opts.recovery.code) rec = opts.recovery;
      else rec = RecoveryMonitor.evaluate(state, now, {});

      var perMuscle = {}, rpTargetDirect = {}, rpSetCap = {}, frequency = {}, landmarksConfidence = {};
      window.D.GORDER.forEach(function (m) {
        perMuscle[m] = { direct: 0, indirect: 0, total: 0, frequency: 0, perSession: [], rpTarget: [landmarks[m].mev, landmarks[m].mav] };
        frequency[m] = 0;
        landmarksConfidence[m] = landmarks[m].confidence;
      });

      var totalSets = 0, rirSum = 0, rirN = 0, rirMin = Infinity, rirMax = -Infinity;
      var perDayMin = {};

      days.forEach(function (d) {
        var key = d.key || ('D' + days.indexOf(d));
        var sec = typeof opts.daySeconds === 'function'
          ? opts.daySeconds(d.items || [])
          : (d.items || []).reduce(function (acc, it) { return acc + (Number(it.sets) || 0) * ((Number(it.rest) || 90) + 35); }, 0);
        perDayMin[key] = Math.round((sec / 60) * 10) / 10;

        var directInDay = {};
        window.D.GORDER.forEach(function (m) { directInDay[m] = 0; });
        (d.items || []).forEach(function (it) {
          var ex = byId(it.exId);
          var sets = Number(it.sets) || 0;
          totalSets += sets;
          if (isNum(it.rir)) {
            rirSum += it.rir; rirN++;
            if (it.rir < rirMin) rirMin = it.rir;
            if (it.rir > rirMax) rirMax = it.rir;
          }
          if (!ex) return;
          var pm = primaryMuscle(ex);
          if (!perMuscle[pm]) return;
          directInDay[pm] += sets;
          perMuscle[pm].direct += sets;
          var a = affinity(ex);
          Object.keys(a).forEach(function (m) {
            if (!perMuscle[m]) return;
            if (m !== pm && a[m] > 0 && a[m] < 1) perMuscle[m].indirect += sets * a[m];
          });
        });
        window.D.GORDER.forEach(function (m) { perMuscle[m].perSession.push(directInDay[m]); });
      });

      var directSets = 0, indirectSets = 0, warnings = [], notes = [];
      window.D.GORDER.forEach(function (m) {
        var pm = perMuscle[m];
        pm.direct = Math.round(pm.direct * 10) / 10;
        pm.indirect = Math.round(pm.indirect * 10) / 10;
        pm.total = Math.round((pm.direct + pm.indirect) * 10) / 10;
        pm.frequency = pm.perSession.filter(function (n) { return n > 0; }).length;
        frequency[m] = pm.frequency;
        directSets += pm.direct;
        indirectSets += pm.indirect;

        var lm = landmarks[m];
        var t = clamp(Math.round(lm.working), lm.mev, Math.max(lm.mev, Math.min(lm.mav, lm.mrv - 1)));
        rpTargetDirect[m] = t;
        pm.rpTarget = [lm.mev, lm.mav];

        /* потолок подходов одного упражнения на мышцу — не выше itemCap из схемы */
        var freqTarget = Math.max(2, Math.min(4, pm.frequency || 2));
        var cap = Math.max(1, Math.min(6, Math.round(t / freqTarget) + 1));
        if (typeof opts.itemCap === 'function') {
          var sampleEx = null;
          for (var id in window.D.BY_ID) {
            if (window.D.BY_ID[id] && primaryMuscle(window.D.BY_ID[id]) === m) { sampleEx = window.D.BY_ID[id]; break; }
          }
          try {
            var ic = sampleEx ? opts.itemCap({ exId: sampleEx.id, sets: 3, pat: sampleEx.pat, role: 'iso' }) : null;
            if (isNum(ic) && ic > 0) cap = Math.min(cap, Math.round(ic));
          } catch (e) {}
        }
        rpSetCap[m] = Math.max(1, cap);

        if (daysPerWeek > 0 && lm.mev > 0 && pm.direct < lm.mev) {
          warnings.push('Прямой объём на «' + ((RP().muscles[m] || {}).label || m) + '» (' + pm.direct + ' подх.) ниже стартового MEV (' + lm.mev + ') — часть нагрузки косвенная (' + pm.indirect + '), проверьте цель дня.');
        }
        if (pm.direct >= lm.mrv) {
          warnings.push('Прямой объём на «' + ((RP().muscles[m] || {}).label || m) + '» (' + pm.direct + ') достигает MRV (' + lm.mrv + ') — автоматика объём не повышает.');
        } else if (pm.direct > lm.mav) {
          warnings.push('Прямой объём на «' + ((RP().muscles[m] || {}).label || m) + '» (' + pm.direct + ' подх.) выше MAV (' + lm.mav + ') — требуется повышенная проверка восстановления.');
        }
        if (daysPerWeek >= 3 && frequency[m] > 0 && frequency[m] < 2 && ['abs', 'traps', 'calves', 'triceps'].indexOf(m) === -1) {
          notes.push('Частота прямой работы на мышцу «' + m + '» — ' + frequency[m] + ' р/нед ниже ориентира RP 2–4: на сплите 2–4 дня прямые группы разведены по разным дням (компромисс сплита, косвенная частота выше).');
        }
      });
      indirectSets = Math.round(indirectSets * 10) / 10;

      var minM = Infinity, maxM = 0, sumM = 0, nd = Object.keys(perDayMin).length;
      Object.keys(perDayMin).forEach(function (k) {
        var v = perDayMin[k];
        if (v < minM) minM = v;
        if (v > maxM) maxM = v;
        sumM += v;
      });
      if (!nd) { minM = 0; maxM = 0; }

      var rirAvg = rirN ? Math.round((rirSum / rirN) * 10) / 10 : 0;
      var rirRange = rirN ? [rirMin, rirMax] : [0, 3];

      var levelReasons = [];
      var levelOk = true;
      if (level === 'beginner' && maxM > lc.sessionMax) {
        levelReasons.push('Длительность отдельных тренировок (' + maxM + ' мин) выше ориентира новичка ' + lc.sessionMin + '–' + lc.sessionMax + ' мин.');
        warnings.push(levelReasons[0]);
      }
      if (maxM > 90) {
        levelOk = false;
        levelReasons.push('Тренировки длиннее потолка 90 мин (' + maxM + ' мин).');
      }
      if (!levelReasons.length) levelReasons.push('Объём и длительность в целом соответствуют уровню «' + (lc.label || level) + '»; подходы автоматически не добавляются.');

      var goalReasons = [];
      var scheme0 = (window.D.RULES.schemes[goal] || window.D.RULES.schemes.mass);
      goalReasons.push('Цель «' + ((TrainingMethod.goalProfile(goal) || {}).label || goal) + '»: схема повторов базы ' + scheme0.base.lo + '–' + scheme0.base.hi + ', изоляции ' + scheme0.iso.lo + '–' + scheme0.iso.hi + '.');
      var goalOk = true;

      var recOk = rec.code === 'good' || rec.code === 'normal';
      var recReasons = (rec.reasons || []).slice(0, 3);

      var uncertainty = (assess.uncertainty || []).slice();

      return {
        version: (RP() && RP().rulesVersion) || 'rp-1.06',
        level: level,
        goal: goal,
        daysPerWeek: daysPerWeek,
        totalSets: totalSets,
        directSets: Math.round(directSets * 10) / 10,
        indirectSets: indirectSets,
        avgSetsPerWorkout: daysPerWeek ? Math.round((totalSets / daysPerWeek) * 10) / 10 : 0,
        perMuscle: perMuscle,
        rpTargetDirect: rpTargetDirect,
        rpSetCap: rpSetCap,
        rirAvg: rirAvg,
        rirRange: rirRange,
        intensity: {
          rirAvg: rirAvg,
          rirRange: rirRange,
          note: 'Целевой RIR упражнений плана; волна RIR мезоцикла описана в mesocyclePlan и не переписывает it.rir.'
        },
        rirPlanRange: rirRange,
        frequency: frequency,
        minutes: { min: minM, max: maxM, perDay: perDayMin, avg: nd ? Math.round((sumM / nd) * 10) / 10 : 0 },
        levelFit: { ok: levelOk, reasons: levelReasons },
        goalFit: { ok: goalOk, reasons: goalReasons },
        recoveryFit: { ok: recOk, code: rec.code || 'normal', reasons: recReasons },
        landmarks: landmarks,
        warnings: warnings,
        notes: notes,
        uncertainty: uncertainty
      };
    }
  };

  /* ================= ExplanationEngine ================= */

  var ExplanationEngine = {
    explainItem: function (exId, state, dayKey) {
      state = state || {};
      var ex = byId(exId);
      var tr = troleFor(ex);
      var tInfo = (RP().troles && RP().troles[tr]) || {};
      var roleLabel = TROLE_LABELS[tr] || tr;
      var it = null, foundDay = null;
      if (state.program && Array.isArray(state.program.days)) {
        state.program.days.forEach(function (d) {
          if (dayKey && d.key !== dayKey) return;
          (d.items || []).forEach(function (x) { if (!it && canonId(x.exId) === canonId(exId)) { it = x; foundDay = d; } });
        });
      }
      var goal = state.goal || 'mass';
      var sets = it ? it.sets : 3, lo = it ? it.lo : 8, hi = it ? it.hi : 12;
      var targetRir = it && isNum(it.rir) ? it.rir : defaultTargetRir(ex, goal);
      var pm = ex ? primaryMuscle(ex) : '';
      var pmLabel = (RP().muscles[pm] || {}).label || pm;
      var summary = (ex ? ex.n : String(exId)) + ': ' + sets + ' подх. × ' + lo + '–' + hi + ', целевой запас RIR ' + targetRir +
        ' — ' + roleLabel + ' для мышцы «' + pmLabel + '».';

      var reasons = [];
      if (tInfo.why) reasons.push(tInfo.why);
      reasons.push('Роль в плане: ' + (it && it.anchor ? 'якорь блока (стабильный прогресс по весу/повторам, не меняется на застое автоматически)' : it && it.pinned ? 'закреплено пользователем (pin)' : it && it.role === 'base' ? 'базовое движение дня' : 'вспомогательное/изолирующее упражнение') + '.');
      if (ex) {
        var aff = affinity(ex), others = [];
        Object.keys(aff).forEach(function (m) { if (m !== pm && aff[m] > 0) others.push(m + ' (~' + Math.round(aff[m] * 100) + '%)'); });
        reasons.push('Основная мышца — ' + pmLabel + (others.length ? '; косвенная работа: ' + others.join(', ') : '') + '. Прямые подходы и косвенная нагрузка учитываются раздельно.');
        reasons.push('Снаряд: ' + ex.eq + ', паттерн: ' + ex.pat + '; подходит под доступный инвентарь и не в списке боли.');
      }
      reasons.push('Диапазон повторов и отдых — из схемы цели «' + goal + '» (приоритет RP 70% / Helms 20% / Тимко 10%).');
      if (it && it.pats && it.pats.length) reasons.push('Слот дня закрывает паттерны: ' + it.pats.join(', ') + '.');
      if (it && (it.rir >= 3 || (it.rir >= 2 && state.program && state.program.deload))) {
        if (state.program && state.program.deload) reasons.push('Идёт разгрузка: подходы срезаны, запас RIR повышен (≥3).');
      }
      if (Array.isArray(state.priorities) && state.priorities.indexOf(pm) !== -1) {
        reasons.push('Мышца входит в приоритеты пользователя — при выборе слотов получает приоритет в пределах восстановления, без авто-добавления подходов сверх плана.');
      }
      var source = 'RP Strength / Dr. Mike Israetel (гайды гипертрофии и лендмарки), приоритеты RP 70 / Helms 20 / Тимко 10; слоты и схема повторов — план Disciplina.';

      return { summary: summary, reasons: reasons, trole: tr, roleLabel: roleLabel, targetRir: targetRir, source: source };
    },

    explainMuscle: function (m, state) {
      state = state || {};
      var rm = (RP().muscles || {})[m] || {};
      var lm = Landmarks.forMuscle(state, m, 0);
      var label = rm.label || m;
      var summary = label + ': ориентир прямых подходов в неделю MEV ' + lm.mev + ', рабочая цель ' + lm.working + ', MAV до ' + lm.mav + ', MRV ' + lm.mrv +
        ' (уверенность: ' + lm.confidence + ').';
      var reasons = [
        'Рабочая цель плана ставится между MEV и MAV ниже MRV: на старте опираемся на таблицы RP, а не на желаемый объём.',
        lm.note || '',
        'Частота ориентира RP — ' + (rm.freq ? rm.freq[0] + '–' + rm.freq[1] : '2–4') + ' раза в неделю; объём автоматически не повышается.',
        (RP().landmarks && RP().landmarks.selfCheckText) || ''
      ];
      return { muscle: m, label: label, summary: summary, reasons: reasons.filter(Boolean), landmarks: lm, url: rm.url || '', source: 'Dr. Mike Israetel / RP Strength muscle guide (' + (rm.sourceGroup || m) + ')' };
    },

    explainDecision: function (d) {
      if (!d) return '';
      var kindRu = {
        hold_weight: 'держать вес', increase_weight: 'предложить повышение веса', increase_reps: 'ориентир на повторы',
        backoff_weight: 'снизить вес на шаг', reduce_volume: 'снизить объём подходов', reduce_intensity: 'снизить интенсивность',
        reduce_load: 'снизить нагрузку', start_deload: 'начать разгрузку', swap_pain_exercise: 'заменить из-за боли',
        fix_recovery_habits: 'проверить сон/питание', technique_check: 'проверить технику', no_change: 'без изменений',
        skip_recovery: 'пропуск без компенсации', return_from_break: 'возврат после перерыва',
        equipment_adjust: 'замена по инвентарю', manual_weight_respect: 'уважение ручного веса', dismiss_recommendation: 'отклонено пользователем'
      };
      var label = kindRu[d.kind] || d.kind || (d.decision && d.decision.action) || '';
      var parts = [label];
      if (d.scenario) parts.push('[' + (d.scenarioRu || d.scenario) + ']');
      if (d.exId || (d.data && d.data.exId)) parts.push('упражнение ' + (d.exId || d.data.exId));
      if (d.reason) parts.push('— ' + d.reason);
      if (d.expected) parts.push('Ожидаемый эффект: ' + d.expected);
      if (d.manualProtected || (d.data && d.data.manualProtected)) parts.push('(ручной вес защищён — автоматика его не трогает)');
      parts.push('Применено автоматически: ' + (d.appliedAutomatically ? 'да' : 'нет'));
      return parts.join(' ');
    }
  };

  /* ================= AdaptationEngine (сценарии А/Б/В/Г, события, 3 режима) ================= */

  var ADAPT_KINDS = [
    'hold_weight', 'increase_weight', 'increase_reps', 'backoff_weight',
    'reduce_volume', 'reduce_intensity', 'reduce_load', 'start_deload',
    'swap_pain_exercise', 'fix_recovery_habits', 'technique_check', 'no_change',
    'skip_recovery', 'return_from_break', 'equipment_adjust', 'manual_weight_respect',
    'dismiss_recommendation'
  ];

  function autoModeOf(state) {
    var am = state && state.settings && state.settings.autoMode;
    return am === 'recommend' || am === 'auto' || am === 'manual' ? am : 'recommend';
  }

  function allowedAutoKinds() {
    return (RP().auto && Array.isArray(RP().auto.allowedActions)) ? RP().auto.allowedActions : [];
  }

  function normDecision(raw, now) {
    var d = raw && typeof raw === 'object' ? raw : { kind: 'no_change' };
    var dec = (d.decision && typeof d.decision === 'object') ? Object.assign({}, d.decision) : {};
    var kind = d.kind || dec.action || 'no_change';
    if (ADAPT_KINDS.indexOf(kind) === -1) kind = 'no_change';
    d.kind = kind;
    dec.action = kind;
    if (d.exId !== undefined) { dec.exId = d.exId; d.data = Object.assign({}, d.data, { exId: d.exId }); }
    else if (dec.exId !== undefined) d.exId = dec.exId;
    if (d.dayKey !== undefined) { dec.dayKey = d.dayKey; d.data = Object.assign({}, d.data, { dayKey: d.dayKey }); }
    else if (dec.dayKey !== undefined) d.dayKey = dec.dayKey;
    if (isNum(d.setsDelta)) dec.setsDelta = d.setsDelta;
    else if (isNum(dec.setsDelta)) d.setsDelta = dec.setsDelta;
    if (isNum(d.toWeight)) dec.toWeight = d.toWeight;
    else if (isNum(dec.toWeight)) d.toWeight = dec.toWeight;
    d.data = Object.assign({}, d.data || {});
    if (isNum(dec.setsDelta)) { d.setsDelta = dec.setsDelta; d.data.setsDelta = dec.setsDelta; }
    if (isNum(dec.toWeight)) { d.toWeight = dec.toWeight; d.data.toWeight = dec.toWeight; }
    if (dec.exId !== undefined) d.data.exId = dec.exId;
    if (dec.dayKey !== undefined) d.data.dayKey = dec.dayKey;
    d.decision = dec;

    if (d.manualProtected || dec.manualProtected || (d.data && d.data.manualProtected)) {
      d.manualProtected = true;
      dec.manualProtected = true;
      d.data.manualProtected = true;
      dec.exId = dec.exId || d.exId;
      d.data.exId = d.data.exId || d.exId;
    }
    if (!d.scenarioRu) {
      d.scenarioRu = d.scenario === 'A' ? 'А' : d.scenario === 'B' ? 'Б' : d.scenario === 'V' ? 'В' : d.scenario === 'G' ? 'Г' : String(d.scenario || '');
    }
    var m = makeDecision(d, now);
    /* makeDecision перезаписывает id/at/date/defaults — восстанавливаем вложенные поля */
    m.decision = dec;
    m.data = d.data || {};
    m.inputs = (d.inputs && Object.keys(d.inputs).length) ? d.inputs : Object.assign({}, m.data);
    if (!m.inputs || !Object.keys(m.inputs).length) m.inputs = Object.assign({}, m.data, { scenario: m.scenario });
    if (d.manualProtected) m.inputs.manualProtected = true;
    if (m.data.setsDelta !== undefined) m.setsDelta = m.data.setsDelta;
    if (m.data.toWeight !== undefined) m.toWeight = m.data.toWeight;
    if (m.data.exId !== undefined && !m.exId) m.exId = m.data.exId;
    if (m.data.dayKey !== undefined && !m.dayKey) m.dayKey = m.data.dayKey;
    m.manualProtected = !!d.manualProtected;
    m.autoSafe = d.autoSafe === true;
    m.appliedAutomatically = false;
    if (!m.expected) m.expected = 'Сохранить управляемость нагрузки и восстановление без автоматического наращивания объёма.';
    if (!Array.isArray(m.actions)) m.actions = [];
    return m;
  }

  function dedupDecisions(list) {
    var out = [], idx = {};
    (list || []).forEach(function (d) {
      if (!d) return;
      var k = d.kind + ':' + (d.exId || d.dayKey || (d.data && (d.data.muscle || '')) || d.scenario || '');
      if (idx[k] !== undefined) out[idx[k]] = d;
      else { idx[k] = out.length; out.push(d); }
    });
    return out;
  }

  function lastExStats(state, exId, item) {
    var id = canonId(exId);
    var entries = TrainingHistory.entriesFor(state, id, 8);
    var out = {
      n: entries.length, underSessions: 0, belowLoSessions: 0, last: null, lastH: null,
      pd: null, lo: item ? item.lo : 6, hi: item ? item.hi : 12, planned: item ? item.sets : 3
    };
    if (!entries.length) return out;
    var e0 = entries[0].e, h0 = entries[0].h;
    var lo = isNum(e0.lo) ? e0.lo : (item && isNum(item.lo) ? item.lo : 6);
    var hi = isNum(e0.hi) ? e0.hi : (item && isNum(item.hi) ? item.hi : 12);
    var planned = isNum(e0.plannedSets) && e0.plannedSets > 0 ? e0.plannedSets : (item ? item.sets : entries[0].e.sets.length);
    out.lo = lo; out.hi = hi; out.planned = planned;
    var lastM = entryMetrics(h0, e0);
    out.last = lastM; out.lastH = h0;

    var recent3 = entries.slice(0, 3);
    recent3.forEach(function (x) {
      var m = entryMetrics(x.h, x.e);
      var lLo = isNum(x.e.lo) ? x.e.lo : lo;
      if (m.missed > 0 || (m.count > 0 && m.count < (isNum(x.e.plannedSets) ? x.e.plannedSets : planned))) out.underSessions++;
      if (m.count > 0 && m.minR < lLo) out.belowLoSessions++;
    });

    var ex = byId(id);
    var wRec = state.weights && state.weights[id];
    var workW = lastM.maxW || (wRec && isNum(wRec.w) ? wRec.w : 0);
    var targetRir = isNum(e0.targetRir) ? e0.targetRir : (item && isNum(itRirOf(item)) ? itRirOf(item) : defaultTargetRir(ex, state.goal || 'mass'));
    var doneRows = e0.sets.filter(isDoneSet).map(function (s) { return WorkoutLogger.cleanSet(s); });
    var feel = validFeel(h0.feel) ? h0.feel : null;
    out.pd = ProgressionEngine.decide({
      ex: ex, prevW: (wRec && isNum(wRec.w)) ? wRec.w : workW, workW: workW,
      lo: lo, hi: hi, plannedSets: planned, targetRir: targetRir,
      doneRows: doneRows, feel: feel, deload: !!(state.program && state.program.deload),
      priorBelowLo: stepOf(ex) > 0 ? ProgressionEngine.priorBelowLo(state, id, workW, lo) : 0,
      manualW: !!(wRec && wRec.manual) || e0.manualW === true || e0.manual === true,
      blockId: state.program && state.program.block && state.program.block.id,
      now: isNum(state._assessNow) ? state._assessNow : 0
    });
    return out;
  }

  function itRirOf(it) { return it && isNum(it.rir) ? it.rir : null; }

  function buildPlanItemForSwap(oldIt, newEx) {
    var oldAnchor = !!(oldIt && oldIt.anchor) && newEx.pat !== 'hinge';
    return {
      exId: newEx.id,
      sets: Math.max(1, Number(oldIt && oldIt.sets) || 3),
      lo: isNum(oldIt && oldIt.lo) ? oldIt.lo : schemeLite(newEx, 'mass').lo,
      hi: isNum(oldIt && oldIt.hi) ? oldIt.hi : schemeLite(newEx, 'mass').hi,
      rest: isNum(oldIt && oldIt.rest) ? oldIt.rest : 90,
      rir: clamp(Math.round(isNum(oldIt && oldIt.rir) ? oldIt.rir : 2), 0, 3),
      pats: (oldIt && Array.isArray(oldIt.pats)) ? oldIt.pats.slice() : [newEx.pat],
      pinned: !!(oldIt && oldIt.pinned),
      anchor: oldAnchor,
      role: oldAnchor ? 'anchor' : (PAT_RANK[newEx.pat] === 0 ? 'base' : 'iso'),
      trole: troleFor(newEx)
    };
  }

  var AdaptationEngine = {
    raisesVolume: raisesVolume,
    allowedKinds: ADAPT_KINDS.slice(),

    swapCandidate: function (state, exId, opts) {
      opts = opts || {};
      state = state || {};
      var oldEx = byId(exId);
      var targetMuscle = opts.muscle || (oldEx ? primaryMuscle(oldEx) : '');
      var targetG = opts.g || (oldEx ? oldEx.g : targetMuscle);
      var oldPat = opts.pat || (oldEx ? oldEx.pat : '');
      var isAnchorSlot = opts.anchor === true || opts.anchorSlot === true;
      var equip = Array.isArray(state.equipment) ? state.equipment : Object.keys(window.D.EQUIP || { barbell: 1, dumbbell: 1, machine: 1, cable: 1, bodyweight: 1, smith: 1 });
      var pain = (Array.isArray(state.pain) ? state.pain : []).map(canonId);
      var excl = (opts.exclude || []).map(function (x) { return canonId(typeof x === 'string' ? x : (x && x.exId || x && x.id)); });
      var selfId = canonId(typeof exId === 'string' ? exId : (exId && (exId.exId || exId.id)) || '');

      function poolFilter(strictMuscle) {
        var out = [];
        var map = window.D.BY_ID || {};
        Object.keys(map).forEach(function (k) {
          var ex = map[k];
          if (!ex || canonId(ex.id) !== ex.id) return;
          if (ex.id === selfId || excl.indexOf(ex.id) !== -1) return;
          if (equip.indexOf(ex.eq) === -1) return;
          if (pain.indexOf(canonId(ex.id)) !== -1) return;
          if (ex.pat === 'hinge' && oldPat && oldPat !== 'hinge') return;
          if (ex.pat === 'hinge' && isAnchorSlot) return;
          var pm = primaryMuscle(ex);
          var okM = strictMuscle ? (pm === targetMuscle) : (ex.g === targetMuscle || ex.g === targetG || pm === targetMuscle);
          if (targetMuscle && !okM) return;
          out.push(ex);
        });
        return out;
      }

      var list = poolFilter(true);
      if (!list.length) list = poolFilter(false);
      if (!list.length) return null;

      var isIso = PAT_RANK[oldPat] !== 0 && PAT_RANK[oldPat] !== undefined;
      function score(ex) {
        var s = 0;
        if (ex.pat === oldPat) s += 40;
        if (ex.g === targetG) s += 10;
        if (ex.pat !== 'hinge') s += 5;
        if (isIso || PAT_RANK[ex.pat] !== 0) {
          if (ex.eq === 'machine') s += 30;
          else if (ex.eq === 'cable') s += 28;
          else if (ex.eq === 'dumbbell') s += 25;
          else if (ex.eq === 'smith') s += 12;
        }
        s -= Math.abs((ex.lvl || 1) - ((oldEx && oldEx.lvl) || 1)) * 4;
        return s;
      }
      list.sort(function (a, b) {
        var d = score(b) - score(a);
        return d !== 0 ? d : (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      });
      return list[0] || null;
    },

    assess: function (state, now, opts) {
      opts = opts || {};
      now = isNum(now) ? now : (isNum(opts.now) ? opts.now : 0);
      /* работаем на глубокой копии — state никогда не мутируется */
      var st = deepCopy(state || {});
      st._assessNow = now;
      var out = [];
      function emit(fields) {
        var d = normDecision(Object.assign({
          inputs: fields.inputs || { recoveryCode: fields.data && fields.data.recoveryCode, fatigueScore: fields.data && fields.data.fatigueScore },
          data: fields.data || {}
        }, fields), now);
        out.push(d);
        return d;
      }

      var rec = RecoveryMonitor.evaluate(st, now);
      var fat = FatigueAnalyzer.evaluate(st, now);
      var dlEv = DeloadEngine.evaluate(st, now);
      var ap = UserProfile.assess(st, now);
      var prog = st.program;
      var days = (prog && Array.isArray(prog.days)) ? prog.days : [];
      var painIds = (Array.isArray(st.pain) ? st.pain : []).map(canonId);
      var equip = Array.isArray(st.equipment) ? st.equipment : null;

      /* базовые входы для inputs/data во всех решениях */
      var baseIn = {
        recoveryCode: rec.code, recoveryScore: rec.score, fatigueScore: fat.score,
        level: ap.level, autoMode: autoModeOf(st), confidence: ap.confidence
      };

      /* 1. Боль — отдельный и немедленный контур */
      var painSeen = {};
      days.forEach(function (d) {
        (d.items || []).forEach(function (it, idx) {
          var cid = canonId(it.exId);
          if (painIds.indexOf(cid) === -1 || painSeen[cid]) return;
          painSeen[cid] = true;
          var cand = AdaptationEngine.swapCandidate(st, it.exId, { anchor: !!it.anchor, exclude: (d.items || []).map(function (x) { return x.exId; }).filter(function (x) { return canonId(x) !== cid; }) });
          emit({
            kind: 'swap_pain_exercise', scenario: 'pain',
            exId: it.exId, dayKey: d.key,
            reason: 'боль — не усталость: отмеченное болезненное упражнение заменяется немедленно на доступное безболезненное с той же целевой мышцей, не дожидаясь застоя и не маскируя боль разгрузкой.',
            expected: 'Болезненное движение исчезает из плана, целевая мышца сохраняет нагрузку.',
            data: Object.assign({}, baseIn, { from: it.exId, toExId: cand ? cand.id : null, muscle: primaryMuscle(byId(it.exId)), anchor: !!it.anchor, to: cand ? cand.id : null }),
            decision: { action: 'swap_pain_exercise', exId: it.exId, dayKey: d.key, itemIndex: idx, toExId: cand ? cand.id : null },
            actions: [{ type: 'swap_exercise', from: it.exId, to: cand ? cand.id : null }],
            autoSafe: true
          });
        });
      });

      /* 2. Оборудование */
      if (equip) {
        var eqSeen = {};
        days.forEach(function (d) {
          (d.items || []).forEach(function (it, idx) {
            var ex = byId(it.exId);
            if (!ex || equip.indexOf(ex.eq) !== -1 || eqSeen[it.exId]) return;
            eqSeen[it.exId] = true;
            var cand = AdaptationEngine.swapCandidate(st, it.exId, { anchor: !!it.anchor, exclude: (d.items || []).map(function (x) { return x.exId; }) });
            emit({
              kind: 'equipment_adjust', scenario: 'event',
              exId: it.exId, dayKey: d.key,
              reason: 'Упражнение недоступно по текущему инвентарю (' + ex.eq + ') — замена на доступный снаряд той же целевой мышцы (не связано с усталостью).',
              expected: 'В плане остаются только упражнения на доступном оборудовании.',
              data: Object.assign({}, baseIn, { toExId: cand ? cand.id : null, fromEq: ex.eq }),
              decision: { action: 'equipment_adjust', exId: it.exId, dayKey: d.key, itemIndex: idx, toExId: cand ? cand.id : null },
              actions: [{ type: 'swap_exercise_equipment', from: it.exId, to: cand ? cand.id : null }],
              autoSafe: true
            });
          });
        });
      }

      /* 3. Перерыв ≥14 дней или пропуск <14 дней */
      if (ap.returnFromBreak) {
        emit({
          kind: 'return_from_break', scenario: 'event',
          reason: 'Перерыв ' + ap.returnFromBreak.daysSince + ' дн. (≥14 дней): возвращаемся с запасом RIR 4–5 и подходами в нижней части диапазона 1–3, без компенсационного объёма.',
          expected: 'Мягкое возвращение к нагрузке за 1 неделю без перегрузки.',
          data: Object.assign({}, baseIn, { daysSince: ap.returnFromBreak.daysSince, returnRirWeek1: [4, 5], rirMin: 4, returnSetsRange: [1, 3] }),
          decision: { action: 'return_from_break', rirMin: 4 },
          actions: [{ type: 'set_return_mode', rirMin: 4, days: 7 }],
          autoSafe: true
        });
      } else {
        var lastTs = 0;
        (st.history || []).forEach(function (h) { if (isNum(h.ts) && h.ts > lastTs && h.ts <= now + DAY_MS) lastTs = h.ts; });
        var expDays = 7 / Math.max(1, ap.resolved.daysPerWeek || 3);
        if (now > 0 && lastTs > 0) {
          var gapDays = (now - lastTs) / DAY_MS;
          if (gapDays > expDays * 1.4 && gapDays < 14) {
            emit({
              kind: 'no_change', scenario: 'event',
              reason: 'Пропуск ' + (Math.round(gapDays * 10) / 10) + ' дн. (<14 дней): Пропуск не отрабатываем двойным объёмом — продолжаем обычный план с ближайшего дня.',
              expected: 'Ритм восстанавливается без нагромождения подходов.',
              data: Object.assign({}, baseIn, { gapDays: Math.round(gapDays * 10) / 10, doubleVolume: false }),
              decision: { action: 'no_change' },
              actions: [{ type: 'resume_normal_plan' }],
              autoSafe: true
            });
          }
        }
      }

      /* 4. Сценарий Г: недовосстановление / усталость / системный спад */
      var fatigueScenario = rec.code === 'insufficient' || rec.code === 'declining' || fat.deloadRecommended || rec.fatigueDeloadRecommended;
      if (fatigueScenario) {
        var isDecl = rec.code === 'declining';
        emit({
          kind: 'hold_weight', scenario: 'G',
          reason: 'Сценарий Г (' + rec.label + ', балл усталости ' + fat.score + '): веса и объём не повышаем до нормализации восстановления; при отклонении предложений план не переписывается в случайный сплит.' +
            ' Варианты RP при усталости: A Grind it Out (осторожно дожать), B Half-Week Volume Deload, C Half-Week Volume/Intensity Deload, D Full Deload and Restart.',
          expected: 'Остановка наращивания нагрузки, предотвращение закопания усталости.',
          data: Object.assign({}, baseIn, { manualProtected: false, options: ['A Grind it Out', 'B Half-Week Volume Deload', 'C Half-Week Volume/Intensity Deload', 'D Full Deload and Restart'], singleBiomarker: false }),
          decision: { action: 'hold_weight' },
          actions: [{ type: 'hold_weights' }],
          autoSafe: true
        });
        emit({
          kind: 'reduce_volume', scenario: 'G', setsDelta: 1,
          reason: 'Сценарий Г: снизить число рабочих подходов примерно на 20–30% (в рамках плана минус 1 подход на упражнение, но не ниже 1) — объём снижаем, не повышаем.',
          expected: 'Уменьшение суммарного стресса мезоцикла на 20–30% подходов.',
          data: Object.assign({}, baseIn, { setsDelta: 1, cutRangePct: [20, 30] }),
          decision: { action: 'reduce_volume', setsDelta: 1 },
          actions: [{ type: 'reduce_sets', delta: -1 }],
          autoSafe: true
        });
        emit({
          kind: 'reduce_intensity', scenario: 'G', setsDelta: 0,
          reason: 'Сценарий Г: снизить интенсивность — вес на ~5–10% (или на шаг снаряда) либо добавить +1–2 повтора запаса RIR, не доводя подходы до отказа.',
          expected: 'Снижение силовой/нервной стоимости подходов при сохранении техники.',
          data: Object.assign({}, baseIn, { rirDelta: 1, weightCutPct: [5, 10] }),
          decision: { action: 'reduce_intensity', rirDelta: 1 },
          actions: [{ type: 'reduce_load_or_rir', weightPct: -7, rirPlus: 1 }],
          autoSafe: true
        });
        if (isDecl || fat.deloadRecommended || dlEv.needed || rec.score >= 4) {
          emit({
            kind: 'start_deload', scenario: 'G',
            reason: (isDecl ? 'Устойчивое ухудшение результатов (несколько упражнений и сессий подряд)' : 'Высокий совокупный балл усталости (' + Math.max(fat.score, rec.score) + ') на фоне ≥2 сессий с сигналами') +
              ' — рекомендуется разгрузка (срез подходов 30–50%, RIR ≥ 3, 7 дней, снятие по готовности, не по календарю). Решение принимается по восстановлению, а не по одному биомаркеру или дате.',
            expected: 'Снятие накопленной усталости и возврат к прогрессу.',
            data: Object.assign({}, baseIn, { deloadNeeded: true, cutPct: 40, rirMin: 3 }),
            decision: { action: 'start_deload', deload: true },
            actions: [{ type: 'deload', cutPct: 40 }],
            autoSafe: true
          });
        }
      }

      /* локальный MRV по мышцам (2+ сессии падения в сопоставимом весе) — сценарий Г по конкретной мышце */
      window.D.GORDER.forEach(function (m) {
        var mInfo = ProgressAnalyzer.analyzeMuscle(st, m, { now: now });
        if (mInfo.localMrv && mInfo.sessions >= 3) {
          emit({
            kind: 'reduce_volume', scenario: 'G',
            reason: 'Локальный MRV мышцы «' + mInfo.label + '»: ' + (mInfo.reasons[0] || 'серия падений повторов') + ' Протокол локального MRV: сначала ~½ подходов, затем повторы и вес, затем середина между стартовым и достигнутым весом при запасе ~2.',
            expected: 'Снижение локального объёма мышцы до восстановления работоспособности.',
            data: Object.assign({}, baseIn, { muscle: m, localMrv: true, setsDelta: 1 }),
            decision: { action: 'reduce_volume', setsDelta: 1 },
            actions: [{ type: 'reduce_muscle_sets', muscle: m, delta: -1 }],
            autoSafe: true
          });
        }
      });

      /* 5. Сценарии А / Б / В по упражнениям плана */
      var lms = Landmarks.all(st, { now: now });
      var seenEx = {};
      var completedMesos = (Array.isArray(st.mesocycles) ? st.mesocycles : []).filter(function (x) { return x && x.status === 'completed'; });

      days.forEach(function (d) {
        (d.items || []).forEach(function (it) {
          var cid = canonId(it.exId);
          if (seenEx[cid] || painIds.indexOf(cid) !== -1) return;
          var ex = byId(cid);
          if (!ex || (equip && equip.indexOf(ex.eq) === -1)) return;
          seenEx[cid] = true;

          var wRec = (st.weights && st.weights[it.exId]) || null;
          if (wRec && wRec.manual) {
            emit({
              kind: 'manual_weight_respect', scenario: 'none', exId: it.exId, dayKey: d.key, manualProtected: true,
              reason: 'Рабочий вес задан вами вручную (' + wRec.w + ' кг) — автоматика его не меняет ни вверх, ни вниз.',
              expected: 'Полный контроль веса остаётся у пользователя.',
              data: Object.assign({}, baseIn, { w: wRec.w, manualProtected: true }),
              decision: { action: 'manual_weight_respect', exId: it.exId, dayKey: d.key, toWeight: wRec.w, manualProtected: true },
              actions: [{ type: 'respect_manual_weight', exId: it.exId }],
              autoSafe: true
            });
            return;
          }

          if (prog && prog.deload) return; /* в разгрузке нагрузку не меняем по сигналам дня */
          if (!it.sets) return;

          var stEx = lastExStats(st, cid, it);
          var an = ProgressAnalyzer.analyzeEx(st, it.exId, { now: now });

          if (!stEx.n) return; /* нет истории — не выдумываем */

          var lastM = stEx.last;
          var allDoneTop = lastM.completedAll && stEx.hi !== null && lastM.minR >= stEx.hi;
          var pd = stEx.pd || { action: 'hold', nextReps: it.lo, w: 0, reason: '' };

          /* Сценарий Г перекрывает повышения */
          if (fatigueScenario) {
            if (pd.action === 'bump') {
              emit({
                kind: 'hold_weight', scenario: 'G', exId: it.exId, dayKey: d.key,
                reason: 'По упражнению есть повторы для повышения веса, но сигналы восстановления/усталости перевешивают — вес удерживаем (Сценарий Г).',
                expected: 'Консолидация текущего веса на фоне усталости.',
                data: Object.assign({}, baseIn, { nextReps: lastM.minR, pdAction: pd.action }),
                decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'hold_ex_weight', exId: it.exId }],
                autoSafe: true
              });
            }
            return;
          }

          /* А: прогресс / верх диапазона с запасом, план выполнен, good/normal */
          if ((rec.code === 'good' || rec.code === 'normal') && (pd.action === 'bump' || pd.action === 'reps' || (allDoneTop && lastM.rirBelowTarget === 0))) {
            if (pd.action === 'bump') {
              emit({
                kind: 'increase_weight', scenario: 'A', exId: it.exId, dayKey: d.key,
                reason: pd.reason + ' Сценарий А: нагрузка переносится (' + rec.label + '), план выполнен — подтверждённая ступень двойной прогрессии. В auto применяется только безопасно: +1 шаг, без ручного веса, без боли/разгрузки/плохого восстановления.',
                expected: 'Ступень двойной прогрессии: +шаг веса, повторы возвращаются к нижней границе ' + pd.nextReps + '.',
                data: Object.assign({}, baseIn, { toWeight: pd.w, fromWeight: (lastM && lastM.maxW) || 0, nextReps: pd.nextReps, confirmed: true }),
                decision: { action: 'increase_weight', exId: it.exId, dayKey: d.key, toWeight: pd.w },
                actions: [{ type: 'suggest_weight', to: pd.w }],
                autoSafe: true,
                confirmed: true
              });
            } else {
              var isReps = pd.action === 'reps';
              emit({
                kind: isReps ? 'increase_reps' : 'hold_weight', scenario: 'A', exId: it.exId, dayKey: d.key,
                reason: (pd.reason || 'Сценарий А: план выполнен, запас и самочувствие в норме — закрепляем прогресс в повторах/запасе.') + ' Сценарий А: движемся вверх по диапазону повторов, объём не добавляем.',
                expected: 'Увеличение качества/повторов без роста веса или числа подходов.',
                data: Object.assign({}, baseIn, { nextReps: pd.nextReps, toWeight: pd.w || 0, confirmed: isReps }),
                decision: { action: isReps ? 'increase_reps' : 'hold_weight', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'target_reps', reps: pd.nextReps }],
                autoSafe: isReps ? true : true,
                confirmed: isReps ? true : undefined
              });
            }
            return;
          }

          /* Б: недобор подходов ≥2 сессий или серия ниже lo */
          if (stEx.underSessions >= 2 || stEx.belowLoSessions >= 2 || an.state === 'decline') {
            if (stEx.belowLoSessions >= 2 || (an.state === 'decline' && stEx.underSessions >= 2)) {
              var step = stepOf(ex) || 0;
              var curW = lastM.maxW || (wRec && isNum(wRec.w) ? wRec.w : 0);
              var downW = Math.max(0, roundW(curW - step));
              emit({
                kind: 'backoff_weight', scenario: 'B', exId: it.exId, dayKey: d.key,
                reason: 'Сценарий Б: недобор/просадка повторов ниже нижней границы (' + stEx.belowLoSessions + ' из 3 сессий, минимум ' + lastM.minR + ' при цели от ' + it.lo + ') — временный откат веса на 1 шаг (' + step + ' кг) для возврата качества и техники, без волн «2 шага вперёд — шаг назад».',
                expected: 'Возврат повторений в рабочий диапазон ' + it.lo + '–' + it.hi + ' на шаг ниже.',
                data: Object.assign({}, baseIn, { toWeight: downW, fromWeight: curW, setsDelta: 0 }),
                decision: { action: 'backoff_weight', exId: it.exId, dayKey: d.key, toWeight: downW },
                actions: [{ type: 'backoff_ex_weight', exId: it.exId, to: downW }],
                autoSafe: true
              });
            } else {
              emit({
                kind: 'hold_weight', scenario: 'B', exId: it.exId, dayKey: d.key,
                reason: 'Сценарий Б: плановые подходы не добираются ≥2 сессий, но повторы держатся не ниже ' + it.lo + ' — вес удерживаем, проверяем регулярность посещений, сон и питание (объём не повышаем; при необходимости объём можно только снизить).',
                expected: 'Стабилизация выполнения плана без увеличения нагрузки.',
                data: Object.assign({}, baseIn, { nextReps: pd.nextReps || it.lo, underSessions: stEx.underSessions }),
                decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'review_regularity', exId: it.exId }],
                autoSafe: true
              });
              emit({
                kind: 'fix_recovery_habits', scenario: 'B', exId: it.exId, dayKey: d.key,
                reason: 'Сценарий Б (фактор восстановления): недобор повторяется — проверить сон, питание и регулярность тренировок; если пропуски вынужденные, не компенсировать их двойным объёмом.',
                expected: 'Устранение бытовой причины недобора подходов.',
                data: Object.assign({}, baseIn, { underSessions: stEx.underSessions }),
                decision: { action: 'fix_recovery_habits', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'review_sleep_nutrition' }],
                autoSafe: false
              });
            }
            return;
          }

          /* В: застой ≥4 сопоставимых (3 — наблюдение). Якоря никогда не заменяются автоматически на застое! */
          if (an.state === 'stall' || an.state === 'possible_stall') {
            var m = primaryMuscle(ex);
            var lm = lms[m];
            var mDirect = 0;
            days.forEach(function (d2) {
              (d2.items || []).forEach(function (x) {
                var xe = byId(x.exId);
                if (xe && primaryMuscle(xe) === m) mDirect += (Number(x.sets) || 0);
              });
            });

            if (an.state === 'possible_stall') {
              emit({
                kind: 'hold_weight', scenario: 'V', exId: it.exId, dayKey: d.key,
                reason: 'Сценарий В (наблюдение): плато на ' + an.comparable + ' сопоставимых тренировках (< ' + 4 + ' — ещё не застой) — вес держим, продолжаем двойную прогрессию, упражнение и подходы не меняем.',
                expected: 'Выход из плато естественной двойной прогрессией.',
                data: Object.assign({}, baseIn, { comparable: an.comparable, nextReps: pd.nextReps || it.lo }),
                decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'observe_plateau' }],
                autoSafe: true
              });
              return;
            }

            /* подтверждённый застой: максимум 1–2 фактора по порядку приоритета */
            if (lm && mDirect > lm.mav) {
              emit({
                kind: 'reduce_volume', scenario: 'V', exId: it.exId, dayKey: d.key, setsDelta: 1,
                reason: 'Сценарий В: застой ≥4 сопоставимых сессий при прямом объёме мышцы выше MAV (' + mDirect + ' > ' + lm.mav + ') — единственное изменение: снизить объём подходов (не повышать), якорь/pin и упражнение не трогаем.',
                expected: 'Снижение избыточного для этой мышцы объёма как единственного фактора.',
                data: Object.assign({}, baseIn, { muscle: m, directSets: mDirect, mav: lm.mav, setsDelta: 1, anchorProtected: true, factorsCount: 1 }),
                decision: { action: 'reduce_volume', exId: it.exId, dayKey: d.key, setsDelta: 1 },
                actions: [{ type: 'reduce_sets', delta: -1 }],
                autoSafe: true
              });
            } else {
              var extraHint = '';
              if (ap.level !== 'beginner' && completedMesos.length >= 2) {
                extraHint = ' Текстовая подсказка для уровня «средний/продвинутый» после ≥2 мезоциклов: можно вручную пересмотреть структуру объёма с тренером — автоматика подходы не добавляет и кнопок добавления не предлагает.';
              }
              /* Фактор 1: техника и точность запаса */
              emit({
                kind: 'technique_check', scenario: 'V', exId: it.exId, dayKey: d.key,
                reason: 'Сценарий В: застой ≥4 сопоставимых сессий (' + (an.reasons[0] || '') + '). Фактор 1 (порядок: техника/регулярность/точность запаса → рабочие веса → объём только вниз → восстановление/сон/питание): проверить технику движения и реальный RIR (часто «запас 2» на деле близок к отказу или наоборот). Якорь на застое автоматически НЕ заменяется (4 критерия RP: боль — сразу; длительная потеря силы; фазовая необходимость; потеря связи/stale — только вручную после разбора).' + extraHint,
                expected: 'Возврат честной техники и точного запаса RIR без смены упражнения и роста объёма.',
                data: Object.assign({}, baseIn, { factors: ['technique_rir_precision'], factorsCount: 1, anchorProtected: true, directSets: mDirect }),
                decision: { action: 'technique_check', exId: it.exId, dayKey: d.key },
                actions: [{ type: 'technique_audit', exId: it.exId }, { type: 'review_recovery_sleep' }],
                autoSafe: false
              });
              /* Фактор 2: рабочие веса (удержать или мягко скорректировать при перегрузе по RIR) */
              var wVeryLowRir = lastM.hasRir && lastM.meanRir !== null && lastM.meanRir <= 0.5;
              if (wVeryLowRir && stepOf(ex) > 0) {
                var curW2 = lastM.maxW;
                var downW2 = Math.max(0, roundW(curW2 - stepOf(ex)));
                emit({
                  kind: 'backoff_weight', scenario: 'V', exId: it.exId, dayKey: d.key,
                  reason: 'Сценарий В, фактор 2 (рабочие веса, 1–2 фактора максимум): при застое на нулевом запасе RIR рабочий вес слегка завышен — снизить на 1 шаг (' + downW2 + ' кг) и работать в запасе 1–3 RIR, подходы не добавлять, объём не повышать.',
                  expected: 'Снижение перегрузки рабочего веса для качественного накопления повторов.',
                  data: Object.assign({}, baseIn, { toWeight: downW2, setsDelta: 0, anchorProtected: true, factorsCount: 2 }),
                  decision: { action: 'backoff_weight', exId: it.exId, dayKey: d.key, toWeight: downW2 },
                  actions: [{ type: 'backoff_ex_weight', exId: it.exId, to: downW2 }],
                  autoSafe: true
                });
              } else {
                emit({
                  kind: 'hold_weight', scenario: 'V', exId: it.exId, dayKey: d.key,
                  reason: 'Сценарий В, фактор 2 (рабочие веса): держать текущий рабочий вес (' + lastM.maxW + ' кг) с ориентиром ' + (pd.nextReps || it.lo) + ' повт. и запасом 1–2 RIR; объём автоматически не повышается, якорь и закреплённые упражнения сохраняются.' + extraHint,
                  expected: 'Консолидация нагрузки и точность интенсивности вместо смены упражнения/добавления подходов.',
                  data: Object.assign({}, baseIn, { nextReps: pd.nextReps || it.lo, setsDelta: 0, anchorProtected: true, factorsCount: 2 }),
                  decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
                  actions: [{ type: 'hold_ex_weight', exId: it.exId }],
                  autoSafe: true
                });
              }
            }
            return;
          }

          /* Одна неудача — никаких выводов по одной тренировке */
          var oneBad = !allDoneTop && (lastM.missed > 0 || lastM.minR < it.lo || lastM.feel === 'hard' || (lastM.hasRir && lastM.minRir < targetRirVal(it, ex, st.goal)));
          if (oneBad && stEx.underSessions <= 1 && stEx.belowLoSessions <= 1) {
            emit({
              kind: 'hold_weight', scenario: 'none', exId: it.exId, dayKey: d.key,
              reason: 'Одна неудачная тренировка (недобор подходов/повторов или тяжёлые ощущения): одной тренировки мало для выводов — вес держим, повторы удерживаем, шаг назад и разгрузку не назначаем.',
              expected: 'Без эмоциональных скачков веса после единичного сбоя.',
              data: Object.assign({}, baseIn, { nextReps: pd.nextReps || it.lo, singleFailure: true }),
              decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
              actions: [{ type: 'hold_ex_weight', exId: it.exId }],
              autoSafe: true
            });
            return;
          }

          /* Обычный ход двойной прогрессии без сигналов: успех без лишних изменений / ориентир повторов */
          if (an.state === 'progress' || allDoneTop || stEx.n >= 1) {
            var isCleanSuccess = allDoneTop && lastM.rirBelowTarget === 0 && lastM.feel !== 'hard';
            emit({
              kind: 'hold_weight', scenario: isCleanSuccess ? 'success' : 'A', exId: it.exId, dayKey: d.key,
              reason: isCleanSuccess
                ? 'Успешная тренировка без сигналов усталости: вес удерживаем до стабильного достижения верхней границы с запасом, ориентир повторов — ' + (pd.nextReps || lastM.minR) + '. Сценарий без вмешательства (no_change по сути, объём не растёт).'
                : 'Продолжаем двойную прогрессию: вес не меняем, ориентир повторов — ' + (pd.nextReps || it.lo) + ' при целевом RIR ' + targetRirVal(it, ex, st.goal) + '.',
              expected: 'Плавный рост повторений внутри диапазона ' + it.lo + '–' + it.hi + ' без авто-повышения объёма.',
              data: Object.assign({}, baseIn, { nextReps: pd.nextReps || it.lo, successNoChange: isCleanSuccess }),
              decision: { action: 'hold_weight', exId: it.exId, dayKey: d.key },
              actions: [{ type: 'target_reps', reps: pd.nextReps || it.lo }],
              autoSafe: true
            });
          }
        });
      });

      delete st._assessNow;
      return dedupDecisions(out);
    },

    beforeWorkout: function (state, dayOrKey, now, opts) {
      state = state || {};
      opts = opts || {};
      now = isNum(now) ? now : (isNum(opts.now) ? opts.now : 0);
      var srcDay = null;
      if (dayOrKey && typeof dayOrKey === 'object' && Array.isArray(dayOrKey.items)) srcDay = dayOrKey;
      else if (state.program && Array.isArray(state.program.days)) {
        if (typeof dayOrKey === 'string') {
          srcDay = state.program.days.filter(function (d) { return d.key === dayOrKey; })[0] || null;
        }
        if (!srcDay) srcDay = state.program.days[0] || null;
      }
      var notes = [], changes = [], extraDec = [];
      if (!srcDay) {
        return { day: null, items: [], changes: [], decisions: [], notes: ['День программы не найден.'] };
      }
      var day = deepCopy(srcDay);
      var items = day.items || [];
      day.items = items;
      var painIds = (Array.isArray(state.pain) ? state.pain : []).map(canonId);
      var equip = Array.isArray(state.equipment) ? state.equipment : null;
      var goal = state.goal || 'mass';
      var rm = state.program && state.program.returnMode;
      var ap = UserProfile.assess(state, now);
      var inReturn = !!((rm && isNum(rm.until) && rm.until > now) || ap.returnFromBreak);

      var newItems = [];
      items.forEach(function (orig) {
        var it = deepCopy(orig);
        var ex = byId(it.exId);
        var cid = canonId(it.exId);
        var excludeIds = items.map(function (x) { return x.exId; });

        /* болезненные заменяем в копии */
        if (painIds.indexOf(cid) !== -1) {
          var candP = AdaptationEngine.swapCandidate(state, it.exId, { anchor: !!it.anchor, exclude: excludeIds });
          extraDec.push(normDecision({
            kind: 'swap_pain_exercise', scenario: 'pain', exId: it.exId, dayKey: day.key,
            reason: 'боль — не усталость: упражнение из списка боли заменено в копии тренировки перед стартом на доступную альтернативу.',
            expected: 'Тренировка проходит без болезненного движения.',
            data: { from: it.exId, toExId: candP ? candP.id : null },
            decision: { action: 'swap_pain_exercise', exId: it.exId, dayKey: day.key, toExId: candP ? candP.id : null },
            autoSafe: true
          }, now));
          if (candP) {
            var nitP = buildPlanItemForSwap(it, candP);
            newItems.push(nitP);
            changes.push('Замена по боли: ' + it.exId + ' → ' + candP.id);
          } else {
            changes.push('Удалено из-за боли без кандидата: ' + it.exId);
          }
          return;
        }

        /* недоступное по инвентарю заменяем в копии */
        if (equip && (!ex || equip.indexOf(ex.eq) === -1)) {
          var candE = AdaptationEngine.swapCandidate(state, it.exId, { anchor: !!it.anchor, exclude: excludeIds });
          extraDec.push(normDecision({
            kind: 'equipment_adjust', scenario: 'event', exId: it.exId, dayKey: day.key,
            reason: 'Замена по оборудованию перед тренировкой: снаряд (' + (ex ? ex.eq : '?') + ') недоступен в выбранном инвентаре.',
            expected: 'В тренировке только доступные упражнения.',
            data: { from: it.exId, toExId: candE ? candE.id : null },
            decision: { action: 'equipment_adjust', exId: it.exId, dayKey: day.key, toExId: candE ? candE.id : null },
            autoSafe: true
          }, now));
          if (candE) {
            var nitE = buildPlanItemForSwap(it, candE);
            newItems.push(nitE);
            changes.push('Замена по оборудованию: ' + it.exId + ' → ' + candE.id);
          } else {
            changes.push('Удалено из-за недоступности оборудования: ' + it.exId);
          }
          return;
        }

        it.trole = validTrole(it.trole) ? it.trole : troleFor(ex);
        it.targetRir = isNum(it.targetRir) ? it.targetRir : (isNum(it.rir) ? it.rir : defaultTargetRir(ex, goal));
        if (state.program && state.program.deload) {
          it.targetRir = Math.min(5, Math.max(isNum(it.rir) ? it.rir : 3, 3));
        }
        if (inReturn) {
          /* запас 4–5 в targetRir, а it.rir остаётся 0–3! */
          it.targetRir = 4;
          it.rir = clamp(Math.round(isNum(it.rir) ? it.rir : 2), 0, 3);
          it.sets = Math.max(1, Math.min(3, Math.round(it.sets)));
          it.returnWeek = true;
        }
        newItems.push(it);
      });

      /* уникальность exId в копии дня */
      var usedIds = {};
      items = [];
      newItems.forEach(function (it) {
        if (usedIds[it.exId]) return;
        usedIds[it.exId] = true;
        items.push(it);
      });
      day.items = items;

      if (inReturn) {
        notes.push('Возврат после перерыва/признак returnMode: запас RIR 4–5 (targetRir = 4), подходы в диапазоне 1–3; плановые it.rir (0–3) не перезаписаны.');
      }
      if (state.program && state.program.deload) {
        notes.push('Активна разгрузочная неделя: подходы срезаны планово, запас не ниже 3 повторов — веса не повышаем.');
      }
      var rec = RecoveryMonitor.evaluate(state, now);
      if (rec.code === 'insufficient' || rec.code === 'declining') {
        notes.push('Восстановление: ' + rec.label + ' — сегодня не повышать веса; при тяжёлых ощущениях снизить вес на 5–10% или увеличить запас на 1–2 повтора.');
      }

      var allDec = AdaptationEngine.assess(state, now, opts);
      var rel = allDec.filter(function (d) {
        if (d.kind === 'return_from_break' || d.kind === 'start_deload' || d.kind === 'no_change' && d.scenario === 'event') return true;
        if (d.exId) return !!usedIds[d.exId] || painIds.indexOf(canonId(d.exId)) !== -1;
        if (d.dayKey) return d.dayKey === day.key;
        return d.scenario === 'G' && (d.kind === 'reduce_volume' || d.kind === 'hold_weight');
      });
      extraDec.forEach(function (d) { rel.unshift(d); });

      return { day: day, items: day.items, changes: changes, decisions: dedupDecisions(rel), notes: notes };
    },

    afterWorkout: function (state, decisionsOrNow, nowOrOpts, opts) {
      state = state || {};
      var decs = null, now = 0, o = {};
      if (Array.isArray(decisionsOrNow)) {
        decs = decisionsOrNow;
        now = isNum(nowOrOpts) ? nowOrOpts : 0;
        o = (opts && typeof opts === 'object') ? opts : {};
      } else {
        now = isNum(decisionsOrNow) ? decisionsOrNow : 0;
        o = (nowOrOpts && typeof nowOrOpts === 'object') ? nowOrOpts : {};
      }
      if (Array.isArray(o.decisions)) decs = o.decisions;
      if (!decs) decs = AdaptationEngine.assess(state, now, o);

      var mode = autoModeOf(state);
      var allowed = allowedAutoKinds();
      var applied = [], pendingOut = [];

      if (!Array.isArray(state.adaptPending)) state.adaptPending = [];
      if (!Array.isArray(state.adaptLog)) state.adaptLog = [];

      decs.forEach(function (d0) {
        var d = normDecision(deepCopy(d0), now);
        d.mode = mode;
        if (d.kind === 'dismiss_recommendation') return;

        if (mode === 'recommend') {
          /* содержательные решения — в adaptPending (дедуп по kind:exId/dayKey), план не меняем */
          var nonEmpty = !(d.kind === 'no_change' && (!d.reason || d.reason.length < 20)) &&
            !(d.kind === 'no_change' && d.data && d.data.successNoChange) &&
            !(d.kind === 'hold_weight' && d.data && d.data.successNoChange && d.scenario === 'success');
          if (nonEmpty) {
            var key = d.kind + ':' + (d.exId || d.dayKey || '');
            state.adaptPending = state.adaptPending.filter(function (p) {
              var pk = (p.kind || (p.decision && p.decision.action)) + ':' + (p.exId || (p.data && p.data.exId) || p.dayKey || (p.data && p.data.dayKey) || '');
              return pk !== key;
            });
            state.adaptPending.push(deepCopy(d));
          }
          d.appliedAutomatically = false;
          var lg = deepCopy(d);
          lg.mode = 'recommend';
          lg.appliedAutomatically = false;
          recordAdaptLog(state, lg);
        } else if (mode === 'auto') {
          var canAuto = d.autoSafe === true && allowed.indexOf(d.kind) !== -1 && !raisesVolume(d) &&
            !(d.manualProtected && (d.kind === 'backoff_weight' || d.kind === 'reduce_intensity' || d.kind === 'reduce_load'));
          var did = false;
          if (canAuto) {
            try { did = AdaptationEngine.applyDecision(state, d, now) === true; } catch (e) { did = false; }
          }
          if (did) {
            d.appliedAutomatically = true;
            applied.push(deepCopy(d));
          } else {
            d.appliedAutomatically = false;
            d.loggedOnly = true;
          }
          var lg2 = deepCopy(d);
          lg2.mode = 'auto';
          lg2.appliedAutomatically = d.appliedAutomatically;
          if (!d.appliedAutomatically) lg2.loggedOnly = true;
          recordAdaptLog(state, lg2);
          /* adaptPending в auto НЕ пополняется — неприменённые безопасные решения не превращаем в скрытую очередь */
        } else {
          /* manual — только журнал */
          d.appliedAutomatically = false;
          d.loggedOnly = true;
          var lg3 = deepCopy(d);
          lg3.mode = 'manual';
          lg3.appliedAutomatically = false;
          lg3.loggedOnly = true;
          recordAdaptLog(state, lg3);
        }
      });

      pendingOut = state.adaptPending.slice();
      return { mode: mode, decisions: decs, pending: pendingOut, applied: applied };
    },

    applyDecision: function (state, decision, now) {
      if (!state || !decision) return false;
      now = isNum(now) ? now : (isNum(decision.at) ? decision.at : 0);
      var d = normDecision(decision, now);
      var kind = d.kind;
      var prog = state.program;
      var days = (prog && Array.isArray(prog.days)) ? prog.days : [];
      if (!state.progress || typeof state.progress !== 'object') state.progress = {};
      if (!state.weights || typeof state.weights !== 'object') state.weights = {};

      var painIds = (Array.isArray(state.pain) ? state.pain : []).map(canonId);

      if (kind === 'increase_volume' || kind === 'add_sets' || raisesVolume(d)) {
        /* любое повышение объёма автоматически не применяем */
        return false;
      }
      if (kind === 'increase_weight') {
        var exIdW = d.exId || d.data.exId || (d.decision && d.decision.exId) || null;
        if (!exIdW) return false;
        var confirmedW = d.confirmed === true || d.data.confirmed === true || (d.decision && d.decision.confirmed === true);
        if (!confirmedW || d.autoSafe !== true) return false;
        if (d.manualProtected) return false;
        if (painIds.indexOf(canonId(exIdW)) !== -1) return false;
        var exW = byId(exIdW);
        if (!exW) return false;
        var wRecW = state.weights[exIdW] || state.weights[canonId(exIdW)];
        if (wRecW && wRecW.manual) return false;
        if (prog && prog.deload) return false;
        var recW = (RecoveryMonitor && typeof RecoveryMonitor.evaluate === 'function') ? RecoveryMonitor.evaluate(state, now) : { code: 'normal' };
        if (!(recW.code === 'good' || recW.code === 'normal')) return false;
        var baseW = (wRecW && isNum(wRecW.w)) ? wRecW.w : (window.D.DEFAULT_W ? (window.D.DEFAULT_W[exW.eq] || 0) : 0);
        var stepW = stepOf(exW) || 0;
        if (!(stepW > 0)) return false;
        var toWReq = isNum(d.data.toWeight) ? d.data.toWeight : (isNum(d.toWeight) ? d.toWeight : (isNum(d.decision && d.decision.toWeight) ? d.decision.toWeight : NaN));
        if (!isNum(toWReq)) toWReq = roundW(baseW + stepW);
        if (toWReq <= baseW || toWReq > roundW(baseW + stepW) + 1e-6) return false;
        var newW = roundW(toWReq);
        var oldWRec = (state.weights[exIdW] && typeof state.weights[exIdW] === 'object') ? state.weights[exIdW] : {};
        var histW = Array.isArray(oldWRec.history) ? oldWRec.history.slice() : [];
        histW.push({ ts: now, from: baseW, to: newW, action: 'bump', reason: d.reason || 'Подтверждённая двойная прогрессия' });
        var capLogW = (window.D.METHOD && window.D.METHOD.progression && window.D.METHOD.progression.maxWeightLog) || 40;
        if (histW.length > capLogW) histW = histW.slice(histW.length - capLogW);
        state.weights[exIdW] = Object.assign({}, oldWRec, { w: newW, history: histW, manual: false, updatedAt: now });
        var nextR = isNum(d.data.nextReps) ? d.data.nextReps : (oldWRec && isNum(oldWRec.targetR) ? oldWRec.targetR : (d.data && isNum(d.data.lo) ? d.data.lo : 6));
        state.progress[exIdW] = Object.assign({}, state.progress[exIdW] || {}, { targetR: nextR, state: 'progress', updatedAt: now });
        return true;
      }

      var exId = d.exId || d.data.exId || (d.decision && d.decision.exId) || null;
      var dayKey = d.dayKey || d.data.dayKey || (d.decision && d.decision.dayKey) || null;
      var muscle = d.data.muscle || (d.decision && d.decision.muscle) || null;

      function targetItems(fn) {
        var found = [];
        days.forEach(function (day) {
          if (dayKey && day.key !== dayKey) return;
          (day.items || []).forEach(function (it, idx) {
            var ex = byId(it.exId);
            if (exId && canonId(it.exId) !== canonId(exId)) return;
            if (!exId && muscle && (!ex || primaryMuscle(ex) !== muscle)) return;
            found.push({ day: day, it: it, idx: idx, ex: ex });
          });
        });
        if (!found.length) return fn(found);
        return fn(found);
      }

      switch (kind) {
        case 'hold_weight':
        case 'no_change':
        case 'manual_weight_respect':
        case 'skip_recovery':
        case 'fix_recovery_habits':
        case 'technique_check': {
          if (kind === 'hold_weight' && exId && d.data.nextReps != null && !(state.weights[exId] && state.weights[exId].manual)) {
            state.progress[exId] = Object.assign({}, state.progress[exId] || {}, { targetR: d.data.nextReps, updatedAt: now });
          }
          return true;
        }

        case 'increase_reps': {
          if (!exId) return false;
          var wR = state.weights[exId] || state.weights[canonId(exId)];
          if (wR && wR.manual) return false;
          if (d.manualProtected) return false;
          if (painIds.indexOf(canonId(exId)) !== -1) return false;
          if (state.program && state.program.deload) return false;
          var recR = (RecoveryMonitor && typeof RecoveryMonitor.evaluate === 'function') ? RecoveryMonitor.evaluate(state, now) : { code: 'normal' };
          if (!(recR.code === 'good' || recR.code === 'normal')) return false;
          var nx = isNum(d.data.nextReps) ? d.data.nextReps : null;
          if (nx == null) return false;
          var itR = null;
          if (state.program && Array.isArray(state.program.days)) {
            state.program.days.forEach(function (day) {
              if (itR) return;
              if (dayKey && day.key !== dayKey) return;
              (day.items || []).forEach(function (it) { if (!itR && canonId(it.exId) === canonId(exId)) itR = it; });
            });
          }
          if (itR) {
            var loR = isNum(itR.lo) ? itR.lo : 1;
            var hiR = isNum(itR.hi) ? itR.hi : Math.max(loR, nx);
            nx = Math.max(loR, Math.min(hiR, Math.round(nx)));
          } else {
            nx = Math.max(1, Math.round(nx));
          }
          /* S.weights не трогаем (там вес) — ориентир повторов пишем только в progress */
          state.progress[exId] = Object.assign({}, state.progress[exId] || {}, { targetR: nx, updatedAt: now });
          return true;
        }

        case 'reduce_intensity':
        case 'reduce_load':
        case 'backoff_weight': {
          var changed = false, matched = false;
          targetItems(function (list) {
            matched = list.length > 0;
            list.forEach(function (x) {
              var wRec = state.weights[x.it.exId];
              if (wRec && wRec.manual) return; /* ручной вес защищён */
              var ex = x.ex;
              var step = ex ? (stepOf(ex) || 2.5) : 2.5;
              var bodyweight = ex && (ex.eq === 'bodyweight' || (window.D.STEP[ex.eq] || 0) === 0);
              var curW = wRec && isNum(wRec.w) ? wRec.w : (ex && window.D.DEFAULT_W ? (window.D.DEFAULT_W[ex.eq] || 0) : 0);
              if (bodyweight || curW <= 0) {
                if (bodyweight && wRec && isNum(wRec.w) && wRec.w !== 0) { wRec.w = 0; changed = true; }
                return;
              }
              var toW = isNum(d.data.toWeight) ? d.data.toWeight : (isNum(d.toWeight) ? d.toWeight : (isNum(d.decision && d.decision.toWeight) ? d.decision.toWeight : NaN));
              if (!isNum(toW)) {
                /* снижение по умолчанию: для Г — 5–10%, иначе 1 шаг */
                toW = (kind === 'reduce_intensity' || kind === 'reduce_load') ? curW * 0.92 : (curW - step);
              }
              var newW = roundW(Math.max(0, Math.min(curW - Math.min(step, curW * 0.03), toW)));
              newW = Math.max(0, newW);
              if (newW < curW) {
                if (wRec) {
                  wRec.w = newW;
                } else {
                  state.weights[x.it.exId] = { w: newW, r: isNum(x.it.lo) ? x.it.lo : 10 };
                }
                state.progress[x.it.exId] = { targetR: x.it.lo, state: 'backoff', updatedAt: now };
                changed = true;
              }
            });
          });
          return matched && (changed || kind !== 'backoff_weight') && changed ? true : (matched && changed);
        }

        case 'reduce_volume': {
          var sdRaw = isNum(d.setsDelta) ? d.setsDelta : (isNum(d.data.setsDelta) ? d.data.setsDelta : (isNum(d.decision && d.decision.setsDelta) ? d.decision.setsDelta : 1));
          var sd = Math.max(1, Math.round(Math.abs(sdRaw)));
          var any = false;
          pushPlanSnapshot(state, 'До решения reduce_volume', now);
          days.forEach(function (day) {
            if (dayKey && day.key !== dayKey) return;
            (day.items || []).forEach(function (it) {
              var ex = byId(it.exId);
              if (exId && canonId(it.exId) !== canonId(exId)) return;
              if (!exId && muscle && (!ex || primaryMuscle(ex) !== muscle)) return;
              var before = isNum(it.sets) ? it.sets : 1;
              it.sets = Math.max(1, before - sd);
              if (it.sets !== before) any = true;
              if (prog && prog.deload && Array.isArray(prog.deloadBackup)) {
                var bd = prog.deloadBackup.filter(function (b) { return b && b.key === day.key; })[0];
                if (bd && Array.isArray(bd.sets)) {
                  var rec = bd.sets.filter(function (s) { return s && s.exId === it.exId; })[0];
                  if (rec) {
                    rec.sets = Math.max(1, (isNum(rec.sets) ? rec.sets : before) - sd);
                    if (isNum(it.rir) && !isNum(rec.rir)) rec.rir = it.rir;
                  }
                }
              }
            });
          });
          if (any) {
            syncAnchors(prog);
            ensureItemTroles(prog);
          }
          pushPlanSnapshot(state, 'После reduce_volume', now);
          return any;
        }

        case 'swap_pain_exercise':
        case 'equipment_adjust': {
          if (!prog || !days.length) return false;
          pushPlanSnapshot(state, 'До замены (' + kind + ')', now);
          var didSwap = false;
          var isPain = kind === 'swap_pain_exercise';
          var reasonText = d.reason || (isPain ? 'боль — не усталость: замена упражнения' : 'Замена по оборудованию');
          if (isPain && reasonText.toLowerCase().indexOf('боль — не усталость') === -1) {
            reasonText = 'боль — не усталость: ' + reasonText;
          }
          var itemIdxFilter = isNum(d.decision && d.decision.itemIndex) ? d.decision.itemIndex : (isNum(d.itemIndex) ? d.itemIndex : null);

          days.slice().forEach(function (day) {
            if (dayKey && day.key !== dayKey) return;
            var removeIdxs = [];
            (day.items || []).slice().forEach(function (oldIt, idx) {
              if (itemIdxFilter !== null && dayKey && idx !== itemIdxFilter && exId && canonId(oldIt.exId) !== canonId(exId)) return;
              var oldEx = byId(oldIt.exId);
              if (exId && canonId(oldIt.exId) !== canonId(exId)) {
                /* если день/индекс указаны явно без exId — заменяем по позиции */
                if (!(itemIdxFilter !== null && idx === itemIdxFilter)) return;
              }
              if (isPain) {
                var pIds = (Array.isArray(state.pain) ? state.pain : []).map(canonId);
                if (pIds.length && pIds.indexOf(canonId(oldIt.exId)) === -1 && exId) return;
              }
              var toExId = d.data.toExId || (d.decision && d.decision.toExId) || (d.data && d.data.to) || null;
              var newEx = toExId ? byId(toExId) : null;
              if (newEx) {
                /* проверяем кандидата через swapCandidate, если он не подходит (боль/инвентарь) — ищем другого */
                var valid = true;
                if (Array.isArray(state.equipment) && state.equipment.indexOf(newEx.eq) === -1) valid = false;
                var pNow = (Array.isArray(state.pain) ? state.pain : []).map(canonId);
                if (pNow.indexOf(canonId(newEx.id)) !== -1) valid = false;
                if (newEx.pat === 'hinge' && oldEx && oldEx.pat !== 'hinge') valid = false;
                if ((oldIt.anchor || itemIdxFilter !== null && d.data.anchor) && newEx.pat === 'hinge') valid = false;
                if (!valid) newEx = null;
              }
              if (!newEx || canonId(newEx.id) === canonId(oldIt.exId)) {
                newEx = AdaptationEngine.swapCandidate(state, oldIt.exId, {
                  anchor: !!oldIt.anchor,
                  exclude: (day.items || []).map(function (x) { return x.exId; })
                });
              }

              if (!newEx) {
                /* кандидата нет: удаляем элемент из плана */
                removeIdxs.unshift(idx);
                didSwap = true;
                return;
              }
              if (canonId(newEx.id) === canonId(oldIt.exId)) return;

              var newIt = buildPlanItemForSwap(oldIt, newEx);
              if (prog.deload) {
                /* при активной разгрузке сохраняем срезанные подходы и rir >= 3 */
                newIt.sets = oldIt.sets;
                newIt.rir = Math.min(5, Math.max(isNum(oldIt.rir) ? oldIt.rir : 3, 3));
              }
              day.items[idx] = newIt;
              /* НЕ создаём S.weights[newEx.id]! */

              if (prog.block) {
                if (!Array.isArray(prog.block.anchorChanges)) prog.block.anchorChanges = [];
                if (oldIt.anchor && newIt.anchor) {
                  prog.block.anchorChanges.push({ at: now, dayKey: day.key, from: oldIt.exId, to: newIt.exId, anchor: true, reason: reasonText });
                } else if (isPain && oldIt.anchor) {
                  prog.block.anchorChanges.push({ at: now, dayKey: day.key, from: oldIt.exId, to: newIt.exId, anchor: false, reason: reasonText });
                }
                if (prog.block.anchorChanges.length > 50) prog.block.anchorChanges.splice(0, prog.block.anchorChanges.length - 50);
              }
              didSwap = true;
            });
            removeIdxs.forEach(function (ri) { day.items.splice(ri, 1); });
          });

          /* синхронизация deloadBackup при замене в разгрузке */
          if (prog.deload && Array.isArray(prog.deloadBackup)) {
            prog.deloadBackup.forEach(function (bd) {
              if (!bd || !Array.isArray(bd.sets)) return;
              var dObj = days.filter(function (dd) { return dd.key === bd.key; })[0];
              if (!dObj) return;
              bd.sets = bd.sets.filter(function (s) {
                return dObj.items.some(function (it) { return it.exId === s.exId; });
              });
            });
          }

          syncAnchors(prog);
          ensureItemTroles(prog);
          pushPlanSnapshot(state, 'После замены (' + kind + ')', now);
          return didSwap;
        }

        case 'start_deload': {
          if (!prog) return false;
          if (prog.deload) return true; /* идемпотентно */
          pushPlanSnapshot(state, 'До разгрузки (start_deload)', now);
          var r = DeloadEngine.start(state, { cutPct: 40, reason: 'fatigue', decisionStatus: 'accepted', reasonText: d.reason || 'Решение адаптации' }, now);
          ensureItemTroles(prog);
          pushPlanSnapshot(state, 'После разгрузки (start_deload)', now);
          return !!r;
        }

        case 'return_from_break': {
          if (!prog) return false;
          pushPlanSnapshot(state, 'До режима возврата', now);
          prog.returnMode = { until: now + 7 * DAY_MS, rirMin: 4, setsRange: [1, 3] };
          ensureItemTroles(prog);
          return true;
        }

        case 'dismiss_recommendation':
          return true;

        default:
          return false;
      }
    }
  };

  return {
    DAY_MS: DAY_MS,
    TrainingMethod: TrainingMethod,
    TrainingHistory: TrainingHistory,
    VolumeCalculator: VolumeCalculator,
    ProgressionEngine: ProgressionEngine,
    ProgressAnalyzer: ProgressAnalyzer,
    FatigueAnalyzer: FatigueAnalyzer,
    DeloadEngine: DeloadEngine,
    ProgramGenerator: ProgramGenerator,
    WorkoutLogger: WorkoutLogger,
    UserProfile: UserProfile,
    Landmarks: Landmarks,
    RecoveryMonitor: RecoveryMonitor,
    MesocycleTracker: MesocycleTracker,
    ProgramQuality: ProgramQuality,
    ExplanationEngine: ExplanationEngine,
    AdaptationEngine: AdaptationEngine,
    analyzeMuscle: function (s, m, o) { return ProgressAnalyzer.analyzeMuscle(s, m, o); },
    primaryMuscle: primaryMuscle,
    affinity: affinity,
    raisesVolume: raisesVolume,
    syncAnchors: syncAnchors,
    assignAnchors: assignAnchors,
    troleFor: troleFor,
    validTrole: validTrole,
    TROLE_LABELS: TROLE_LABELS,
    troleLabels: TROLE_LABELS,
    troleOrder: (RP().troleOrder && RP().troleOrder.length ? RP().troleOrder : TROLE_ORDER),
    rpeToRir: rpeToRir,
    rirToRpe: rirToRpe,
    effRir: effRir,
    pushPlanSnapshot: pushPlanSnapshot,
    scenarioLabels: {
      A: 'Сценарий А — прогресс и перенос нагрузки',
      B: 'Сценарий Б — недобор выполнения плана',
      V: 'Сценарий В — застой (стагнация)',
      G: 'Сценарий Г — недовосстановление и усталость',
      pain: 'Боль — отдельный контур (не усталость)',
      event: 'Событие (пропуск, перерыв, инвентарь, возврат)',
      success: 'Успех без необходимости вмешательства',
      none: 'Наблюдение без изменений'
    },
    scenarioShortLabels: { A: 'Сценарий А', B: 'Сценарий Б', V: 'Сценарий В', G: 'Сценарий Г', pain: 'Боль', event: 'Событие', success: 'Успех', none: 'Наблюдение' },
    migrateState: migrateState,
    feelLabel: feelLabel,
    cutSetsFor: cutSetsFor,
    validFeel: validFeel,
    canonId: canonId
  };
})();
