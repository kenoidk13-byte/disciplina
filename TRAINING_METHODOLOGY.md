# Методология тренера Disciplina (базовая спецификация v.1.05 + актуальное дополнение v.1.06)

Документ написан **до изменения кода v.1.05** и фиксирует методологию, иерархию источников,
точные имена полей состояния, константы `D.METHOD.rp` и контракты модулей.
Соответствие «правило → константа → модуль → тест» проверяется в `METHODOLOGY_AUDIT.md`.

---

## 0. Дополнение v1.06 — актуальное состояние кода (зафиксировано 29.12.2026)

**Разделы 1–… ниже сохранены как историческая спецификация v1.05** (включая примеры `'rp-1.05'` и описания первоначальных контрактов) — они не переписывались задним числом. Актуальный код сейчас — **v1.06**:
`D.VERSION = 'v.1.06'` (`data.js`), `D.METHOD.rp.rulesVersion = 'rp-1.06'` (и `program.debug.rulesVersion` / `program.qc.version` = `'rp-1.06'`), `sw.js` → `CACHE = 'disciplina-v26'`.
Полный аудит с цифрами, LP-расчётами, 20-профильным тестом и списком изменённых проверок тестов — в **`V1_06_AUDIT.md`**.

Что изменилось в живом коде относительно исходной спецификации ниже:

1. **Источники и атрибуция (`D.METHOD.rp.sources.length === 51`):** `mike` — 19 (гайды/статьи Майка и RP Strength по JSON-LD), `book` — 2 (`book-spht` — соавторская книга Israetel et al., *SPHT*; `book-helms-pyramid` — книга **Helms et al.**, не Майк), `rp_guide` — 4, `rp_example` — 3, `rp_other` — 9, `helms` — 1, `timko` — 13. Приоритеты `{rp:70, helms:20, other:10}` неизменны. **Не являются прямыми правилами Майка** (`[E]` — инженерные / legacy рамки приложения): `muscleAffinity`, `splits5` (тип C — инженерный синтез), укрупнённые `CUSTOM_CAP`/`DEFAULT_SPLITS` и `D.SPLITS`, рамка 7–9 упражнений в дне (8 на `splits5`), запрет `chest + shoulders` и ≤3 основных групп в дне, кап **4 подхода на упражнение**, `sessionMax` 75/90 мин и таблица `minDurationFloorSec`.
2. **`program.qc` (фактический контракт v1.06, `ProgramQuality.evaluate` + `refreshQcFor`):**
   - `perMuscle[m]` = `{ direct, indirect, total, frequency, perSession, rpTarget }`, где `direct` — **полные подходы упражнений с `primaryMuscle(ex) === m`**, `indirect` — `sets * a[m]` по вторичным мышцам с `0 < a[m] < 1`, `rpTarget` = `[lm.mev, lm.mav]`.
   - `rpTargetDirect[m]` — **число**: округлённая рабочая цель `lm.working`, зажатая в `[lm.mev, min(lm.mav, lm.mrv - 1)]`. Зеркало хранится и в `prog.rpTargetDirect`, кап — в `prog.rpSetCap`.
   - `qc.frequency[m]` — **прямая** частота (число дней с прямыми подходами на мышцу); раздельный разбор в `qc.directVsWeighted[m]` = `{ direct, indirect, weighted, weightedFrequency, directFrequency }` (также `prog.debug.weightedVolume = qc.directVsWeighted`).
   - `qc.warnings` — **только** реальные предупреждения `ProgramQuality` (ниже стартового `MEV` при `mev > 0`, выше `MAV`, длительность новичка выше `lc.sessionMax` и др.); расхождения с legacy взвешенным `volTarget` уходят в `qc.notes` (поэтому при `qc.warnings.length === 0` поле `qc.notes` непусто — это норма, не дефект).
   - Потолок уровня в `qc`: `levelFit.ok = false` при `maxM > 90` (все уровни); новичку при `maxM > lc.sessionMax` (75) добавляется предупреждение в `qc.warnings` и `levelFit.reasons`. `recoveryFit = { ok, code, reasons }` берётся из `RecoveryMonitor` (`ok` только при `code` `'good'`/`'normal'`; код `'insufficient'` означает недостаточное восстановление по сигналам).
3. **Лендмарки старта (`Landmarks.buildStartLandmark`):** `mev` из таблицы/уровня; `mrv = min(mrvHi, max(mev + 2, round(mrvHi * lc.mrvShare)))`; `mav = min(mavHi, max(mev, mrv - 1))`; `working = clamp(round(mev + (mav - mev) * lc.startFraction), mev, max(mev, min(mav, mrv - 1)))`. Поэтому `lm.mav` может быть **ниже** `muscles[m].mav[1]` общей таблицы (например, у новичка `biceps`: `mrvHi` 26 × `mrvShare` 0.45 → `mrv = 12`, `mav = 11` при табличном `mav` 14–20), а на продвинутом `mrv` иногда равен `mav + 2`. Инварианты: `mev <= working <= mav < mrv` и `direct < mrv`.
4. **Генератор `auto` и длительность:**
   - `pool()` = `S.selected`, отфильтрованный одновременно по `isPainFree(ex)` и `isAvailable(ex)` (`ex.eq ∈ S.equipment`) — оба ограничения соблюдаются генератором, заменами и `regenerateDay`.
   - На полном пуле в `auto` прямой объём строится в `[lm.mev, lm.mav]` (`sets` целые `1..4`, `it.rir` целый `>= itemRirFloor` уровня: новичок 2, средний 1, продвинутый 0). Уровень единый: `currentLevelFast` делегирует в `DSE.UserProfile.assess(st).level` (не расходится с QC/лендмарками). Плановый `it.rir` **не** перезаписывается справочной волной `mesocyclePlan.rirWaves` (её `note` содержит «Справочная»).
   - Жёсткий пол длительности генерации — `DS.minDurationFloorSec(goal, nDays, level)` (экспортирован в `DS`): для не-новичков всегда `MIN_SESSION` = 3000 с (50 мин); для новичков на LP-ограниченных сплитах ниже (минуты): `mass`/`maintain` `{2:50, 3:50, 4:46, 5:34}`, `strength` `{2:50, 3:50, 4:50, 5:40}`, `relief` `{2:50, 3:47, 4:45, 5:33}`, `cut` `{2:50, 3:50, 4:49, 5:38}`. Плоское «≥50 мин на любом сплите новичка» признано математически несовместимым с `direct <= MAV` при ≤4 подходах, 8 упр./день на `splits5` и силовых/распределённых отдыхах. `DS.MIN_SESSION === 3000` и текст `shortNote` в `ui.js` сохранены (на крошечном пуле предупреждения о коротких днях работают по-прежнему).
   - Верхний предел длительности в генерации: `sessionMaxSec()` = `min(lc.sessionMax, 90) * 60` (75 мин новичок, 90 мин средний/продвинутый). Параллельно `UserProfile.assess` считает справочный `factors.sessionCapMin = min(goal === 'cut' ? 90 : 75, pr.sessionMinutes || capBase)` — два параметра разные (см. `V1_06_AUDIT.md` §6.5).
   - Повторный `generateProgram()` **без** `{ fresh: true }` детерминирован: сохраняет допустимые не-hinge упражнения предыдущего плана и делает LRU-ротацию hinge (`pat === 'hinge'`). Внешние стражи `S.program.deload` из `balanceVolume`/`ensureMinDurationDays`/`finalizeWeekVolumeAndDuration` убраны; **делoad-ветка `regenerateDay`, `cutSetsFor`, `startDeload`/`endDeload` не менялись**.
   - Режим `custom` не обещает `qc.warnings === 0`: если выбранные группы не содержат мышцу или не вмещают её MEV в `CUSTOM_CAP`/потолок сессии, выводятся честные предупреждения (в замере 12 конфигураций 2 дней — 9 с предупреждениями).
5. **Адаптация после тренировки (`afterWorkout`, `auto`, `ProgressionEngine`/`AdaptationEngine`):**
   - Повышение веса/повторов возможно только при подтверждённой двойной прогрессии с защитами: `res.action === 'bump' && !manualProtected && !deloadNow && !entryPain && !recBad && step > 0 && !isBw` (`recBad` — когда `RecoveryMonitor.code` не `'good'`/`'normal'`; тогда решение `hold` с состоянием `fatigued`). Ручные веса (`manual`) не перезаписываются, при боли упражнение исключается/заменяется, без подтверждённого прогресса вес не меняется.
   - Режим `auto` (`S.settings.autoMode === 'auto'`) применяет эти безопасные решения по весу/повторам через тот же защищённый `afterWorkout`. `AdaptationEngine.applyDecision` для `increase_weight` возвращает `false`. Автоматическое добавление подходов/объёма по-прежнему запрещено (`autoVolumeGrowth: false`, `neverAuto` включает `increase_volume`, `add_sets`, `auto_mrv_target`). Стабильный прогресс без условия bump — без изменений веса.
   - **Ограничение, оставленное честно открытым:** новый план при плохом восстановлении или перерыве пока строится с прежним `volumeScale` (объём не срезается в `generateProgram`), хотя `qc.recoveryFit.ok` становится `false` и авто-повышение веса блокируется.
6. **Разгрузка и бэкап:** `D.METHOD.deload` = `{ cutPct:40, cutPctMin:30, cutPctMax:50, minSets:1, minRir:3, durationDays:7 }` — без изменений; `cutSetsFor(n, pct) = max(1, round(n*(1-pct/100)))`, `it.rir` во время разгрузки `>= 3`. Исправлен баг `sanitizeEquipmentState`, который читал `b.items` вместо `b.sets` в `deloadBackup` и уничтожал бэкап подходов при очистке инвентаря.
7. **Тесты и верификация v1.06:** все 15 канонических страниц в `dev/` проходят в реальном Chrome **15/15 PASS** (`coach` 339/339, `generator` 229/229 = 223 `OK` + 6 `INFO`, `adaptive` 109/109 — `Math.random`/`confirm` = 0; на остальных 11 страницах с префиксами 472 строки `OK`/`ok` и 0 `FAIL`; `sheet` — 7 диагностических строк + `RESULT PASS`; `audit390` дополнительно PASS на 320 px). Изменены проверки только в 6 файлах: `coach` (версия/кэш), `method` и `duration` и `site` (порог длительности новичка `minDurationFloorSec`; в `method` также прямой объём `MEV–MAV` и `qc.warnings` вместо взвешенного `volTarget`), `generator` (инварианты прямого объёма/частоты/`qc.warnings` вместо захардкоженных строк старых перегрузов), `onb` (на выбранном пуле из 8 упражнений проверяется `>=2` упр. в дне и 0 упражнений вне `S.selected` вместо `>=4`). Полная таблица «до → после» и обоснования — в `V1_06_AUDIT.md` §7.

---

## 1. Приоритет источников и правила атрибуции

**Приоритет источников: RP (Dr. Mike Israetel / Renaissance Periodization) — 70 %, Eric Helms — 20 %,
Тимко и прочие совместимые источники — 10 %.**
Это **приоритет источников при конфликте правил**, а не «доля эффективности» методик
(у природы гипертрофии нет процентов «на кого работает»). Константа:
`D.METHOD.rp.priorities = { rp: 70, helms: 20, other: 10 }`.

Приоритет применяется так:
1. Если правило RP и правило Тимко/legacy расходятся, в индивидуальном слое и объяснениях побеждает RP,
   если это не нарушает явное требование пользователя (см. §14 «10 запретов» — они строже любого источника,
   включая статью Майка `in-defense-of-set-increases-within-the-hypertrophy-mesocycle`).
2. Если правило Helms уточняет RP (авторегуляция по RIR, индивидуализация, недопустимость решения по одному
   биомаркеру/одной тренировке) — применяется совместная формулировка.
3. Совместимые элементы Тимко (схемы повторов, базовые проверки техники/нагрузки, 13 статей в
   `МЕТОДИКА-tvoytrener.md`) сохраняются как третий слой.

### Три типа утверждений — не смешивать
- **(A) Подтверждённые рекомендации Майка Исраэтела** — статьи/гайды, где автор по JSON-LD `"author"` —
  `Dr. Mike Israetel` (либо явно указано «Dr. Mike Israetel and RP Strength», либо посты Майка в компиляции
  Nick Shaw — помечается отдельно), а также книга *Scientific Principles of Hypertrophy Training*
  (Israetel, Hoffmann, Davis, Feather — 6 принципов: Specificity, Overload, Fatigue management,
  SFR, Stimulus recovery / individual variation, Phase potentiation — как общая структура, **без выдуманных
  номеров страниц и дословных цитат**, которых нет в проверенном тексте).
- **(B) Примеры программ RP** — конкретные сплиты/схемы из статей и гайдов RP. Это **иллюстрации**, а не
  универсальные предписания. Продвинутые программы/объёмы из примеров RP **никогда не копируются новичкам**.
- **(C) Инженерные выводы и адаптации проекта** — всё, что выведено нами из правил, требований ТЗ и ограничений
  платформы (например, 8 ролей `trole`, QC-метрики, срез `DeloadEngine` 40 % вместо протокола Майка, PPL 5 дней,
  сохранение legacy `weekVolume`/`D.SPLITS`). Всегда подписывается как «инженерная адаптация».

### Проверенные источники RP (авторство проверено по JSON-LD или byline)
Первоисточники Майка (гайды мышц `https://rpstrength.com/blogs/articles/<slug>`):
- Грудь: `chest-hypertrophy-training-tips` (author: «Dr. Mike Israetel and RP Strength»)
- Спина: `back-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Квадрицепс: `quad-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Ягодицы: `glute-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Бицепс бедра: `hamstring-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Средняя дельта: `side-delt-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Задняя дельта: `rear-delt-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Передняя дельта: `front-delt-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Бицепс: `bicep-hypertrophy-training-tips` (author: «Dr. Mike Israetel and RP Strength»)
- Трицепс: `triceps-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Икры: `calf-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Трапеции: `trap-hypertrophy-training-tips` (author: Dr. Mike Israetel)
- Пресс: `ab-hypertrophy-training-tips` (author: Dr. Mike Israetel)

Статьи и гайды Майка (`https://rpstrength.com/blogs/articles/<slug>`):
- `training-volume-landmarks-muscle-growth` (04.01.2017) — лендмарки, рабочие подходы 30–85 % 1RM / 5–30 повторов /
  0–4 RIR, лендмарки по прямым подходам, самопроверка MEV (Pump 0–2 + Muscle Challenge 0–2 + Soreness 0–2).
- `progressing-for-hypertrophy` (20.09.2018) — перегрузка (вес/RIR/объём), RIR-волна 4 → 3 → 2 → 1 за 4 недели,
  маленькие шаги веса (~5 lb штанга/нед, гантели раз в 2–3 нед), авторегуляция по RIR («Yes, and they work great»).
- `complete-hypertrophy-training-guide` — сплит по гарантированно выполнимой частоте («Only ever program what you
  can definitely do week in and week out») и восстановлению, SFR, отсутствие боли, старт с малым числом подходов.
- `in-defense-of-set-increases-within-the-hypertrophy-mesocycle` (01.07.2020) — позиция Майка о добавлении подходов
  у средних/продвинутых при контроле RIR (он сам упоминает критику Helms и Brian Minor). **В нашем проекте
  требование пользователя строже: автоматического добавления подходов нет вообще (см. §14).**
- `gym-return-guide` — возврат после перерыва: 1-я неделя 1–3 тяжёлых подхода на мышцу за сессию, ~2 сессии/нед,
  RIR 4–5 на 1-й неделе, далее −1 RIR/нед, вес ~+5 lb/нед, «letting RIR be the guide is best practice»,
  возврат к полному объёму за 1–2 мезоцикла.
- `dr-mike-israetel-compilation` (компиляция Nick Shaw, 04.09.2017 — атрибуция: «посты Майка в компиляции
  Nick Shaw»): straight sets vs RIR sets («ALMOST DOESN'T MATTER», ориентир ~2–3 RIR, у новичков ошибка
  оценки RIR); 4 варианта при высокой усталости: A) Grind it Out; B) Half-Week Volume Deload (подходы ИЛИ
  повторы вдвое); C) Half-Week Volume/Intensity Deload (объём вдвое И вес −50 % при боли в суставах);
  D) Full Deload and Restart Next Meso.
- Help Center RP: `https://help.rpstrength.com/hc/en-us/articles/44224213235479` — 4 критерия замены упражнения
  и боль как безусловный повод для замены; `https://help.rpstrength.com/hc/en-us/articles/32433434201879` —
  сессионный MAV спины ~4–12 (не >12 неделями), недельный MRV спины по частоте (~20 при 2/нед, ~25 при 3/нед,
  ~30 при 4/нед, до ~35 при 5–6/нед).
- **Не Майк (честно не приписывать Майку):** `autoregulation-101` и `return-to-gym-guide` — Trevor Fullbright;
  `20-min-workout` — Hotan Mazrouee; `how-hard-are-you-really-training` — Nick Harden; `many-days-train-per-week` —
  Tiago Vasconcelos; `your-training-split-doesn-t-matter` — Trevor Fullbright; `when-should-you-switch-exercises`,
  `training-fat-loss-vs-muscle-gain`, `intensity-techniques-for-maximum-mass` — автор не Майк.
  Гайд `video-beginners-intermediates-advanced` (16.04.2026, без byline) — атрибутируется как **«гайд RP Strength»**.

### Helms (20 %) и прочие (10 %)
- **Helms ER et al. (2020),** *J Hum Kinetics*, DOI `10.2478/hukin-2020-0011`, PMCID `PMC7706636`,
  URL `https://pmc.ncbi.nlm.nih.gov/articles/PMC7706636/`: RIR-based RPE по Zourdos (`RIR = 10 − RPE` для RPE 6–10;
  наше `clamp(10 − RPE, 0, 10)` — инженерное расширение диапазона), вред регулярного доведения до отказа,
  одиночные биомаркеры/крепатура (например, CK с корреляцией r≈0.45–0.55 с перформансом) **непригодны для
  одиночного решения**.
- **Пирамида приоритетов Helms** (*The Muscle and Strength Pyramid: Training*, книга): последовательность
  «адгеренс → объём/интенсивность/частота → прогрессия → выбор/порядок упражнений → тонкости» — используется
  как инженерная адаптация (проверка регулярности раньше добавления подходов). Сайты `3dmusclejourney.com` и
  `muscleandstrengthpyramids.com` отдавали **403** — мы их **не цитируем как прочитанные статьи**.
- **YouTube `@RenaissancePeriodization`** (`https://www.youtube.com/@RenaissancePeriodization`): видео напрямую
  **не транскрибировались** — канал указан как официальный источник RP, но ни одно правило не выдаётся за
  дословную цитату из видео.
- **Тимко (10 %):** 13 URL перечислены в `МЕТОДИКА-tvoytrener.md` (строки 8–20, сохранены).

---

## 2. Два уровня модели

1. **Уровень 1 — общее RP-ядро** (`D.METHOD.rp`, константы в `data.js`): лендмарки по группам мышц из таблиц RP,
   диапазоны повторов, RIR-волны, шаги нагрузки, рамки уровней, пороги восстановления и сценариев, 5-дневный сплит,
   тренировочные роли, источники, правила режимов и журналов. Ядро одинаково для всех пользователей и неизменно
   во время работы приложения.
2. **Уровень 2 — индивидуальный профиль пользователя** (хранится в `S`, уточняется по его истории):
   - `S.level` — `'beginner' | 'intermediate' | 'advanced' | null` (явно выбранный уровень; `null` — вычисляется);
   - `S.profile` — **9 входов** до генерации (см. §2.1);
   - `S.landmarks` — индивидуальные лендмарки по мышцам с `confidence` (см. §3.2);
   - `S.recovery` — последняя оценка восстановления `{ code, state, label, at, score }`;
   - `S.mesocycles` — журнал завершённых мезоциклов и текущего накопления (`D.METHOD.rp.logs.mesocyclesMax = 24`);
   - `S.priorities` — приоритетные мышцы (массив ключей `D.GORDER`);
   - `S.limitations` — ограничения (массив строк; плюс `S.equipment` и `profile.limitations`);
   - `S.soreness` — последняя крепатура (если вводили);
   - `S.pain` / `S.painLog` — болезненные упражнения (`S.pain` — массив канонических `exId`) и журнал боли;
   - `S.settings.autoMode` — режим тренера (`'recommend' | 'auto' | 'manual'`, дефолт `'recommend'`);
   - `S.adaptLog`, `S.planHistory`, `S.adaptPending` — журнал решений, история версий плана, ожидающие рекомендации.

### 2.1 Девять входов оценки (`UserProfile.assess(state, now)`)
До генерации программы оцениваются **9 входов** (ключи объекта `S.profile`):

