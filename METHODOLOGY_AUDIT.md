# Методологический аудит Disciplina — `v.1.05` (базовый срез) и актуальное дополнение `v1.06`

Срез основного текста ниже зафиксирован для **исторической** версии `v.1.05` (`D.VERSION = 'v.1.05'`, `rulesVersion = 'rp-1.05'`, `CACHE = 'disciplina-v25'`).

> **АКТУАЛЬНАЯ ВЕРСИЯ КОДА — `v1.06` (зафиксировано 29.12.2026):** `D.VERSION = 'v.1.06'`, `D.METHOD.rp.rulesVersion = 'rp-1.06'`, `sw.js` → `CACHE = 'disciplina-v26'`.
> Разделы и таблицы ниже описывают аудит состояния **v1.05** и местами перечисляют дефекты, которые **уже исправлены в v1.06** — не читайте их как описание текущей сборки без сверки с таблицей ниже и с **`V1_06_AUDIT.md`** (полный аудит v1.06: RP-таблица с атрибуцией Майк / не-Майк / инженерия, LP-потолки длительности, 20-профильный тест, изменения тестов).

### Актуальная дельта v1.06 к выводам аудита v1.05 (что ниже в тексте устарело)

| Тема в срезе v1.05 ниже | Что говорил срез v1.05 | Реальное состояние в v1.06 |
|---|---|---|
| Прямой объём и QC | `ProgramQuality.direct` давал `0` / ложные «0 подх. ниже MEV» в `qc.warnings`; `refreshQcFor` падал на `uniqList(warnings)` (`ReferenceError`), скрывавшемся в `safeRefreshQc` | Исправлено: `refreshQcFor` использует `qc.warnings`; `perMuscle[m].direct` считает полные подходы `primaryMuscle`, `directVsWeighted[m]` (`direct`, `indirect`, `weighted`, `weightedFrequency`, `directFrequency`) есть на всех 20/20 профилях. `qc.warnings` содержит только реальные предупреждения RP/QC; legacy-расхождения с `volTarget` — в `qc.notes` (поэтому `notes` непустые при `warnings = []` — штатно). 19/20 профилей с `qc.warnings.length === 0` (только P20 «только гантели» имеет 2 честных предупреждения: ягодицы 0<6, икры 0<4) |
| `pool()` и инвентарь | `pool()` не фильтровал напрямую по `S.equipment` | Исправлено: `pool()` фильтрует `S.selected` по `isPainFree(ex)` и `isAvailable(ex)` (`ex.eq ∈ S.equipment`). `eqViol = selViol = painViol = 0` на всех 20 профилях. Также исправлен `sanitizeEquipmentState`: чистит `deloadBackup[].sets` (раньше читал несуществующий `b.items` и стирал бэкап разгрузки) |
| Объём 4–5 дней и «50 минут» | Взвешенный `wv` превышал `volTarget` (`biceps 23>16`, `triceps 27>16`), `topUpForDuration` добирал объём до 50 мин | Исправлено в `auto` на полном пуле: `direct` держится в `[lm.mev, lm.mav]` (`aboveMav = 0`, `geMrv = 0`, `mav <= mrv - 1` везде), подходов на упражнение `1..4`. Пол длительности новичка — `DS.minDurationFloorSec` (33–50 мин по таблице LP-совместимости, для не-новичков 50 мин); все длительности в 20 профилях в пределах порога пола и потолка 75/90 мин. Все 7 пятидневных профилей без перегрузов и с 0 `qc.warnings` |
| Уровень и RIR плана | Рассинхрон `currentLevelFast` (`advanced`) и `UserProfile.assess` (`intermediate`) давал `it.rir` 0–1 у «средних» | Исправлено: `currentLevelFast` делегирует в `assess(st).level`. `it.rir`: новичок `2–2` (ср. 2.00), средний `1–2` (ср. 1.32–1.50), продвинутый `0–1` на `mass/strength/cut` (`1–2` на `maintain` из схемы цели); `itemRirFloor` не нарушается |
| Частота и мелкие группы | `traps` 0 на 3 днях, прямая частота `qcf = 1` или `0` | На `auto` полного пула P01–P19 `minMainWf >= 1` и прямая частота `minMainDirectF >= 1` на всех 10 основных мышцах (но минимум — **1** прямой день, не 2–4 из RP). Исключение P20 (`minWf = 0`, 3 повтора `exId` за неделю). В `custom` 2 дня — 9 из 12 проверенных раскладок имеют честные `qc.warnings` |
| Адаптация, восстановление, перерыв | Требовались защиты роста веса | В `afterWorkout` рост только при подтверждённом bump и `!manualProtected && !deloadNow && !entryPain && !recBad && step > 0 && !isBw`; при плохом восстановлении (`RecoveryMonitor.code` не `good`/`normal`, например `'insufficient'`) — `hold` (`fatigued`). `auto` применяет безопасные вес/повторы через `afterWorkout`; `applyDecision('increase_weight')` = `false`. **Осталось:** новый план при плохом восстановлении/перерыве всё ещё генерируется без срезания объёма (`volScale = 1`, лишь `qc.recoveryFit.ok = false` и запрет роста веса) |
| Разгрузка | Протокол 40 % (30–50 %) и `RIR>=3` | Сам протокол разгрузки **не менялся** (`cutSetsFor`, `startDeload`/`endDeload`, делoad-ветка `regenerateDay`); убраны только внешние стражи `S.program.deload` в функциях пост-финализации объёма. Учтите округление `Math.round`: 2 подхода → 1 подход при любом `pct` 30–50 |
| Тесты | Финальная сборка `v.1.05`: 15/15 PASS | Повторно подтверждено на `v1.06` в реальном Chrome: **15/15 PASS** (0 `FAIL`). Изменены проверки в 6 файлах (`coach`, `method`, `duration`, `generator`, `site`, `onb`) — полный список «до → после» и обоснования в `V1_06_AUDIT.md` §7 |

Строка таблицы трассировки ниже **обновлена до текущей релизной версии v1.06**, остальные строки таблицы — исходный срез v1.05.

Состояние базового среза зафиксировано для версии `D.VERSION = 'v.1.05'`, `D.METHOD.rp.rulesVersion = 'rp-1.05'`, service worker `sw.js` → `CACHE = 'disciplina-v25'`.

Документ описывает:
- иерархию методик и приоритет правил;
- ядро `window.DSE` (`engine.js`) и слой приложения `DS` (`app.js`) + UI (`ui.js`);
- трассировку «правило → константа → функция → тест»;
- точную атрибуцию всех 51 источника `D.METHOD.rp.sources` (кто автор на самом деле, где книга, где пример, что не удалось прочитать);
- все осознанные компромиссы, инженерные допущения, известные дефекты и ограничения — с реальными измеренными цифрами;
- фактические результаты 15 тестовых страниц.

Эталонный методический текст — `TRAINING_METHODOLOGY.md` (находится в корне проекта и в этой итерации не изменялся). При расхождениях ранних черновиков прозы с фактическим кодом в этом аудите приведены **проверенные по коду и прогонам значения** (например, `D.METHOD.rp.splits5` в `data.js`).

---

## 1. Приоритеты методик и типы утверждений

### 1.1. Приоритеты

`D.METHOD.rp.priorities = { rp: 70, helms: 20, other: 10 }`.

Это **приоритет при конфликте правил, слотов, объёма и способов регуляции**, а не «доля эффективности методики» и не коэффициент взвешенного среднего арифметического:

1. **RP / Dr. Mike Israetel (70 %)** — основное ядро: лендмарки объёма MV/MEV/MAV/MRV и сессионный MAV, прямые подходы как основа дозировки, RIR и RIR-волны, двойная прогрессия, частота по мышцам, разгрузка от сигналов восстановления, работа мезоциклами и блоками якорей, отказ от решений по одному симптому, «боль ≠ усталость».
2. **Eric Helms (20 %)** — уточнение там, где оно совместимо с RP: авторегуляция усилия по RPE/RIR (Helms et al., 2020, DOI `10.2478/hukin-2020-0011`), индивидуализация и учёт контекста, требование совокупности факторов (а не одного биомаркера или одной неудачной тренировки) перед вмешательством, консервативность при неопределённости. *The Muscle and Strength Pyramid: Training* (Helms, Morgan, Greystar) — структура пирамид (приверженность/режим → объём/интенсивность/частота → прогрессия → выбор/порядок упражнений → отдых → техника/темп), без выдуманных номеров страниц.
3. **Тимко (tvoytrener.com) и прочие (10 %)** — совместимые элементы, прежде всего legacy-слой: 13 статей Тимко (`timko-1`…`timko-13`), таблицы отдыха и схем целей `D.RULES.schemes`/`D.RULES.rest`, сплиты 2/3/4 дня `D.SPLITS` и правила сочетания групп (`validateGroups`: ≤3 основных групп в дне, пресс не считается, плечи + грудь не сочетаются, порядок групп подряд и база → изоляция), волновой мотив «два шага вперёд — шаг назад» (адаптирован: откат только при повторном падении ниже `lo`, а не механический шаг назад после двух побед подряд вне `ProgressionEngine` — см. §3 и §6).
   - Другие авторы RP Strength (`rp_other`, 9 статей — Trevor Fullbright, Hotan Mazrouee, Nick Harden, Tiago Vasconcelos) учитываются как источники идей/уточнений (авторегуляция, возврат в зал, замена упражнений, интенсивность), **но никогда не приписываются Майку Исраэтелу**.

### 1.2. Три типа утверждений — не смешиваются

- **(A) Подтверждённые рекомендации Майка Исраэтела.** Авторство проверено по JSON-LD `"author"` страницы: `"Dr. Mike Israetel"` (16 статей/гайдов в `sources`) или `"Dr. Mike Israetel and RP Strength"` (2 гайда — грудь и бицепс), плюс отдельно помеченная компиляция постов Майка, оформленная Nick Shaw (`dr-mike-israetel-compilation`). Сюда же книга *Scientific Principles of Hypertrophy Training* (Israetel и соавт.) — только как общая структура 6 принципов (Specificity, Overload, Fatigue management, Stimulus-to-Fatigue Ratio / SFR, Stimulus recovery / individual variation, Phase potentiation), **без выдуманных номеров страниц и дословных цитат**. Материалы с автором из `rp_other` (`Trevor Fullbright` и др.), примеры программ (`rp_example`) и гайды без видимого byline к группе (A) не относятся.
- **(B) Примеры программ RP (`rp_example`, 3 источника).** Иллюстрации того, как может выглядеть программа, а не универсальное предписание. Продвинутые объёмы/сплиты из примеров RP не копируются новичку автоматически.
- **(C) Инженерный синтез и адаптация под продукт.** Всё, что мы спроектировали сами для совместимости с legacy UI/данными и ограничениями приложения: 5-дневный сплит `D.METHOD.rp.splits5` (синтез RP-рамок + правил Тимко + порядка `groupRank`/`PAT_RANK` + уникальности `exId` в неделе), пороги баллов `FatigueAnalyzer`/`RecoveryMonitor` и `signals`/`adaptation`, срез подходов `DeloadEngine` 30–50 % (дефолт 40 %), `sessionMav` мышц кроме спины (производная оценка), `Landmarks` стартовая формула от `levels.startFraction` и клампы `weightLoPct/weightHiPct`, расширение шкалы RPE `clamp(round(10−RPE),0,10)` до 0–10 вместо Zourdos 6–10, `daySeconds = Σ sets*(rest+35)` (35 с на подход), защитный отказ от авто-подходов/авто-веса (`neverAuto`).

### 1.3. Граница «движок ↔ приложение»

- `engine.js` экспортирует только чистый `window.DSE`: **0 `Math.random`**, **0 `Date.now`**, **0 `localStorage`**, **0 `window.DS`**, **0 `document`**. Время `now` передаётся явным параметром (если не передано — `0` в большинстве чистых функций).
- `app.js` (`window.DS`, `DS.S === S`) — хранение состояния в `localStorage` под ключом `'disciplina.v1'`, генератор программ `DS.generateProgram`, слой обратной совместимости (`D.SPLITS`, `volTarget`, `D.RULES`), миграции (`canonId`/`D.ALIAS`, `migrateEngineState`), сеттеры, тренировка (`startSession`/`finishSession`), журналы и снимки.
- `ui.js` — экраны, роутер и делегированные обработчики (`data-act`). Детерминизм: **во всём приложении (`data.js`, `engine.js`, `app.js`, `ui.js`, `index.html`, `sw.js`, `app.css`) подстрока `Math.random` встречается 0 раз (включая комментарии)**.

---

## 2. Ядро `window.DSE`: 16 модулей и 7 компонентов адаптивного тренера

### 2.1. Семь компонентов тренера

Все семь компонентов существуют и работают. Пять из них полностью живут в `engine.js`, а **Workout Generator** и **Program Adaptation Engine** (применение к плану) объединяют чистое ядро `DSE` в `engine.js` и обвязку `DS` в `app.js`.