| № | Ключ `S.profile` | Значения | Что означает | Что делает `assess`, если `null`/`''` |
|---|---|---|---|---|
| 1 | `experience` | `null \| 'novice' \| 'some' \| 'experienced'` | Опыт: техника, умение держать RIR, регулярность — не только стаж («If technique falls apart under heavy loads, that lifter is functionally still a beginner», гайд RP Strength) | Оценивается по `S.level`, иначе по числу тренировок в `S.history`; при пустой истории → консервативный `'novice'`, `uncertainty` += «Опыт и техника не указаны» |
| 2 | `regularity` | `null \| 'low' \| 'medium' \| 'high'` | Текущая регулярность посещений | По фактическим промежуткам между `S.history` за последние 28 дней; при отсутствии данных → `'medium'` с пометкой неопределённости |
| 3 | `daysPerWeek` | `null \| number` (2–5) | Доступные дни в неделе | Берётся `S.daysPerWeek` (если вне 2–5 → 3); «Only ever program what you can definitely do week in and week out» |
| 4 | `goal` | `null \| string` (`mass`, `strength`, `relief`, `maintain`, `cut`) | Цель | Берётся `S.goal` |
| 5 | `volumeTolerance` | `null \| 'low' \| 'normal' \| 'high'` | Переносимость объёма (не синоним уровня!) | Оценивается по последним сигналам восстановления/недобора; по умолчанию `'normal'`, `uncertainty` фиксируется |
| 6 | `strength` | `null \| string` | Силовые показатели, если известны (например, «жим 80×5») | **Не выдумываются.** Остаётся `null`, стартовые веса берутся только из существующих `S.weights`/`D.DEFAULT_W`, выставляется `uncertainty` («Силовые показатели неизвестны — старт консервативный») |
| 7 | `limitations` | `string` (`''` если нет) | Ограничения по здоровью/движению + доступное оборудование | Оборудование проверяется через `S.equipment` (`DS.isAvailable`), боль — через `S.pain`; если `limitations` пуст — явный `uncertainty` не нужен, но поле возвращается в `inputs` |
| 8 | `sessionMinutes` | `null \| number` (30–120) | Желаемая длительность тренировки | Целевой потолок: `min(75, sessionMinutes || 75)` для набора/силы, до 90 мин для `cut`; жёсткий диапазон генератора 50–90 мин сохраняется |
| 9 | `history` | `string` (`''` если нет) | История тренировок, перерывов, прошлых программ (текст пользователя) + авто-анализ `S.history` | Перерыв ≥ `breakDays` (14 дней) по датам `S.history` включает режим возврата (`gym-return-guide`); если текста нет — пометка в `uncertainty` только при пустой `S.history` |

Результат `UserProfile.assess(state, now)`:
```js
{
  level: 'beginner' | 'intermediate' | 'advanced',   // эффективный уровень (с учётом техники/регулярности)
  rawLevel: ...,                                     // что выбрано вручную в S.level (или null)
  inputs: { experience, regularity, daysPerWeek, goal, volumeTolerance, strength, limitations, sessionMinutes, history },
  conservativeStart: true | false,                   // true, если веса/RIR/опыт неизвестны
  uncertainty: [ '...', ... ],                       // список неопределённостей (пуст, если всё заполнено и есть история)
  confidence: 'low' | 'medium' | 'high',
  returnFromBreak: false | { daysSince: number },
  factors: { volumeScale: number, rirOffset: number, sessionCapMin: number }
}
```
**Правило неопределённости:** неизвестные веса и неотслеживаемый RIR **никогда не выдумываются**:
старт консервативный (стартовая доля `levels[level].startFraction` от рабочего диапазона лендмарков),
стартовый RIR у новичка выше (больший запас), а в `program.uncertainty` и `program.qc.uncertainty`
пишется явная причина.

### 2.2 Как `level` выводится из 9 входов
- Если `S.level` задан явно — он основа, но при `experience === 'novice'` и выбранном `'advanced'` уровень
  понижается до `'intermediate'` максимум с записью причины в `uncertainty` («Техника/опыт не подтверждает
  продвинутый объём»), если `profile.experience` указан пользователем. Если `profile.experience` не указан,
  ручной `S.level` уважается без понижения.
- Если `S.level === null`:
  - `experience === 'experienced'` И (`regularity === 'high'` или `S.history.length >= 40`) → `'advanced'`;
  - `experience === 'some'` или `S.history.length >= 12` → `'intermediate'`;
  - иначе → `'beginner'`.
- **Продвинутый ≠ высокая переносимость объёма:** `volumeTolerance === 'low'` у `'advanced'` снижает
  `factors.volumeScale` до `0.8`, а `'high'` у `'beginner'` **не** даёт объёма продвинутого (потолок новичка
  ограничен `levels.beginner.mrvShare`).

---

## 3. Объём: MV, MEV, MAV, MRV и лендмарки

### 3.1 Определения (RP, Israetel et al., `training-volume-landmarks-muscle-growth` + muscle guides)
- **MV (Maintenance Volume)** — объём для поддержания текущей мышечной массы (при частоте ≥2 р/нед в среднем
  около ~6 подходов/нед, но индивидуально; при тяжёлой базе в других движениях MV ниже). Для advanced в гайде
  RP maintenance ≈ ⅓ рабочего объёма (например, 24 → ~8 прямых подходов).
- **MEV (Minimum Effective Volume)** — минимальный объём, дающий прирост. У новичков MEV близок к MV.
  Точный MEV конкретного человека **до старта неточен**: табличный MEV — лишь стартовая гипотеза
  («averages… not dogmatic scriptures», «directions, not dogmas»).
  Самопроверка MEV Майка: Pump (0–2) + Muscle Challenge (0–2) + Soreness (0–2): сумма 0–1 — ниже MEV,
  2–4 — вероятно около MEV, 5–6 — вероятно выше MEV. В приложении используется как пояснение в
  `ExplanationEngine`/`Landmarks`, не как автоматический счётчик.
- **MAV (Maximum Adaptive Volume)** — рабочий диапазон наибольшей адаптации; программа живёт между MEV и MAV,
  расширяясь только по показаниям восстановления и при необходимости (но в нашем приложении **план объёма
  никогда не повышается автоматически**).
- **MRV (Maximum Recoverable Volume)** — порог, после которого восстановление перестаёт успевать за нагрузкой
  (падение результатов, ухудшение сна/самочувствия, накопление локального MRV). **MRV никогда не является целью**
  (`landmarks.mrvIsTarget = false`) и **не определяется одной только таблицей или стажем** — это индивидуальный
  ориентир с `confidence`, уточняемый по истории и ≥2 мезоциклам.
- **Прямые vs косвенные подходы:** лендмарки RP в таблицах — **прямые рабочие подходы** на мышцу
  (`primaryMuscle(ex) === m`: базовое движение целевой группы или изоляция этой группы; `core → abs`,
  `hinge → glutes|ham` по `ex.g`). Косвенные (второстепенные: жимы → трицепс/передняя дельта, тяги → бицепс и т.п.)
  считаются по `muscleAffinity` и выводятся в QC отдельно (`direct`, `indirect`, `total`).
  Важно: жимы частично нагружают трицепс/переднюю дельту — поэтому у трицепса и передней дельты табличный MV
  мал (0–4), и при большом жимовом объёме прямые подходы на трицепс должны быть ниже табличного MAV.
  Это учитывается в `Landmarks.forMuscle` (поправка на косвенный объём из жимов/тяг и на тяжёлую базу).

### 3.2 Индивидуальные лендмарки (`S.landmarks` и `DSE.Landmarks`)
Формат `S.landmarks` — объект по 11 ключам `D.GORDER` (`quads, ham, glutes, chest, back, shoulders, biceps, triceps, calves, traps, abs`):
```js
S.landmarks[m] = {
  mv: Number,          // прямые подходы/нед для поддержания
  mev: Number,         // стартовый MEV (стартовая гипотеза)
  mav: Number,         // рабочий MAV (нижняя рабочая цель/ориентир)
  working: Number,     // текущий рабочий целевой объём (между MEV и MAV), от которого считается план
  mrv: Number,         // ориентир MRV (не цель!)
  confidence: 'low' | 'medium' | 'high',
  cycles: Number,      // сколько завершённых мезоциклов использовано для уточнения (0 или 1 → не уточнено по циклам)
  source: 'rp_table_start' | 'mesocycle_history',
  updatedAt: Number,   // переданный now, без Date.now() внутри engine.js
  note: String         // пояснение (например, про переднюю/среднюю дельту или поправку на косвенные)
}
```
Правила расчёта (`DSE.Landmarks`):
1. Старт (`Landmarks.all(state)` / `forMuscle(state, m)`): базовые пары `mv/mev/mav/mrv` берутся из
   `D.METHOD.rp.muscles[m]` (для `'beginner'` — нижняя часть диапазонов и сдвиг к `mv/mev`; для `'intermediate'`
   — середина нижней половины `mev..mav`; для `'advanced'` — ближе к `mav`, но **не выше**).
   При незаполненном профиле `confidence = 'low'`. Стартовый рабочий объём `working` лежит между `mev` и `mav`.
2. Уточнение `Landmarks.refineFromMesocycle(landmarks, mesocycles, m)` выполняется **только когда есть ≥2
   завершённых мезоцикла** (`landmarks.confidenceMinMesocycles = 2`), в которых эта мышца получала измеримый объём:
   - рост силы/повторов + хорошее восстановление на текущем `working` → `confidence` растёт, `working` остаётся
     (мы не раздуваем объём при успехе!), `mrv` уточняется вверх мягко и только если в мезоциклах не было признаков
     недовосстановления;
   - недовосстановление/застой при высоком объёме в двух мезоциклах → рабочий ориентир снижается к `mev`,
     `mrv` помечается как близкий к наблюдаемому порогу усталости;
   - `mrv` **никогда** не подставляется в `working` и не назначается целью.
3. **Прогресс на малом объёме → объём не повышать.** Это инвариант и генератора (`rpTargetDirect`), и
   `AdaptationEngine`, и `auto`-режима.

### 3.3 Таблица лендмарков RP (прямые подходы в неделю, для средних «3–7 лет» — у новичков ниже)
Формат `MV | MEV | MAV | MRV | MAV*P | MRV*P` (звёздочные столбцы — MAV/MRV при специализации/повышенной частоте
из таблиц RP, хранятся как `mavP`/`mrvP` и используются только для справки/приоритетных мышц у продвинутых):
Константа каждой мышцы в `D.METHOD.rp.muscles[m]`: `mv:[lo,hi]`, `mev:[lo,hi]`, `mav:[lo,hi]`, `mrv:[lo,hi]`,
`mavP:[lo,hi]`, `mrvP:[lo,hi]`, `sessionMav:[lo,hi]`, `freq:[lo,hi]`, `label`, `sourceGroup`, `url`, `note`.

| Мышца (`GORDER`) | Источник RP (`sourceGroup`) | MV | MEV | MAV | MRV | MAV*P | MRV*P | Частота | URL slug (`https://rpstrength.com/blogs/articles/`) |
|---|---|---|---|---|---|---|---|---|---|
| `chest` | chest | 2–4 | 4–6 | 6–16 | 16–24 | 16–24 | 24–32+ | 2–4 | `chest-hypertrophy-training-tips` |
| `back` | back | 2–6 | 6–8 | 8–20 | 20–26 | 20–26 | 26–34+ | 2–4 | `back-hypertrophy-training-tips` (+ HC `32433434201879`: сессия MAV 4–12) |
| `quads` | quads | 2–4 | 4–6 | 6–14 | 14–18 | 10–18 | 18–24+ | 2–5 | `quad-hypertrophy-training-tips` |
| `glutes` | glutes | 2–6 | 6–8 | 8–24 | 24–30 | 24–30 | 30–40+ | 2–5 | `glute-hypertrophy-training-tips` |
| `ham` | hamstrings | 0–2 | 2–4 | 2–8 | 8–14 | 8–14 | 14–20 | 2–3 | `hamstring-hypertrophy-training-tips` |
| `shoulders` | side delts (средняя дельта) | 2–6 | 6–8 | 8–24 | 24–30 | 24–30 | 30–40+ | 3–6 | `side-delt-hypertrophy-training-tips` |
| `biceps` | biceps | 6–8 | 8–10 | 14–20 | 20–26 | 20–26 | 26–35 | 3–6 | `bicep-hypertrophy-training-tips` |
| `triceps` | triceps | 0–4 | 4–6 | 6–16 | 16–20 | 16–20 | 20–26+ | 2–4 | `triceps-hypertrophy-training-tips` |
| `calves` | calves | 2–4 | 4–6 | 6–16 | 16–24 | 16–24 | 24–32+ | 3–6 | `calf-hypertrophy-training-tips` |
| `traps` | traps | 0–4 | 0–4 | 4–12 | 12–20 | 16–24 | 24–32+ | 2–4 | `trap-hypertrophy-training-tips` |
| `abs` | abs | 0–4 | 0–4 | 4–12 | 12–20 | 16–24 | 24–32+ | 3–6 | `ab-hypertrophy-training-tips` |

Пояснения и честные упрощения каталога:
- `shoulders` в `D.GORDER` объединяет дельты каталога. Основная таблица `muscles.shoulders` — **средняя дельта**
  (`side-delt`), потому что жимы уже дают большой объём передней дельте. Для прозрачности в `muscles.shoulders.deltDetail`
  хранятся отдельные таблицы RP:
  - передняя дельта (`front-delt-hypertrophy-training-tips`): `MV 0–2 | MEV 0–2 | MAV 4–8 | MRV 8–12 | MAV*P 12–16 | MRV*P 16–20+`, частота 2–3;
  - задняя дельта (`rear-delt-hypertrophy-training-tips`): `MV 0–4 | MEV 0–4 | MAV 4–12 | MRV 12–20 | MAV*P 24–30 | MRV*P 30–40+`, частота 3–6.
  Изоляция `pat === 'rear_delt'` в `trole`/подборе опирается на заднюю дельту, а прямые подходы `primaryMuscle === 'shoulders'`
  в QC считаются по общей группе с пометкой в `note`.
- Для `back` сессионный MAV в `muscles.back.sessionMav = [4, 12]` (по HC RP); для остальных мышц `sessionMav` —
  производное от `mav` и нижней границы `freq` (помечено как инженерная оценка в `note`).
- Диапазоны повторов в muscle guides: грудь ~8–12 база / 10–20 изоляция; ягодицы 5–10 тяги, 10–20 хип-трасты,
  20–30 выпады; бицепс бедра 5–10 наклоны/тяги, 10–30 сгибания. В ядре `repRanges.bands = [[5,10],[10,20],[20,30]]`,
  `mainBand = 1` (10–20), `mainShare = 0.5` («~50 % подходов в 10–20, остальное пополам 5–10 и 20–30» — статья Майка
  и muscle guides). Существующие `D.RULES.schemes` и `DS.scheme`/`schemeForGoal` **не меняются** (совместимость UI
  и тестов): RP-распределение повторов отражается в `it.lo/hi` через существующие схемы, целевом RIR и объяснениях.

---

## 4. Сплиты и дни недели

### 4.1 Рамки RP по типам сплитов
- **Full Body** — подтверждён RP (гайд `video-beginners-intermediates-advanced`, muscle guides): хорош для
  новичков (2–4 сессии/нед, старт с 2) и для ограниченного числа дней. Частота каждой мышцы 2–3+ р/нед.
- **Upper / Lower** — подтверждён RP (гайд RP Strength: старт 3–4 сессии для intermediate, 5–15 подходов/мышцу/нед
  в его общем диапазоне, 1–2 упражнения на мышцу за сессию, 1–1.5 часа). У нас 4 дня в авто-режиме строятся по
  `D.SPLITS[4]` («Ноги и икры», «Спина и бицепс», «Грудь и трицепс», «Плечи и трапеции») — имена **не меняются**;
  частоту каждой мышцы ≥1 и частоту по RP объясняем в `program.qc.frequency` и `ExplanationEngine`.
- **Push / Pull / Legs (PPL)** — в проверенных первоисточниках Майка нет отдельной статьи, предписывающей именно
  6-дневный PPL как единственный стандарт (есть push-pull варианты в гайде RP Strength и примеры RP-блоков).
  Поэтому наш 5-дневный PPL-подобный сплит (`D.METHOD.rp.splits5`) честно помечен как **(C) синтез RP-рамок
  (частота, лендмарки, SFR, 50–90 мин) + инженерная адаптация** под 5 доступных дней пользователя.

### 4.2 Legacy 2/3/4 дня — что сохраняется неизменно
- `D.SPLITS[2/3/4]` не переименовываются и не переписываются. Точные имена дней:
  - 2 дня: `['Ноги и плечи', 'Спина и грудь']`;
  - 3 дня: `['Грудь и спина', 'Ноги и плечи', 'Бицепс и трицепс']`;
  - 4 дня: `['Ноги и икры', 'Спина и бицепс', 'Грудь и трицепс', 'Плечи и трапеции']`.
- На полном пуле для 2/3/4 и custom-дней сохраняются проверяемые платформой инварианты:
  7–9 упражнений в дне (и ≥5 при сильно урезанном `selected`), `MIN_SESSION` = 50 мин, ≤90 мин,
  без недельных повторов одного `exId` на полном пуле, `primaryMuscle(ex)` внутри `D.SPLITS[d].scope` (для авто) и
  `ex.g` внутри `musclesOf(d.groups)` (для custom), `groupRank` и `PAT_RANK` не убывают в отсортированном дне
  (первое упражнение дня — базовое, в custom-груди `bench` раньше `bb_curl`),
  `weekFrequency(m) >= 1` (кроме `traps`) и `weekVolume(m)` внутри `[t[0]-0.01, t[1]+2.01]`
  для 10 групп кроме `traps` (`volTarget` с множителями ×0.7 при 2 днях и ×0.9 при 3 днях, как в текущем `app.js`),
  в `cut` отдых 90–150 с и текст `/ходьбы/` на экране `program`.
- **Конфликт с чистым RP:** у части legacy-дней «Ноги и плечи» (плечи в тот же день, что и ноги) и частота
  мышцы 1 р/нед в отдельных днях расходятся с оптимальной RP-частотой 2–4 р/нед. Мы **не ломаем контракт UI и
  тестов**, а выводим реальную частоту в `program.qc.perMuscle[m].frequency` (прямые касания мышцы в неделю по
  дням) и пишем честное предупреждение/пояснение в `program.warnings` и методологию, когда частота ниже
  рекомендуемой `freq[0]` для мышцы при выбранном числе дней. Там, где пользователь выбирает **5 дней**, берётся
  RP-сплит `splits5` с частотой 2 у большинства мышц.

### 4.3 Пять дней (`D.METHOD.rp.splits5` и `S.daysPerWeek === 5`)
При `S.daysPerWeek === 5` в режиме `auto` (и как дефолт custom на 5 дней без конфликта `shoulders+chest`)
используется `D.METHOD.rp.splits5` — массив из 5 объектов `{ key:'A'..'E', name, scope, cap, maxEx:8, slots }`:
- `key`: `'A','B','C','D','E'`; кастомные 5 дней тоже используют ключи `'ABCDE'[i]`;
- `name`: русские названия дней 5-дневного сплита (задаются в `splits5`, например «Грудь и трицепс», «Спина и бицепс»,
  «Ноги и икры», «Плечи и трапеции», «Руки и пресс» — фиксированный список ниже в §4.4);
- `scope`: список мышц (`primaryMuscle(ex)` обязан входить в `scope`); подобран так, чтобы `GROUP_RANK[ex.g]`
  (с `core → abs`) был **неубывающим** по дню и совпадал с порядком `groupRank` после `orderItems`;
- `maxEx`: 8 (генератор выдаёт 7–9 упражнений, не выше 8–9 и в пределах 50–90 мин); `cap` — потолок подходов на
  упражнение (совместим с `itemCap`);
- `slots`: упорядоченные слоты `{ groups:[...], pats?:[...], role?:'base'|'iso' }` — сначала базовые движения
  основных мышц дня, затем изоляция, чтобы `PAT_RANK` не убывал и `groupRank` не убывал после сортировки.
- `dayCount()` в `app.js` возвращает `5` при `S.daysPerWeek === 5`, иначе `clamp(S.daysPerWeek, 2, 4)`;
  `setDays` в `ui.js` принимает `5` (через `.chip[data-act="setDays"][data-v="5"]`, не добавляя новый `.seg`).
- В `volTarget` множитель `dayCount() === 2` работает и при 5 днях (т.е. при 5 днях базовый `volTarget` без
  двухдневного среза, а плановый прямой объём ограничивается `rpTargetDirect` и `itemCap`).

### 4.4 Точные параметры `splits5` (фиксируются до кода)
Пять дней спроектированы так, чтобы удовлетворять одновременно:
(1) `primaryMuscle(ex)` ∈ `scope`, (2) неубывание `groupRank` (`ex.g`, `core→abs`) и `PAT_RANK` после `orderItems`,
(3) 7–9 упражнений и 50–90 минут, (4) отсутствие недельных повторов `exId` на полном пуле,
(5) `weekFrequency >= 1` (кроме `traps`), (6) `weekVolume` внутри `volTarget` полос для 10 групп кроме `traps`,
(7) отсутствие комбинации `shoulders+chest` в одном дне (учитываем ограничение Тимко там, где это не ломает legacy-имена).

| key | name | scope (мышцы) | cap | maxEx | slots (порядок групп слотов) |
|---|---|---|---|---|---|
| A | Грудь и трицепс | `['chest','triceps','abs']` | 5 | 8 | `chest` база (hpush) → `chest` (любые) → `triceps` → `abs` |
| B | Спина и бицепс | `['back','biceps','traps','abs']` | 5 | 8 | `back` база (hpull/vpull) → `back` → `traps` → `biceps` → `abs` |
| C | Ноги и икры | `['quads','ham','glutes','calves','abs']` | 5 | 8 | `quads` база (squat/lunge) → `ham`/`glutes` (hinge — не якорь, но можно в slots после базы по groupRank=0) → `quads` изоляция → `calves` → `abs` |
| D | Плечи и трапеции | `['shoulders','traps','abs']` | 5 | 8 | `shoulders` база (vpush) → `shoulders` (delt_iso) → `shoulders` (rear_delt) → `traps` → `abs` |
| E | Руки и пресс | `['biceps','triceps','abs']` | 4 | 8 | `biceps` → `triceps` → `abs` |

Внимание к деталям сортировки (`groupRank` и `PAT_RANK` — из `app.js`):
- `GROUP_RANK`: `quads:0, ham:0, glutes:0, back:1, chest:2, shoulders:3, traps:4, biceps:5, triceps:6, calves:7, abs:8`
  (`groupRank(ex)` берёт `ex.g`, где `core → abs`; проверено скриптом: для всех 160 упражнений `gr(ex) === GR[primaryMuscle(ex)]`).
  В дне `orderItems` сортирует сначала по `groupRank`, внутри группы — по `PAT_RANK`. Поэтому:
  - в дне B `traps` (`groupRank=4`) идёт после `back`(1) и до `biceps`(5): `back(1) → traps(4) → biceps(5) → abs(8)` — неубывающий порядок;
  - в дне C `quads/ham/glutes` имеют `groupRank=0`, `orderItems` выстраивает их по `PAT_RANK` (базовые 0, затем изоляция 1), затем `calves`(7) и `abs`(8) — `groupRank` и `PAT_RANK` не убывают, `hinge` никогда не получает `anchor=true`;
  - в дне D `shoulders`(3) → `traps`(4) → `abs`(8), `PAT_RANK` внутри групп и между ними (0/2 → 2 → 5) не убывает;
  - в дне E `biceps`(5) → `triceps`(6) → `abs`(8), `PAT_RANK` (3 → 3 → 5) не убывает; комбинации `shoulders+chest` нет, `weekFrequency` остаётся ≥1 для всех мышц (кроме `traps`, где частота тоже ≥1 на полном пуле за счёт дня B), а `weekVolume` удерживается внутри `volTarget` полос за счёт `overHigh`, `itemCap` и `rpSetCap`.

Финальный список `splits5` (именно он идёт в `data.js`):
1. `A` — `'Грудь и трицепс'`, `scope: ['chest','triceps','abs']`, `cap: 5`, `maxEx: 8`.
2. `B` — `'Спина и бицепс'`, `scope: ['back','biceps','traps','abs']`, `cap: 5`, `maxEx: 8`.
3. `C` — `'Ноги и икры'`, `scope: ['quads','ham','glutes','calves','abs']`, `cap: 5`, `maxEx: 8`.
4. `D` — `'Плечи и трапеции'`, `scope: ['shoulders','traps','abs']`, `cap: 5`, `maxEx: 8`.
5. `E` — `'Руки и пресс'`, `scope: ['biceps','triceps','abs']`, `cap: 4`, `maxEx: 8`.

Для дней A–E `slots` в `D.METHOD.rp.splits5` задают порядок подбора кандидатов внутри групп (генератор всё равно
прогоняет `orderItems` в конце): база группы → изоляция группы → следующая группа по `GROUP_RANK`.
Конфликт новичка и 7–9 упражнений: гайд RP Strength советует новичку 4–6 упражнений по 2–5 подходов; из-за
тестового контракта платформы 7–9 упражнений новичок получает **малые подходы на упражнение (2, иногда 3 — в пределах
`itemCap`, `volTarget` и `MIN_SESSION` 50 мин)**. Это явно записывается в `program.warnings` и
`program.debug.levelCompromise` как инженерный компромисс (общий недельный прямой объём новичка остаётся малым!).

---

## 5. Выбор и замена упражнений: 4 критерия RP + боль + SFR

### 5.1 Четыре критерия замены (Майк, Help Center `44224213235479` и muscle guides — тип A)
Упражнение **не меняется просто потому, что прошла неделя или «надо разнообразить»**. Меняем, если:
1. **Нет роста силы в повторах** на сопоставимом весе в течение нескольких сопоставимых сессий (не 1–2, а устойчивый
   застой — в ядре `ProgressAnalyzer` `possible_stall` с 3 сессий, `stall` с ≥4; даже тогда застой сам по себе
   **не заменяет якорь автоматически** — сначала проверяются техника, RIR, веса, сон, объём, частота).
2. **Боль в суставах или соединительной ткани растёт неделями** (или любая боль на упражнении — см. §5.2).
   Боль — **безусловный** повод убрать упражнение немедленно.
3. **Фазовая необходимость**: упражнение больше не попадает в целевой диапазон повторов фазы (например, тяжёлая
   силовая фаза 5–10 → гипертрофийная 10–20).
4. **Потеря связи с мышцей / свежести / пампа (`stale`)**: «надоевает» в смысле отсутствия целевой стимуляции
   при нормальном выполнении — упражнение перестало давать ощутимую работу целевой мышцы.

Если всё это в порядке — упражнение можно оставлять **хоть год** («If it ain't broke, don't fix it» по смыслу гайдов;
перевод смысла, не дословная цитата страницы).

### 5.2 SFR (Stimulus-to-Fatigue Ratio) и боль
- **SFR** (книга *Scientific Principles of Hypertrophy Training*, muscle guides): предпочитаем упражнения с высоким
  отношением стимула к утомлению — стабильная техника, понятная целевая мышца, минимум лишней системной/поясничной
  усталости и дискомфорта в суставах (поэтому в изоляции/доборе отдаётся приоритет стабильным вариантам `machine`/`cable`
  при равном `needScore`, а `hinge` не делается якорем `anchor` — требование платформы и высокая стоимость поясницы).
- **Боль ≠ усталость:** подробный контракт в §10. Любое `exId` из `S.pain` исключается из `pool()`, из кандидатов
  генератора, замен, листов выбора (`sheetHtml`), `pickAdd`, рекомендаций `AdaptationEngine` и `startSession`
  (заменяется в копии тренировки доступной альтернативой). Закреплённые (`it.pinned`) и якорные (`it.anchor`) упражнения
  с болью **тоже заменяются**, с записью причины «боль — не усталость» в `program.block.anchorChanges` и `S.adaptLog`.

### 5.3 Восемь тренировочных ролей `it.trole`
Тренировочная роль хранится в `it.trole` (в `history`/`active` — в `entry.trole`), чтобы **не затирать**
`it.role` (`'anchor' | 'accessory'` — служебная роль якорей `syncAnchors`). `trole` переживает `syncAnchors`,
`migrateState` (валидная роль не затирается), `regenerateDay`, `manualSwapItem`, `finishProgramObject`.
Восемь ключей (`D.METHOD.rp.troles` — ровно 8 ключей, иначе ошибка QC/теста):

| Ключ `trole` | Русская метка (`TROLE_LABELS`) | Правило сопоставления `troleFor(ex)` (проверяется сверху вниз) |
|---|---|---|
| `stability_core` | Стабильность и кор | `ex.pat === 'core'` (или `ex.g === 'abs'`/`ex.g === 'core'`) |
| `compound_base` | Базовое многосуставное | `PAT_RANK[ex.pat] === 0`, не `hinge` и `ex.eq` не `machine`/`smith` (свободный вес и собственный вес: штанга, гантели, турник, брусья) |
| `lengthened_bias` | Акцент на растянутой позиции | `hinge` (RDL/наклоны — бицепс бедра и ягодицы в растянутой позиции) + явные id `troles.lengthenedIds = ['incline_curl','db_fly_incline','db_fly']` (сгибания на наклонной скамье и разведения гантелей — растяжка целевой мышцы, muscle guides RP) |
| `shortened_bias` | Акцент на сокращённой позиции | Явный список `troles.shortenedIds = ['pec_deck','conc_curl','kickback']` (пек-дек, концентрированные сгибания, разгибания с отведением назад — пиковое сокращение; не пересекаются с `lengthenedIds`) |
| `isolation_multi` | Изоляция многофункциональной группы | `PAT_RANK >= 1` и `ex.pat` в `troles.multiPats = ['delt_iso','rear_delt','traps','calves','quad_iso']`, если не попало в ветки выше |
| `isolation_single` | Изоляция односуставная целевая | Оставшиеся `PAT_RANK >= 1` вне `multiPats` (`biceps`, `triceps`, `ham_iso`, `glute_iso`, `chest_iso`, `lat_iso` вне списков выше) |
| `secondary_compound` | Многосуставное в тренажёре | `PAT_RANK[ex.pat] === 0 && (ex.eq === 'machine' \|\| ex.eq === 'smith')` — стабильная траектория, меньше утомления стабилизаторов (SFR-адаптация) |
| `high_rep_pump` | Высокоповторный памп/добор | `ex.pat === 'chest_iso' && ex.eq === 'cable'` (`cable_fly` — кроссоверы/разведения в блоке, классический RP pump-диапазон 15–30 по muscle guide груди) |

Чтобы сопоставление было простым, прозрачным и тестируемым (одна функция, без чёрного ящика), фиксируем
**окончательный детерминированный порядок `troleFor(ex)`** (проверяется строго сверху вниз, первая совпавшая ветка побеждает):
1. `ex.pat === 'core' || ex.g === 'core' || ex.g === 'abs'` → `'stability_core'`.
2. `ex.pat === 'hinge'` → `'lengthened_bias'` (наклоны/тяги на прямых ногах — натужная работа бицепса бедра/ягодиц в растянутой позиции, muscle guides RP).
3. `PAT_RANK[ex.pat] === 0 && (ex.eq === 'machine' || ex.eq === 'smith')` → `'secondary_compound'` (многосуставное в тренажёре/Смите: стабильная траектория, меньше стабилизаторного утомления — SFR-адаптация).
4. `PAT_RANK[ex.pat] === 0` → `'compound_base'` (базовые со свободным весом/собственным весом).
5. `(ex.pat === 'chest_iso' && ex.eq === 'cable')` → `'high_rep_pump'` (кроссоверы/разведения в блоке — типичный RP high-rep/pump диапазон 15–30, muscle guide груди).
6. Явные списки из `D.METHOD.rp.troles`:
   - `lengthenedIds` → `'lengthened_bias'` (наклонные разведения/сгибания/подъёмы с растяжкой из существующих `D.EXERCISES`);
   - `shortenedIds` → `'shortened_bias'` (пек-дек/бабочка, разгибания на трицепс в блоке с фиксацией плеча и т.п. из существующих `D.EXERCISES` — id берутся строго из реальных `D.EXERCISES`).
7. `PAT_RANK[ex.pat] >= 1` → `'isolation_multi'`, если `ex.pat` входит в `troles.multiPats` (`['delt_iso','rear_delt','traps','calves','quad_iso']`), иначе → `'isolation_single'`.

Каждый из 8 ключей присутствует в `D.METHOD.rp.troles` с `{ label, why, repHint, rirHint }`, и каждый ключ
встречается среди 160 упражнений (проверяется тестом `generator.html`).

---

## 6. Подходы, повторы, отдых и RIR/RPE

### 6.1 Рабочий подход и коридор интенсивности (тип A — `training-volume-landmarks-muscle-growth`)
- Рабочий подход для гипертрофии: нагрузка **30–85 % 1RM**, диапазон **5–30 повторений**, близость к отказу
  **0–4 RIR** (константы `landmarks.weightLoPct = 30`, `weightHiPct = 85`, `landmarks.rirLo = 0`,
  `landmarks.rirHi = 4`). Нагрузка легче ~30 % 1RM и дальше 4 RIR не даёт надёжного стимула; регулярный отказ
  на всех подходах повышает утомление быстрее, чем стимул (и Helms 2020, и Майк против постоянного отказа).
- Распределение повторов (Майк): ~50 % рабочих подходов в среднем диапазоне **10–20** (`repRanges.mainBand = 1`,
  `mainShare = 0.5`), остальное пополам между **5–10** и **20–30** (`bands = [[5,10],[10,20],[20,30]]`).
  Straight sets — основа; down sets (после снижения веса на 10–20 % при сохранении RIR) — допустимый инструмент
  объяснения, но автоматически в план не навязывается.

### 6.2 Отдых между подходами
- Константы `D.RULES.rest`, `DS.restFor`, `D.RULES.schemes` и `DS.scheme`/`schemeForGoal` **не изменяются**
  (инвариант платформы и тестов). В них отдых уже выстроен по типу движения/цели (база длиннее, изоляция короче;
  в `cut` 90–150 с, чтобы сохранять нагрузку при сушке).
- Объяснение `rest` берётся из правила схемы: RP рекомендует отдых, достаточный для сохранения качества следующего
  подхода (не резать отдых в ущерб рабочим повторам; muscle guides: обычно 2–3+ мин на тяжёлую базу и ~1–2 мин на
  изоляцию — приводится в `ExplanationEngine` как пояснение к фактическому `it.rest`).

### 6.3 RIR и RPE: хранение, пересчёт, запрет выдумывания
- **Целевой RIR упражнения в плане `it.rir` — целое число `0..3`** (инвариант платформы).
- **RIR-волна мезоцикла** хранится в `program.mesocyclePlan` (и `program.rp.rirWave`) и в `program.debug`, она
  **не перезаписывает** `it.rir` автоматически каждую неделю, чтобы не сбивать план и legacy-тесты. Волны по уровням
  (`D.METHOD.rp.rirWaves`):
  - `beginner`: старт с большим запасом `[4, 3, 3, 2, 2, 2, 3, 3]` (первые 2 недели легко — гайд RP Strength;
    Майк: у новичков ошибка оценки RIR, не гоним к отказу); `mesoWeeks: [6, 8]`.
  - `intermediate`: классическая волна Майка `[4, 3, 2, 1, 0]`-тип по длине блока (базовый массив `[4,3,2,1]`,
    старт целевого RIR упражнения `it.rir` задаётся из схемы с учётом `levels.intermediate.rirStart = 3`);
    `mesoWeeks: [4, 7]` (гайд 4–7, Майк HC 4–7).
  - `advanced`: `[3, 2, 2, 1, 1, 0]` (точность RIR ±1, длина накопления 3–6 недель по HC Майка); `mesoWeeks: [3, 6]`.
- **Логгер (`WorkoutLogger`, `startSession`, `finishSession`, UI):**
  - Пользователь может вводить **RIR** (кнопки `.rirbtn` / `cycleSetRir`: `undefined → 0 → 1 → 2 → 3 → 4 → 5 → undefined`,
    значение пишется в `row.rir`) **или RPE** (`cycleSetRpe` / `setSetRpe` в `app.js`).
  - При вводе RPE `v` (диапазон UI `6..10`): `row.rpe = v` и `row.rir = clamp(Math.round(10 - v), 0, 10)`.
    Формула `RIR = clamp(10 − RPE, 0, 10)` (Zourdos/Helms — базовая шкала RPE 6–10; расширение `clamp` до 0–10 —
    инженерная адаптация для безопасного ввода любого числа).
  - `cycleSetRpe(ei, si)` цикл: `undefined → 6 → 7 → 8 → 9 → 10 → undefined`. На шаге возврата в `undefined`
    удаляются и `row.rpe`, и выставленный им `row.rir` (если `row.rir` не менялся отдельно после ввода RPE — храним
    отметку `row._rpeRir` или удаляем `rir`, если `row.rir === clamp(Math.round(10 - prevRpe), 0, 10)`).
    **`row._rpeRir` в историю не сохраняется** (чистое хранение: `finishSession` копирует только `w, r` и введённые
    `rir`/`rpe`, причём `WorkoutLogger.cleanSet` убирает служебные ключи).
  - Если пользователь ввёл и RPE, и RIR вручную — сохраняются **оба** числа как введены (при `s.rir` без `s.rpe`
    `s.rpe` не выдумывается; при `s.rpe` без `s.rir` вычисленный `10 - s.rpe` используется в аналитике локально).
  - **Если RIR/RPE не вводили — в `row` и в `h.entries[i].sets[j]` нет свойства `rir`** (и нет `rpe`).
    Старые записи `history` **никогда не мутируются** `migrateState`/`WorkoutLogger` (никакой дописки `rir: 0` или `2`).
  - При чтении аналитикой эффективный RIR считается локально функцией `effRir(s)`:
    если `isNum(s.rir)` → `s.rir`, иначе если `isNum(s.rpe)` → `clamp(10 - s.rpe, 0, 10)`, иначе `null`.
    Объект `s` не меняется. `ProgressionEngine.decide` делает то же самое внутри (`isNum(r.rir) ? r.rir : (isNum(r.rpe) ? clamp(10 - r.rpe, 0, 10) : undefined)`).
  - **RIR ≠ слово в UI при выключенном RIR:** если `S.settings.rirEnabled === false`, на экране `session` нет
    подстроки `'RIR'` вообще (`.sess-hint` и `.rirrow` скрываются по старому правилу; строка ввода RPE называется
    только `'RPE ...'` без букв `RIR`).

### 6.4 Быстрый ввод и поля логгера
- При старте тренировки `startReps = nextReps` (целевые повторы из прогрессии) и каждая строка `rows` предзаполнена
  `{ w: weight, r: startReps, done: false }` (при активной разгрузке вес срезается правилом `startSession`/DeloadEngine
  так же, как сейчас; важно: `it.rir` плана на разгрузке ≥3, но в `rows` `rir` не проставляется заранее!).
- `WorkoutLogger` (`engine.js`, чистый, без DOM/LS/`Math.random`, `now` параметром):
  - `normalizeRow(row)` → `{ w:Number, r:Number, done:Boolean }` + `rir` (если вводили) + `rpe` (если вводили);
  - `buildEntry(e)` → `{ exId, plannedSets, sets:[...doneRows], doneSets, completedAll, targetRir, lo, hi, role, trole }`
    + опционально `comment` (если непустой), `pain` (только если `e.pain === true` — но в историю боль пишется также
    через `S.pain`/`S.painLog`; наличие `e.pain` в `he` допускается, главное — не ломать `adaptive.html`, который
    проверяет `sets.length`, `plannedSets` и отсутствие `rir` в `s`), `rpe` только внутри `s` (не дублируем лишнего);
  - `buildRecord(opts)` → запись истории `h` с `{ id, ts, dayKey, dayName, duration, volume, entries, prog, feel }`
    + `comment` (из `S.active.comment`, если непустой), `recovery` (1–5, если введено), `soreness` (0–3, если введено),
    `doneSets` (сумма выполненных подходов тренировки, если записываем — в `adaptive.html` проверяются `volume`,
    `feel`, `entries[i].sets`, `entries[i].plannedSets`, поэтому дополнительные поля `h` безопасны, если не трогают
    `volume` и `sets`!). Проверка по `adaptive.html` (строки 230–238): `rP.volume === 40 * 24` (сумма `w*r` по `sets`
    с `r > 0` — `h.volume` продолжает считаться ровно как сейчас!).
  - `RIR = clamp(10 - RPE, 0, 10)` доступно как `WorkoutLogger.rpeToRir(rpe)` и `WorkoutLogger.rirToRpe(rir)` (`10 - rir`).

---

## 7. Прогрессия нагрузки (`ProgressionEngine` + RP-правила)