| № | Компонент | Реализация | Что делает |
|---:|---|---|---|
| 1 | **Workout Generator** (генератор программ) | `DSE.ProgramGenerator` (`engine.js`) + `DS.generateProgram`, `DS.regenerateDay`, `DS.manualSwapItem` (`app.js`) | Сборка дней 2–5 в неделю по цели, уровню (`UserProfile`), инвентарю/`S.selected`, `S.pain`, лендмаркам, слотам (`splits5` на 5 днях или legacy `D.SPLITS` на 2/3/4), `trole`, ролям/якорям (`it.role = 'anchor' \| 'base' \| 'iso'` через `syncAnchors`, `it.trole` отдельно), пинам (`it.pinned`), ограничениям `itemCap`/`volTarget`/`MIN_SESSION`; заполняет `program.qc`, `warnings`, `uncertainty`, `mesocyclePlan`, `debug`. |
| 2 | **Workout Logger** (дневник тренировки) | `DSE.WorkoutLogger` + `DSE.rpeToRir`/`rirToRpe`/`effRir` (`engine.js`) + `DS.startSession`/`DS.finishSession` (`app.js`) | Сбор веса, повторов, `doneSets`/`plannedSets`/`completedAll`, введённых RIR и/или RPE (не выдумывает незаполненное), ощущений (`easy`/`normal`/`hard` — `feelEnabled`), `recovery` (1–5) и `soreness` (0–3), `comment` тренировки и упражнения, `pain` упражнения (→ идемпотентный `addPain`). Пишет `S.history` (не более 500 записей, новые сверху). |
| 3 | **Progress Analyzer** (анализ прогресса) | `DSE.ProgressAnalyzer` (`analyzeEx`, `analyze`, `analyzeMuscle`, `programSummary`) + верхнеуровневый `DSE.analyzeMuscle` | Анализ по отдельному каноническому `exId` (разные упражнения не склеиваются) и по мышце (`primaryMuscle(ex) === muscle`). Состояния: `insufficient` (мало данных), `progress`, `stable`, `possible_stall`, `stall`, `decline` (например, серия из 5 одинаковых `[8,8,8]` даёт `stall`; константы `D.METHOD.analysis`: `possibleStallSessions:3`, `minSessionsForStall:4`, `declineWindow:3`, `loadTolerancePct:3`, `e1rmDiv:30`). |
| 4 | **Fatigue Monitor** (монитор усталости и восстановления) | `DSE.FatigueAnalyzer` + `DSE.RecoveryMonitor` | `FatigueAnalyzer` — баллы накопленной усталости за окно `windowSessions:6` (`hardFeelPoints:2`, `missedSetPoints:1`, `repDropPoints:2`, `lowRirPoints:1`; `deloadRecommended` только при `score >= recommendScore(4)` и достаточном числе сессий с сигналами — на проверенных парах сессий/баллов срабатывает при `(3,3)` и `(4,2)` в тесте, одна тяжёлая тренировка разгрузку не рекомендует). `RecoveryMonitor` — 4 состояния `recovery.states` (`good`, `normal`, `insufficient`, `declining`) по совокупности сигналов (`recovery` до тренировки, ощущения, недобор подходов, просадка результатов, сон/отзывы в истории), с `painSeparate:true`, `krepaturaRequired:false`, `singleMetricDecision:false`. |
| 5 | **Load Progression Engine** (прогрессия нагрузки) | `DSE.ProgressionEngine` (`decide`, `entryMetrics`, `nextReps`, `priorBelowLo`) + `DS.stepFor`/`DS.weightFor` (`app.js`) | Двойная прогрессия: сначала повторы внутри `[lo, hi]` до верхней границы `hi` при выполнении плана и целевом RIR (по `s.rir` или по `s.rpe` через `effRir`), затем шаг веса инвентаря `D.STEP` (штанга/смит/блок +2,5 кг, гантели +2 кг, тренажёр +5 кг, гиря +4 кг) с возвратом повторов. `backoff` (мягкий откат) — только при повторном падении ниже `lo` (`priorBelowLo`), не механически. Ручной вес `manualW`/`manual:true` жёстко защищён (`manualProtected:true`, `hold`). Вес тела (`step === 0`, `D.METHOD.progression.bodyweightUsesRepsOnly:true`) прогрессирует повторами. При пустом `doneRows` → `action:'none'`, `state:'insufficient'`. |
| 6 | **Program Adaptation Engine** (адаптация программы) | `DSE.AdaptationEngine` (`assess`, `beforeWorkout`, `afterWorkout`, `applyDecision`, `swapCandidate`, `raisesVolume`, `allowedKinds`) + `DS.applyRecommendation`/`dismissRecommendation`/`restorePlanVersion` (`app.js`) | Сценарии А/Б/В/Г и события (боль, перерыв ≥`breakDays` = 14 дней, пропуск без удвоения объёма, смена инвентаря, ручной вес, успех). Три режима `autoMode` (`recommend` по умолчанию, `auto`, `manual`), белый список `allowedActions`, чёрный список `neverAuto`, защита от авто-подходов и авто-роста веса, защита ручного веса, журнал `adaptLog` и очередь `adaptPending`. |
| 7 | **Training Explanation Engine** (объяснения) | `DSE.ExplanationEngine` (`explainItem`, `explainMuscle`, `explainDecision`) + `DS.explainItem`/`DS.explainMuscle` (`app.js`) + UI-блоки `details.why-ex` и `details.qc-box` | Объясняет по-русски выбор упражнения, его `trole` и целевой RIR, число подходов, почему подходы не растут автоматически, влияние лендмарков/боли/инвентаря, а также любое решение адаптации — включая честную пометку `Применено автоматически: да/нет` (`appliedAutomatically`). |

### 2.2. Все 16 экспортируемых модулей `window.DSE` (точные методы)

Кроме модулей, в `DSE` экспортируются вспомогательные чистые функции и константы: `DAY_MS`, `analyzeMuscle`, `primaryMuscle`, `affinity`, `raisesVolume`, `syncAnchors`, `assignAnchors`, `troleFor`, `validTrole`, `TROLE_LABELS`, `troleLabels`, `troleOrder`, `rpeToRir`, `rirToRpe`, `effRir`, `pushPlanSnapshot`, `scenarioLabels`, `scenarioShortLabels`, `migrateState`, `feelLabel`, `cutSetsFor`, `validFeel`, `canonId`.

| Модуль `DSE.*` | Методы (полный список) | Назначение |
|---|---|---|
| `TrainingMethod` | `goalProfile`, `goalLabel`, `isBodyweightLike`, `primaryMuscle`, `affinity`, `isBase`, `targetRirFor` | Профили целей (`D.METHOD.goals`), целевая мышца `ex`, карта сродства `affinity(ex)` (прямая 1 + косвенные доли), признак базы, стартовый целевой RIR. |
| `TrainingHistory` | `canonId`, `findById`, `entriesFor`, `chronological` | Доступ к истории по каноническому id (`D.ALIAS`), хронологическая сортировка записей. |
| `VolumeCalculator` | `isDoneSet`, `plan`, `factFromRecords`, `report`, `note`, `dailyLast7` | Плановый объём программы (`plan(S.program)[m].total` — взвешенный через `affinity` и совпадает с `DS.weekVolume()[m]` с точностью `<0.05`, проверено в `generator.html`), фактический объём по выполненным подходам из истории (`factFromRecords`), отчёт и подневная динамика за 7 дней. |
| `ProgressionEngine` | `entryMetrics`, `decide`, `nextReps`, `priorBelowLo` | Двойная прогрессия и защита веса (см. компонент №5). |
| `ProgressAnalyzer` | `analyzeEx`, `analyze`, `analyzeMuscle`, `programSummary` | Анализ динамики упражнения, мышцы и программы в целом. |
| `FatigueAnalyzer` | `evaluate` | Балльная оценка усталости по последним тренировкам. |
| `DeloadEngine` | `cutSetsFor`, `state`, `evaluate`, `start`, `end`, `postpone`, `decline` | Разгрузка плана (см. §4). |
| `ProgramGenerator` | `slotKeyOf`, `syncAnchors`, `assignAnchors`, `anchorsForDay`, `blockInfo`, `needsBlockReview`, `startNewBlock`, `recordSwap` | Якорные упражнения, блок 4–6 недель (`D.METHOD.block`: `minWeeks:4, maxWeeks:6, reviewMinWeeks:4, reviewMinSessions:8, reviewLateWeeks:6, reviewLateMinSessions:4, snoozeDays:7`), мягкое напоминание об обновлении плана (`needsBlockReview`, `program.reviewAt`), перенос якорей при заменах (`recordSwap`, `anchorChanges`). |
| `WorkoutLogger` | `normalizeRow`, `cleanSet`, `buildEntry`, `buildRecord` | Нормализация строки ввода, очистка подхода от служебных полей (`_rpeRir`, `extra` удаляются; `rir` не создаётся из одного `rpe`), сбор `entry` (только `done:true`, но `plannedSets` сохраняется) и записи истории (`doneSets`, `volume`, `recovery`, `soreness`, `comment`, `feel`). |
| `UserProfile` | `assess` | Оценка уровня по 9 полям `S.profile` (см. §5.2). |
| `Landmarks` | `forMuscle`, `all`, `refineFromMesocycle` | Стартовые индивидуальные MV/MEV/MAV/MRV/рабочая цель `working` по мышце и уточнение по завершённым мезоциклам. |
| `RecoveryMonitor` | `evaluate` | 4 состояния восстановления (`good`, `normal`, `insufficient`, `declining`), `missing` при недостатке данных, `painFlag`/`painSeparate` при боли. |
| `MesocycleTracker` | `current`, `recordSession`, `complete` | Текущий мезоцикл `{status:'active', sessions:[]}`, добавление тренировки с дедупликацией по `id`, завершение с итогами `{status:'completed', performance, volumeByMuscle, frequency, responseToLoad}`; журнал `S.mesocycles` ограничен `logs.mesocyclesMax` (24). |
| `ProgramQuality` | `evaluate` | Контроль качества программы `qc` (см. важную оговорку про `direct = 0` в §6.2). |
| `ExplanationEngine` | `explainItem`, `explainMuscle`, `explainDecision` | Объяснения выбора упражнения/объёма и решений адаптации. |
| `AdaptationEngine` | `raisesVolume`, `allowedKinds`, `swapCandidate`, `assess`, `beforeWorkout`, `afterWorkout`, `applyDecision` | Сценарии адаптации и 3 режима применения. |

---

## 3. Трассировка «правило → константа → функция → тест»

Сокращения в колонке тестов:
- **coach** — `dev/coach.html` (339/339);
- **gen** — `dev/generator.html` (229/229);
- **adaptive** — `dev/adaptive.html` (109/109);
- **legacy:** `method` (`dev/method.html`), `smoke` (`dev/smoke.html`), `site` (`dev/site.html`), `builder` (`dev/builder.html#demo`), `duration` (`dev/duration.html`), `order` (`dev/order.html`), `onb` (`dev/onb.html`), `pick` (`dev/pick.html`), `archive` (`dev/archive.html#demo`), `audit`/`audit390`, `sheet`.

Все тестовые страницы финишируют с `document.title === 'PASS'` и строкой `RESULT PASS…` в `#out` (0 строк `FAIL`). У `coach`, `gen`, `adaptive` явно печатается `Math.random calls: 0, confirm calls: 0`.