### 7.1 Базовая механика двойной прогрессии (уже в `ProgressionEngine.decide`, сохраняется)
Диапазон `lo..hi`, целевой RIR `targetRir`, план подходов `plannedSets`, выполненные строки `doneRows`:
1. **Повышение веса (`bump`)** — только при одновременном выполнении критериев:
   - все запланированные подходы выполнены (`allDone`);
   - вес во всех рабочих подходах на верхней границе (`minR >= hi`);
   - целевой RIR не пробит (`rirOk !== false`: ни один подход не имеет эффективный RIR `< targetRir`);
   - ощущения не «тяжело» (`feel !== 'hard'`);
   - есть хотя бы один сигнал о запасе: введённый RIR/RPE или ощущения (`feel === 'normal' | 'easy'`);
     при полном отсутствии RIR и ощущений — **вес не повышается автоматически** (держим и собираем данные).
2. **Прогресс повторами (`reps`/`hold` с ростом `targetR`)**: план выполнен, но не все подходы на `hi` —
   вес держим, целевые повторы `targetR` растут на +1 в пределах `hi`. На следующей тренировке `startReps = nextReps`
   (т.е. `row.r` предзаполнен новой целью — проверено `adaptive.html`).
3. **Свой вес (`stepFor(ex) === 0`, например `pushup`)**: вес остаётся `0` (не выдумывается!), прогресс идёт
   по повторам (`hold` с `action: 'reps'`), никаких `bump` с ненулевым весом.
4. **Шаг назад (`backoff`)** — **не по одной просадке** и **никогда по волне «2 вперёд — шаг назад»**:
   `S.weights[id].wave` не используется для отката. `backoff` срабатывает только при повторной просадке ниже `lo`
   (при `allDone`, тяжёлых ощущениях/низком RIR и хроничности `priorBelowLo`/серии), либо как мягкое снижение веса
   в сценарии Г / при признаках недостаточного восстановления через `AdaptationEngine` (и только в режиме `auto`
   как `backoff_weight` либо по подтверждению в `recommend`).

### 7.2 RP-шаги веса и влияние на адаптацию (тип A + инженерная адаптация)
- `D.METHOD.rp.steps`: `{ barbellKgPerWeek: 2.5, dumbbellEveryWeeks: 2, returnRirWeek1: [4, 5], returnSetsRange: [1, 3] }`.
  У Майка шаг штанги ~5 lb (~2.5 кг) в неделю, гантели — раз в 2–3 недели (`progressing-for-hypertrophy`, `gym-return-guide`).
  Наш `ProgressionEngine` повышает вес на `stepFor(ex)` (штанга 2.5 кг — совпадает с RP), а в объяснении `reason` для
  гантелей указывает RP-рекомендацию «гантели — не чаще чем раз в 1–2 недели, малыми шагами».
- **Ручной вес пользователя не затирается молча (жёсткий инвариант):**
  - Если пользователь вручную выставил вес (`S.weights[id].manual === true` или `entry.manualW === true` в активной
    тренировке — ставится при редактировании веса вручную в UI), `finishSession` передаёт `ctx.manualW = true` в
    `ProgressionEngine.decide`.
  - В `decide` гард `ctx.manualW` стоит **до** любых `bump`/`backoff` веток (после вычисления метрик, но до смены веса):
    `w`/`to` остаются равными текущему рабочему весу (`prevW`/`workW`), возвращается решение с `manualProtected: true`
    и объяснением в `reason` («Вес задан вами вручную — автоматика его не меняет»). `nextReps` при этом не ломается
    (`targetR` может обновляться по повторам только если это не меняет `w`).
  - В `finishSession` при `manualProtected` (или `wRec0.manual`) в `S.weights[e.exId]` сохраняются ручной `w` и флаг
    `manual: true` (а `r` обновляется по факту для отображения, `targetR` — аккуратно, вес никогда не перезаписывается
    расчётным `res.w`!). Пользователь может снять ручную фиксацию явным действием (сброс `manual` при следующем ручном
    изменении — остаётся `manual: true` пока он сам меняет вес).

---

## 8. Мезоциклы, обучение на мезоциклах и MRV

### 8.1 Длительность и структура мезоцикла (тип A: HC «Mesocycle Length», `progressing-for-hypertrophy`, muscle guides)
- Накопление (accumulation):
  - `beginner`: **до 8 недель** по HC Майка (в muscle guides до ~12 — в ядре `mesoWeeks: [6, 8]`, консервативно в рамках HC);
  - `intermediate`: **4–7 недель** (`mesoWeeks: [4, 7]`);
  - `advanced`: **3–6 недель** (`mesoWeeks: [3, 6]`).
- Старт накопления — около индивидуального MEV с RIR 3–4 (у новичка 3–4+, не ближе к отказу) и постепенным снижением
  целевого RIR по волне `mesocyclePlan.rirWave` к 1–0 только там, где это безопасно (изоляция — допустимо, тяжёлая
  база со свободным весом — лучше держать RIR ≥1; цитата Майка по смыслу: «getting to failure too soon is MUCH WORSE…»
  — в тексте объяснений передаём смысл без выдуманных страниц).
- После накопления — **разгрузка (deload) ~1 неделя**, а не бесконечный рост. Но календарная дата сама по себе
  **не запускает** разгрузку автоматически: решают сигналы восстановления/переносимости (см. §9 и §11).
- После блока (пример RP — тип B, не обязательное правило): в примерах программ Майка после мезоцикла иногда
  предлагается ~месяц на MV (2 раза/нед) или 1–2 недели активного отдыха (~1 раз/нед, ~2 рабочих подхода, ~50 %
  веса). Упоминается в методологии как **пример RP**, автоматически не применяется.

### 8.2 Трекер мезоцикла (`DSE.MesocycleTracker` и `S.mesocycles`)
Структура хранения в `S`:
- `S.mesoCurrent` — **не создаём отдельного поля**, чтобы не плодить рассинхрон: текущий мезоцикл определяется как
  последний элемент `S.mesocycles` с `status === 'active'` (или `S.mesocycles` содержит только **завершённые**
  мезоциклы, а текущий хранится в `S.mesoActive`?). Чтобы контракт был предельно простым для тестов и кода,
  фиксируем одно решение:
  **`S.mesocycles` — массив записей мезоциклов; последняя запись с `status: 'active'` — текущий мезоцикл;**
  при отсутствии активной записи `MesocycleTracker.current(state, now)` создаёт (возвращает объект и, при вызове
  из `app.js`, записывает в `S.mesocycles`) новую запись `{ id, status:'active', startedAt:now, endedAt:null, weeksTarget, level, sessions:[], muscleSets:{}, startVolume:{}, fatigueSignals:[], adjustments:[], reasons:[] }`.
  В чистом `engine.js` `MesocycleTracker.current(mesocyclesArray, state, now)` не мутирует вход, а возвращает найденный
  или новый объект (запись в `S` делает обёртка в `app.js` или явный `recordSession`, который мутирует переданный
  `state.mesocycles` по явному контракту — `MesocycleTracker` работает с переданным `state` так же, как существующие
  `DeloadEngine.start(state, ...)` мутируют переданный `state.program`: это допустимо, т.к. `engine.js` не трогает
  DOM/LS и не читает глобальный `S`). Зафиксируем: **модули `engine.js` могут читать/мутировать только явно переданный
  им `state` (и его копии), но никогда не обращаются к `window.DS`, `localStorage`, `document`, `Math.random` или
  `Date.now()` — время всегда параметр `now`.**

Формат записи мезоцикла при завершении (`MesocycleTracker.complete(state, now, extra)` → переводит активную запись
в `status: 'completed'`, `endedAt: now` и дописывает итоги; кап массива `D.METHOD.rp.logs.mesocyclesMax = 24`):
```js
{
  id: 'm' + startedAt,
  status: 'completed',
  startedAt: Number, endedAt: Number, weeks: Number,
  level: 'beginner'|'intermediate'|'advanced',
  daysPerWeek: Number,
  volumeByMuscle: { [m]: { avgWeeklyDirect: Number, lastWeeklyDirect: Number } },
  performance: { progressedEx: Number, stableEx: Number, declinedEx: Number, summary: String },
  frequency: { planned: Number, completed: Number, skipped: Number },
  recovery: { goodSessions: Number, normalSessions: Number, insufficientSessions: Number, decliningSessions: Number, avgScore: Number },
  responseToLoad: 'positive' | 'mixed' | 'negative',   // реакция на рост нагрузки за мезоцикл
  adjustments: [ { at: Number, kind: String, reason: String } ], // причины корректировок за мезоцикл
  reasons: [ String ]
}
```
**Обучение по мезоциклам (`Landmarks.refineFromMesocycle`):**
- Уточнение индивидуальных `mev/mav/mrv/working` и `confidence` выполняется **только по ≥2 завершённым мезоциклам**
  (`mesoRefineMinCycles: 2`), в которых есть данные по этой мышце. По одной тренировке или одному мезоциклу
  `working` автоматически не растёт (максимум меняется `note`/`confidence` до `'medium'` при хороших данных? Нет —
  ещё строже и проще для проверки: **при `completedCount < 2` функция `refineFromMesocycle` возвращает лендмарки
  без изменения чисел `mev/mav/mrv/working/mrv` и без повышения `confidence`**, только `cycles: completedCount`).
  Это исключает любые споры и гарантирует выполнение правила «уточнять по нескольким мезоциклам, не по одной тренировке».

### 8.3 Локальный и системный MRV (тип A — muscle guides RP и HC RP)
- **Локальный MRV мышцы:** признак — спортсмен **не может повторить прежние рабочие повторы в двух подряд сессиях**
  на целевую мышцу при сопоставимом весе (в данных: падение `sumR` или `minR` на 2+ сессии подряд по упражнениям с
  `primaryMuscle(ex) === m`, без объяснения сменой веса/разминкой).
  Протокол Майка при локальном MRV (описываем в рекомендации `AdaptationEngine` и `RecoveryMonitor`, в `recommend` —
  как рекомендация, в `auto` — только через разрешённые безопасные действия `reduce_volume` / `backoff_weight` без
  роста объёма):
  1. Следующая тренировка этой мышцы — **½ подходов, ½ повторов, ½ веса** (или снижение до поддерживающего стимула);
  2. Затем возврат к весу примерно наполовину между стартовым весом мезоцикла и достигнутым перед MRV (и объёмом
     наполовину между стартовым объёмом и достигнутым MRV) при **RIR ≈ 2**.
- **Системный MRV:** сочетание признаков со стороны всего организма — ухудшение сна, снижение аппетита, частые
  болезни/простуды, тяжёлое общее самочувствие — **плюс** несколько мышц одновременно на локальном MRV (или серия
  тяжёлых тренировок с недобором по `FatigueAnalyzer`).
  Решение: **рекомендация разгрузки (`start_deload`) или паузы/снижения объёма**, но **не автоматическое
  списание всей программы и не решение по одной тренировке**. В режиме `auto` системный MRV тоже идёт только через
  разрешённый безопасный `start_deload` (срез `DeloadEngine`) или `reduce_intensity`/`reduce_volume`, никогда — через
  повышение нагрузки.

---

## 9. Восстановление: четыре состояния (`RecoveryMonitor`)

### 9.1 Многомерность оценки (Helms + RP; `recovery` в `D.METHOD.rp`)
Оценка восстановления **никогда не строится по одному показателю** (`recovery.singleMetricDecision = false`) и
**не требует наличия крепатуры** (`recovery.krepaturaRequired = false` — отсутствие боли в мышцах после тренировки
не означает отсутствие прогресса и не означает недовосстановление).
Учитываемая совокупность сигналов (что есть в `S`, то и читается):
1. **Динамика весов и повторов**: выполнение `plannedSets`, сравнение `minR`/`maxR`/объёма повторов с предыдущими
   сопоставимыми сессиями тех же `exId` (разные `exId` не склеиваются!).
2. **Целевой RIR / фактический RIR-RPE**: доля подходов с эффективным RIR ниже `targetRir` (переутомление в подходе,
   «слишком рано в отказ») или систематически `targetRir` недостижим без чрезмерного усилия.
3. **Субъективная тяжесть тренировок (`h.feel` / `S.active.feel`)**: доля `'hard'` среди последних сессий.
4. **Крепатура (`soreness` — 0..3 или текстовый уровень; `S.soreness`, `h.soreness`, `S.active.soreness`)** — учитывается
   как **дополнительный**, но необязательный сигнал: сильная длительная крепатура — плюс к нагрузке на восстановление,
   её отсутствие **не обнуляет** другие сигналы и **не даёт** положительных баллов «восстановлен».
5. **Самочувствие / готовность (`recovery` — 1..5 от пользователя: сон, энергия, аппетит, общий фон)**:
   хранится в `S.active.recovery` (во время тренировки) и `h.recovery` (в записи истории), либо передаётся в
   `RecoveryMonitor.evaluate(state, now, opts)` через `opts.readiness` (`{ recovery: 1..5, sleep: 'good'|'bad', nutrition: 'ok'|'low', illness: bool }`).
   Если данные о сне/питании/самочувствии не введены — мы **не выдумываем их** и явно отмечаем в `missing`, что
   оценка опирается на объективную производительность, RIR и ощущения тяжести.
6. **Регулярность и пропуски**: частота тренировок за последние 14–28 дней относительно `S.daysPerWeek`, серии
   пропусков. Хронические пропуски могут означать как избыток усталости (тело «не идёт»), так и проблему расписания —
   поэтому пропуски сами по себе **не диагностируют недовосстановление**, а снижают уверенность и идут в контекст.
7. **Боль — ВНЕ балла усталости (`painSeparate: true`):** наличие `S.pain` или `entry.pain` **не увеличивает** `score`
   восстановления и не переводит состояние в `insufficient`. Боль выводится отдельным флагом `painFlag: true` и
   списком `painExercises: [...]` с собственным действием «заменить/исключить болезненное упражнение (боль — не усталость)».

### 9.2 Четыре состояния и действия
Коды и русские названия (константы в `D.METHOD.rp.recovery.states`):
1. `good` — **«Переносится хорошо»**.
   - Критерии: нет устойчивого падения повторов/весов, `feel === 'hard'` редко (≤20 % последних сессий), недобор
     целевого RIR редкий (`< 20 %` подходов с `effRir < targetRir` и нет серии RIR 0 против цели 2–3), ощущения
     преимущественно `normal`/`easy`, `recovery` (если дано) ≥4, нет серии тяжёлых пропусков по недомоганию;
     дополнительные сигналы (`soreness` 0–1, если указана) не противоречат.
   - Действия: **сохранять текущий объём и план**, продолжать прогрессию весом/повторами по критериям `ProgressionEngine`.
     **Объём не повышать** («Прогрессирует на текущем объёме — зачем добавлять подходы?»).
2. `normal` — **«Переносится нормально»**.
   - Критерии: есть отдельные тяжёлые тренировки (`hard` до ~40 %) или единичный недобор подходов/RIR, но нет серии
     падений результатов (не ≥2 подряд просадок на нескольких упражнениях) и нет системного ухудшения; балл `score`
     в промежуточной зоне (ниже порога `insufficient`).
   - Действия: **не повышать объём**, держать рабочие веса и целевой RIR (не гнаться за отказом), следить за сном
     и регулярностью, продолжить сбор данных. Не менять программу.
3. `insufficient` — **«Признаки недостаточного восстановления»**.
   - Критерии (`recovery.insufficientSignals = 3` накопленных независимых сигналов ИЛИ тяжёлый комплекс):
     независимые сигналы (считаются в `signals` с весами 1, балл `score`):
     - серия `feel === 'hard'` в последних 3–4 тренировках (`>= 2` из последних 3 или `>= 3` из последних 5) — **+2**;
     - систематический недобор `plannedSets` (не выполнено полностью в ≥2 из последних 3 сессий) — **+1**;
     - повторяющийся недобор RIR (`effRir < targetRir` у значимой доли подходов, включая `RPE 9–10` при цели `RIR 2–3`)
       в последних сессиях — **+1**;
     - падение рабочих повторов при том же весе (просадка на ≥2 повтора в последней сопоставимой сессии на 2+ упражнениях
       или повторная просадка на тех же упражнениях) — **+2**;
     - низкое самочувствие/сон/питание, если введены пользователем (`recovery <= 2` из 5, `sleep === 'bad'`,
       `nutrition === 'low'`, `illness === true`) — **+2** (каждый источник суммируется максимум один раз);
     - длительная выраженная крепатура (`soreness >= 3` из 3 в ≥2 записях подряд), **если указана** — **+1**
       (отсутствие крепатуры даёт **0** штрафов!).
     Порог: `score >= 3` при наличии минимум **2 разных типов сигналов** (чтобы один только плохой сон или одна крепатура
     не ставили диагноз в одиночку — `singleMetricDecision: false`), либо подтверждённая серия из `FatigueAnalyzer`
     (`deloadRecommended === true` при `score >= 4` и `signalSessions >= 2`) даёт `insufficient` (или `declining`,
     если есть и падение результатов ≥ порога ниже).
   - Действия: **не повышать нагрузку и объём**, рассмотреть **снижение объёма** (например, −20–30 % рабочих подходов
     на пострадавшую мышцу/тренировку) и/или **интенсивности** (снизить рабочие веса на ~5–10 % или поднять целевой RIR
     на +1–2), проверить сон и питание, при сохранении сигналов — **предложить разгрузку** (`start_deload` через
     `DeloadEngine`).
4. `declining` — **«Устойчивое ухудшение результатов»**.
   - Критерии: падение результатов (снижение повторов при том же или сниженном весе / снижение e1RM) наблюдается на
     **≥ `recovery.decliningMinSessions` (= 4) тренировках подряд / в серии из ≥4 последних сопоставимых сессий**
     по нескольким упражнениям (`ProgressAnalyzer` `decline`/`stall` с падением, `FatigueAnalyzer` падение `minR`
     на 2+ при ±3 % весе в нескольких сессиях) и сопровождается хотя бы ещё одним сигналом (тяжесть `hard`, недобор
     RIR, плохое самочувствие/сон или системный MRV из §8.3). Также ставится при выраженном системном MRV
     (`illness` + падение результатов на многих мышцах).
   - Действия: **не повышать нагрузку ни в коем случае**, **рекомендовать разгрузку** (`start_deload` через
     `DeloadEngine` — в `recommend` карточка с подтверждением, в `auto` разрешённое действие `start_deload`) либо
     заметное снижение объёма и весов с последующим перезапуском накопления; разобрать причины (сон, питание, стресс,
     перерыв/болезнь). Программа целиком **не переписывается в случайный новый сплит** — сохраняются упражнения и
     структура, меняется нагрузка/объём на время восстановления.

Результат `RecoveryMonitor.evaluate(state, now, opts)`:
```js
{
  code: 'good' | 'normal' | 'insufficient' | 'declining',
  state: 'good' | 'normal' | 'insufficient' | 'declining',  // дубль для удобства вызова
  label: 'Переносится хорошо' | ...,                        // из states[code].label
  score: Number,                                           // сумма баллов сигналов восстановления (без боли!)
  signalKinds: Number,                                     // число разных типов сигналов
  signals: [ { kind, label, weight } ],                     // расшифровка каждого сигнала
  actions: [ String ],                                     // понятные действия на русском
  missing: [ String ],                                     // каких данных не хватает (сон/крепатура не обязательны — крепатура сюда НЕ пишется!)
  painSeparate: true,
  painFlag: Boolean,
  painExercises: [ exId ],
  reasons: [ String ]
}
```
Заметьте: крепатура **не попадает** в `missing` (она необязательна по методологии), а вот неуказанные сон/самочувствие
могут упоминаться в `missing` как «можно дополнительно указать сон и самочувствие для точности», без влияния на код.

---

## 10. Боль — это не усталость (единый контракт безопасности)

Боль — сигнал потенциальной травмы/раздражения тканей, а не «недовосстановление мышцы, которое лечится разгрузкой».
Поэтому боль обрабатывается **отдельным контуром**, а не через `FatigueAnalyzer` или балл усталости.

1. **Единый источник истины — `S.pain`**: массив канонических `exId` (алиасы из `D.ALIAS` приводятся через `canonId`,
   дубли удаляются, неизвестные `exId` отфильтровываются). Плюс журнал `S.painLog` — массив событий
   `{ id, exId, type: 'add' | 'clear', reason, at, date }` с капом `D.METHOD.rp.logs.painLogMax = 300`
   (при переполнении удаляются самые старые элементы `splice(0, len - max)`).