| Правило / контракт | Путь в константах (`D.*` / `D.METHOD.*` / `D.METHOD.rp.*`) | Модуль / функция | Проверка (где) |
|---|---|---|---|
| Приоритеты методик | `D.METHOD.rp.priorities` = `{rp:70, helms:20, other:10}` | читаются в объяснениях/контексте правил | `coach`, `gen` (наличие и значения `D.METHOD.rp`) |
| Релизная версия и кэш *(строка актуализирована до v1.06; остальные строки таблицы — срез v1.05)* | `D.VERSION = 'v.1.06'`; `sw.js` `CACHE = 'disciplina-v26'` | `ui.js` `hdr({mark:true})` → `.ver` `'alpha '+D.VERSION` (на `program`; в `settings` — футер `Disciplina · версия v.1.06`) | `coach` (`.ver` на `program`), `method` (`.ver`), `generator` (`program`/`settings`) |
| Пять целей и схемы подходов/повторов/RIR/отдыха | `D.RULES.schemes` (`mass` 4×6–12 база / 3×10–15 изо, RIR `[2,1]`; `strength` 4×2–6 / 3×8–12; `relief` 3×12–15 / 2×12–15 rest 90; `maintain` 3×6–10 / 3×10–15 RIR `[3,2]`; `cut` 3×12–15 rest 150 / 3×12–20 rest 90), `D.RULES.rest` (240/150/90/60 с по верху повторов), `D.RULES.cutCardio` | `DSE.TrainingMethod.goalProfile`/`targetRirFor`, `DS.scheme`/`schemeForGoal`/`restFor`, `DS.generateProgram` | `method` (точные схемы всех 5 целей, `restFor`, `it.rest` 90–150 и `/ходьбы/` в `cut`), `gen` (матрица 5 целей × 3 уровня на 5 днях), `smoke` |
| Лендмарк-таблица RP по 11 мышцам | `D.METHOD.rp.muscles[m]` (`mv, mev, mav, mrv, mavP, mrvP, sessionMav, freq, label, url, note`; `shoulders.deltDetail`), `D.METHOD.rp.landmarks` | `DSE.Landmarks.forMuscle`/`all` → `{mev, mav, mrv, working, mv, frequency, confidence, …}` | `coach` (`forMuscle`/`all`, инварианты `mrv <= muscles[m].mrv[1]` и `mev <= working <= mav < mrv`), `gen` (проверка `Landmarks`) |
| `mrv` — потолок, а не цель; прямые подходы как ориентир | `D.METHOD.rp.landmarks`: `directOnly:true`, `mrvIsTarget:false`, `autoVolumeGrowth:false`, `weightLoPct:30`, `weightHiPct:85`, `rirLo:0`, `rirHi:4` | `DSE.Landmarks.forMuscle`, `DS.generateProgram` (плановые подходы по `itemCap` и `volTarget`, не «добор до MRV») | `coach` (`landmarks.*` флаги), `gen` (`it.sets` и потолки) |
| Самопроверка MEV / локальный и системный MRV (тексты для пользователя) | `D.METHOD.rp.landmarks.selfCheckText` (0–6 баллов: 0–1 ниже MEV, 2–4 около, 5–6 выше), `.localMrvText` (протокол снижения до ½ подходов → ½ повторов → ½ веса и возврат с RIR≈2), `.systemicMrvText` (несколько мышц + общее истощение) | `D.METHOD.rp.landmarks` (тексты), `ExplanationEngine` | `coach` (непустые тексты `landmarks.*Text`) |
| Уточнение лендмарков по мезоциклам | `landmarks.confidenceMinMesocycles = 2`, `signals.mesoRefineMinCycles = 2` | `DSE.Landmarks.refineFromMesocycle` | `coach` (<2 мезоциклов не меняет; ≥2 `positive` аккуратно поднимает пороги в рамках `mrv`; ≥2 `negative` возвращает `working` к `mev`) |
| Уровни подготовки и стартовая нагрузка | `D.METHOD.rp.levels.{beginner,intermediate,advanced}`: `startFraction` 0.25/0.4/0.5, `mrvShare` 0.45/0.65/0.75, `setCapScale` 0.8/1.0/1.1, `itemRirFloor` 2/1/0, `itRirCap` 2 (beginner), `sessionMin` 50, `sessionMax` 75/90/90, `mesoWeeks` [6,8]/[4,7]/[3,6] | `DSE.UserProfile.assess`, `DS.generateProgram`/`itemFrom` | `gen` (матрица 5 целей × 3 уровня: `it.rir` целый 0..3 и `>= itemRirFloor`, `qc.level === lvl`), `coach` (`DS.setLevel`, `setLevel('')` → `S.level=null`, невалидный → `false`) |
| RIR-пола и плановый `it.rir` | `levels.*.itemRirFloor` (2/1/0), `it.rir` целое `0..3` в плане (совместимость legacy-тестов) | `DS.itemFrom`/`DS.generateProgram` | `method` (`it.rir` 0..3), `gen` (`it.rir` целый и `>= floor` для beginner/intermediate/advanced), `adaptive` (`noviceRir`) |
| RIR-волна мезоцикла (справочная) | `D.METHOD.rp.rirWaves` (`beginner:[4,3,3,2,2,2,3,3]`, `intermediate:[4,3,2,1]`, `advanced:[3,2,2,1,1,0]`) → `S.program.mesocyclePlan.rirWave`, `deloadAfter:true`, `note` со «Справочная» | `DS.refreshQc` (формирует `mesocyclePlan`), **не перезаписывает `it.rir`** | `coach` (`mesocyclePlan.level === qc.level`, `deloadAfter`, `note.indexOf('Справочная')`), `gen` |
| Шаги нагрузки и шаг инвентаря | `D.METHOD.rp.steps` (`barbellKgPerWeek:2.5`, `dumbbellEveryWeeks:2`, `returnRirWeek1:[4,5]`, `returnSetsRange:[1,3]`), `D.STEP` (`barbell/smith:2.5`, `dumbbell:2`, `machine:5`, `cable:2.5`, `kettlebell:4`, `bodyweight/bands:0`), `D.METHOD.progression.maxWeightLog:40` | `DS.stepFor`, `DSE.ProgressionEngine.decide` | `coach` (шаг инвентаря, `40→42.5`), `method` (шаг веса в legacy-сценарии) |
| Восемь тренировочных ролей `trole` | `D.METHOD.rp.troles` (ровно 8 ключей), `troleOrder` (8), `troleRules` (`lengthenedIds`, `shortenedIds`, `multiPats`, `multiEqPats`), `DSE.TROLE_LABELS` | `DSE.troleFor(ex)`, `DSE.validTrole`, `DSE.TrainingMethod` | `gen` (`it.trole` валиден у всех пунктов, `Object.keys(troles).length===8`), `coach` |
| Роли `role` и якоря (`anchor` vs `base`/`iso`) | `it.role` (`'anchor'` при `it.anchor === true` и наоборот), `D.METHOD.block` (блок 4–6 недель, `reviewAt` — не авто-разгрузка) | `DSE.ProgramGenerator.syncAnchors`/`assignAnchors`/`needsBlockReview`/`startNewBlock`/`recordSwap`, `DS.startNewBlock`/`keepBlock` | `gen` (`anchor === (role==='anchor')`, `validTrole`, `hingeAnc=0`), `coach` (`startNewBlock` архивирует `S.blocks` и сбрасывает `anchorChanges`, `keepBlock`), `adaptive` |
| 5-дневный сплит (тип C) | `D.METHOD.rp.splits5` (5 объектов `A..E`, `maxEx:8`), ключи дней `'A'..'E'` | `DS.generateProgram` (при `daysPerWeek === 5` и `buildMode !== 'custom'`) | `gen` (5 дней: `items.length = 8` в каждом дне, имена = `splits5.map(s=>s.name)` на всех 5 целях, `uniq(exId)=40`, нет `chest+shoulders`, `wf[m]>=1`, `DS.weekVolume` = `VolumeCalculator.plan().total`) |
| Legacy сплиты 2/3/4 и конструктор custom | `D.SPLITS['2'/'3'/'4']` (объекты `{key,name,scope,cap,maxEx,slots}`), `D.DEFAULT_SPLITS`, `DS.DEFAULT_SPLITS` | `DS.setDays` (кламп 2..5, синхронизирует `S.profile.daysPerWeek`, `true`), `DS.validateGroups`, `DS.customDaysPlan`/`ensureCustomDays`/`customDayName`, `DS.generateProgram` | `builder` (49 OK), `method` (точные legacy-имена 2/3/4), `gen` (2/3/4 legacy, custom 5 дней `A..E`, имена через `' · '`, `validateGroups` ошибки), `onb` (24 OK), `smoke` |
| Сочетание групп Тимко | `D.RULES.splitRules` / `DS.validateGroups` (≤3 основных групп в дне, пресс не считается, `chest`+`shoulders` запрещены, `arms` раскрывается в biceps+triceps) | `DS.validateGroups` (возвращает массив строк ошибок, не boolean), `ui.js` `builderDays`/`builderValid` | `gen` (точные тексты ошибок `['chest','shoulders']` и 4 основных групп, `abs` не считается), `builder`, `method` |
| Порядок упражнений в дне | `GROUP_RANK`/`PAT_RANK` в `app.js` (`groupRank` неубывает, `PAT_RANK` внутри групп, пресс в конце) | `DS.orderItems`, `DS.generateProgram` | `order` (9 OK: группы подряд без возвратов, база → изоляция, `bench` раньше `fly`, пресс в конце, дни ≥50 мин) |
| Объём и потолки legacy `volTarget` | `VOL_TARGET` в `app.js` (`volTarget(m)`; при 2 днях `[floor(t0*0.7), round(t1*0.9)]`; `groupCap` `abs`→1, `overHigh` tol `abs` 0 / остальные 2) | `DS.volTarget`/`volTargetForDays`, `DS.weekVolume`, `DS.addVolume`/`muscleAffinity`, `DS.fitDay`/`balanceVolume`/`topUpForDuration` | `method` (`weekVolume` 10 групп в `[t0-0.01, t1+2.01]`, `weekFrequency >= 1` для 10 MAIN кроме `traps`), `gen` (фиксирует фактические превышения `weekVolume` как компромисс — см. §6.1) |
| Длительность ≥50 мин без `D.METHOD.duration` | Ключа `D.METHOD.duration` **нет**; `DS.MIN_SESSION = 3000` с (50 мин); `daySeconds(items) = Σ sets*(rest+35)`; потолок `balanceVolume` 75 мин (`cut` 90 мин) и `levels.*.sessionMax` | `DS.daySeconds`, `DS.fitDay`/`topUpForDuration`/`balanceVolume`, `ProgramQuality.evaluate` (`qc.minutes` через `opts.daySeconds` или формулу `rest+35`) | `duration` (37 OK), `method` (≥50 мин, ≤90 мин, добор подходами), `gen` (минуты по целям в 50–90 и `qc.minutes`), `adaptive` |
| RPE ↔ RIR конверсия | `D.METHOD.settings` (`rirEnabled:true`, `rirMode:'minimal'`, `feelEnabled:true`); шкала `rpeToRir`/`rirToRpe` (`clamp(round(10−rpe),0,10)` — инженерное расширение Zourdos 6–10 до 0–10, `rpeToRir(0)=10`, `rpeToRir(12)=0`) | `DSE.rpeToRir`, `DSE.rirToRpe`, `DSE.effRir` (приоритет явного `s.rir` над `s.rpe`); `DS.setSetRpe` (кламп 1..10, `null` удаляет `rpe` и не трогает `rir`, чистит `_rpeRir`), `DS.cycleSetRpe` (6→…→10→null), `DS.setSetRir` (0..5), `DS.cycleSetRir` (0→…→5→null) | `coach` (`rpeToRir`/`effRir`, сеттеры и циклы RPE/RIR), `adaptive` (без ввода RIR в `history` нет ключа `rir`), `smoke` |
| Отключение RIR в интерфейсе | `S.settings.rirEnabled === false`, `toggleSetting('rirEnabled')` локально | `ui.js` `txtNoRir`/`escNr` (замена `'RIR'` → `'запас'`), `rpeRowHtml` (при `!rirOn` пусто) | `coach` / `gen` (при `rirEnabled === false` в `#app.textContent` нет подстроки `'RIR'`), `method` (`.sess-hint` с RIR при включённом RIR) |
| Ввод ощущений и факта тренировки | `S.settings.feelEnabled` (`easy`/`normal`/`hard`), `recovery` 1–5, `soreness` 0–3 | `DS.setPendingFeel`/`setSessionFeel`/`setActiveRecovery`/`setActiveSoreness`, `DSE.WorkoutLogger.*`, `DS.finishSession` (ровно **1 `confirm`** и только при `doneRows.length === 0` в `app.js`) | `adaptive` (`.feel-grid [data-act="setFeel"][data-v="hard"]` → `history[0].feel==='hard'`, `confirm calls: 0` на основном пути), `coach` (фильтр `done:true`, `volume===40*24` и т.д.), `smoke` |
| Двойная прогрессия и защита веса | `D.STEP`, `D.METHOD.progression` | `DSE.ProgressionEngine.decide` | `coach`: верх диапазона → `increase_weight`/`bump` `40→42.5`, `nextReps:6`; `doneRows:[]` → `none`/`insufficient`; `manualW:true` → `hold`, `manualProtected:true`, `w:40`; повторная просадка `priorBelowLo:2` → `backoff` `50→47.5` (`decline`); `adaptive`: backoff `60→57.5` на второй подряд ниже `lo` при запасе 0, `pushup` `w=0` и `action:'reps'` (`targetR` 12–15), legacy `bump` повышает `S.weights[exId].w` после `finishSession` |
| Анализ прогресса упражнения и мышцы | `D.METHOD.analysis` (`possibleStallSessions:3`, `minSessionsForStall:4`, `declineWindow:3`, `loadTolerancePct:3`, `e1rmDiv:30`) | `DSE.ProgressAnalyzer.analyzeEx`/`analyze`/`analyzeMuscle`/`programSummary` | `coach` (`insufficient`/`progress`/`decline`/`stall` на 5×`[8,8,8]`, `analyzeMuscle` → `{state}`, экран `exercise` содержит «Анализ прогресса») |
| Боль ≠ усталость (сквозная модель боли) | `D.METHOD.rp.recovery.painSeparate: true`, `D.METHOD.rp.auto.neverAuto` (`ignore_pain`) | `DS.addPain`/`clearPain`/`toggleEntryPain`/`toggleHistPain`/`isPainFree` (без `confirm`), `DS.sanitizeProgramPain`, `DSE.RecoveryMonitor.evaluate` (`painFlag:true`, `score` боли не завышается), `AdaptationEngine` (`scenario:'pain'` → `swap_pain_exercise`, `autoSafe:true`) | `coach`: `addPain('bench')` убирает из плана без потери `weights`/`history`, дедуп в `S.pain`/`painLog`, несуществующий `exId` → `false`, `clearPain` повторно → `false`, `finishSession` переносит `pain` в историю и `S.pain`, `toggleHistPain` не меняет `volume`/`sets`, `RecoveryMonitor` при `pain:['bench']` → `score:0, code:'good', painFlag:true, painSeparate:true`; `adaptive` |
| Четыре состояния восстановления и порог недовосстановления | `D.METHOD.rp.recovery`: `insufficientScore:3`, `insufficientSignals:2`, `decliningMinSessions:4`, `krepaturaRequired:false`, `singleMetricDecision:false`, `painSeparate:true`; `states.{good,normal,insufficient,declining}` | `DSE.RecoveryMonitor.evaluate` (`{code, score, signalKinds, reasons, missing, painFlag, painSeparate, …}`) | `coach`: пустая история → `code:'normal', score:0`, непустой `missing`; одиночный `recovery:2` → `signalKinds:1`, не `insufficient`; комбинация сигналов → `insufficient`/`declining` по правилам |
| Разгрузка (`DeloadEngine`) | `D.METHOD.deload` = `{cutPct:40, cutPctMin:30, cutPctMax:50, minSets:1, minRir:3, durationDays:7}`; `logs.deloadRecheckDays:7` | `DSE.cutSetsFor(n, pct)` = `max(1, round(n*(1-clamp(pct,30,50)/100)))`, `DSE.DeloadEngine.start/end/evaluate/postpone/decline` (с `deloadSnooze`), `DS.startDeload(opts)`/`endDeload()`/`acceptDeload`/`postponeDeload`/`declineDeload` | `adaptive` (`startDeload({cutPct:50})` идемпотентен, `it.sets === cutSetsFor(b0.sets, 50)`, `it.rir>=3`, `S.weights` не меняются), `method` (`it.sets` 1–3, `it.rir>=3`, `endDeload` возвращает точные `exId:sets` по `deloadBackup`), `coach` (`DeloadEngine.end` → `true`), `site` (`deloadBackup` переносится без дублей), `settings` `.srow[data-act="startDeload"]`/`endDeload` |
| 4 варианта разгрузки Майка (A/B/C/D) | В `data.options` решения сценария Г: `['A Grind it Out', 'B Half-Week Volume Deload', 'C Half-Week Volume/Intensity Deload', 'D Full Deload and Restart']` (константа текста опций в `AdaptationEngine.assess`, источник `dr-mike-israetel-compilation`) | `DSE.AdaptationEngine.assess` (`scenario:'G'`) | `coach` (сценарий Г: решения `hold_weight`/`reduce_volume`/`reduce_intensity`/`start_deload` и `data.options` из 4 вариантов) |
| Сценарии адаптации А / Б / В / Г и события | `D.METHOD.rp.scenarioLabels`/`recoveryScenarioLabels` (`A/B/V/G` → «Сценарий А/Б/В/Г»), `D.METHOD.rp.signals` и `.adaptation` (одинаковые объекты: `underSessionsMin:2`, `stallSessionsMin:4`, `possibleStallSessions:3`, `breakDays:14`, `maxFactorsPerDecision:2`, `mesoRefineMinCycles:2`) | `DSE.AdaptationEngine.assess(state, now, opts)`: А (`increase_weight`/`increase_reps` при прогрессе), Б (`scenario:'B'`: `hold_weight`/`backoff_weight`/`fix_recovery_habits`, `fix_recovery_habits` при `rec.code==='good'` и `fat.deloadRecommended===false`), В (`scenario:'V'`: `hold_weight`/`reduce_volume`/`technique_check`/`backoff_weight` без авто-замены якоря), Г (`scenario:'G'`: снижение объёма/интенсивности/`start_deload`); события `pain`, `event` (`return_from_break` при ≥14 дн., `equipment_adjust` при смене инвентаря, `no_change` `doubleVolume:false` при пропуске), `manual_weight_respect` (`manualProtected:true`) | `coach` (A/Б/В/Г, `beforeWorkout` → `{items, notes, decisions, changes}` без мутации входа, `swapCandidate` не возвращает болезненное/недоступное упражнение, пропуск 8 дней без удвоения объёма, перерыв ≥14 дней `return_from_break`, ручной вес → `manual_weight_respect`), `gen` |
| Три режима `autoMode` | `D.METHOD.rp.auto`: `defaultMode:'recommend'`, `modes:['recommend','auto','manual']`, `appliedFlag:'appliedAutomatically'` | `DSE.AdaptationEngine.afterWorkout`, `DS.setAutoMode` (без `confirm`), `ui.js` `autoModeCards` (3 `.mode-card.btn44[data-act="setAutoMode"]` на `program` и в `settings`) | `coach`: `recommend` — план не меняется, решения в `adaptPending` (`appliedAutomatically:false`); `auto` — применяются только `autoSafe && allowedActions` без `raisesVolume` и без `increase_weight`, `adaptPending` пуст, в логе `appliedAutomatically:true` только у применённых; `manual` — план и `adaptPending` неизменны, в `adaptLog` пишется `loggedOnly:true, appliedAutomatically:false`; `ui.js` карточки в DOM |
| Белый и чёрный списки авто-действий | `auto.neverAuto` (7): `increase_volume`, `add_sets`, `auto_mrv_target`, `replace_anchor_on_stall`, `ignore_pain`, `deload_by_calendar_only`, `overwrite_manual_weight`; `auto.allowedActions` (11 строк массива): `hold_weight, backoff_weight, reduce_volume, reduce_intensity, reduce_load, swap_pain_exercise, start_deload, no_change, manual_weight_respect, return_from_break, equipment_adjust` | `DSE.AdaptationEngine.allowedKinds()` (= `ADAPT_KINDS.slice()`, 17 внутренних видов), `raisesVolume(d)` (экспортирован и в `DSE.raisesVolume`), `applyDecision` | `coach`: `neverAuto` содержит все 7 ключей; `applyDecision` для `increase_weight` → `false` без изменений; `{kind:'increase_volume'}`/`{kind:'add_sets'}` нормализуются `normDecision` в `no_change` → `true`, но **подходы и веса не меняются** (проверено прямой пробой); сценарий В без авто-замены якоря/упражнения от застоя; `neverAuto` в `auto` |
| Ручное применение/отклонение рекомендаций | `d.id || ('apidx'+i)` в `S.adaptPending` | `DS.applyRecommendation` / `DS.dismissRecommendation` (и обработчики `ui.js` `applyRec`/`dismissRec` — оба **без `confirm`**, делают `pushPlanSnapshot` перед изменением плана; `increase_weight` ставит `toWeight` только если вес не `manual:true`), кнопки `[data-act="applyRec"][data-id]`/`[data-act="dismissRec"][data-id]` | `coach`, `gen` (DOM-кнопки есть, `apply`/`dismiss` убирают карточку из `adaptPending`, `wConf` = 0) |
| Профиль пользователя (9 входов) | `S.profile` 9 ключей: `experience`, `regularity`, `daysPerWeek` (2–5\|null), `goal`, `volumeTolerance`, `strength` (строка\|null), `limitations` (`''`), `sessionMinutes` (30–120\|null), `history` (`''`) (`defaultProfile()` в `app.js`); `S.level` (`beginner`/`intermediate`/`advanced`/null) | `DSE.UserProfile.assess(state, now)` → `{level, rawLevel, inputs, conservativeStart, uncertainty, confidence:'low'|'medium'|'high', returnFromBreak, factors:{volumeScale, rirOffset, sessionCapMin}}`; `DS.setProfile`/`profileCycle`/`setProfileNote` (`PROFILE_CYCLE` — 6 циклических полей, `profileCycle` без `confirm`), `DS.setLevel` | `coach` (`experience:'novice'` + `S.level:'advanced'` → не выше `intermediate` + `uncertainty`; `S.level` уважается при `experience == null`; перерыв ≥`breakDays` → `returnFromBreak`; `profileCycle` по 6 полям), `gen` (`setLevel`, `profileCycle` в DOM без `confirm`) |
| Мезоциклы | `D.METHOD.rp.logs.mesocyclesMax = 24`, `D.METHOD.rp.steps` | `DSE.MesocycleTracker.current/recordSession/complete`, вызов `recordSession` в `DS.finishSession` | `coach` (структура `current`/`complete`, дедуп `recordSession` по `id`, длина `S.mesocycles` ≤ 24) |
| QC программы и объяснения в UI | `D.METHOD.rp.levels`, `landmarks`, `D.RULES.schemes` | `DSE.ProgramQuality.evaluate`, `DS.refreshQc()` → `prog.qc`, `prog.rpTargetDirect`, `prog.rpSetCap`, `prog.warnings`, `prog.uncertainty`, `prog.debug` (`weightedVolume`, `legacyTargets`, `autoMode`), `DSE.ExplanationEngine` → `DS.explainItem`/`DS.explainMuscle`, `ui.js` `details.qc-box` (на `program`) и `details.why-ex` + `.pinbtn` (на `day`/`program`) | `coach` (все ключи `qc`, `perMuscle[m].perSession.length === days.length`, `pm.frequency === perSession.filter(n>0).length`, `rpSetCap` целое ≥1, `explainItem`/`explainMuscle`/`explainDecision` тексты), `gen` (структура `directVsWeighted` и `qc` на всех целях/уровнях, `details.qc-box` и `details.why-ex` в DOM) |
| Журналы FIFO и снимки плана | `D.METHOD.rp.logs`: `adaptMax:300`, `planHistoryMax:40`, `painLogMax:300`, `mesocyclesMax:24`, `deloadRecheckDays:7`; `S.history` кап 500 | `DS.pushPlanSnapshot` (снимки «до» в `applyDecision`/`addPain`/`applyRecommendation`, снимок результата в `generateProgram` и начальный при миграции/первом плане с дедупом подряд идущих одинаковых), `DS.restorePlanVersion(id, now)` (неизвестный id → `false`; меняет только `S.program.days` глубокой копией, сохраняя активную `deload` и `sets>=1`; `S.weights` и `S.history` неизменны; `syncAnchors`, валидный `trole`, `refreshQc`, снимок и запись в `adaptLog`, `save`, `render`, `true`), экраны `adaptlog` и `planhistory` (обратный хронологический порядок) | `coach` (капы 300/300/40, `restorePlanVersion` во время разгрузки, `weights`/`history` JSON идентичны, кнопка `[data-act="restorePlanVersion"]` на `planhistory` без `confirm`, `wConf`=0) |
| Навигация и legacy-селекторы | `D.GORDER`, `D.BUILD_GROUPS`, `D.VERSION` | `ui.js` `nav`/`showNav`/`hdr`/`render`, маршруты `program`, `day`, `session`, `finish`, `history`, `detail`, `exercise`, `settings`, `pick`, `builder`, `weights`, `goal`, `adaptlog`, `planhistory`, `onboarding` | `smoke` (19 OK), `site` (67 OK), `pick` (16 OK), `builder` (49 OK), `archive` (26 OK), `audit` (11 ok), `audit390` (23 ok), `sheet`, `coach` (`.nav` ровно 3 кнопки на `history`/`detail`/`exercise`/`settings`/`program`, 0 на `day`/`session`/`finish`/`adaptlog`/`planhistory`/`pick`/`builder`/шагах `onboarding`), `gen` (полный DOM-обход на 320 и 390 px) |
| Целостность ввода в полях без перерисовки | `data-wid`, `data-k="w"\|"r"`, `data-note`, `#exq` | `ui.js` обработчики `input` (обновляют модель и только `#picklist.innerHTML` на `pick`, сохраняя фокус и позицию каретки) | `pick` (фокус не теряется, запрос жив после рендера/выбора), `coach`, `gen` (проверки ввода весов/повторов/заметок и фокуса) |
| База упражнений и алиасы | `D.EXERCISES` (160 канонических из 374 исходных), `D.ALIAS` (187 алиасов), `D.BY_ID` | `DS.canonId`/`DSE.canonId`, `migrateCatalogState` (перенос старых программ, `S.weights`, `active`, `history` и `deloadBackup` на новые id, слияние дублей без потери подходов) | `site` (67 OK: 160, 50 оставшихся id сайта, 187 алиасов без цепочек, перенос старого `localStorage`, `deloadBackup` и `active`/`history`), `method` (ротация задней цепи `hyperext` и ≥3 разных hinge за 8 генераций) |
| Хранение, миграция движка и битый JSON | `localStorage['disciplina.v1']`, `migrateEngineState` | `DS.load` (внутренний в `app.js`, вызывается при старте; битый JSON → сохраняется ровно в один ключ `'disciplina.v1.corrupt.'+Date.now()` с исходным сырым текстом, приложение стартует с `onboarded:false` и не падает), `DS.migrateEngineState(S)` (`S.settings.autoMode` по умолчанию `'recommend'`, дефолты `S.profile`, возвращает `S` с `DS.S === S`, идемпотентен), экспорт/импорт/сброс (`reset` — ровно 1 `confirm` в `ui.js`, `cancelSession` — 1 `confirm` в `ui.js`) | `gen` (прямая проверка битого JSON в реальном `localStorage` в отдельном прогоне: 1 ключ `.corrupt.<ts>` с исходным текстом, старт без падения), `coach` (`migrateEngineState` идемпотентен, `S===DS.S`, `confirm(` статически 1 в `app.js` и 2 в `ui.js`) |

---

## 4. Разгрузка: протокол Майка, 4 варианта и `DeloadEngine`

### 4.1. Как рекомендует Майк в muscle guides (тип A)

В гайдах по мышцам (13 гайдов `guide-*-hypertrophy-training-tips`) разгрузочная неделя строится так:
- **подходы** сокращаются примерно до **MV/MEV** (обычно в 2 и более раза ниже рабочего объёма накопления);
- **вес**: в первой половине разгрузочной недели — около веса **первой недели мезоцикла**, во второй половине — **половина веса первой недели**;
- **повторы** — примерно **половина** привычных рабочих повторов (очень большой RIR-запас).

### 4.2. Четыре варианта Майка из компиляции (`dr-mike-israetel-compilation`)

Источник: посты Майка Исраэтела в компиляции, оформленной Nick Shaw (автор сборника — не Майк, поэтому источник помечен отдельно). Варианты выводятся в `data.options` решения `AdaptationEngine` при сценарии Г (`scenario:'G'`):

- **A — Grind it Out:** продолжить по плану. У Майка допустимо только при лёгких/кратких сигналах и хорошей переносимости — **не при боли и не при системном MRV**. В приложении в `auto` не используется для повышения нагрузки (это `hold_weight` — сохранение текущего).
- **B — Half-Week Volume Deload:** сократить вдвое **подходы ИЛИ повторы** на части недели (объёмный мини-deload).
- **C — Half-Week Volume/Intensity Deload:** сократить вдвое объём **И снизить вес примерно на 50 %** (вариант Майка при болях в суставах от веса). **Важное отличие приложения:** при боли суставов у нас сначала работает `S.pain` → **убирание/замена болезненного упражнения** (`addPain` + `swap_pain_exercise`), а не «тренироваться через боль с половинным весом».
- **D — Full Deload and Restart Next Meso:** полная разгрузка и перезапуск нового мезоцикла. В приложении это ручное завершение разгрузки (`endDeload`) + при желании `startNewBlock` / пересборка программы — **не запускается автоматически по одному решению**.

### 4.3. Что делает `DeloadEngine` (тип C — инженерная адаптация)

Параметры `D.METHOD.deload`:
- `cutPct: 40` (допустимый диапазон `cutPctMin:30`–`cutPctMax:50`) — **срезание подходов на этот процент**, а не «оставить 40 %»: `cutSetsFor(n, pct) = Math.max(1, Math.round(n * (1 - pct/100)))`. Примеры: `cutSetsFor(4, 40) = 2` (остаётся 50 % из-за округления), `cutSetsFor(4, 50) = 2`, `cutSetsFor(3, 40) = 2`, `cutSetsFor(5, 40) = 3`.
- `minSets: 1` — минимум 1 подход на упражнение.
- `minRir: 3` — целевой `it.rir` на разгрузке поднимается до `>= 3` (`Math.min(5, Math.max(it.rir, 3))`).
- `durationDays: 7` — справочная/плановая длительность недели разгрузки.
- Бэкап в `program.deloadBackup` по `{key дня, sets: [{exId, sets, rir?}]}`; `DS.endDeload()`/`DeloadEngine.end` восстанавливает подходы **по `exId` из бэкапа** (а не из текущих `it.sets`), удаляет `deload`/`deloadBackup`, пересчитывает `qc`/`trole` (`refreshQc()`) и делает `save()`.
- `S.weights` **не режутся** при старте разгрузки (`adaptive.html` проверяет идентичность весов).
- Повторный `startDeload` во время активной разгрузки **идемпотентен** (не режет подходы второй раз).
- **Триггер — восстановление и усталость, а не календарь:** `neverAuto` содержит `deload_by_calendar_only`. Рекомендация `start_deload` рождается из `FatigueAnalyzer` (`deloadRecommended`) и/или `RecoveryMonitor` (`insufficient` с сигналами усталости / упорной серией, `declining`). `program.reviewAt` и `needsBlockReview` — это **мягкое напоминание об обновлении плана** (legacy 6 недель разгрузка-совет / 8 недель обновление плана; блок якорей `D.METHOD.block` 4–6 недель с `snoozeDays:7` и `keepBlock`), а не автоматический запуск разгрузки.
- `postpone`/`decline` учитывают отложенную/отклонённую пользователем разгрузку (`deloadSnooze` и т.п.) и не настаивают механически.
- Сверка `durationDays:7` и `logs.deloadRecheckDays:7`: сами по себе эти числа **не запускают** разгрузку по расписанию; они задают плановый горизонт протокола и интервал повторной оценки.

---

## 5. Лендмарки объёма, профиль пользователя и пять дней

### 5.1. Таблица лендмарков `D.METHOD.rp.muscles` (прямые подходы в неделю, ориентир для среднего уровня)

Все значения ниже извлечены напрямую из `D.METHOD.rp.muscles` текущего `data.js`. Колонки `mavP`/`mrvP` — MAV/MRV при специализации/повышенной частоте (`*P` в таблицах RP); в обычной работе используются только для справки/приоритетов продвинутых, а не как цель генератора.

| Мышца (`GORDER`) | Название в RP | `mv` | `mev` | `mav` | `mrv` | `mavP` | `mrvP` | `sessionMav` | `freq` | Источник (`url` гайда) |
|---|---|---|---|---|---|---|---|---|---|---|
| `chest` | Грудь | 2–4 | 4–6 | 6–16 | 16–24 | 16–24 | 24–32 | 6–12 | 2–4 | `chest-hypertrophy-training-tips` |
| `back` | Спина | 2–6 | 6–8 | 8–20 | 20–26 | 20–26 | 26–34 | 4–12 | 2–4 | `back-hypertrophy-training-tips` |
| `quads` | Квадрицепс | 2–4 | 4–6 | 6–14 | 14–18 | 10–18 | 18–24 | 6–11 | 2–5 | `quad-hypertrophy-training-tips` |
| `glutes` | Ягодицы | 2–6 | 6–8 | 8–24 | 24–30 | 24–30 | 30–40 | 8–18 | 2–5 | `glute-hypertrophy-training-tips` |
| `ham` | Бицепс бедра | 0–2 | 2–4 | 2–8 | 8–14 | 8–14 | 14–20 | 2–6 | 2–3 | `hamstring-hypertrophy-training-tips` |
| `shoulders` | Плечи (средняя дельта) | 2–6 | 6–8 | 8–24 | 24–30 | 24–30 | 30–40 | 5–12 | 3–6 | `side-delt-hypertrophy-training-tips` |
| `biceps` | Бицепс | 6–8 | 8–10 | 14–20 | 20–26 | 20–26 | 26–35 | 9–10 | 3–6 | `bicep-hypertrophy-training-tips` |
| `triceps` | Трицепс | 0–4 | 4–6 | 6–16 | 16–20 | 16–20 | 20–26 | 6–12 | 2–4 | `triceps-hypertrophy-training-tips` |
| `calves` | Икры | 2–4 | 4–6 | 6–16 | 16–24 | 16–24 | 24–32 | 4–8 | 3–6 | `calf-hypertrophy-training-tips` |
| `traps` | Трапеции | 0–4 | 0–4 | 4–12 | 12–20 | 16–24 | 24–32 | 4–9 | 2–4 | `trap-hypertrophy-training-tips` |
| `abs` | Пресс | 0–4 | 0–4 | 4–12 | 12–20 | 16–24 | 24–32 | 3–6 | 3–6 | `ab-hypertrophy-training-tips` |

Оговорки из `note` самих констант `D.METHOD.rp.muscles`:

- `chest`: верхняя граница в источнике указана как 32+. sessionMav 6–12 — инженерная оценка по недельному MAV и частоте. Старт новичка ближе к MV/MEV; подходы жима частично грузят трицепс и переднюю дельту косвенно.
- `back`: верхняя граница в источнике указана как 34+. сессионный MAV 4–12 — из Help Center RP. MRV по частоте (Help Center RP): ~20 при 2 тренировках/нед, ~25 при 3, ~30 при 4 и до ~35 при 5–6 днях. Подтягивания/тяги косвенно грузят бицепс.
- `quads`: верхняя граница в источнике указана как 24+. sessionMav 6–11 — инженерная оценка по недельному MAV и частоте. Приседания и выпады нагружают также ягодицы.
- `glutes`: верхняя граница в источнике указана как 40+. sessionMav 8–18 — инженерная оценка по недельному MAV и частоте. Ягодичные получают косвенную нагрузку в приседаниях, выпадах и тягах.
- `ham`: sessionMav 2–6 — инженерная оценка по недельному MAV и частоте. В источнике верхний предел MRV указан как 20 без «+». Сгибания и наклоны учитываются как прямая работа на ham.
- `shoulders`: верхняя граница в источнике указана как 40+. sessionMav 5–12 — инженерная оценка по недельному MAV и частоте. Гайд side delts описывает преимущественно среднюю дельту: передняя дельта уже получает много работы в жимах (её MV/MEV близки к 0–2), задняя дельта — в тягах. Учитывать раздельно.
- `biceps`: sessionMav 9–10 — инженерная оценка по недельному MAV и частоте. Бицепс дополнительно работает в тягах. В источнике верхняя граница 35 без «+».
- `triceps`: верхняя граница в источнике указана как 26+. sessionMav 6–12 — инженерная оценка по недельному MAV и частоте. Трицепс получает значительную косвенную нагрузку в жимах лёжа, под углом и стоя — прямые подходы не должны механически дублировать весь объём жимов.
- `calves`: верхняя граница в источнике указана как 32+. sessionMav 4–8 — инженерная оценка по недельному MAV и частоте. Высокая частота и полная амплитуда с паузой в растянутой точке.
- `traps`: верхняя граница в источнике указана как 32+. sessionMav 4–9 — инженерная оценка по недельному MAV и частоте. Трапеции получают косвенную нагрузку в тягах и шрагах; прямые подходы не обязаны быть большими.
- `abs`: верхняя граница в источнике указана как 32+. sessionMav 3–6 — инженерная оценка по недельному MAV и частоте. Прямая работа на пресс дозируется отдельно от косвенной стабилизации в базе.