2. **Две разные функции доступности:**
   - `DS.isAvailable(ex)` — **только оборудование** (`S.equipment` содержит `ex.eq`); не проверяет боль (чтобы не
     ломать проверки инвентаря и чтобы логика была прозрачной);
   - `DS.isPainFree(ex)` — `!!ex && S.pain.indexOf(canonId(ex.id)) === -1`.
   Для любой выдачи упражнений пользователю обязательно **оба** условия (`isAvailable(ex) && isPainFree(ex)`):
   - `pool()` в `app.js` возвращает `S.selected.map(byId).filter(Boolean).filter(isAvailable).filter(isPainFree)`
     — стоп: раньше `pool()` не фильтровал `isAvailable`? Проверяем текущий `pool()`: в `app.js` строка 301 `pool()`
     фильтрует по `S.selected` и доступности оборудования (уточним при чтении строки 301 перед правкой: сохраним
     текущее поведение по оборудованию и **добавим** `.filter(isPainFree)` — чтобы `pool()` никогда не возвращал
     болезненные упражнения!).
   - `generateProgram`, `buildSplitDay`, `buildCustomDay`, `slotCandidates`, `topUpForDuration`, `balanceVolume`
     (добор только из доступного и безболезненного пула), `seedAnchors`, `carryPins`, `finishProgramObject`
     (перенос якорей — не переносить якорь на болезненный `exId`), `regenerateDay`, `pruneProgram` — болезненные
     упражнения не попадают и не остаются.
   - `manualSwapItem`: кандидат проверяется на `isAvailable(newEx) && isPainFree(newEx)` (и не дубль в дне);
     замена не создаёт `S.weights[newExId]`. Замена **текущего болезненного** элемента происходит даже если он
     `pinned` или `anchor` (причина «боль — не усталость»).
   - `sheetHtml` в `ui.js`: фильтр кандидатов включает `DS.isAvailable(ex) && DS.isPainFree(ex)`.
   - `pickAdd` (добавление упражнения в день вручную) проверяет `isAvailable` и `isPainFree` (болезненное не добавляется).
   - Рекомендации `AdaptationEngine` (`swap_pain_exercise`, `beforeWorkout`, `swapCandidate`) возвращают только
     безболезненные и доступные кандидаты.
3. **Обязательная очистка текущей программы при появлении боли (`DS.addPain(exId, meta, now)`)**:
   - `exId` приводится к канону; если его ещё нет в `S.pain` — добавляется, пишется событие `add` в `S.painLog`.
     Повторный вызов `addPain` для того же `exId` **идемпотентен** (дубля в `S.pain` нет, второе событие `add` в
     `painLog` не пишется).
   - В `S.program` **все** упражнения с этим `exId` (включая `it.pinned === true` и `it.anchor === true`) заменяются
     на лучшего доступного безболезненного кандидата той же целевой мышцы/паттерна (при отсутствии кандидата —
     удаляются из дня, если в дне остаётся допустимое число упражнений; если день стал пустым — программа пересобирается
     с учётом `S.pain`, но болезненный `exId` в любом случае отсутствует!).
   - Сохраняются флаги `pinned`/`anchor` новой позиции (чтобы структура дня не распалась), обновляются `sets/lo/hi/rest/rir/trole`
     через `itemFrom`, при переносе якоря вызывается `recordSwap` или запись в `program.block.anchorChanges`
     с **`reason` содержащим «боль — не усталость»** (`'Боль в упражнении — боль — не усталость: замена безопасной альтернативой'`).
     В `S.adaptLog` добавляется запись решения `kind: 'swap_pain_exercise'`, `scenario: 'pain'` с той же причиной.
   - В активной тренировке (`S.active`): строки с этим `exId` **не удаляются** (пользователь мог уже ввести веса/повторы!),
     вместо этого выставляется `e.pain = true` и пользователь видит бейдж «Боль — это не усталость. Упражнение отмечено,
     в следующих тренировках заменено».
   - Пересчитываются `prog.qc`, `prog.warnings`, `prog.uncertainty` (`DS.refreshQc()`), вызывается `save()`.
   - Если кандидат для замены не найден, но `it.anchor`/`it.pinned` стоял — болезненный элемент всё равно убирается
     (никакой пин или якорь не удерживает болезненное упражнение в программе).
4. **Внутри активной тренировки и истории:**
   - Кнопка «Боль» на упражнении активной тренировки (`toggleEntryPain`) ставит/снимает `e.pain` **без удаления**
     уже введённых `rows` и без мгновенного `addPain`, чтобы не стереть ввод; при завершении (`finishSession`) для
     каждого `e.pain === true` вызывается **идемпотентный `addPain(exId, { reason: 'Отмечено в тренировке' }, ts)`**.
   - В записи истории (`detail`/`finish`): `toggleHistPain(hid, exId, now)` — идемпотентно переключает наличие `exId`
     в `S.pain` через `addPain`/`clearPain` (и пишет `painLog`), не переписывая сами подходы `h.entries[i].sets`
     и `h.volume` (история фактов не фальсифицируется!).
5. **Миграция и `migrateState`:**
   - `migrateState` (и `app.js` `migrateCatalogState`) приводит `S.pain` к массиву валидных канонических `exId` без дублей,
     создаёт `S.painLog` (массив, если отсутствует/не массив), **НЕ добавляет никаких полей** в `history[i].entries[j]`,
     `history[i].entries[j].sets[k]` и `active.entries[i].rows[k]`.
   - `sanitizeProgramPain(now)` в `app.js` — проверяет `S.program.days` на предмет болезненных `exId` (например, после
     миграции старого `localStorage`, где `S.pain` уже был, а программа старая) и заменяет их тем же безопасным способом.

---

## 11. Разгрузка (deload): протокол Майка vs `DeloadEngine`

### 11.1 Как рекомендует Майк (тип A — muscle guides RP)
В muscle guides Майка разгрузочная неделя строится так:
- подходы сокращаются примерно до **MV/MEV** (для многих мышц это в 2 и более раза меньше рабочего объёма накопления);
- **вес**: в первой половине deload недели ~вес **первой недели мезоцикла**, во второй половине — **половина веса
  первой недели** (т.е. ещё легче); повторы — примерно **половина** от привычных рабочих повторов (большой RIR-запас).
- В статье-компиляции (`dr-mike-israetel-compilation`, посты Майка в компиляции Nick Shaw) Майк описывает **4 варианта**
  действий при высокой усталости:
  - **A) Grind it Out** — продолжить по плану (допустимо только при лёгких/кратких сигналах и хорошей переносимости,
    не при боли и не при системном MRV);
  - **B) Half-Week Volume Deload** — сократить вдвое **подходы ИЛИ повторы** (объёмный мини-deload);
  - **C) Half-Week Volume/Intensity Deload** — сократить вдвое объём **И снизить вес примерно на 50 %** (вариант Майка
    при болях в суставах от веса — но в нашем приложении **боль в суставах — это `S.pain` и замена упражнения**, а
    не просто «половинный вес на том же болезненном движении»: при боли сначала убираем болезненное упражнение!);
  - **D) Full Deload and Restart Next Meso** — полная разгрузка и перезапуск нового мезоцикла.

### 11.2 Что делает наш `DeloadEngine` (тип C — инженерная адаптация, сохранена для совместимости и тестов)
- `DeloadEngine.start(state, opts, now)` (обёртка `DS.startDeload(opts)`):
  - срез рабочих подходов по проценту `cutPct` — **30–50 %** (по умолчанию **40 %**, т.е. остаётся ~60 % подходов;
    диапазон 30–50 % — инженерная адаптация между «половинным» deload Майка из компиляции и консервативным срезом;
    отличие от точного «подходы к MV/MEV + ½ веса первой недели» muscle guides **честно задокументировано здесь и
    в `METHODOLOGY_AUDIT.md`**);
  - минимум **1 подход** на упражнение (`minSets: 1`);
  - целевой RIR на разгрузке **не ниже 3** (`it.rir >= 3`, `minRir: 3`);
  - плановая длина разгрузки **7 дней**;
  - исходные подходы сохраняются в **`program.deloadBackup`** (по `key` дня и `{ exId, sets, rir? }`), веса в `S.weights`
    **не режутся** (при старте разгрузки `S.weights` не меняется — проверено `adaptive.html` строка 433!);
  - повторный вызов `startDeload` во время активной разгрузки **не режет подходы второй раз**;
  - `DS.endDeload()` восстанавливает подходы по `exId` из `deloadBackup` (не из текущего `it.sets`! — инвариант `site.html`:
    `bench` остаётся `sets: 2` из бэкапа), удаляет `program.deload` и `program.deloadBackup` и **обязательно зовёт `save()`**
    (включая пересчёт `qc`/`trole` после восстановления).
- **Триггер разгрузки — данные восстановления и переносимости, не календарь:**
  - `FatigueAnalyzer.evaluate` сохраняет свою формулу баллов и `recommendScore: 4` (`deloadRecommended` только при
    `score >= 4 && signalSessions >= 2 && hist.length >= 3` — одна тяжёлая тренировка никогда не запускает разгрузку).
  - `DeloadEngine.evaluate` учитывает `postpone`/`decline` (`deloadSnooze` и т.п.) и рост усталости после отказа.
  - `RecoveryMonitor` коды `insufficient` (при сочетании с сигналами `FatigueAnalyzer` или упорной серии) и `declining`
    добавляют рекомендацию `start_deload` в `AdaptationEngine` — в `recommend` по подтверждению пользователя,
    в `auto` разрешено как `start_deload` (`autoSafe: true`). **По простому прошествии N недель без сигналов
    разгрузка не назначается никогда** (запрет №9).

---

## 12. Уровни подготовки и стартовая нагрузка

Источники: гайд RP Strength `video-beginners-intermediates-advanced` (атрибуция — **гайд RP Strength**, без byline),
muscle guides Майка, HC Майка. Стаж в годах — лишь ориентир, **техника под нагрузкой важнее стажа**.

| Параметр | `beginner` (Новичок) | `intermediate` (Средний) | `advanced` (Продвинутый) |
|---|---|---|---|
| Стаж (ориентир гайда RP) | 0–2 года регулярных занятий | 3–6 лет | 7+ лет |
| Ключевой фокус | Техника, регулярность, освоение RIR с большим запасом | Индивидуальный объём, систематическая прогрессия, работа в мезоциклах, анализ реакции | Точная настройка по каждой мышце, специализация/приоритеты, тонкий контроль усталости (не «больше объёма любой ценой») |
| Дни в неделю (гайд RP) | 2–4 (старт с 2) | 3–6 (старт 3–4) | 4–6+ (минимум 1 выходной в неделю) |
| Стартовый объём (наша настройка `levels.*`) | Малый: `startFraction: 0.25` пути от `mev` к `mav` (ближе к `mev`), потолок `setCapScale: 0.8`, потолок доли `mrv`: `mrvShare: 0.45` | Средний индивидуальный: `startFraction: 0.4`, `setCapScale: 1.0`, `mrvShare: 0.65` | Рабочий объём под мышцу: `startFraction: 0.5`, `setCapScale: 1.1` (всё равно внутри `itemCap`!), `mrvShare: 0.75` — **MRV не цель** |
| Подходы на упражнение | Минимум из схемы / малые подходы (обычно 2, максимум 3–4 внутри `itemCap` и `volTarget`) | По схеме внутри `itemCap` | По схеме внутри `itemCap`, распределение по приоритетам |
| Стартовый RIR (`rirStart` → `rirEnd` к концу мезоцикла) | `rirStart: 4`, `rirEnd: 2` (первые 2 недели легко; большой запас) | `rirStart: 3`, `rirEnd: 1` (старт 3 RIR → к концу мезоцикла 0–1 в безопасных движениях — гайд RP + Майк) | `rirStart: 3`, `rirEnd: 0` (точность RIR ±1, RIR 0 — избирательно и не постоянно) |
| Длина накопления (`mesoWeeks`) | `[6, 8]` (до 8 нед по HC Майка; без сложной периодизации на старте — простая двойная прогрессия и RIR) | `[4, 7]` | `[3, 6]` |
| Длительность тренировки | Целевой потолок 75 мин (50–90 мин инвариант; у новичка мало подходов на упражнение) | 50–90 мин (`sessionMin: 50, sessionMax: 90`) | 50–90 мин (1–2 ч у гайда RP — наш потолок 90 мин из-за контракта UI) |
| Темп прогресса (гайд RP — справочно в объяснениях) | ~+2 повтора / +2.5–5 кг, когда легко и с запасом RIR | +1 повтор ИЛИ небольшой шаг веса за неделю по критериям | Малые шаги: +2.5 кг ИЛИ +1 повтор раз в 1–2 недели (у гайда — раз в 2 недели; наш `ProgressionEngine` строже — по критериям выполнения `hi` и RIR) |

Правила безопасности старта:
- Неизвестные веса **не выдумываются**: берутся из `S.weights[id].w` если есть, иначе из `D.DEFAULT_W[ex.eq]` (константа
  каталога, а не выдуманный «персональный 1RM»), с пометкой `uncertainty` при отсутствии истории по упражнению.
- Неотслеживаемый RIR не выдумывается: `rows` стартуют без `rir`, план держит консервативный целевой `targetRir`,
  а `uncertainty` сообщает «RIR пока не вводился — начните с лёгкого веса и отмечайте RIR или RPE».

---

## 13. Адаптивный объём: логика решений без авто-роста подходов

### 13.1 Базовое дерево решений по объёму (RP + Helms + требования ТЗ)
1. **Есть прогресс (повторы/вес растут) + план выполнен (`completedAll` преобладает) + целевой RIR соблюдается +
   восстановление `good`/`normal` → ОБЪЁМ СОХРАНЯТЬ.** Прогрессировать повторами и весом (`ProgressionEngine`).
   Никаких дополнительных подходов! Маленький объём, на котором есть прогресс, — лучший объём.
2. **Нет прогресса (застой `possible_stall`/`stall` или отсутствие прироста на сопоставимых сессиях) — порядок проверки
   СТРОГО по пирамиде приоритетов (Helms → RP):**
   1. Техника движения (не «добирать» повторы за счёт читинга — вопрос пользователю / напоминание в объяснении);
   2. Соблюдение плана и регулярность посещений (не пропущены ли тренировки этой мышцы, не сокращены ли подходы);
   3. Точность оценки RIR (не ставится ли RIR 3, когда фактически RIR 0 / отказ — отсюда мнимый «запас» или наоборот);
   4. Правильно ли выбраны рабочие веса (слишком тяжёлый вес с постоянным недобором повторов ниже `lo` → снизить вес
      на шаг и накопить повторы; слишком лёгкий при RIR 4–5 → прибавить);
   5. Объём (и только если первые 4 пункта проверены и в порядке!): в нашем приложении решение об увеличении объёма —
      **только рекомендация человеку** (даже в `auto` объём **не повышается**; в `recommend` карточка рекомендации
      с явной кнопкой подтверждения, и `applyRecommendation` для рекомендаций роста объёма — смотри ниже жёсткое
      правило ниже!);
   6. Восстановление, сон, питание, стресс.
3. **Жёсткое правило «план объёма никогда не повышается автоматически»:**
   Мы трактуем это требование ТЗ максимально строго и последовательно во всех режимах:
   - `AdaptationEngine` **никогда не формирует** авто-применимое действие `increase_volume` / `add_sets`;
   - в списке `D.METHOD.rp.auto.allowedActions` **нет** `increase_volume`/`add_sets`;
   - даже в `AdaptationEngine.assess` рекомендации при застое ограничиваются проверкой техники/регулярности/весов/RIR/сна
     и при необходимости **снижением** или удержанием объёма; предложение рассмотреть добавление подходов вручную —
     только текстовая подсказка в объяснении для среднего/продвинутого после ≥2 застойных мезоциклов с хорошим
     восстановлением, **не** действие `actions` и не кнопка автоматического применения. Это гарантирует, что ни один
     путь кода не способен сам повысить плановое число подходов.

### 13.2 Недовосстановление → не повышать, рассмотреть снижение
При `RecoveryMonitor` `insufficient` или `declining`:
- объём не повышается ни при каких сценариях;
- предлагается/применяется (по режиму) `reduce_volume` (снижение рабочих подходов упражнения на 1–2, но `>= 1` и не ниже
  безопасного минимума, с сохранением записи исходного значения в `S.planHistory` для отката!) и/или `reduce_intensity`
  (снижение рабочего веса через решение `backoff_weight` в весе следующей тренировки — **не** перезаписывая ручной вес
  `manual`!), и/или `start_deload`.
- Снижение объёма по `reduce_volume` сохраняет упражнение в дне (`sets >= 1`, не удаляем его ради среза подходов).

---

## 14. Десять запретов автоматизации (контрольный список инвариантов)

1. **Не давать новичку объём продвинутого.** `levels.beginner` ограничивает `working` близко к `mev`/`mav` нижней
   части и `mrvShare` (не выше 0.45 от табличного MRV), `rpSetCap` не выше ограничителя новичка внутри `itemCap`.
2. **Не повышать подходы автоматически каждую неделю.** Номер недели мезоцикла/блока (`DS.weekCount()`) нигде в
   генераторе и `AdaptationEngine` не увеличивает `it.sets`. Повторный вызов `generateProgram()` на следующей неделе
   не прибавляет подходы «по календарю».
3. **Не доводить постоянно до отказа.** `it.rir` в плане целое 0–3, для базы и новичков старт ≥2 (`beginner` `it.rir`
   не ниже 2–3 по схеме), волны новичка `4→…→2`; постоянный RIR 0 запрещён правилами `schemeForGoal` (там `rir` из
   `D.RULES.schemes`, в среднем 1–3) и целевых RIR логгера.
4. **Не считать MRV целью.** `landmarks.mrvIsTarget === false`; `working` всегда `< mrv` (строго меньше `mrv`, и
   обычно `<= mav`); `program.qc.warnings` сигналит, если прямые подходы мышцы превышают индивидуальный `working`/MAV.
5. **Не менять всю программу после одной неудачи.** Одна плохая тренировка (`hard`, просадка повторов или недобор
   подходов 1 раз) не запускает ни `generateProgram({fresh:true})`, ни замену якорей, ни разгрузку. Меняется максимум
   решение по конкретному весу (`ProgressionEngine` держит вес при первой просадке).
6. **Не повышать вес без критериев.** Все критерии §7.1 обязательны; без RIR и ощущений — не повышаем; при `manualW` —
   не трогаем.
7. **Не игнорировать боль.** `S.pain` исключается везде (генерация, замена, sheet, pickAdd, рекомендации, `startSession`),
   болезненные якоря и пины убираются с записью «боль — не усталость», боль не считается обычной усталостью.
8. **Не повышать объём и интенсивность одновременно без обоснования.** Объём вообще не повышается автоматически;
   вес растёт только при хорошем выполнении текущего объёма (`allDone` + `hi` + RIR), а не одновременно с ростом
   подходов. В объяснениях явно пишется: «Объём держим, повышаем только вес/повторы — одновременный рост двух
   нагрузок не нужен».
9. **Не назначать разгрузку только по календарю.** Триггеры: `FatigueAnalyzer` (`score >= 4`, ≥2 сессий сигналов) или
   `RecoveryMonitor` (`declining`, упорный `insufficient` с подтверждающими сигналами) — всегда по данным нагрузки,
   восстановления и переносимости. `program.reviewAt` («Пора обновить план» — функция обзора/освежения плана из legacy
   блока) **не является** разгрузкой и не срезает подходы автоматически.
10. **План объёма никогда не повышается автоматически.** `generateProgram` считает целевой объём из профиля и лендмарков
    одинаково при повторном вызове с теми же входами; `AdaptationEngine` не имеет операции увеличения `it.sets`;
    `applyRecommendation` принимает только решения с `kind` из `allowedActions` (или безопасные `hold_weight` /
    `backoff_weight` / `reduce_*` / `swap_pain_exercise` / `start_deload` / `no_change`) и **отклоняет** любую попытку
    передать решение с ростом подходов (защитная проверка `if (decision.raisesVolume) return false`).

---

## 15. Сценарии тренера А / Б / В / Г и события (`AdaptationEngine`)

`AdaptationEngine` (в `engine.js`, экспортируется как `DSE.AdaptationEngine`) — **Program Adaptation Engine**.
Все его решения детерминированы, объяснимы и не меняют входной `state` в `assess`/`beforeWorkout`.