Дополнительно:
- `shoulders` в `D.GORDER` объединяет дельты каталога, поэтому основная строка `muscles.shoulders` — **средняя (боковая) дельта** (`side-delt`, частота 3–6), поскольку жимы уже дают большую нагрузку передней дельте. Раздельные таблицы передней и задней дельты сохранены в `D.METHOD.rp.muscles.shoulders.deltDetail`: **передняя (`front`)** — MV 0–2, MEV 0–2, MAV 4–8, MRV 8–12 (`mavP` 12–16, `mrvP` 16–20), частота 2–3, источник `front-delt-hypertrophy-training-tips`; **задняя (`rear`)** — MV 0–4, MEV 0–4, MAV 4–12, MRV 12–20 (`mavP` 24–30, `mrvP` 30–40), частота 3–6, источник `rear-delt-hypertrophy-training-tips`. Изоляция `pat === 'rear_delt'` в `trole` и подборе опирается на заднюю дельту, а суммарные прямые подходы `primaryMuscle === 'shoulders'` в QC считаются по общей группе.
- Сессионный MAV спины `muscles.back.sessionMav = [4, 12]` взят из Help Center RP (`hc-back-session-mav`); недельный MRV спины по HC в зависимости от числа дней в неделю составляет ~20 (2 дня), ~25 (3 дня), ~30 (4 дня), до ~35 (5–6 дней) — это подтверждает, что верх `mrv` в таблице гайда (~20–26 для стандартного профиля) и `MRV+` (до 26–34) зависят от контекста частоты и уровня. `sessionMav` остальных мышц — **инженерная производная оценка** от недельного `mav` и нижней границы `freq` (помечено в `note`).
- Диапазоны повторов `D.METHOD.rp.repRanges`: `bands = [[5,10],[10,20],[20,30]]`, `mainBand = 1` (10–20), `mainShare = 0.5` («около половины подходов в 10–20, остальное пополам в 5–10 и 20–30»), `workWeightPct = [30,85]` (синхронно `landmarks.weightLoPct:30` и `weightHiPct:85`), `workReps = [5,30]`. При этом `D.RULES.schemes` и `DS.scheme`/`schemeForGoal` сохранены без изменений ради legacy-контрактов (сила 2–6 в базе и т.п.), а RP-ориентиры отражаются в подборе паттернов, `trole`, целевом RIR и объяснениях. Это осознанный компромисс.

### 5.2. `UserProfile.assess` и влияние на генератор

- 9 входов `S.profile`: `experience` (`novice`/`some`/`experienced`/null), `regularity` (`low`/`medium`/`high`/null), `daysPerWeek` (2–5/null), `goal`, `volumeTolerance` (`low`/`normal`/`high`/null), `strength` (свободный текст вида «жим 80×5» или null), `limitations` (строка), `sessionMinutes` (30–120/null), `history` (строка).
- Ручной `S.level` (`DS.setLevel('beginner'|'intermediate'|'advanced')`) уважается; `DS.setLevel('')` сбрасывает `S.level = null` (возвращает `true`); неизвестная строка (`'wizard'`) → `false` и состояние не меняется.
- Правила безопасности уровня: при `profile.experience === 'novice'` и `S.level === 'advanced'` итоговый уровень **не выше `intermediate`** с пояснением в `uncertainty` (стаж и техника важнее самооценки); при `experience == null` ручной `S.level` принимается; при незаполненном `profile.experience` действует `conservativeStart` (консервативный старт и пониженный `confidence`).
- Перерыв ≥ `signals.breakDays` (14 дней) → `returnFromBreak` с `daysSince` и рекомендациями возвращения (`steps.returnRirWeek1 = [4,5]`, `steps.returnSetsRange = [1,3]` — в активной тренировке `targetRir` при возврате может быть 4–5, а плановое `it.rir` остаётся в 0..3 для совместимости UI).
- Выход `factors` (`volumeScale`, `rirOffset`, `sessionCapMin`) участвует в стартовом объёме/запасе и потолке длительности; `assess` не пытается рассчитать вес из предполагаемого 1ПМ (см. §6.9).

### 5.3. Точная структура `D.METHOD.rp.splits5` в `data.js`

Ниже — **фактическое содержимое `data.js`** (оно уточняет ранний проектный черновик таблицы в `TRAINING_METHODOLOGY.md` §4.4: в коде день E имеет `cap:3` и включает `calves` в `scope` и слоты, а в дне D есть отдельный слот задней дельты):

| `key` | `name` | `scope` | `cap` | `maxEx` | Число `slots` | Слоты (`pats` — назначение) |
|---|---|---|---:|---:|---:|---|
| `A` | Грудь и трицепс | `["chest","triceps","abs"]` | 5 | 8 | 7 | `[hpush]` Жим (база) → `[hpush]` Жим → `[hpush,chest_iso]` Грудь → `[chest_iso]` Грудь (добор) → `[triceps]` Трицепс → `[triceps]` Трицепс → `[core]` Пресс |
| `B` | Спина и бицепс | `["back","biceps","traps","abs"]` | 5 | 8 | 7 | `[hpull,vpull]` Тяга (база) → `[hpull,vpull]` Тяга → `[hpull,vpull,lat_iso]` Спина → `[traps]` Трапеции → `[biceps]` Бицепс → `[biceps]` Бицепс → `[core]` Пресс |
| `C` | Ноги и икры | `["quads","ham","glutes","calves","abs"]` | 5 | 8 | 8 | `[squat,lunge]` Приседание / выпад → `[squat,lunge]` Квадрицепс база → `[hinge,ham_iso]` Бицепс бедра → `[ham_iso,hinge]` Задняя поверхность → `[glute_iso,hinge]` Ягодицы → `[quad_iso]` Квадрицепс (изоляция) → `[calves]` Икры → `[core]` Пресс |
| `D` | Плечи и трапеции | `["shoulders","traps","abs"]` | 5 | 8 | 7 | `[vpush]` Жим стоя/сидя (база) → `[vpush]` Жим на плечи → `[delt_iso]` Средняя дельта → `[delt_iso]` Средняя дельта (2) → `[rear_delt,delt_iso]` Задняя дельта → `[traps]` Трапеции → `[core]` Пресс |
| `E` | Руки и пресс | `["biceps","triceps","abs","calves"]` | 3 | 8 | 8 | `[biceps]` Бицепс → `[biceps]` Бицепс (2) → `[biceps]` Бицепс (3) → `[triceps]` Трицепс → `[triceps]` Трицепс (2) → `[triceps]` Трицепс (3) → `[calves]` Икры → `[core]` Пресс |

Во всех пяти днях `items.length` на полном пуле равен 8 (проверено на всех 5 целях и 3 уровнях в `generator.html`), названия дней в `S.program.days` совпадают с `splits5.map(s => s.name)`.

---

## 6. Компромиссы, инженерные ограничения и оставшиеся проблемы

Все числа ниже получены реальными прогонами в Node (среда `probe_env`) и Chrome на текущей сборке `v.1.05`. Это не «целевые красивые цифры», а честный снимок поведения.

### 6.1. Legacy `D.SPLITS` 2/3/4, `volTarget` и частота ≥1 р/нед vs RP-лендмарки и частота 2–4 р/нед

Как считаются разные метрики — их нельзя смешивать:
1. **Истинные прямые подходы по целевой мышце** (`dir` ниже) = сумма `it.sets` по всем позициям, у которых `primaryMuscle(ex) === m`. Эта сумма **совпадает с суммой `qc.perMuscle[m].perSession`** (проверено для 2, 3, 4 и 5 дней).
2. **`DS.weekVolume()[m]` (`wv`)** — **взвешенный** объём с учётом косвенных долей `muscleAffinity` (`D.METHOD.volume.patAff`/`hingeGlute`/`hingeHam`, доли 0.25–0.6). Он совпадает с `DSE.VolumeCalculator.plan(S.program)[m].total` (расхождение `<0.05`).
3. **`DS.weekFrequency()[m]` (`wf`)** — частота, при которой мышца получает долю `a[m] >= 0.5` (включая второстепенные мышцы в движениях с долей 0.5–0.6!). Возвращаемые объекты `weekVolume()`/`weekFrequency()` **разреженные**: при нуле ключа нет (`undefined`), при печати надо читать `wf[m] || 0`.
4. **`qc.frequency[m]` / `qc.perMuscle[m].frequency` (`qcf`)** — число дней с `perSession[m] > 0` (прямая работа по `primaryMuscle`).
5. **`volTarget` (`vt`)** — legacy-полоса Тимко (`VOL_TARGET` 10–20 на грудь/спину/квадрицепс и т.д.; при 2 днях срезается до `[floor(t0*0.7), round(t1*0.9)]`: грудь `[7,18]`, плечи `[6,16]`, бицепс/трицепс `[5,14]`, икры `[2,13]`). Генератор при проверке верха использует допуск `overHigh` (`+2` подхода, для `abs` — `0`), а `method.html` проверяет `wv` в `[t[0]-0.01, t[1]+2.01]` для 10 групп (кроме `traps`).
6. **`qc.rpTargetDirect[m]` и `qc.rpSetCap[m]`** — отдельный RP-ориентир `working` (клампированный внутри `[mev, min(mav, mrv-1)]`) и потолок подходов на упражнение под RP (`itemCap` и `t / freqTarget`). Генератор не добирает план автоматически до `mrv` (`autoVolumeGrowth:false`, `mrvIsTarget:false`).

Реальные измерения на **полном пуле** (все 160 упражнений выбраны, широкий инвентарь), цель `mass`, `buildMode: 'auto'`, **дефолтный профиль** (`profile` поля = `null` → `UserProfile` оценивает уровень как `beginner` с `conservativeStart`):

**2 дня (`counts = [8, 9]`, минуты `daySeconds` = `61, 69`):**

| Мышца | `dir` (прямые) | `wv` (взвеш.) | `vt` | `wf` | `qcf` (прямая частота) | Косвенные в `perMuscle.indirect` |
|---|---:|---:|---|---:|---:|---:|
| chest | 7 | 7.0 | [7,18] | 1 | 1 | 0 |
| back | 11 | 13.3 | [7,18] | 1 | 1 | 2.4 |
| shoulders | 7 | 8.0 | [6,16] | 1 | 1 | 1.0 |
| biceps | 3 | 7.0 | [5,14] | 1 | 1 | 4.0 |
| triceps | 6 | 10.0 | [5,14] | 2 | 1 | 4.0 |
| quads | 7 | 7.0 | [7,18] | 1 | 1 | 0 |
| ham | 4 | 5.0 | [3,13] | 1 | 1 | 1.0 |
| glutes | 3 | 7.0 | [5,14] | 1 | 1 | 4.0 |
| calves | 4 | 4.0 | [2,13] | 1 | 1 | 0 |
| abs | 3 | 3.0 | [3,11] | 1 | 1 | 0 |
| traps | 3 | 3.0 | [2,9] | 1 | 1 | 0 |

- На 2 днях превышений `wv` над `vt` нет и `wf` у всех ≥1, но **прямая частота** (`qcf`) у 10 из 11 мышц = 1 р/нед (ниже ориентира RP 2–4; `triceps` имеет `wf=2` только из-за косвенной доли ≥0.5 в жимах, прямых дней 1). У бицепса всего 3 прямых подхода при косвенных 4 — по прямым подходам это ниже `MEV` бицепса 8–10 RP.

**3 дня (`counts = [7, 9, 8]`, минуты = `59, 72, 53`):**

| Мышца | `dir` | `wv` | `vt` | `wf` | `qcf` |
|---|---:|---:|---|---:|---:|
| chest | 11 | 11.0 | [10,20] | 1 | 1 |
| back | 15 | 17.4 | [10,20] | 2 | 2 |
| shoulders | 7 | 9.0 | [9,18] | 1 | 1 |
| biceps | 9 | 15.0 | [8,16] | 2 | 1 |
| triceps | 9 | 15.0 | [8,16] | 3 | 1 |
| quads | 11 | 11.0 | [10,20] | 1 | 1 |
| ham | 4 | 6.0 | [5,14] | 1 | 1 |
| glutes | 3 | 8.6 | [8,16] | 1 | 1 |
| calves | 4 | 4.0 | [4,14] | 1 | 1 |
| abs | 9 | 9.0 | [5,12] | 3 | 3 |
| **traps** | **0** | **0.0** | **[4,10]** | **0** | **0** |

- На 3 днях нет превышений над `volTarget`, но **трапеции в этом прогоне получили `dir = 0`, `wv = 0` (`wf.traps` в разреженном объекте `undefined` → 0)**. Именно поэтому `method.html` проверяет `weekFrequency >= 1` и `volTarget` для 10 групп **кроме `traps`** (`traps` проверяется на 4 днях, где `dir=12`). Это прямое следствие приоритета слотов сплита «Грудь и спина / Ноги и плечи / Бицепс и трицепс» и потолка 7–9 упражнений в дне.

**4 дня (`counts = [9, 9, 8, 8]`, минуты = `73, 63, 61, 51`):**
- `traps` уже на месте (`dir=12`, `wv=12`, `wf=2`), `lowFreq` (по `wf`) пуст.
- Но `wv` превышает номинальный верх `vt`: **плечи `20 > 18`**, **трицепс `17.5 > 16`**, **пресс `13 > 12`**, **трапеции `12 > 10`**.
- Плечи (`20 ≤ 18+2.01`) и трицепс (`17.5 ≤ 16+2.01`) проходят `method.html` из-за допуска `+2.01` (и `overHigh` tol=2); `traps` исключена из верхней проверки `method.html`. **Пресс `13 > 12` превышает и верх `vt`, и допуск `t1+2.01`** (при `overHigh` tol для `abs` = 0) — он получается в результате совместной работы добора длительности (`topUpForDuration`/`fitDay` для ≥50 минут) и добора слотов с `abs`. Это реальный компромисс между инвариантом «≥50 минут и 7–9 упражнений» и потолком пресса 12.
- Прямая частота `qcf` на 4 днях: у chest, shoulders, biceps, quads, ham, glutes, calves — по 1 р/нед (ниже RP 2–4), у abs 4, traps 2, back 1, triceps 1.

**Авто 5 дней (`splits5`, `counts = [8,8,8,8,8]`):**
- Минуты `daySeconds` зависят от цели и уровня (проверено `generator.html` при `sessionMinutes=90`): `mass` 51–71 мин, `strength` 51–87 мин, `relief` 50 мин, `maintain` 51–59 мин, `cut` 52–70 мин.
- Превышения `wv` над верхом legacy `volTarget` (`vt` без двухдневного среза): **спина 20.8 > 20**, **плечи 21 > 18** (даже сверх допуска `18+2.01`), **бицепс 23 > 16** (сверх допуска), **трицепс 27 > 16** (сверх допуска; при этом прямые трицепса `dir=15` внутри MAV `[6,16]` и `MRV [16,20]` — 27 получается именно из-за **+12 косвенных подходов** от жимов!), **пресс 15 > 12**. `minFreq` по `wf` = 1.
- Сверка с RP-лендмарками **по прямым подходам** на 5 днях при дефолтном профиле показывает ещё более важные компромиссы:
  - **грудь**: `dir = 19` и все 19 прямых подходов идут **в один день** (`perSession = [19,0,0,0,0]`, `qcf = 1`): это ниже RP-частоты `freq [2,4]`, выше сессионного ориентира `sessionMav` груди `[6,12]` и выше недельного верха `mav [6,16]` (хотя ещё ниже `mrv [16,24]`);
  - **ягодицы**: `dir = 0` прямых подходов (`glutes` не оказалось целевой `primaryMuscle` ни в одном из 40 выбранных упражнений дня C в этом прогоне — слот ягодиц отдал движение с `primaryMuscle` ham/quads или ягодичный слот уступил слотам без повторов `exId`); ягодицы получают лишь косвенные ~10.4 (`wv = 10.4`), причём `wf.glutes = 1` только из-за правила `a[m] >= 0.5` (у шарнирного движения `hinge` доля ягодиц 0.6, хотя `primaryMuscle` — задняя поверхность бедра, поэтому `qcf.glutes = 0`);
  - **плечи**: `dir = 17` при `wv = 21` и `qcf = 1` (ниже `freq` RP 3–6 для плеч).

Вывод: **5-дневный `splits5` — это тип (C), инженерный синтез**, а не дословный сплит Майка. Одновременные требования «нет повторов одного `exId` за неделю» + «7–9 упражнений и ≥50 минут в каждом дне» + «неубывающий `groupRank`/`PAT_RANK` и база → изоляция» + «никаких `chest+shoulders`» заставляют ставить много одногрупповых слотов в один день и вытеснять мелкие целевые группы (ягодицы, трапеции на 3 днях). Эти расхождения видны пользователю в предупреждениях (`warnings` содержит явные строки про частоту 1 р/нед vs RP 2–4 и про 7–9 упражнений vs 4–6 в гайде RP — их добавляет `app.js refreshQc()`).

### 6.2. Инженерный дефект `ProgramQuality.evaluate` в `engine.js` (`direct = 0`) и что с этим видит пользователь

По требованию задачи `engine.js` в этой итерации **не изменялся**. В результате проверки зафиксирована реальная особенность кода `ProgramQuality.evaluate`:

- В цикле по упражнениям накапливается локальный `directInDay[pm] += sets` (он верно записывается в `perMuscle[m].perSession`) и `perMuscle[m].indirect += sets * a[m]` для второстепенных мышц (`m !== pm`, `0 < a[m] < 1`), но **само поле `perMuscle[m].direct` в цикле не увеличивается и остаётся `0`**.
- Отсюда следуют нулевые/искажённые производные поля:
  - `qc.perMuscle[m].direct === 0` для всех 11 мышц (даже при `perSession = [19,0,0,0,0]`);
  - `qc.perMuscle[m].total` равен `indirect` (а не `direct + indirect`);
  - верхнеуровневое `qc.directSets === 0`;
  - `qc.directVsWeighted[m].direct === 0` (в `app.js` оно копируется из `qc.perMuscle[m].direct`), тогда как `indirect` тоже берётся из `perMuscle[m].indirect` (не полный косвенный объём), а **`weighted` (`DS.weekVolume`) и `weightedFrequency` (`DS.weekFrequency`) корректны**.
- Следствие в `qc.warnings` (и в UI): `ProgramQuality.evaluate` добавляет для каждой мышцы ложное предупреждение вида **«Прямой объём на «Грудь» (0 подх.) ниже стартового MEV (4)…»** (на 5-дневном примере `qc.warnings.length` достигал 25). Кроме того, отдельные корректные предупреждения про частоту `qcf = 1 < 2` смешаны с предупреждениями `app.js refreshQc()` по взвешенному объёму.
- **Что в `qc` достоверно и используется тестами:**
  - `qc.perMuscle[m].perSession` (массив длины `days.length` с точными прямыми подходами `primaryMuscle` в каждый день);
  - `qc.perMuscle[m].frequency` и `qc.frequency[m]` (число дней с `perSession > 0`, что явно проверяет `coach.html`);
  - `qc.totalSets`, `qc.avgSetsPerWorkout`, `qc.minutes`, `qc.rirAvg`, `qc.rirRange`, `qc.rpTargetDirect`, `qc.rpSetCap`, `levelFit`/`goalFit`/`recoveryFit`, `uncertainty`;
  - `qc.directVsWeighted[m].weighted` и `weightedFrequency` (`coach.html` проверяет структуру и `weighted >= 0`, `generator.html` отдельно помечает `direct=0` как известную инженерную особенность и проверяет `weighted`).
- **Как это выглядит в UI:** на экране `program` в блоке `details.qc-box` («Контроль качества программы») первая строка показывает «Подходов в неделю по плану: N, прямых на целевые мышцы: **0**», а ниже выводятся предупреждения из `qc.warnings`, включая ложные «0 подх. ниже MEV». Это **оставшаяся проблема интерфейса/ядра**, которую нужно честно знать: прямой объём по мышце сейчас надо смотреть по сумме `perSession` (или по строкам дней), а не по строке «прямых» в `qc-box`.
- **Точечное исправление на будущее** (вне текущего запрета менять `engine.js`): в `ProgramQuality.evaluate` внутри цикла по `d.items` добавить `if (perMuscle[pm]) perMuscle[pm].direct += sets;` и считать `indirect` согласованно с `VolumeCalculator`, а в `app.js` брать `qc.directVsWeighted[m].indirect` из пересчитанного значения. До этого исправления тесты намеренно опираются на `perSession`/`totalSets`/`weighted`.

### 6.3. 7–9 упражнений и 50–90 минут vs гайды RP (4–6 упражнений, 1–2 ч)

- Гайд RP Strength `video-beginners-intermediates-advanced` называет меньшее число упражнений за сессию (около 4–6) и ориентир длительности 1–2 ч у тренированных.
- В приложении legacy-контракт (`method.html`, `duration.html`, `site.html`) требует **7–9 упражнений в дне** (≥5 при сильно урезанном наборе `S.selected`), **≥50 минут** (`DS.MIN_SESSION = 3000` с) и **≤90 минут** (целевой потолок `balanceVolume` 75 мин, на `cut` 90 мин; `levels.sessionMax` 75 у новичка и 90 у среднего/продвинутого).
- На 5-дневном `splits5` в каждом дне ровно 8 упражнений; на legacy 2/3/4 авто-днях — 7–9 упражнений (на полном пуле `mass`: 2 дня `[8,9]`, 3 дня `[7,9,8]`, 4 дня `[9,9,8,8]`).
- Расчёт длительности: константы `D.METHOD.duration` **не существует**. Используется `DS.daySeconds(items) = Σ it.sets * (it.rest + 35)` (35 с — инженерная оценка времени выполнения одного подхода и смены веса/позиции). Длительность добирается подходами и упражнениями в границах `itemCap`/`volTarget`, **а не раздуванием отдыха** (`DS.restFor` и `D.RULES.schemes` не меняются: 240/150/120/90/60 с по таблице отдыха; у `relief` и `cut` явные 150/90 с).

### 6.4. Разгрузка `DeloadEngine` vs протокол Майка и `durationDays`

- `DeloadEngine` срезает подходы **на 40 % по умолчанию (диапазон 30–50 %)** с минимумом 1 подход и RIR ≥3, **не трогая `S.weights`**, тогда как muscle guides Майка предписывают снижение подходов к MV/MEV, веса в 1-й половине к весу 1-й недели мезоцикла и во 2-й половине до ½ этого веса при повторах ~½. Из-за округления `Math.round` при `cutPct:40` упражнение из 3–4 подходов всё равно уходит на 2 подхода (срез 33–50 %), но упражнение из 5 подходов идёт на 3 (`cutSetsFor(5,40)=3`), а не на 2 подхода MEV.
- Вариант Майка **C** (½ объёма и −50 % веса при суставных болях) сознательно **не применяется автоматически к болезненному движению**: боль обрабатывается через `S.pain` и замену упражнения (`ignore_pain` в `neverAuto`). 4 варианта A/B/C/D предлагаются пользователю в `data.options` сценария Г, а не исполняются как безусловный скрипт.
- Поля `durationDays:7` и `deloadRecheckDays:7` существуют в данных, но автостарт разгрузки по календарю запрещён (`neverAuto` `deload_by_calendar_only`); старт — только по сигналам `FatigueAnalyzer`/`RecoveryMonitor` или вручную кнопкой в настройках (`startDeload`).

### 6.5. Отказ от авто-подходов и авто-повышения веса через `AdaptationEngine` — строже статьи Майка о подходах

- Статья Майка `in-defense-of-set-increases-within-the-hypertrophy-mesocycle` защищает добавление подходов внутри мезоцикла при хорошей переносимости и отсутствии признаков снижения производительности.
- Приложение сознательно **консервативнее и безопаснее для неподготовленного пользователя**: `landmarks.autoVolumeGrowth:false`, `mrvIsTarget:false`, а `auto.neverAuto` включает `increase_volume`, `add_sets`, `auto_mrv_target`, `replace_anchor_on_stall`, `overwrite_manual_weight`. Пользователь может **вручную** увеличить объём (пересборкой/редактором дня/пользовательскими решениями), но автоматика сама подходы не добавляет.
- Точное поведение кода `engine.js` (проверено прямой пробой):
  - `applyDecision(state, {kind:'increase_weight', ...})` → возвращает **`false`**, `S.program.days` и `S.weights` **не меняются**.
  - `applyDecision(state, {kind:'increase_volume'})` и `{kind:'add_sets'}`: эти две строки **не входят** в внутренний массив `ADAPT_KINDS` (17 разрешённых имён kind для нормализации), поэтому `normDecision` приводит их к `kind:'no_change'` до проверки в `applyDecision`. В итоге `applyDecision` возвращает **`true`**, но **план, подходы и веса не меняются вообще** (`no_change`). Тест `coach.html` проверяет здесь главное — отсутствие роста подходов/веса и наличие ключей в `neverAuto` — а не значение `true`/`false`. Внешний вызов `raisesVolume` (`DSE.raisesVolume`) для `{kind:'increase_volume'}`/`{kind:'add_sets'}`/`{kind:'auto_mrv_target'}` возвращает `true` и используется в фильтрах `afterWorkout`.
  - `applyDecision` для `reduce_volume` с `setsDelta:1` возвращает `true` и реально снижает `it.sets` (`4 → 3`, в рамках защитных минимумов `minSets`).
- **Важное различие двух контуров изменения веса (чтобы не вводить в заблуждение):**
  1. Контур **двойной прогрессии после тренировки** (`DS.finishSession` → `DSE.ProgressionEngine.decide`): при успешном выполнении верхней границы с нужным RIR решение `ProgressionEngine` имеет `action:'bump'` — и **legacy-логика `finishSession` обновляет рабочий вес `S.weights[exId].w` вверх** (и `S.progress[exId]` с `targetR`), если вес не `manual`. Это проверено `adaptive.html` (`bump` меняет `S.weights` вверх).
  2. Контур **решений адаптации** `AdaptationEngine` (`increase_weight` как `kind` адаптации): через `applyDecision` и `auto`-режим **никогда не повышает вес автоматически**. В `recommend` такая рекомендация ждёт явного нажатия «Применить» (`applyRecommendation`), и даже тогда не перезаписывает `manual:true` вес. В `manual` просто пишется в журнал.
  Итог: вес вверх возможен только по явному критерию двойной прогрессии (выполнен весь план на верхе повторов с целевым запасом) или по подтверждению пользователя; «сам по себе» от адаптивного тренера вес не растёт.

### 6.6. RPE ↔ RIR: расширение шкалы Zourdos и режимы отображения

- Исследование Helms et al. (2020, `helms-2020-autoreg`) и шкала RPE Зурдоса (`Zourdos`) в классической форме описывают RPE 6–10 (RPE 10 = 0 RIR, RPE 9 = 1 RIR, RPE 8 = 2 RIR … RPE 6 = 4 RIR).
- В `engine.js` функция `rpeToRir(rpe)` реализована как `clamp(Math.round(10 - rpe), 0, 10)` (и `rirToRpe` = `clamp(10 - rir, 0, 10)`). Это **инженерное расширение линейной формулы до диапазона 0–10** ради устойчивости к любым числовым входам: `rpeToRir(0) = 10`, `rpeToRir(12) = 0` (значения вне реальной шкалы RPE). Пользовательский ввод `setSetRpe` при этом клампится в **1..10**, поэтому в штатном вводе `rpeToRir` даёт значения **0..9** (RPE 1 → RIR 9, что уже ниже классического потолка Zourdos RPE 6 = 4 RIR — ещё одно допущение линейной экстраполяции, о котором нужно знать).
- `effRir(s)` сначала смотрит явный `s.rir` (если это число), и только при его отсутствии переводит `s.rpe`. Это правильно: не стоит переписывать прямо измеренный RIR производной от RPE.
- `WorkoutLogger.cleanSet` **не создаёт `rir` из `rpe`** — в записи истории остаётся только то, что реально ввёл пользователь. Поэтому при неполном вводе RIR/RPE `UserProfile`/`ProgressionEngine` помечают оценку интенсивности неполной (`uncertainty`: «В N последних тренировках запас (RIR/RPE) не вводился — оценка интенсивности неполная»).
- В UI кнопки RIR под подходами видны при `rirEnabled !== false` (режим `minimal` — компактно, `extended` — с подсказкой шкалы). Кнопки **RPE** (`rpeRowHtml`, `.rpebtn`) показываются **только при `rirEnabled !== false` И `rirMode === 'extended'`** (переключатели в настройках «Компактно» / «С подсказкой»). При `rirEnabled === false` ни `RIR`, ни `RPE`-ряд в тренировке не выводятся, а все подписи с аббревиатурой `RIR` проходят через `txtNoRir`/`escNr` и не содержат букв `RIR` во всём `#app.textContent` (проверено тестами).

### 6.7. Справочная RIR-волна `mesocyclePlan` и несовпадение `levels.rirStart` с `it.rir`