### 15.1 Структура каждого решения (decision record)
Каждое решение (и в `assess()`, и в `adaptLog`, и в `adaptPending`, и в `history`-сводке `UI.summary.decisions`)
имеет единый вид:
```js
{
  id: String,              // детерминированный от now + счётчика/ключа, без Math.random (например, 'ad' + now + '_' + idx)
  kind: String,            // код действия: 'hold_weight', 'increase_weight', 'increase_reps', 'backoff_weight',
                           // 'reduce_volume', 'reduce_intensity', 'reduce_load', 'start_deload',
                           // 'swap_pain_exercise', 'fix_recovery_habits', 'technique_check', 'no_change',
                           // 'skip_recovery', 'return_from_break', 'equipment_adjust', 'manual_weight_respect'
  scenario: String,        // 'A' | 'B' | 'V' | 'G' | 'event' | 'success' | 'pain' | 'none'
  reason: String,          // понятное объяснение по-русски: почему принято решение и какие данные учтены
  inputs: Object,          // копия ключевых входов решения (exId, muscle, weight, reps, targetRir, feel, mode, ...)
  data: Object,            // копия использованных данных анализа (та же информация/детализация — заполняем оба поля!)
  decision: Object,        // машиночитаемое решение: { action, exId?, dayKey?, itemIndex?, toWeight?, setsDelta?, rirDelta?, deload? }
  expected: String,        // ожидаемый эффект («Вес сохранится, нагрузка на восстановление снизится…»)
  at: Number,              // = now (переданный параметр)
  date: String,            // ISO-дата из new Date(now).toISOString() (чисто от now, без Date.now())
  actions: Array,          // список выполняемых операций [{ type, ... }] — НИКОГДА не содержит увеличения подходов
  autoSafe: Boolean,       // true только для жёстко безопасных правок из D.METHOD.rp.auto.allowedActions
  appliedAutomatically: Boolean  // ставится true ТОЛЬКО когда решение реально применено в режиме auto
}
```
`inputs` и `data` заполняются **оба** (одинаковый смысл, `data` может включать дополнительную статистику — но оба
объекта присутствуют всегда). `scenario` для русской буквы «В» используем ASCII `'V'` (латиница) и в `scenarioLabel`
дублируем по-русски `'А' | 'Б' | 'В' | 'Г'` — чтобы не было путаницы кириллической «В»/латинской «B».
Экспортируем `scenarioLabels = { A:'Сценарий А', B:'Сценарий Б', V:'Сценарий В', G:'Сценарий Г' }`? Внимание:
`scenario` для сценария Б — `'B'` (латиница) или `'Б'`? Чтобы не было двусмысленности и чтобы тесты и код
однозначно понимали друг друга, фиксируем точные значения `scenario`:
- сценарий А → **`'A'`**
- сценарий Б → **`'B'`**
- сценарий В → **`'V'`**
- сценарий Г → **`'G'`**
- боль → **`'pain'`**, событие → **`'event'`**, успех без изменений → **`'success'`**, нет сигналов → **`'none'`**.
Плюс поле `scenarioRu` (`'А'|'Б'|'В'|'Г'|...`) для UI. В методологии и тестах используются именно `'A'`, `'B'`, `'V'`, `'G'`.

### 15.2 Четыре сценария
Пороги в `D.METHOD.rp.signals` (и `adaptation` — синонимический блок/ссылка на те же значения, чтобы читались оба):
`underSessionsMin: 2`, `stallSessionsMin: 4`, `possibleStallSessions: 3`, `breakDays: 14`, `maxFactorsPerDecision: 2`,
`mesoRefineMinCycles: 2`.

- **Сценарий А — Прогресс (`scenario: 'A'`, `scenarioRu: 'А'`)**
  - Условие: упражнение/мышца прогрессирует (`ProgressAnalyzer.analyzeEx(...).state === 'progress'`, или последняя
    сессия выполнила `hi` с RIR ≥ `targetRir`), план выполняется, восстановление `good`/`normal`.
  - Действие: **прогрессировать весом или повторами** по `ProgressionEngine` (следующий рабочий вес/целевые повторы),
    **программу не трогать**: `exId` в дне, `it.sets`, порядок и якоря не меняются.
  - `kind`: `'increase_weight'` (когда `ProgressionEngine` даёт `bump`) или `'hold_weight'`/`'increase_reps'` (когда
    растут повторы, а вес держится — действие `hold_weight` с `nextReps` в `data`). `autoSafe: true` только для
    удержания веса/повторной установки расчётного веса **не выше** уже заработанного `ProgressionEngine` безопасного
    веса (точнее: в `auto` разрешены только `hold_weight` и снижения — повышение веса применяется обычным
    `ProgressionEngine` в `finishSession` как штатная двойная прогрессия, а не через `applyDecision`! Это важно
    разграничить: штатная прогрессия веса после тренировки по критериям RP разрешена и работает; `AdaptationEngine.auto`
    регулирует правки **плана и переноса** и не делает самовольных скачков веса вне `ProgressionEngine`).

- **Сценарий Б — Регулярный недобор / не регулярный прогресс (`scenario: 'B'`, `scenarioRu: 'Б'`)**
  - Условие: **регулярный недобор подходов или повторов ≥ 2–3 сессий** (`underSessionsMin = 2`, а для смены плана
    по объёму/весу опираемся на серию ≥2–3, не на одну тренировку) — либо регулярные пропуски запланированных дней
    мышцы. По **одной** неудачной тренировке сценарий Б **не выставляется** (максимум `scenario: 'none'` или `'success'`
    с решением `hold_weight` / `no_change` и пояснением «одной тренировки мало для выводов»).
  - Действие: сначала **проверить вес** (если вес завышен и даже при нормальном RIR повторы ниже `lo` в ≥2 сессиях →
    `backoff_weight` — снизить вес на 1 шаг `stepFor(ex)`), **усталость** (если одновременно есть сигналы усталости —
    передать в сценарий Г), **объём** (если вес не завышен, но план систематически не выполняется из-за слишком
    большого числа подходов на упражнение — предложить `reduce_volume` или оставить объём и проверить регулярность).
    При пропусках из-за расписания — `fix_recovery_habits`/рекомендация сократить дни или длительность, а не разгонять объём.

- **Сценарий В — Застой (`scenario: 'V'`, `scenarioRu: 'В'`)**
  - Условие: застой длится **несколько сопоставимых сессий** (`ProgressAnalyzer` `stall` — ≥4 сопоставимых сессий
    `stallSessionsMin: 4`, без прироста веса и повторов; `possible_stall` на 3 сессиях — предварительный сигнал, ещё
    не повод менять программу).
  - Порядок проверки факторов (не больше **`maxFactorsPerDecision = 2` факторов за одно решение** — никакой
    одновременной смены веса, объёма, частоты и упражнения!):
    1. регулярность выполнения этой мышцы/упражнения (`frequency`, пропуски дней) — если регулярности нет, решение
       про регулярность (`no_change` по плану + рекомендация наладить посещаемость, 1 фактор);
    2. рабочие веса и точность RIR (не завышен ли вес при RIR 0, не слишком ли лёгкий при неуказанном RIR) —
       действие `backoff_weight` (если вес явно не идёт на `lo`) или `technique_check`/`hold_weight` (1–2 фактора);
    3. объём — в нашем контракте **не повышается автоматически**; анализируется только на предмет избыточности
       (при `weekVolume` выше индивидуального `mav`/`working` и застое — `reduce_volume` как единственное изменение);
    4. частота — отмечается в объяснении (если частота 1 р/нед в legacy-сплите — рекомендуется распределение в сплите
       при следующем пересмотре плана пользователем, без самовольной пересборки всей программы);
    5. восстановление (сон/питание/стресс) — пункт в `reason` и `actions` типа `review_recovery`.
  - **Застой сам по себе НЕ заменяет якорь автоматически (`anchor` не меняется при `scenario === 'V'`)** — даже после
    6 одинаковых сессий `beforeWorkout`/`afterWorkout` не подменяет `anchor`/`pinned` упражнение. Смена упражнения
    возможна только по 4 критериям RP с явной причиной пользователя/боли, но не автоматическим решением застоя.

- **Сценарий Г — Усталость / недовосстановление (`scenario: 'G'`, `scenarioRu: 'Г'`)**
  - Условие: `RecoveryMonitor` код `insufficient` или `declining`, или `FatigueAnalyzer.deloadRecommended === true`,
    или подтверждённый локальный/системный MRV.
  - Действие: **не повышать нагрузку** (ни вес, ни объём не растут; для упражнений с прогрессом в `assess` выдаётся
    `hold_weight` вместо повышения, при ручном весе — `manualProtected`), **снизить объём и/или интенсивность**
    (`reduce_volume` — уменьшение подходов упражнения на 1–2 в разрешённом пределе, и/или `reduce_intensity`/`backoff_weight`
    — снижение рабочего веса), при `declining` или высоком балле `FatigueAnalyzer` — **предложить разгрузку**
    (`start_deload` через `DeloadEngine`).

### 15.3 События тренера (обрабатываются в `assess`/`beforeWorkout`/`afterWorkout`)
Каждое событие даёт решение с `scenario: 'event'` (кроме боли — `scenario: 'pain'`, ручного веса — `'success'`/`'event'`
с `manualProtected: true`, успеха без изменений — `'success'`):

1. **Пропуск тренировки / перерыв в истории (`skip` / пропуск дня):** если с последней тренировки прошло больше
   ожидаемого интервала (например, > `7 * 2` дней при 3 днях, но < `breakDays = 14` — разовый пропуск), программа
   **не переписывается** и долг не «отрабатывается» двойным объёмом в следующий день. Решение `no_change`/`hold_weight`
   с объяснением «Пропуск не отрабатываем двойным объёмом — продолжаем с текущего веса». Пропуски отслеживаются по
   `S.history` и `S.program.createdAt`/прошлым датам, без `Date.now()` внутри `engine.js` (передаётся `now`).
2. **Возврат после перерыва (`breakDays >= 14` дней от последней `h.ts` до `now`):**
   по `gym-return-guide` Майка: на первую неделю возврата целевой RIR повышается до **`returnRirWeek1 = [4, 5]`**
   (большой запас, 4–5 RIR), тяжёлых подходов на мышцу за сессию **`returnSetsRange = [1, 3]`** (ориентир для
   объяснения и предупреждения; в `beforeWorkout` предлагается снизить интенсивность/количество тяжёлых подходов —
   в `auto` применяется только через разрешённые `reduce_intensity`/`reduce_volume`, не повышая подходы), далее
   −1 RIR в неделю и плавный возврат к полному объёму за 1–2 мезоцикла. Решение `kind: 'return_from_break'`.
3. **Смена оборудования (`S.equipment` изменился):** в `beforeWorkout`/`assess` упражнения, для которых
   `DS.isAvailable(ex) === false` (оборудование недоступно), заменяются в копии тренировки на доступные и
   безболезненные (`isPainFree`) кандидаты той же мышцы. В `app.js` при переключении инвентаря (`case 'eq'` в `ui.js`)
   `pruneProgram` уже обновляет программу под оборудование — мы проверяем, что `pruneProgram` тоже не оставляет
   болезненные `exId` и не ставит их взамен. Решение `kind: 'equipment_adjust'` (или `swap_unavailable_exercise`).
4. **Боль (`S.pain` не пуст или передан `painExercises`):** решение `kind: 'swap_pain_exercise'`, `scenario: 'pain'`,
   `autoSafe: true` — в любой программе и в копии `beforeWorkout` болезненное упражнение заменено безопасной альтернативой
   (или исключено при отсутствии кандидата), причина содержит «боль — не усталость». Если в активной тренировке —
   помечается `pain`, не удаляя введённые строки (в самой копии `beforeWorkout` на старте новой тренировки строк
   введённых данных ещё нет, поэтому там замена сразу, чтобы человек не начал болезненное движение!).
5. **Ручной вес (`S.weights[exId].manual` или `entry.manualW`):** `kind: 'manual_weight_respect'` (или решение
   `hold_weight` с `manualProtected: true`), вес не меняется никакими ветками `AdaptationEngine` и `ProgressionEngine`
   без явного согласия пользователя, в `reason` указано, что вес выставлен вручную. Поле `manualProtected: true`
   присутствует на самом объекте решения и/или в `decision` (поставим и в `decision.manualProtected = true`, и
   `data.manualProtected = true`).
6. **Успех без изменений:** когда цель тренировки — просто выполнить план на текущем весе (не достигнут `hi` во всех
   подходах или RIR ровно целевой) и восстановление хорошее — `scenario: 'success'`, `kind: 'no_change'` (или
   `hold_weight` с ростом `targetR`), причина «Выполняем план: закрепляем вес и добираем повторы в диапазоне, программу
   не меняем».

---

## 16. Три режима работы тренера (`S.settings.autoMode`)

Значение всегда читается как **`(S.settings && S.settings.autoMode) || 'recommend'`** (если значение не из
`['recommend','auto','manual']` — трактуется как `'recommend'`).
Константы: `D.METHOD.rp.auto = { defaultMode: 'recommend', modes: ['recommend', 'auto', 'manual'], allowedActions: [...], neverAuto: [...], appliedFlag: 'appliedAutomatically' }`.

- **`allowedActions`** (разрешённые для автоматического применения в режиме `auto` действия — **без повышения объёма и без
  самовольного повышения веса сверх штатной прогрессии**):
  `['hold_weight', 'backoff_weight', 'reduce_volume', 'reduce_intensity', 'reduce_load', 'swap_pain_exercise', 'start_deload', 'no_change', 'manual_weight_respect', 'return_from_break', 'equipment_adjust']`.
- **`neverAuto`** (что никогда не происходит само ни в одном режиме):
  `['increase_volume', 'add_sets', 'auto_mrv_target', 'replace_anchor_on_stall', 'ignore_pain', 'deload_by_calendar_only', 'overwrite_manual_weight']`.