- В `levels.beginner` заданы `rirStart:4, rirEnd:2, itRirCap:2`, в `rirWaves.beginner` первое значение волны равно `4` (`[4,3,3,2,2,2,3,3]`).
- Но плановый `it.rir` в `S.program.days` по legacy-инварианту обязан быть **целым числом 0..3** (`method.html`, `gen`). Поэтому при `levels.beginner.rirStart = 4` фактический плановый `it.rir` у новичка начинается в безопасных рамках плана (обычно `2` — пол `itemRirFloor:2`, и не выше `itRirCap:2` / верхнего legacy предела 3), а **волна RIR мезоцикла `4→3→…→2` хранится только справочно** в `S.program.mesocyclePlan` (`level`, `weeksRange`, `rirWave`, `startRir`, `deloadAfter:true`, `note` с пометкой «Справочная…») и объяснениях. Она **не перезаписывает `it.rir` автоматически неделя за неделей**.
- При возврате после перерыва `targetRir` в активной тренировке может подниматься до 4 (`steps.returnRirWeek1:[4,5]`) через `entry.targetRir` в `startSession`/`beforeWorkout`, не ломая диапазон `it.rir` 0..3 в самом сохранённом шаблоне дня.

### 6.8. Инвентарь `S.equipment` и пул `pool()` — инвентарный fallback

Проверенная пробой механика (`app.js`):
- `pool()` возвращает `S.selected.map(byId).filter(ex => ex && isPainFree(ex))` — то есть **фильтрует по выбранным пользователем упражнениям `S.selected` и отсутствию боли `S.pain`**, но **не по `S.equipment` напрямую**.
- Функция `isAvailable(ex)` (`S.equipment.indexOf(ex.eq) !== -1`) вызывается точечно: при посеве сохранённых якорей (`seedAnchors`), в конструкторе/замене (`manualSwapItem`, `regenerateDay` и проверках доступности свапа), а `AdaptationEngine.swapCandidate` проверяет `state.equipment` сам. Но базовый добор слотов внутри `buildSplitDay`/`topUpForDuration` опирается на `pool()` (`S.selected`).
- Реальная проба: при полном `S.selected` (все 160 упражнений) и переключении `S.equipment = ['bodyweight']` + `generateProgram({fresh:true})` генерируется план на **3 дня (7, 9, 8 упражнений)**, включающий упражнения с `eq` = **`barbell`, `dumbbell`, `bodyweight`, `machine`, `cable`**.
- Практический смысл: приложение считает `S.selected` источником истины о том, «что пользователь умеет и хочет делать» (онбординг и выбор упражнений фильтруют список по инвентарю при выборе). Если пользователь потом **сузил инвентарь в настройках, но не пересмотрел `S.selected`**, в программе могут остаться упражнения на недоступном теперь оборудовании. При этом ручные/авто замены (`manualSwapItem`, `swapCandidate`) уже фильтруют кандидатов по `isAvailable`. Рекомендация на будущее: при смене `S.equipment` либо сужать `S.selected` (с подтверждением пользователя или прозрачным списком скрытых упражнений), либо делать `pool()` строго пересечением `S.selected ∩ isAvailable` с явным предупреждением о нехватке движений.

### 6.9. Стартовые веса, отсутствие 1ПМ-диагностики и поле `profile.strength`

- Приложение **не проводит тест 1ПМ** и не вычисляет персональный максимум из текста.
- Поле `S.profile.strength` (подпись в UI «Силовые ориентиры (например, жим 80×5)») хранится и используется в `UserProfile` как факт заполненности (`strength` в `inputs`); если оно пусто, добавляется `uncertainty`: «Силовые ориентиры в профиле не заполнены — веса не рассчитываются из предполагаемого 1ПМ». Даже при заполненном тексте веса **не рассчитываются** из выдуманного 1ПМ.
- Рабочий вес берётся из `S.weights[exId].w` (если задан пользователем или историей), иначе из каталожной константы `D.DEFAULT_W[ex.eq]` (стартовые веса инвентаря по умолчанию, не «персональный 1ПМ»); для веса тела (`isBodyweightLike` / `eq === 'bodyweight'`) рабочий вес `0` и прогресс идёт по повторам. При отсутствии заданных весов в `uncertainty` явно пишется: «Для K из N позиций рабочий вес ещё не задан — используются стартовые веса инвентаря по умолчанию, а не личный максимум».

### 6.10. Неполнота данных, `uncertainty` и защита от одного симптома

- Не вся неопределённость превращается в пессимистичный диагноз:
  - `ProgressionEngine.decide` при `doneRows: []` → `{action:'none', state:'insufficient'}` (никаких повышений и откатов по пустым данным).
  - `RecoveryMonitor.evaluate` при пустой истории → `code:'normal', score:0` и непустой массив `missing` с перечнем того, каких данных не хватает.
  - Код `insufficient` выставляется не по одному симптому: `recovery.insufficientScore = 3` и `insufficientSignals = 2` — требуется и порог балла, и минимум 2 независимых типа сигналов (`signalKinds >= 2`) либо подтверждённая рекомендация `FatigueAnalyzer`. Одиночный низкий балл восстановления (`recovery:2`) даёт `signalKinds:1` и **не** переводит состояние в `insufficient`.
  - `recovery.krepaturaRequired: false` — крепатура необязательна и её отсутствие само по себе не считается недовосстановлением; `singleMetricDecision: false` — запрет решения по одному биомаркеру; `signals.maxFactorsPerDecision: 2` — ограничение числа одновременно учитываемых факторов в одном решении (чтобы не вываливать пользователю десяток правок сразу).

### 6.11. Прочие инженерные ограничения и компромиссы

- **Пороги `FatigueAnalyzer`, `RecoveryMonitor` и `signals`/`adaptation`** (`underSessionsMin:2`, `stallSessionsMin:4`, `possibleStallSessions:3`, `breakDays:14`, баллы усталости 2/1/2/1, `recommendScore:4`, `postponeDays:5`, `postponeWorkouts:2`) — инженерная настройка приложения на основе принципов RP/Helms («не решать по одной тренировке»), а не дословные числа из конкретной статьи Майка (исключение — сессионный MAV спины 4–12 и недельные MRV спины по частоте из Help Center).
- **`sessionMav` и индивидуальные стартовые лендмарки**: стартовый рабочий объём зависит от `levels.startFraction` и `mrvShare` (это наша инженерная интерпретация слов Майка «начинать ближе к MEV для новичков, к середине MAV для продвинутых»), а `mrv` клампится границами таблицы `muscles[m].mrv[1]`. `refineFromMesocycle` требует ≥2 завершённых мезоциклов (`confidenceMinMesocycles:2`, `mesoRefineMinCycles:2`) и хранит историю не более `mesocyclesMax:24` мезоциклов (FIFO-ограничение: очень старые мезоциклы вытесняются).
- **Кастомные дни**: `customDaysPlan()`/`ensureCustomDays()` нормализуют длины массива до `daysPerWeek` (ключи `'ABCDE'[i]`), `customDayName` склеивает названия через `' · '` (например `«Бицепс · Трицепс · Пресс»`); группа `arms` раскрывается в `biceps` и `triceps` (поэтому миграция старого «Руки» даёт `'Бицепс · Трицепс'`, проверено `builder.html`). `builderValid()` блокирует кнопку «Собрать по группам» (`disabled`), если в custom-режиме есть день с пустым `groups`.
- **Суперсеты и круговой метод не включены**: хотя сайт Тимко их описывает для рельефа/похудения, приложение ведёт обычные подходы по одному упражнению; «Сушка» — силовая схема рельефа (`3×12–15` база с отдыхом 150 с, `3×12–20` изоляция с отдыхом 90 с, объём не срезается), а жиросжигание описано текстовой рекомендацией `D.RULES.cutCardio` (дефицит калорий + 10–20 мин ходьбы 5,5–6 км/ч, пульс 120–140 после силовой). Кардио-таймера/трекера шагов в приложении нет.
- **Журналы и история ограничены по размеру** (FIFO): `adaptLog` ≤ 300, `painLog` ≤ 300, `planHistory` ≤ 40, `mesocycles` ≤ 24, `history` ≤ 500 тренировок. Старые снимки плана и записи журналов со временем вытесняются; перед очисткой браузера нужен экспорт JSON (`Настройки → Экспорт данных`).
- **Восстановление версии плана** (`DS.restorePlanVersion`) меняет только `S.program.days` (с сохранением активной разгрузки), не откатывая веса и историю — это осознанная защита от потери фактических тренировок.
- **Локальность и хранение:** данные только в `localStorage` под ключом `'disciplina.v1'` (без сервера и синхронизации между устройствами; приватность — плюс, риск потери при очистке данных сайта — минус, смягчается экспортом/импортом JSON и бэкапом битого JSON в ключ `'disciplina.v1.corrupt.<timestamp>'`). Режим демо (`#demo`, `#demo-pick`, `#demo-session`) срабатывает только на пустых данных — поэтому тестовые URL `builder`, `archive`, `audit`, `smoke`, `sheet` запускаются с `#demo` (см. таблицу §8).

---

## 7. Источники и атрибуция (все 51 записей `D.METHOD.rp.sources`)

Массив `D.METHOD.rp.sources` содержит **ровно 51 объект** `{ id, url, author, kind, note }` (поля `canonical` в объектах `sources` нет — канонические URL ниже приведены отдельной колонкой/строкой там, где они отличаются от `url`).

Распределение по `kind`:
- `mike` — **19**: 16 материалов с JSON-LD `"author": "Dr. Mike Israetel"` + 2 гайда с JSON-LD `"author": "Dr. Mike Israetel and RP Strength"` (`guide-chest-hypertrophy-training-tips` и `guide-bicep-hypertrophy-training-tips`) = **18 статей/гайдов Майка**, плюс **1 компиляция** `dr-mike-israetel-compilation` (посты Майка, сборник оформлен **Nick Shaw** — отдельная пометка, не приравнивается к обычной статье с JSON-LD авторства Майка).
- `book` — **2**: *Scientific Principles of Hypertrophy Training* (`Israetel M., et al.`) и *The Muscle and Strength Pyramid: Training* (`Helms E., Morgan A., Greystar C.`). В `sources` поле `url` пустое (`''`) — это **книги, а не прочитанные веб-страницы**; номера страниц и дословные цитаты не выдумываются.
- `rp_guide` — **4**: материал RP `video-beginners-intermediates-advanced` (видимого byline в тексте нет; в JSON-LD указан `Hotan Mazrouee`, поэтому автор в `sources` честно записан как `гайд RP Strength`, а не Майк и не безусловно Hotan), официальный канал `RP Strength (YouTube)` (`yt-rp-channel`) и 2 статьи **RP Strength Help Center** (`RP Strength Help Center`: 4 критерия замены упражнения `44224213235479` и MAV/MRV спины `32433434201879`).
- `rp_example` — **3** (примеры программ, не предписания): `rp-example-beginner-home` (JSON-LD `Dr. Mel Davis, PhD [@regressive_underload on Instagram]`) и 2 с JSON-LD `Hotan Mazrouee` (`rp-example-thor`, `rp-example-split`).
- `rp_other` — **9, НЕ Майк**:
  - `Trevor Fullbright` — **6**: `autoregulation-101`, `return-to-gym-guide` (**не путать с `gym-return-guide` Майка!**), `your-training-split-doesn-t-matter`, `when-should-you-switch-exercises`, `training-fat-loss-vs-muscle-gain`, `intensity-techniques-for-maximum-mass`;
  - `Hotan Mazrouee` — **1**: `20-min-workout` (в `sources` записан канонический URL `video-guides/time-efficient-workouts-science-backed-20-minute-plan`);
  - `Nick Harden` — **1**: `how-hard-are-you-really-training`;
  - `Tiago Vasconcelos` — **1**: `many-days-train-per-week` (в JSON-LD `Tiago Vasconcelos, RP Research Editor`).
- `helms` — **1**: `helms-2020-autoreg` — `Helms ER et al.` (2020), *Autoregulation in Resistance Training*, `https://pmc.ncbi.nlm.nih.gov/articles/PMC7706636/`, DOI `10.2478/hukin-2020-0011`.
- `timko` — **13**: `timko-1`…`timko-13`, автор `Тимко / tvoytrener.com` — те же 13 статей, что перечислены в строках 8–20 файла `МЕТОДИКА-tvoytrener.md` (legacy-слой 10 %, при конфликте уступает RP).

### Явные оговорки о проверке источников

1. **Canonical URL:** при сверке сохранённых HTML страниц с записанными в `sources` `url` расхождение canonical найдено ровно у одного материала — `video-beginners-intermediates-advanced`:
   - в `sources` записано: `https://rpstrength.com/blogs/videos/how-beginners-intermediates-advanced-lifters-should-train-differently`
   - фактический `<link rel="canonical">`: `https://rpstrength.com/blogs/videos/how-beginners-intermediates-and-advanced-lifters-should-train-differently` (с `-and-` между `intermediates` и `and`).
   Оба адреса ведут на этот материал, canonical приведён выше и в строке таблицы. У `20-min-workout` в `sources` уже стоит канонический URL раздела `video-guides` (не `articles`).
2. **YouTube напрямую не транскрибировался:** отдельные видео канала `https://www.youtube.com/@RenaissancePeriodization` (`yt-rp-channel`) **не скачивались и не транскрибировались**. Материал с канала учитывается только косвенно — через веб-страницы/текстовые гайды RP Strength на сайте (в том числе страницу `video-beginners-intermediates-advanced`, размещённую в блоге). Никакие утверждения не цитируются как «дословно сказано Майком в видео №…».
3. **HTTP 403 при проверке:** сайты **`3dmusclejourney.com`** (3DMJ — связан с Eric Helms) и **`muscleandstrengthpyramids.com`** вернули **HTTP 403** при попытке обращения. Поэтому они **не цитируются как прочитанные веб-источники** и их URL не включены в `sources` как прочитанные статьи. Книга *The Muscle and Strength Pyramid: Training* указана как книга (`book-helms-pyramid`, `url: ''`) без ссылок на недоступные страницы.
4. **Книги:** *Scientific Principles of Hypertrophy Training* и *The Muscle and Strength Pyramid: Training* — печатные/электронные книги (`kind: 'book'`), а не статьи; в `sources` у них `url: ''`, и в объяснениях на них нельзя ссылаться с выдуманным номером страницы или «по ссылке».
5. **Авторство в `sources` и в UI/объяснениях:** `rp_other` (Trevor Fullbright, Hotan Mazrouee, Nick Harden, Tiago Vasconcelos), Help Center (`RP Strength Help Center`), примеры (`Dr. Mel Davis` / `Hotan Mazrouee`), `rp_guide` без byline (`гайд RP Strength`, в JSON-LD Hotan Mazrouee) и компиляция Nick Shaw **не подписываются как «Dr. Mike Israetel»**.

### Полный реестр 51 источника (из `D.METHOD.rp.sources` текущей сборки)

| № | `id` | `kind` | Автор (JSON-LD / byline / книга) | URL в `sources` / canonical | Примечание и оговорки |
|---:|---|---|---|---|---|
| 1 | `guide-chest-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel and RP Strength | `https://rpstrength.com/blogs/articles/chest-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 2 | `guide-back-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/back-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 3 | `guide-quad-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/quad-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 4 | `guide-glute-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/glute-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 5 | `guide-hamstring-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/hamstring-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 6 | `guide-side-delt-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/side-delt-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 7 | `guide-front-delt-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/front-delt-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 8 | `guide-rear-delt-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/rear-delt-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 9 | `guide-bicep-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel and RP Strength | `https://rpstrength.com/blogs/articles/bicep-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 10 | `guide-triceps-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/triceps-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 11 | `guide-calf-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/calf-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 12 | `guide-trap-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/trap-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 13 | `guide-ab-hypertrophy-training-tips` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/ab-hypertrophy-training-tips` | Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка. |
| 14 | `training-volume-landmarks-muscle-growth` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/training-volume-landmarks-muscle-growth` | Статья/гайд Dr. Mike Israetel (JSON-LD author). |
| 15 | `progressing-for-hypertrophy` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/progressing-for-hypertrophy` | Статья/гайд Dr. Mike Israetel (JSON-LD author). |
| 16 | `complete-hypertrophy-training-guide` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/complete-hypertrophy-training-guide` | Статья/гайд Dr. Mike Israetel (JSON-LD author). |
| 17 | `in-defense-of-set-increases-within-the-hypertrophy-mesocycle` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/in-defense-of-set-increases-within-the-hypertrophy-mesocycle` | Статья/гайд Dr. Mike Israetel (JSON-LD author). |
| 18 | `gym-return-guide` | `mike` | Dr. Mike Israetel | `https://rpstrength.com/blogs/articles/gym-return-guide` | Статья/гайд Dr. Mike Israetel (JSON-LD author). |
| 19 | `dr-mike-israetel-compilation` | `mike` | посты Майка в компиляции Nick Shaw | `https://rpstrength.com/blogs/articles/dr-mike-israetel-compilation` | Компиляция постов Майка Исраэтела; сборник оформлен Nick Shaw. Источник вариантов A/B/C/D и постов Майка; сам сборник оформлен Nick Shaw. |
| 20 | `book-spht` | `book` | Israetel M., et al. | — (книга, URL в `sources` не задан) | Книга Scientific Principles of Hypertrophy Training (Israetel et al.): 6 принципов тренировки. Номера страниц и дословные цитаты не выдумываются. |
| 21 | `video-beginners-intermediates-advanced` | `rp_guide` | гайд RP Strength | `https://rpstrength.com/blogs/videos/how-beginners-intermediates-advanced-lifters-should-train-differently`<br>Canonical: `https://rpstrength.com/blogs/videos/how-beginners-intermediates-and-advanced-lifters-should-train-differently` | Материал от 16.04.2026: видимого byline в тексте нет (в JSON-LD указан Hotan Mazrouee, canonical с «-and-»). YouTube-видео канала @RenaissancePeriodization напрямую не транскрибировались. |
| 22 | `yt-rp-channel` | `rp_guide` | RP Strength (YouTube) | `https://www.youtube.com/@RenaissancePeriodization` | Официальный канал RP Strength; отдельные видео напрямую не транскрибировались. |
| 23 | `rp-example-beginner-home` | `rp_example` | Dr. Mel Davis, PhD [@regressive_underload on Instagram] | `https://rpstrength.com/blogs/articles/beginner-at-home-training-program` | пример программы RP, не предписание новичку |
| 24 | `rp-example-thor` | `rp_example` | Hotan Mazrouee | `https://rpstrength.com/blogs/video-guides/transform-your-body-like-thor-full-scientific-workout-plan` | пример программы RP, не предписание новичку |
| 25 | `rp-example-split` | `rp_example` | Hotan Mazrouee | `https://rpstrength.com/blogs/video-guides/how-to-build-a-training-split-that-actually-works` | пример программы RP, не предписание новичку |
| 26 | `hc-exercise-swap` | `rp_guide` | RP Strength Help Center | `https://help.rpstrength.com/hc/en-us/articles/44224213235479` | 4 критерия замены упражнения и боль как безусловный повод для замены. |
| 27 | `hc-back-session-mav` | `rp_guide` | RP Strength Help Center | `https://help.rpstrength.com/hc/en-us/articles/32433434201879` | Сессионный MAV спины 4–12 и недельный MRV спины в зависимости от частоты (~20 при 2, ~25 при 3, ~30 при 4, до ~35 при 5–6 днях). |
| 28 | `autoregulation-101` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/autoregulation-101` | Не Майк: автор по JSON-LD Trevor Fullbright. |
| 29 | `return-to-gym-guide` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/return-to-gym-guide` | Не Майк: Trevor Fullbright. Не путать с gym-return-guide Майка. |
| 30 | `your-training-split-doesn-t-matter` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/your-training-split-doesn-t-matter` | Не Майк: Trevor Fullbright. |
| 31 | `20-min-workout` | `rp_other` | Hotan Mazrouee | `https://rpstrength.com/blogs/video-guides/time-efficient-workouts-science-backed-20-minute-plan` | Не Майк: Hotan Mazrouee (канонический URL video-guides). В `sources` уже записан канонический URL раздела `video-guides`. |
| 32 | `how-hard-are-you-really-training` | `rp_other` | Nick Harden | `https://rpstrength.com/blogs/articles/how-hard-are-you-really-training` | Не Майк: Nick Harden. |
| 33 | `many-days-train-per-week` | `rp_other` | Tiago Vasconcelos | `https://rpstrength.com/blogs/articles/many-days-train-per-week` | Не Майк: Tiago Vasconcelos (в JSON-LD «Tiago Vasconcelos, RP Research Editor»). |
| 34 | `when-should-you-switch-exercises` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/when-should-you-switch-exercises` | Не Майк: автор по JSON-LD Trevor Fullbright. |
| 35 | `training-fat-loss-vs-muscle-gain` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/training-fat-loss-vs-muscle-gain` | Не Майк: автор по JSON-LD Trevor Fullbright. |
| 36 | `intensity-techniques-for-maximum-mass` | `rp_other` | Trevor Fullbright | `https://rpstrength.com/blogs/articles/intensity-techniques-for-maximum-mass` | Не Майк: автор по JSON-LD Trevor Fullbright. |
| 37 | `helms-2020-autoreg` | `helms` | Helms ER et al. | `https://pmc.ncbi.nlm.nih.gov/articles/PMC7706636/` | Helms ER et al. (2020), DOI 10.2478/hukin-2020-0011: авторегуляция RPE/RIR. Конверсия RPE↔RIR (10−RPE) расширяет шкалу Zourdos (6–10) до 0–10 — инженерное допущение. |
| 38 | `book-helms-pyramid` | `book` | Helms E., Morgan A., Greystar C. | — (книга, URL в `sources` не задан) | Книга The Muscle and Strength Pyramid: Training (Helms et al.). Сайт muscleandstrengthpyramids.com вернул 403 при проверке — как прочитанный веб-источник не цитируется; 3dmusclejourney.com также дал 403 и не цитируется как прочитанный. |
| 39 | `timko-1` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/sostavit_programmy_trenirovok.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 40 | `timko-2` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/trenirovki_massa.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 41 | `timko-3` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/poriadok_upragnenii.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 42 | `timko-4` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/kolichestvo_upragneniy.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 43 | `timko-5` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/otdih_megdy_podhodami.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 44 | `timko-6` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/fiziologua/kolichestvo_trenerovok.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 45 | `timko-7` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/fiziologua/kak_chasto_trenirovatsia.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 46 | `timko-8` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/fiziologua/izmenenie_vesa_snariadov.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 47 | `timko-9` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/fiziologua/trenirovochniy_plan.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 48 | `timko-10` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/meniat_programmu_trenirovok.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 49 | `timko-11` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/periodizacia.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 50 | `timko-12` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/razdelnii_metod.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |
| 51 | `timko-13` | `timko` | Тимко / tvoytrener.com | `https://tvoytrener.com/metodiki_obhcie/kak_podobrat_ves.php` | Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP. |

---

## 8. Фактические результаты тестирования

Прогон выполнен **последовательно** (один headless Chrome за раз, изолированный временный `--user-data-dir` на каждый запуск, который удаляется сразу после дампа DOM) через локальный HTTP-сервер `http://127.0.0.1:8786/` и скрипт `run-batch.sh` (`--headless=new --virtual-time-budget=120000 --dump-dom`). GUI Chrome пользователя не запускался и не останавливался.

Канонический список **15 URL** (важно: для страниц, работающих на демо-данных или открывающих `index.html` в `iframe`, хеш `#demo` задан на внешнем URL, а внутренний `iframe.src` у legacy-страниц указывает на `../index.html#demo`):

| № | URL (относительно `http://127.0.0.1:8786/`) | `document.title` | Результат `RESULT` в `#out` | Проверки (факт из `#out`) | Счётчики случайности/confirm |
|---:|---|---|---|---|---|
| 1 | `dev/coach.html` | `PASS` | `RESULT PASS (passed 339/339, Math.random calls: 0, confirm calls: 0)` | **339 / 339** | `Math.random` = 0, `confirm` = 0 (перехвачены страницей; внутренние `wRand`/`wConf` тоже 0) |
| 2 | `dev/generator.html` | `PASS` | `RESULT PASS (passed 229/229, Math.random calls: 0, confirm calls: 0)` | **229 / 229** | `Math.random` = 0, `confirm` = 0 (`wRand`/`wConf` = 0); проверяется также `wConf`/`wRand` = 0 на DOM-сеттерах |
| 3 | `dev/adaptive.html` | `PASS` | `RESULT PASS (passed 109/109, Math.random calls: 0, confirm calls: 0)` | **109 / 109** | `Math.random` = 0, `confirm` = 0 |
| 4 | `dev/site.html` | `PASS` | `RESULT PASS` | **67** строк `OK` (0 `FAIL`) | не инструментируется страницей; статически `Math.random` в коде приложения = 0 |
| 5 | `dev/pick.html` | `PASS` | `RESULT PASS` | **16** строк `OK` (0 `FAIL`) | аналогично |
| 6 | `dev/method.html` | `PASS` | `RESULT PASS` | **176** строк `OK` (0 `FAIL`) | аналогично |
| 7 | `dev/duration.html` | `PASS` | `RESULT PASS` | **37** строк `OK` (0 `FAIL`) | аналогично |
| 8 | `dev/order.html` | `PASS` | `RESULT PASS` | **9** строк `OK` (0 `FAIL`) | аналогично |
| 9 | `dev/onb.html` | `PASS` | `RESULT PASS` | **24** строк `OK` (0 `FAIL`) | аналогично |
| 10 | `dev/builder.html#demo` | `PASS` | `RESULT PASS` | **49** строк `OK` (0 `FAIL`) | аналогично |
| 11 | `dev/archive.html#demo` | `PASS` | `RESULT PASS` | **26** строк `OK` (0 `FAIL`) | аналогично |
| 12 | `dev/audit.html#demo` | `PASS` | `RESULT PASS` | **11** строк `ok` + `tap<36: none` (0 `FAIL`) | аналогично; выполняется в окне headless Chrome (`scrollW=clientW=500` в выводе — минимальная ширина окна headless Chrome для документа верхнего уровня) |
| 13 | `dev/audit390.html` | `PASS` | `RESULT PASS (390px)` | **23** строки `ok` (0 `FAIL`), `scrollW=390 clientW=390` и тап-таргеты на каждом маршруте | аналогично; реальные 390 px во встроенном `iframe` шириной 390 px (поддерживает и `?w=320`) |
| 14 | `dev/smoke.html#demo` | `PASS` | `RESULT PASS` | **19** строк `OK` (0 `FAIL`) | аналогично |
| 15 | `dev/sheet.html#demo` | `PASS` | `RESULT PASS` | **7 диагностических строк + `RESULT PASS`** (всего **8** непустых строк; 0 `FAIL`): `sheet h=…` (высота шторки), `drag y=…`, `snapback: sheet=true y=0`, `flick close: sheetGone=true uiSheet=false`, `tap close: sheetGone=true`, `view: first="view" same="view still" next="view"`, `rest: first="rest" second="rest noin"` | аналогично |

Итого: **15 из 15 страниц PASS** (`title='PASS'`, `RESULT PASS`, `fails=0` у каждой):
- три движковые страницы — **677 / 677** утверждений по их внутренним счётчикам (`coach` 339/339 — 339 строк `OK`; `adaptive` 109/109 — 109 строк `OK`; `generator` 229/229 — 223 строки `OK` + 6 строк `INFO` диагностических замеров длительностей/объёмов, которые входят в счётчик `passed` страницы);
- остальные 11 страниц с префиксными строками — **457 строк `OK`/`ok`** и 0 строк `FAIL`: `site` 67 + `pick` 16 + `method` 176 + `duration` 37 + `order` 9 + `onb` 24 + `builder` 49 + `archive` 26 + `audit` 11 (`ok`, плюс отдельная информационная строка `tap<36: none`) + `audit390` 23 (`ok`) + `smoke` 19 = **457**;
- `sheet.html#demo` — 7 диагностических строк шторки (все ожидаемые булевы флаги `true`/значения совпадают) и `RESULT PASS`.
Всего в дампах `#out` насчитывается **1128 строк с префиксом `OK`/`ok`** и **1142 непустые не-`RESULT` строки** (включая 6 `INFO` в `generator`, `tap<36: none` в `audit` и 7 диагностических строк в `sheet`). Суммы посчитаны прямым разбором `<pre id="out">` DOM-дампов прогона.

Статическая проверка кода приложения:
- `Math.random` — **0 вхождений** в каждом из файлов `data.js`, `engine.js`, `app.js`, `ui.js` (а также `index.html`, `sw.js`, `app.css`). В `dev/*.html` счётчики `Math.random` допустимы и используются только для подсчёта обращений к стандартному `Math.random` из тестового харнесса.
- `confirm(` — **ровно 1** в `app.js` (`app.js:1763`, `finishSession` при 0 выполненных подходах) и **ровно 2** в `ui.js` (`ui.js:1927` `cancelSession`, `ui.js:1997` сброс всех данных `reset`). В `start`/`startSession`, `setDays`, `profileCycle`, `togglePriority`, `setAutoMode`, `setLevel`, `applyRecommendation`, `dismissRecommendation`, `restorePlanVersion`, `addPain`/`clearPain`/`toggleEntryPain`/`toggleHistPain`, `setSetRpe`/`setSetRir`, `refreshPlan`/`regen`/`regenDay`, `keepBlock`, `setRirMode`/`toggleSetting` вызовов `confirm` нет (подтверждено `coach`/`gen` счётчиком `confirm calls: 0`).

### Почему важен запуск с `#demo` для пяти страниц

Канонический список 15 URL в спецификации задаёт хеш `#demo` ровно на пяти страницах: `dev/builder.html#demo`, `dev/archive.html#demo`, `dev/audit.html#demo`, `dev/smoke.html#demo`, `dev/sheet.html#demo`. Демо-режим приложения (`index.html#demo`, `#demo-pick`, `#demo-session`) наполняет хранилище демонстрационными данными только когда оно пустое, а тестовые страницы рассчитаны на этот канонический стартовый контекст.

Проверено фактическими прогонами на одной и той же сборке:
- Прогон того же списка **без `#demo`** у этих пяти URL дал **5 × `NOT_PASS`** из 15: `builder` завершился с `title='ERROR'` и строкой `FAIL в настройках есть сборка дней`; `archive`, `audit` и `smoke` не записали `RESULT` в `#out` (`#out` пустой, `title` остался исходным `archive`/`audit`/`smoke`); `sheet` остановился с `title='sheet drag'` без `RESULT PASS`. Остальные 10 страниц прошли (`PASS`).
- Прогон **канонического списка с `#demo`** дал **15 / 15 `PASS`** (`title='PASS'`, `RESULT PASS`, `fails=0` у каждой страницы).