Поведение режимов для списка решений `decisions`, возвращаемых `AdaptationEngine.afterWorkout(state, now, opts)`
(чистая функция `engine.js`, возвращает `{ mode, decisions, pending, applied, autoLog, manualNotes }` и не трогает
DOM/LS; применение к плану в режиме `auto` выполняется либо внутри `afterWorkout` над переданным `state` с
`applyDecision(state, decision, now)`, либо в `app.js` после возврата — фиксируем точно:

**`AdaptationEngine.afterWorkout(state, decisions, now, opts)` принимает `state` и массив уже рассчитанных `decisions`**
(рассчитанных через `assess`/`buildDecisions`), применяет политику режима и **мутирует только переданный `state`**
(`state.adaptPending`, `state.adaptLog`, `state.planHistory`, и при `auto` — `state.program` через `applyDecision`),
возвращая `{ mode, decisions, pending, applied }`. Это удобно тестировать напрямую в Node и из `finishSession`:

- **`recommend` (режим по умолчанию, «Советовать»):**
  - Все содержательные решения (кроме пустого `no_change` без необходимости) складываются в массив
    **`S.adaptPending`** (это **массив объектов решений**, не объект-словарь!). Перед записью новой порции
    дубли по `(kind + ':' + (decision.exId || decision.dayKey || ''))` внутри `adaptPending` заменяются свежими
    (не копятся бесконечно одинаковые карточки).
  - План тренировок **не меняется** до явного подтверждения пользователем (`DS.applyRecommendation(id)`).
  - В `S.adaptLog` пишется запись с `mode: 'recommend'`, `appliedAutomatically: false` (и фактом постановки в очередь).
  - Никаких `confirm()` браузера — подтверждение происходит нажатием кнопки «Применить» в UI.
- **`auto` («Авто-безопасный»):**
  - Применяются **только** решения, у которых `autoSafe === true` **И** `kind` входит в `D.METHOD.rp.auto.allowedActions`
    **И** решение не повышает объём/подходы (`raisesVolume !== true`, `actions` не содержит `add_sets`/`increase_volume`).
  - При применении к `S.program` вызывается `AdaptationEngine.applyDecision(state, decision, now)` (см. ниже), и в
    записи `S.adaptLog` и в самом решении проставляется **`appliedAutomatically: true`** (точное имя из
    `auto.appliedFlag`).
  - Небезопасные решения (например, идея сменить вес сразу в плане или спорная рекомендация) в `auto` **не применяются
    молча**, а при необходимости попадают в `S.adaptPending` или только в анализ/лог с `appliedAutomatically: false`
    (чтобы пользователь видел, что тренер предлагает). Ручной вес (`manualW`) в `auto` не перезаписывается никогда.
- **`manual` («Только анализ» / ручной):**
  - Программа и план **не меняются**, `S.adaptPending` **не пополняется** новыми карточками (остаётся пустым для новых
    решений), ничего не имеет `appliedAutomatically: true`.
  - Записи пишутся **только в журнал/лог анализа** (`S.adaptLog` с `mode: 'manual'`, `appliedAutomatically: false`,
    `loggedOnly: true`) — пользователь видит анализ и объяснения на экране журнала/итогов, но применяет всё сам руками.

### 16.1 Что делает `AdaptationEngine.applyDecision(state, decision, now)`
Чистая функция над переданным `state` (не трогает `S.weights` кроме явных разрешённых случаев — **не трогает
`S.weights` вообще**, кроме сохранения ручного веса! Веса следующей тренировки в `startSession` берутся из
`ProgressionEngine`/`S.weights`, поэтому `backoff_weight`/`reduce_intensity` в `applyDecision` могут безопасно
менять `S.weights[exId].w` **только если** `!S.weights[exId].manual`; при `manual` вес не трогается!):
- `swap_pain_exercise`: заменяет указанный (`exId`/`dayKey`+`itemIndex`) элемент в `state.program.days` на
  `swapCandidate` (доступный, безболезненный, той же целевой мышцы/паттерна), сохраняя `pinned`/`anchor` (не на
  `hinge`), обновляя `trole`, записывая в `block.anchorChanges` причину и не создавая `S.weights[newExId]`;
- `reduce_volume`: уменьшает `it.sets` на `decision.setsDelta` (по умолчанию 1, или `data.setsDelta`) в пределах
  `sets >= 1` (и не ниже 1). Никогда не увеличивает `sets`. При активной разгрузке `program.deload` учитывает
  `deloadBackup` (чтобы `endDeload` восстановил корректные исходные подходы);
- `reduce_intensity` / `reduce_load` / `backoff_weight`: меняет `S.weights[exId].w` на величину шага вниз (или до
  `decision.toWeight`), **только если `!S.weights[exId].manual`** и не опуская ниже 0; для штанги шаг 2.5 кг,
  иначе `stepFor` (из `opts.step` или разумный дефолт 2.5 для весовых, 0 для `bodyweight` — в `engine.js` шаг берётся
  из `D.STEP[ex.eq]`/`window.D.STEP` по `ex.eq` — `D.STEP` уже есть в `data.js`, проверим имя константы перед кодом);
- `start_deload`: вызывает `DeloadEngine.start(state, { cutPct: 40 }, now)` (идемпотентно, не режет дважды);
- `hold_weight`, `no_change`, `manual_weight_respect`, `return_from_break`, `equipment_adjust` (в копии `beforeWorkout`),
  `fix_recovery_habits`, `technique_check`: не ломают план (для `return_from_break` в `applyDecision` можно выставить
  `program.returnMode = { until: now + 7*86400000, rirMin: 4 }` — подсказку для `startSession` повысить `targetRir`
  до 4 на неделю возврата, не трогая `S.weights`).

Перед любым изменением `state.program.days` через `applyDecision` в `state.planHistory` добавляется снимок
«до изменения» (см. §17). В `app.js` `applyDecision` дополнительно вызывает `DS.refreshQc()`, `syncAnchors`/`save()`.

---

## 17. Журналы: `S.adaptLog`, `S.planHistory`, `S.painLog`, `S.mesocycles`

1. **`S.adaptLog` — журнал решений тренера** (массив, новые записи можно добавлять в конец `push` — так проще
   проверять `anchorChanges`-подобную хронологию; в UI показываем в обратном порядке):
   - Кап размера: **`D.METHOD.rp.logs.adaptMax = 300`** (при превышении удаляются самые старые с начала массива).
   - Элемент — объект решения (все поля из §15.1: `id, kind, scenario, scenarioRu, reason, inputs, data, decision,
     expected, at, date, actions, autoSafe, appliedAutomatically`, плюс `mode`).
   - Пишутся решения `afterWorkout` (все 3 режима — но в `manual` помечаются `loggedOnly: true`), автозамены боли
     (`addPain`), ручное применение/отклонение рекомендаций (при отклонении — запись `{ kind: 'dismiss_recommendation',
     ... }` или обновление статуса в логе; проще и надёжнее — отдельная запись лога `kind: 'dismiss_recommendation'`
     с исходным `reason`).
2. **`S.planHistory` — история версий плана (снимки дней программы):**
   - Кап размера: **`D.METHOD.rp.logs.planHistoryMax = 40`** (при переполнении удаляются самые старые **кроме**
     первого начального снимка либо просто с начала массива — фиксируем простой FIFO с капом 40, но начальный снимок
     создаётся всегда при первом плане/миграции, поэтому при обычной работе он на месте; для надёжности `restorePlanVersion`
     ищет по `id`, а не по индексу).
   - Формат снимка:
     ```js
     {
       id: 'pv' + now + '_' + (seq),  // детерминированный id
       at: Number,                    // = now
       reason: String,                // 'Начальный план' / 'Начальный план (миграция)' / 'Замена из-за боли: ...' / 'Применено решение: ...'
       days: [ ...глубокая копия S.program.days... ]  // только days (упражнения, sets, rir, trole, anchor, pinned)
     }
     ```
   - **Начальный снимок** создаётся при генерации программы и при `migrateState` (если `program.days` есть, а
     `planHistory` пуст — снимок `{ id: 'pv' + (prog.createdAt || 0), at: prog.createdAt || 0, reason: 'Начальный план (миграция)', days: копия }`).
   - При любом изменении плана тренером (ручная замена `manualSwapItem`? Не обязательно на каждый клик, но обязательно
     на изменения от `AdaptationEngine.applyDecision` и `addPain` и `regenerateDay`/`generateProgram` через явный
     `pushPlanSnapshot(reason, now)` — фиксируем: `applyDecision`, `addPain`-замена, `applyRecommendation` пишут
     снимок **до** изменения, а `generateProgram` пишет новый снимок результата). Главное: после серии применённых
     решений в `planHistory` ≥ 2 версии, и есть что восстанавливать.
   - **`DS.restorePlanVersion(versionId, now)`**:
     - находит снимок по `id` в `S.planHistory`; если не найден — возвращает `false` ничего не меняя;
     - заменяет **только `S.program.days` глубокой копией снимка `days`** (с сохранением активной разгрузки: если
       `S.program.deload` активна, проверяем `deloadBackup`/`it.sets` — либо запрещаем восстановление поверх разгрузки
       до её окончания, либо переносим срез. Проще и чище: восстановление восстанавливает `days` снимка, и если
       `S.program.deload` была активна — снимает флаг разгрузки? Нет, не трогаем лишнего: в тестах восстановление
       проверяем вне активной разгрузки, а в `restorePlanVersion` при наличии `deload` сохраняем срез через
       пересчёт по `deloadBackup` или просто восстанавливаем `days` и оставляем `deload` как есть — проверки
       `restorePlanVersion` в ТЗ касаются возврата упражнений/подходов и нетронутости весов/истории);
     - **НЕ трогает `S.weights` и `S.history`** (ни одного байта в JSON до/после не меняется!);
     - пересчитывает якоря (`syncAnchors` или сохранение `it.anchor`/`it.role` как в снимке — главное `it.anchor === (it.role === 'anchor')` и `hinge` не якорь), `trole`, `qc`, `warnings`, `uncertainty`;
     - добавляет новый снимок с `reason: 'Восстановление версии от …'` в `planHistory` и запись в `S.adaptLog`;
     - вызывает `save()` и `render()` и возвращает `true`.
3. **`S.painLog`** — см. §10 (события `type: 'add' | 'clear'`, кап `painLogMax = 300`).
4. **`S.mesocycles`** — см. §8.2 (кап `mesocyclesMax = 24`).

---

## 18. Семь компонентов адаптивного тренера

Все 7 компонентов существуют и экспортируются в чистом **`window.DSE`** (`engine.js`, без DOM, без `localStorage`,
без `Math.random`, без обращений к `Date.now()` — `now` всегда явный параметр). Плюс тренерский генератор программ
живёт в `app.js` (`DS.generateProgram`) на RP-ядре и использует `DSE.ProgramGenerator` (якоря, перестановки, `recordSwap`).

| № | Компонент (название в `DSE`) | Файл / где живёт | Основные методы | За что отвечает |
|---|---|---|---|---|
| 1 | **Workout Generator** (`DSE.ProgramGenerator` + `DS.generateProgram` в `app.js`) | `engine.js` (`ProgramGenerator`) + `app.js` (построитель дней на RP-ядре) | `ProgramGenerator.*` (существующие якоря/свапы), `DS.generateProgram(opts)`, `DS.regenerateDay(key)`, `DS.manualSwapItem(...)` | Сборка дней по сплиту, лендмаркам, уровню, цели, инвентарю, `S.pain`, длительности, `trole`, якорям и пинам; заполнение `qc`/`warnings`/`uncertainty` |
| 2 | **Workout Logger** (`DSE.WorkoutLogger`) | `engine.js` (чистая нормализация и сборка записей) + обвязка `DS.startSession` / `DS.finishSession` в `app.js` | `normalizeRow(row)`, `cleanSet(s)`, `buildEntry(e)`, `buildRecord(opts)`, `rpeToRir(rpe)`, `rirToRpe(rir)` | Сбор веса, повторов, `doneSets`/`plannedSets`/`completedAll`, RIR и RPE (только введённые!), ощущений `easy/normal/hard`, `recovery`/`soreness`, боли (`pain` → `addPain`) и комментариев (`comment` у тренировки и упражнений), быстрый предзаполненный ввод |
| 3 | **Progress Analyzer** (`DSE.ProgressAnalyzer`) + `analyzeMuscle` | `engine.js` | `analyzeEx(state, exId, opts)`, `analyze(state, opts)`, **`analyzeMuscle(state, muscle, opts)`** | Анализ прогресса по отдельному `exId` (не склеивая разные `exId`) и по мышце целиком (`primaryMuscle(ex) === muscle`: сумма прямых подходов, динамика лучших сопоставимых результатов по упражнениям мышцы, состояние мышцы `insufficient/progress/stable/possible_stall/stall/decline`, частота, причины) |
| 4 | **Fatigue Monitor** (`DSE.FatigueAnalyzer` + **`DSE.RecoveryMonitor`**) | `engine.js` | `FatigueAnalyzer.evaluate(state, now)` (формула баллов не меняется), **`RecoveryMonitor.evaluate(state, now, opts)`** | `FatigueAnalyzer` — баллы накопленной усталости и сигнал разгрузки; `RecoveryMonitor` — 4 состояния восстановления по совокупности сигналов, боль отдельно от усталости (`painSeparate: true`), крепатура необязательна |
| 5 | **Load Progression Engine** (`DSE.ProgressionEngine`) | `engine.js` | `decide(ctx)` (+ существующие `stepFor` и др.) | Двойная прогрессия вес/повторы с проверкой `allDone`, `hi`, `targetRir` (по `rir` **или** `rpe`), ощущений, веса своего тела (`step === 0`), мягкого `backoff` только при повторной просадке и **жёсткой защиты ручного веса `ctx.manualW` (`manualProtected: true`)** |
| 6 | **Program Adaptation Engine** (`DSE.AdaptationEngine`) | `engine.js` + применение в `app.js` | **`assess(state, now, opts)`**, **`beforeWorkout(state, dayKey, now, opts)`**, **`afterWorkout(state, decisionsOrNow, nowOrOpts, opts)`**, **`applyDecision(state, decision, now)`**, **`swapCandidate(state, exId, opts)`**, `scenarioLabels` | Сценарии А/Б/В/Г, события (пропуск, перерыв ≥14 дн, смена оборудования, боль, ручной вес, успех), 3 режима (`recommend`/`auto`/`manual`), защита от авто-роста подходов и авто-замены якоря при застое |
| 7 | **Training Explanation Engine** (`DSE.ExplanationEngine`) | `engine.js` + `DS.explainItem` в `app.js` | **`explainItem(exId, state, dayKey)`**, `explainMuscle(m, state)`, `explainDecision(d)` | Понятное объяснение по-русски, почему выбрано упражнение, его роль (`trole` + метка), сколько подходов, какой целевой RIR, какой источник правила (Майк / гайд RP / Helms / адаптация), почему не больше подходов и как боль/лендмарки/оборудование влияли на выбор |

Вспомогательные чистые модули в `DSE` (тоже экспортируются и тестируются):
- `DSE.UserProfile` (`assess(state, now)` — 9 входов, `level`, `uncertainty`, `confidence`, `conservativeStart`, `factors`);
- `DSE.Landmarks` (`forMuscle(state, m, opts)`, `all(state, opts)`, `refineFromMesocycle(landmarks, mesocycles, m, opts)`);
- `DSE.MesocycleTracker` (`current(state, now)`, `recordSession(state, h, now)`, `complete(state, now, extra)`);
- `DSE.ProgramQuality` (`evaluate(program, state, opts)` — см. §19);
- `DSE.troleFor(ex)` и `DSE.TROLE_LABELS` (8 ключей).

### 18.1 Контракт сигнатур `AdaptationEngine` (точно, чтобы тесты и `app.js` совпадали)
Чтобы не путаться в перегрузках, делаем сигнатуры явными и простыми:
- `AdaptationEngine.assess(state, now, opts)` → `decision[]` (массив решений по текущему состоянию без тренировки:
  боль, перерыв, смена оборудования, прогресс/недобор/застой/усталость по упражнениям программы — **не мутирует `state`**).
- `AdaptationEngine.beforeWorkout(state, dayOrKey, now, opts)` → `{ day: копияДня, items: копияМассиваЭлементовДня, changes: [...], decisions: [...], notes: [...] }`
  (принимает объект дня `{ key, name, items }` **или** строку `dayKey` — ищет в `state.program.days`; **не мутирует `state`
  и входной день**; возвращает в `items`/`day.items` тот же состав, где болезненные и недоступные по оборудованию
  упражнения заменены доступными безболезненными кандидатами, при `returnFromBreak` поднят `targetRir`/`rir` в
  пределах 0–3? Внимание: `it.rir` целое 0–3 в плане, но в активной тренировке `entry.targetRir` может быть и 4 —
  `beforeWorkout` возвращает `itemOverrides` / в копии item поле `targetRir` (число, при возврате из перерыва 4),
  а `startSession` применяет `it.targetRir != null ? it.targetRir : it.rir` в `entry.targetRir` и `entry.rir`
  ограничивает 0–3 для совместимости!). Возвращаемое `day.items` — массив элементов дня, удобный для проверок в тестах.
- `AdaptationEngine.afterWorkout(state, now, opts)` → `{ mode, decisions, pending, applied }` —
  внутри вызывает `assess(state, now, opts)` (при `opts.decisions` использует переданные `opts.decisions`),
  дальше применяет режим:
  - `recommend`: заполняет `state.adaptPending` (массив, дедуп по `kind+exId+dayKey`), пишет в `state.adaptLog`
    с `appliedAutomatically: false`, план не меняет;
  - `auto`: применяет безопасные (`autoSafe && allowedActions.indexOf(kind) !== -1 && !raisesVolume`) через
    `applyDecision(state, d, now)`, ставит `d.appliedAutomatically = true` и записывает в `state.adaptLog`
    с `appliedAutomatically: true`; остальные пишет в `state.adaptLog` с `appliedAutomatically: false` (и небезопасные
    не кладёт в `adaptPending` автоматически, чтобы не смешивать — либо кладёт только явно полезные рекомендации;
    фиксируем: в `auto` `adaptPending` пополняется только если пользователь сам включил опцию — по умолчанию
    не пополняется, чтобы тест `auto` видел чистое применение безопасного и отсутствие ожидающих повышений объёма);
  - `manual`: план и `adaptPending` не меняются, в `state.adaptLog` пишутся решения с `mode: 'manual'`,
    `appliedAutomatically: false`, `loggedOnly: true`.
  Возвращаемый `decisions` — полный список рассчитанных решений этой проверки (с проставленными `appliedAutomatically`
  для фактически применённых), `pending` — текущий `state.adaptPending` (копия ссылки/массив), `applied` — массив
  фактически применённых в этом вызове решений.
- `AdaptationEngine.swapCandidate(state, exId, opts)` → `ex` или `null` — лучший доступный (`equipment` из `state.equipment`
  по `ex.eq` — без вызова `DS`! Проверка оборудования внутри `engine.js` делается по `state.equipment.indexOf(ex.eq) !== -1`)
  и безболезненный (`state.pain` по каноническому id) кандидат с той же целевой мышцей `primaryMuscle(ex) === primaryMuscle(old)`
  (при отсутствии — с совпадением `ex.g`), не входящий в список `opts.exclude` (уже стоящие в этом дне `exId`), с
  предпочтением `PAT_RANK`-совместимого паттерна и SFR (стабильные `machine`/`cable`/`dumbbell` для изоляции, без `hinge`
  на место якоря). Никогда не возвращает болезненный или недоступный по инвентарю `ex`.

---

## 19. Контроль качества программы (`ProgramQuality` → `program.qc`, `warnings`, `uncertainty`, `debug`)

`DSE.ProgramQuality.evaluate(program, state, opts)` — **чистая** функция (не мутирует `program` и `state`, `now`
берётся из `opts.now` или `program.createdAt || 0`, без `Date.now()`). Результат сохраняется в `program.qc`,
а `program.warnings` = объединённый список предупреждений (`qc.warnings` + предупреждения уровня/компромиссов),
`program.uncertainty` = `state`-неопределённости из `UserProfile.assess`.

### 19.1 Поля объекта `program.qc`
```js
{
  version: 'rp-1.05',
  level: 'beginner'|'intermediate'|'advanced',
  goal: String,
  daysPerWeek: Number,                 // число дней в program.days
  totalSets: Number,                   // сумма всех плановых подходов программы за неделю
  directSets: Number,                  // сумма прямых подходов по всем 11 мышцам
  indirectSets: Number,                // косвенные (по muscleAffinity веса < 1, взвешенные и/или сырые — фиксируем взвешенные к 1 знаку)
  avgSetsPerWorkout: Number,           // среднее число подходов на тренировку (totalSets / days)
  perMuscle: {
    [m]: {                             // для каждой из 11 мышц GORDER
      direct: Number,                  // прямые рабочие подходы за неделю (primaryMuscle(ex) === m)
      indirect: Number,                // косвенные подходы (affinity в (0,1): сумма sets * affinity, округление до 0.1)
      total: Number,                   // direct + indirect (суммарная нагрузка)
      frequency: Number,               // сколько дней недели мышца получает прямую работу (касания мышцы, direct >= 1 подхода)
      perSession: [ Number, ... ],     // прямые подходы на эту мышцу по каждому дню программы
      rpTarget: [lo, hi]               // целевой диапазон прямых подходов из лендмарков для этого профиля
    }
  },
  rpTargetDirect: { [m]: Number },      // плановый целевой недельный прямой объём по мышце (целое, между MEV и MAV, < MRV)
  rpSetCap: { [m]: Number },            // индивидуальный потолок подходов на одно упражнение для мышцы (<= itemCap)
  rirAvg: Number,                      // средний плановый it.rir по всем упражнениям (с точностью до 0.1)
  rirRange: [ Number, Number ],        // минимальный и максимальный плановый it.rir
  intensity: { rirAvg, rirRange, note },// дубль/пояснение интенсивности для читаемости
  rirPlanRange: [ Number, Number ],    // коридор RIR мезоцикла (из mesocyclePlan.rirWave)
  frequency: { [m]: Number },          // частота прямых касаний мышцы в неделю (дублирует perMuscle[m].frequency)
  minutes: { min: Number, max: Number, perDay: { [dayKey]: Number }, avg: Number }, // расчётное время по DS.daySeconds (в engine.js — своя чистая формула (sets*(rest+35))/60 из M().duration!)
  levelFit: { ok: Boolean, reasons: [String] },
  goalFit: { ok: Boolean, reasons: [String] },
  recoveryFit: { ok: Boolean, code: String, reasons: [String] },
  warnings: [ String ],                // все предупреждения QC (превышение MRV/MAV, низкая частота к RP, не влезает время и т.п.)
  uncertainty: [ String ]              // неопределённости по незаполненному профилю/весам/RIR
}
```
Правила расчёта `minutes` в чистом `engine.js`:
- Секунды дня считаются той же формулой, что и `app.js` `daySeconds` (`sets * (rest + overhead)`), где `overhead`
  и пороги берутся из `D.METHOD.duration` (проверим точные ключи `D.METHOD.duration` в `data.js` перед кодом и
  используем именно их, чтобы `qc.minutes` совпадал с экраном `duration`).

### 19.2 Как `qc`/`warnings`/`uncertainty` наполняются в `app.js`
Функция `finishProgramObject` / `refreshQc` в `app.js`:
1. Считает `UserProfile.assess(S, now)` и `Landmarks.all(S, now)` (и сохраняет снимок в `program.rpTargetDirect`).
2. Вызывает `DSE.ProgramQuality.evaluate(prog, S, { now, daySeconds: daySeconds, assess: profileAssess, landmarks: lm, recovery: rec })` —
   чтобы чистый движок получил точную функцию `daySeconds` как колбэк в `opts` (тогда время 1:1 совпадает с UI),
   а при отсутствии `opts.daySeconds` использовал встроенную формулу `D.METHOD.duration`.
3. Дописывает `program.warnings` (с учётом legacy-компромиссов: «новичок получает 7–9 упражнений из-за рамки
   приложения, но малым числом подходов»; «частота мышцы X ниже рекомендуемой RP из-за выбранного legacy-сплита»;
   «прямой объём RP по мышце X отличается от взвешенного legacy `weekVolume` — оба показателя выведены») и
   `program.uncertainty` (`assess.uncertainty` + «веса по упражнениям Y не заданы — старт из дефолтных значений каталога»).
4. Заполняет `program.debug` (показывается в UI при `S.settings.debug === true`, и доступно в объекте):
   ```js
   program.debug = {
     rulesVersion: 'rp-1.05',
     level: profile.level,
     rawLevel: S.level || null,
     autoMode: (S.settings && S.settings.autoMode) || 'recommend',
     priorities: { rp: 70, helms: 20, other: 10 },
     profileInputs: profile.inputs,
     confidence: profile.confidence,
     landmarksTarget: program.rpTargetDirect,
     landmarksConfidence: { [m]: lm[m].confidence },
     recoveryCode: rec.code,
     recoveryLabel: rec.label,
     fatigueScore: fatigue.score,
     anchorMode: ...,           // какие якоря сохранены
     levelCompromise: String,   // текст компромисса 7–9 упр. для новичка (если применимо)
     sources: ['rp', 'helms', 'timko']
   };
   ```
5. `program.mesocyclePlan` — объект плана мезоцикла для пользователя:
   `{ level, weeksRange: levels[level].mesoWeeks, rirWave: [...], startRir: levels[level].rirStart, endRir: levels[level].rirEnd, deloadAfter: true, note: 'Волна RIR показывает целевую близость к отказу по неделям; плановые подходы сами по себе с ростом недели не увеличиваются.' }`.
   Этот массив `rirWave` не переписывает `it.rir` при смене недели календаря автоматически.

---

## 20. Полный контракт `D.METHOD.rp` в `data.js`

В `data.js` внутри `METHOD` добавляется ключ `rp` (существующие ключи `METHOD` и `RULES` не меняются).
`D.VERSION = 'v.1.05'` (строка `VERSION` в `data.js`).

Ключи `METHOD.rp`:
1. `version: 1`, `rulesVersion: 'rp-1.05'`, `priorities: { rp: 70, helms: 20, other: 10 }`.
2. `muscles`: объект из 11 ключей `D.GORDER`. Каждый элемент:
   `{ label, sourceGroup, mv:[lo,hi], mev:[lo,hi], mav:[lo,hi], mrv:[lo,hi], mavP:[lo,hi], mrvP:[lo,hi], sessionMav:[lo,hi], freq:[lo,hi], url, note }`
   (для `shoulders` дополнительно `deltDetail: { front: { mv,mev,mav,mrv,mavP,mrvP,freq,url }, rear: {...} }`).
   Значения пар — строго из таблицы §3.3 (для `24–32+` верхнее число — `32`, `note` содержит «верхняя граница в источнике указана как 32+»).
3. `repRanges`: `{ bands: [[5,10],[10,20],[20,30]], mainBand: 1, mainShare: 0.5, workWeightPct: [30, 85], workReps: [5, 30] }`.
4. `rirWaves`: `{ beginner: [4,3,3,2,2,2,3,3], intermediate: [4,3,2,1], advanced: [3,2,2,1,1,0] }`.
5. `steps`: `{ barbellKgPerWeek: 2.5, dumbbellEveryWeeks: 2, returnRirWeek1: [4,5], returnSetsRange: [1,3] }`.
6. `levels`:
   - `beginner`: `{ label: 'Новичок', startFraction: 0.25, rirStart: 4, rirEnd: 2, itemRirFloor: 2, mesoWeeks: [6,8], sessionMin: 50, sessionMax: 75, setCapScale: 0.8, mrvShare: 0.45, itRirCap: 2 }`
     (`itRirCap` — мягкое ограничение планового `it.rir` для новичка: не ставим новичку плановый `it.rir = 0`, только 2–3? Внимание: `it.rir` целое 0–3, `itemRirFloor: 2` означает при старте новичка `it.rir` не ниже 2 — это совместимо с `0..3` и с `adaptive.html`, где `it.rir >= 3` проверяется только в разгрузке. Для `intermediate` `itemRirFloor: 1`, для `advanced` `itemRirFloor: 0` — существующие `it.rir` из схем не занижаются и не завышаются выше 3, новичку при `it.rir < 2` поднимаем до 2 — больше запаса!).
   - `intermediate`: `{ label: 'Средний', startFraction: 0.4, rirStart: 3, rirEnd: 1, itemRirFloor: 1, mesoWeeks: [4,7], sessionMin: 50, sessionMax: 90, setCapScale: 1, mrvShare: 0.65 }`.
   - `advanced`: `{ label: 'Продвинутый', startFraction: 0.5, rirStart: 3, rirEnd: 0, itemRirFloor: 0, mesoWeeks: [3,6], sessionMin: 50, sessionMax: 90, setCapScale: 1.1, mrvShare: 0.75 }`.
7. `landmarks`: `{ directOnly: true, weightLoPct: 30, weightHiPct: 85, rirLo: 0, rirHi: 4, mrvIsTarget: false, autoVolumeGrowth: false, confidenceMinMesocycles: 2 }`.
8. `recovery`:
   - `states`: `{ good: { code:'good', label:'Переносится хорошо', actions:[...] }, normal: { code:'normal', label:'Переносится нормально', actions:[...] }, insufficient: { code:'insufficient', label:'Признаки недостаточного восстановления', actions:[...] }, declining: { code:'declining', label:'Устойчивое ухудшение результатов', actions:[...] } }` — русские `label` точно как в §9.2.
   - Пороги: `insufficientScore: 3`, `insufficientSignals: 2` (минимум разных типов сигналов), `decliningMinSessions: 4`, `krepaturaRequired: false`, `singleMetricDecision: false`, `painSeparate: true`.
9. `signals` и `adaptation` (одинаковые значения в обоих блоках, чтобы любой путь чтения работал):
   `{ underSessionsMin: 2, stallSessionsMin: 4, possibleStallSessions: 3, breakDays: 14, maxFactorsPerDecision: 2, mesoRefineMinCycles: 2 }`.
10. `auto`:
    `defaultMode: 'recommend'`, `modes: ['recommend','auto','manual']`,
    `allowedActions: ['hold_weight','backoff_weight','reduce_volume','reduce_intensity','reduce_load','swap_pain_exercise','start_deload','no_change','manual_weight_respect','return_from_break','equipment_adjust']`,
    `neverAuto: ['increase_volume','add_sets','auto_mrv_target','replace_anchor_on_stall','ignore_pain','deload_by_calendar_only','overwrite_manual_weight']`,
    `appliedFlag: 'appliedAutomatically'`.
11. `logs`: `{ adaptMax: 300, planHistoryMax: 40, painLogMax: 300, mesocyclesMax: 24, deloadRecheckDays: 7 }`.
12. `troles` — **ровно 8 ключей** (чтобы `Object.keys(D.METHOD.rp.troles).length === 8` было истиной!):
    `compound_base`, `secondary_compound`, `isolation_single`, `isolation_multi`, `lengthened_bias`, `shortened_bias`,
    `stability_core`, `high_rep_pump`. Каждый элемент: `{ label, why, repHint, rirHint }`.
    **Списки сопоставления выносим НЕ внутрь `troles`** (чтобы не нарушить «ровно 8 ключей»), а в отдельный соседний
    блок `troleRules: { lengthenedIds: ['incline_curl','db_fly_incline','db_fly'], shortenedIds: ['pec_deck','conc_curl','kickback'], multiPats: ['delt_iso','rear_delt','traps','calves','quad_iso'], multiEqPats: [] }`
    и `troleOrder: [...8 ключей...]`. Это важная деталь контракта!
13. `splits5` — массив из 5 объектов `{ key, name, scope, cap, maxEx, slots }` по таблице §4.4
    (для `slots` формат совместимый с `buildSplitDay` в `app.js` — проверим точный формат `D.SPLITS[2].slots`
    перед кодом, чтобы `buildSplitDay` читал `splits5` тем же кодом, что и `D.SPLITS`!).
14. `sources` — массив объектов `{ id, url, author, kind, note }` (`kind`: `'mike' | 'rp_example' | 'rp_guide' | 'rp_other' | 'helms' | 'book' | 'timko'`, включая все URL из §1 и книги).

---

## 21. Контракт полей `S`, программы, тренировки и инварианты платформы

### 21.1 Новые поля в `defaultState()` и `migrateState` (идемпотентно, без `Date.now()` в `engine.js`)
| Поле `S` | Тип по умолчанию | Правило миграции (`DSE.migrateState`) |
|---|---|---|
| `S.level` | `null` | Оставляет `null` или одно из `'beginner','intermediate','advanced'`, иное → `null` |
| `S.profile` | `{ experience:null, regularity:null, daysPerWeek:null, goal:null, volumeTolerance:null, strength:null, limitations:'', sessionMinutes:null, history:'' }` | Дополняет недостающие 9 ключей дефолтами, не затирая заполненные валидные значения |
| `S.priorities` | `[]` | Если не массив → `[]`; фильтрует только валидные ключи `D.GORDER` без дублей |
| `S.limitations` | `[]` | Если не массив → `[]`; элементы — строки |
| `S.landmarks` | `null` (заполняется расчётом при необходимости) | Если не объект или `null` → остаётся `null` (ленивый расчёт `Landmarks.all`); при наличии объекта сохраняет валидные записи мышц |
| `S.recovery` | `null` | Объект или `null` |
| `S.mesocycles` | `[]` | Массив, не массив → `[]` |
| `S.soreness` | `null` | Число 0..3 или `null` |
| `S.pain` | `[]` | Массив канонических валидных `exId` (через `ALIAS`), без дублей; не-массив → `[]` |
| `S.painLog` | `[]` | Массив, не массив → `[]` (с капом `painLogMax`) |
| `S.adaptLog` | `[]` | Массив, не массив → `[]` (кап `adaptMax`) |
| `S.planHistory` | `[]` | Массив; если пуст и `program.days.length` — создаёт начальный снимок `pv...` с `days` (глубокая копия) |
| `S.adaptPending` | `[]` | Массив объектов решений; не-массив → `[]` |
| `S.settings.autoMode` | `'recommend'` | Только `'recommend' | 'auto' | 'manual'`, иное/отсутствие → `'recommend'` |
| `S.settings.debug` | `false` | Булево (при отсутствии `false`) |

- В элементах программы `it.trole` — валидный ключ из 8 (`DSE.troleFor(ex)` если отсутствует/невалиден; валидный
  существующий `it.trole` **не затирается** миграцией). `it.rir` остаётся целым `0..3` (при миграции старого числа
  округляется/ограничивается `0..3` как сейчас).
- **Запрет мутации логов в `migrateState`:** `migrateState` не добавляет и не удаляет свойства в
  `history[i].entries[j]` (включая `sets[k]`) и `active.entries[i].rows[k]` (не добавляет `trole`, `rir`, `rpe`,
  `doneSets`, `pain` в старые записи истории!). Проверяется `JSON.stringify` до/после миграции на этих ветках.
- Идентичность объекта `S` (`window.DS.S` и внутренний `S` в `app.js`) **сохраняется** при `migrateState`
  (функция мутирует тот же объект `p`, не возвращая новый вместо него — как и сейчас, возвращает `p`).

### 21.2 Программа (`S.program`)
- `program.rpTargetDirect`: `{ [m]: Number }` — целевой недельный прямой объём RP по каждой мышце (расчётный, не меняется
  от простого переключения календарной недели!).
- `program.qc`, `program.warnings` (массив строк), `program.uncertainty` (массив строк), `program.debug` (объект),
  `program.mesocyclePlan` — пересчитываются через `DS.refreshQc()` после всех изменений состава/подходов/профиля/режима.
- `it.trole` присутствует у каждого элемента каждого дня (генератор, `manualSwapItem`, `regenerateDay`,
  `pruneProgram`, `endDeload`, `addPain`-замена, `restorePlanVersion`).
- `it.role` и `it.anchor` по-прежнему синхронизированы через `syncAnchors` (`it.anchor === (it.role === 'anchor')`,
  `hinge` → `anchor=false`, `it.pinned` ≠ `anchor` и переживает пересборки). `itemFrom` ставит `trole: DSE.troleFor(ex)`.

### 21.3 Активная тренировка и история (`startSession` / `finishSession`)
- `startSession(day, now)`:
  - Прогоняет день через `AdaptationEngine.beforeWorkout(S, day, ts, ...)` — в `entries` активной тренировки попадают
    только безболезненные и доступные по оборудованию `exId` (болезненные исходного плана уже должны быть заменены в
    `S.program`, а этот фильтр — второй рубеж безопасности).
  - `rows`: `{ w, r: startR, done: false }` (без `rir`!). `startReps = nextReps` (`S.weights[id].targetR` или
    `S.weights[id].r` или `lo` — ровно как сейчас, проверено `adaptive.html` строка 201).
  - В `entry` дополнительно: `trole` (из `it.trole` или `DSE.troleFor(ex)`), `comment: ''`, `pain: false`?
    **Стоп:** `adaptive.html` создаёт `S.active` вручную без `comment`/`pain` и проверяет `finishSession` — для
    `startSession` поля `trole` и `comment: ''` допустимы; `pain: false` можно не писать, пока пользователь не нажмёт
    боль (тогда `e.pain = true` — чисто и не путает проверки). В `finishSession` при `e.pain` выставляем
    `addPain` (идемпотентно).
  - В `S.active` дополнительно: `comment: ''` (если не было), `recovery: null`, `soreness: null`, `adaptNotes: [...]`
    (массив строк предстартовых заметок из `beforeWorkout` — показываются на экране тренировки).
- `finishSession(now?)`:
  - Сохраняет существующую структуру `hSets` (для каждого выполненного `row` с `r > 0`? Сейчас `dRows` фильтруются
    так, как в текущем `finishSession` — проверим точный код строк 1517–1631 перед правкой и **не меняем фильтр
    выполненных строк**, проверенный `adaptive.html` строкой 230 (`reps [12,12,0,0], done [true,true,false,false]` →
    `sets.length === 2` и `volume === 40*24`!)):
    каждый элемент `hSets` = `{ w, r }` + `rir` если `isNum(r.rir)` + `rpe` если `isNum(r.rpe)` (если есть `rpe`
    без `rir` — оставляем `rpe` как введён, `rir` не выдумываем, аналитика сама посчитает `effRir` локально!).
    Служебные `_rpeRir` и `done` в `hSets` не копируются (как сейчас `done` не копируется).
  - `he = { exId, plannedSets, sets: hSets, targetRir, lo, hi, role }` + новые поля:
    `trole` (если известен — строка), `doneSets` (число выполненных строк `hSets.length`), `completedAll`
    (булево `doneSets >= plannedSets`), и **только при наличии**: `comment` (непустая строка из `e.comment`),
    `pain` (`true` только если `e.pain === true`), `manualW` (`true` только если ручной вес). Проверки `adaptive.html`
    не делают `deepEqual` всего объекта `he` — проверяют конкретные поля (`sets.length`, `plannedSets`, `sets.every(s => !('rir' in s))`), поэтому эти поля безопасны.
  - В `h` (запись истории) дополнительно:
    - `doneSets` (общее число выполненных подходов — число),
    - `comment` (только если `S.active.comment` непустая строка — иначе свойства `comment` в `h` нет или пустая строка?
      ТЗ: «комментарий (`S.active.comment` → `h.comment`, упражнения → `e.comment`)» — значит при наличии текста
      `h.comment` обязан равняться тексту `S.active.comment`, а `he.comment` — `e.comment`. Пишем `h.comment = String(S.active.comment || '')`? Безопаснее писать `h.comment` всегда строкой (`''` если пусто) — `adaptive.html` не проверяет отсутствие `h.comment`. Для `he.comment` аналогично: пишем строку (`''` если пусто) — тоже безопасно и удобно для UI! Фиксируем: `h.comment` и `he.comment` всегда строки, введённый текст переносится без потерь.),
    - `recovery` (число, если `isNum(S.active.recovery)` — иначе не пишем свойство или `null`? Пишем только при вводе,
      чтобы не путать с «оценено 0»),
    - `soreness` (число, если `isNum(S.active.soreness)` — иначе не пишем).
  - `ctx` для `ProgressionEngine.decide` дополняется `manualW: !!(wRec0 && wRec0.manual) || !!e.manualW`.
    При `res.manualProtected` или `wRec0.manual`:
    `S.weights[e.exId] = { w: wRec0.w, r: maxR || wRec0.r, wave: 0, targetR: ..., manual: true, history: histW }` —
    ручной вес `wRec0.w` сохраняется! В `UI.summary.holds` такие случаи остаются `hold` (не попадают в `bumps`/`backoffs`).
  - После `S.history.unshift(h)`:
    - `MesocycleTracker.recordSession(S, h, ts)` (записывает сессию в активный мезоцикл в `S.mesocycles`, не ломая
      если `ts` в будущем — сравнения с `now` мягкие!);
    - решения тренера: `DSE.AdaptationEngine.afterWorkout(S, ts, { mode: (S.settings && S.settings.autoMode) || 'recommend', source: 'workout' })`;
    - `S.recovery` обновляется результатом `RecoveryMonitor.evaluate(S, ts)` (`{ code, label, score, at: ts }`);
    - если в активной тренировке был `e.pain` — уже вызван `addPain` (до `afterWorkout`, чтобы боль отразилась сразу).
    - `UI.summary` дополняется `decisions` (массив решений этого завершения), `recovery` (объект состояния восстановления)
      — существующие поля `duration, volume, sets, bumps, holds, backoffs, name, historyId, feel, deloadAdvice, blockInfo`
      сохраняются без изменений (их проверяет `adaptive.html`, включая `UI.summary.bumps`, `UI.summary.holds.some(h => h.exId === 'pushup' && h.action === 'reps')`).
  - В `finishSession` остаётся ровно один `confirm(...)` и только в ветке `doneAll.length === 0`.

### 21.4 Инварианты платформы и UI (не ломать ни одного)
- Чистый JS без сборки, офлайн PWA, ключ хранилища `'disciplina.v1'`, идентичность объекта `S` сохраняется,
  весь UI на русском. Нижняя навигация — 3 кнопки (`showNav`/`nav()` не трогаем).
- Битый JSON в LS → бэкап по ключу `'disciplina.v1.corrupt.' + Date.now()` (эта ветка в `load()` в `app.js` — там
  `Date.now()` допустим, т.к. `app.js` не является чистым `engine.js`; тест на битый JSON проверяет этот ключ!).
- **0 вызовов `Math.random()`** во всех наших модулях и путях UI (проверяется счётчиком во всех тестах, включая
  `generateProgram`, `manualSwapItem`, `AdaptationEngine`, `addPain`, `restorePlanVersion`).
- На экране 320px и 390px ширины нет горизонтального переполнения: `document.documentElement.scrollWidth <= window.innerWidth + 1` (и `#app` `scrollWidth <= clientWidth + 1`).
- Тап-таргеты: кнопки не меньше 36px по высоте (старые проверки), **все новые кнопки ≥ 44px** по `min-height`
  (`min-width` или растяжение так, чтобы комфортно нажимать; в тестах новые кнопки помечаем классом `.btn44` или
  проверяем через явный список `data-act` новых кнопок на `min-height >= 44`).
- Настройки: ровно 5 `[data-act="setGoal"]`, на онбординге 5 `.goal-card`, ровно 4 `.met` (текст первого `.met`
  матчится `/10–20/` с неразрывным/обычным тире как сейчас — не трогаем блок `.met`), ровно 2 `.seg` (один из них
  содержит `[data-act="setDays"][data-v="4"]`), `.ver` = `'alpha ' + D.VERSION`, футер настроек содержит
  `'версия ' + D.VERSION`. Все новые элементы настроек используют классы `.chip`, `.srow`, `.mode-card`, `.card`,
  `.btn` — **ни одного нового `.met` или `.seg` и ни одного нового `[data-act="setGoal"]`**.
- `customDays` миграция `arms` → `biceps,triceps` сохраняется. Цикл RIR `undefined → 0 → … → 5 → undefined` сохраняется.
- Обзор программы: `volumePanel()` при `UI.volView === 'plan'` даёт `<details class="vol" open>`, `.vol-sum` с текстом
  `в норме`, `.volrow >= 8`, `.vol-n i >= 8`; карточка обзора с текстом `Пора обновить план` и кнопкой `keepBlock`
  (`confirm` не вызывается). На экране `program` в цели `cut` присутствует подстрока `ходьбы`.
- Сессия: `.set` — ровно 4 дочерние ячейки (`idx`, `w`, `r`, `chk`), RIR и RPE — отдельно ниже (`.rirrow` остаётся);
  `.sess-hint` содержит подстроку `RIR` тогда и только тогда, когда `S.settings.rirEnabled !== false`, и при
  `rirEnabled === false` весь экран `session` не содержит подстроки `RIR` (значит `.rperow` пишет только `RPE`,
  а также вся остальная разметка `session` — бейджи боли, комментарии, восстановление, `adaptNotes` — не должна
  содержать английские буквы `RIR`, если они выводятся при `rirEnabled === false`! Значит в `adaptNotes` для сессии
  при выключенном RIR заменяем слово `RIR` на «запас повторов» или выводим `adaptNotes` без слова `RIR` — надёжнее
  на экране `session` при `rirEnabled === false` фильтровать/заменять `RIR` → `запас` в текстах заметок!).
- История `detail`: `.set.ro` — ровно 4 ячейки; строка RIR печатается только по реально введённым `s.rir` (не вычисляя
  `s.rir` из `rpe` для записи, но можно показать отдельную строку `RPE по подходам: ...` и, если хочется, «эквивалент
  RPE → RIR» — не пишем в `s.rir`, в UI пишем `RPE: 8 · 8` без подделки введённого RIR).
- `exercise` экран содержит текст `'Анализ прогресса'`. `site.html` iframe `../index.html?migtest=1`: алиасы/дедуп,
  `sets === 3`, `volume === 1460`, `deloadBackup` дедуп по `exId` (`bench` `sets: 2` из бэкапа).
- Ротация `hinge` (`method.html`): 8 последовательных вызовов `DS.generateProgram()` дают `'hyperext'` и ≥3 разных
  `hinge` id (LRU `usageMaps` не фильтровать по `ts > now`, чтобы записи `method.html` с будущим `ts` работали).
- `refreshPlan`, `regen`, `regenDay`, `setAutoMode`, `applyRecommendation`, `dismissRecommendation`, `restorePlanVersion`,
  `addPain`, `clearPain`, `setLevel`, `setDays` — все работают **без `confirm()`** (`confirmCalls === 0` на всех
  основных UI-путях тестов).

### 21.5 Слабые места старого генератора (до RP-ядра) — что было и как исправлено
Для честного финального отчёта и `METHODOLOGY_AUDIT.md` фиксируем:
1. **Количество подходов назначалось схемой и длительностью, а не индивидуальным MEV/MAV:** `fitDay` добирал подходы
   до `MIN_SESSION` (50 мин) по верхним границам `itemCap` и `overHigh`, не зная стартового MEV новичка. Исправлено:
   `rpSetCap`/`rpTargetDirect` ограничивают стартовые подходы снизу по лендмаркам профиля внутри `itemCap`/`volTarget`,
   а `fitDay` не раздувает подходы выше индивидуального потолка (добор времени при нехватке 50 мин идёт сначала
   за счёт допустимых подходов внутри лендмарков и вариативности упражнений, а если пул слишком мал — пишется
   предупреждение вместо превращения новичка в «продвинутого по подходам»).
2. **Не было 5-дневного варианта** (`clamp(S.daysPerWeek, 2, 4)` обрезал 5 до 4). Исправлено через `dayCount()` и
   `D.METHOD.rp.splits5`.
3. **Упражнения не имели тренировочной роли** (`it.role` занято под якоря). Исправлено через `it.trole` (8 ролей),
   которое переживает `syncAnchors` и используется в объяснениях.
4. **Боль смешивалась с усталостью или игнорировалась генератором** (не было `S.pain`, болезненный пин/якорь оставался).
   Исправлено единым контуром §10.
5. **RIR был единственной шкалой запаса**, ввод RPE отсутствовал; ручной вес перезаписывался расчётом `S.weights`.
   Исправлено поддержкой RPE 6–10 (`RIR = clamp(10−RPE, 0, 10)` локально при чтении) и `manualProtected`.
6. **План не объяснял, откуда взялся объём и упражнения, и не имел QC/неопределённостей.** Добавлены `ProgramQuality`,
   `ExplanationEngine`, `uncertainty` и `program.debug`.
7. **Продолжение улучшений:** адаптация после тренировки работала точечно по весу и усталости, без сценариев А/Б/В/Г,
   режимов `recommend/auto/manual`, журналов версий плана и обучения на мезоциклах — всё это добавлено в Этапе v.1.05.
