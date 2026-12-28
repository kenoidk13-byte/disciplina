/* Disciplina — справочник упражнений и константы */
var D = (function () {
  'use strict';

  var EQUIP = {
    barbell: 'Штанга',
    dumbbell: 'Гантели',
    machine: 'Тренажёры',
    cable: 'Блоки',
    bodyweight: 'Свой вес',
    smith: 'Смит',
    kettlebell: 'Гиря',
    bands: 'Резинки'
  };

  var GROUP = {
    chest: 'Грудь',
    back: 'Спина',
    shoulders: 'Плечи',
    biceps: 'Бицепс',
    triceps: 'Трицепс',
    quads: 'Квадрицепс',
    ham: 'Бицепс бедра',
    glutes: 'Ягодицы',
    calves: 'Икры',
    abs: 'Пресс',
    traps: 'Трапеции'
  };

  var GORDER = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'ham', 'glutes', 'calves', 'abs', 'traps'];

  /* фильтры в выборе упражнений */
  var FILTERS = [
    { k: 'all', t: 'Все', g: null },
    { k: 'chest', t: 'Грудь', g: ['chest'] },
    { k: 'back', t: 'Спина', g: ['back', 'traps'] },
    { k: 'shoulders', t: 'Плечи', g: ['shoulders'] },
    { k: 'arms', t: 'Руки', g: ['biceps', 'triceps'] },
    { k: 'legs', t: 'Ноги', g: ['quads', 'ham', 'glutes', 'calves'] },
    { k: 'abs', t: 'Пресс', g: ['abs'] }
  ];

  /* [id, название, группа, паттерн, инвентарь, уровень] */
  var RAW = [
    ['bench', 'Жим штанги лёжа', 'chest', 'hpush', 'barbell', 1],
    ['bench_incline', 'Жим штанги на наклонной скамье', 'chest', 'hpush', 'barbell', 1],
    ['bench_decline', 'Жим штанги вниз головой', 'chest', 'hpush', 'barbell', 2],
    ['db_bench', 'Жим гантелей лёжа', 'chest', 'hpush', 'dumbbell', 1],
    ['db_incline', 'Жим гантелей на наклонной скамье', 'chest', 'hpush', 'dumbbell', 1],
    ['tt_jim_leja_vniz_golovoi2', 'Жим гантелей вниз головой', 'chest', 'hpush', 'dumbbell', 2],
    ['machine_press', 'Жим в грудном тренажёре', 'chest', 'hpush', 'machine', 1],
    ['pushup', 'Отжимания от пола', 'chest', 'hpush', 'bodyweight', 1],
    ['dip_chest', 'Отжимания на брусьях на грудь', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_trx', 'Отжимания на TRX', 'chest', 'hpush', 'bodyweight', 1],
    ['band_press', 'Жим с резиной от груди', 'chest', 'hpush', 'bands', 1],
    ['tt_rezina_otjimaniy_ot_pola', 'Отжимания с резиной', 'chest', 'hpush', 'bands', 1],
    ['db_fly', 'Разведение гантелей лёжа', 'chest', 'chest_iso', 'dumbbell', 1],
    ['db_fly_incline', 'Разведение гантелей на наклонной', 'chest', 'chest_iso', 'dumbbell', 1],
    ['cable_fly', 'Сведение рук в кроссовере', 'chest', 'chest_iso', 'cable', 1],
    ['pec_deck', 'Сведение рук в тренажёре', 'chest', 'chest_iso', 'machine', 1],
    ['tt_rezina_svedenie', 'Сведение рук с резиной', 'chest', 'chest_iso', 'bands', 1],
    ['tt_trx_svedenie', 'Сведение рук на TRX', 'chest', 'chest_iso', 'bodyweight', 1],
    ['pullup', 'Подтягивания', 'back', 'vpull', 'bodyweight', 2],
    ['pullup_wide', 'Подтягивания широким хватом', 'back', 'vpull', 'bodyweight', 2],
    ['pullup_rev', 'Подтягивания обратным хватом', 'back', 'vpull', 'bodyweight', 2],
    ['pullup_behind', 'Подтягивания за голову', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivania_yzko', 'Подтягивания узким хватом', 'back', 'vpull', 'bodyweight', 2],
    ['gravitron', 'Подтягивания в гравитроне', 'back', 'vpull', 'machine', 1],
    ['pulldown', 'Тяга верхнего блока к груди', 'back', 'vpull', 'cable', 1],
    ['tt_tiaga_s_verhnego_bloka3', 'Тяга верхнего блока узким хватом', 'back', 'vpull', 'cable', 1],
    ['tt_tiaga_richajnaia', 'Тяга рычажного тренажёра сверху', 'back', 'vpull', 'machine', 1],
    ['tt_trx_podtiagivania', 'Подтягивания на TRX', 'back', 'vpull', 'bodyweight', 1],
    ['bb_row', 'Тяга штанги в наклоне', 'back', 'hpull', 'barbell', 2],
    ['bb_row_rev', 'Тяга штанги обратным хватом', 'back', 'hpull', 'barbell', 2],
    ['db_row', 'Тяга гантели в наклоне', 'back', 'hpull', 'dumbbell', 1],
    ['db_row_sup', 'Тяга гантелей на наклонной скамье', 'back', 'hpull', 'dumbbell', 1],
    ['tbar_row', 'Тяга Т-грифа', 'back', 'hpull', 'barbell', 2],
    ['seated_row', 'Тяга горизонтального блока', 'back', 'hpull', 'cable', 1],
    ['tt_richajnaia_tiaga', 'Рычажная тяга в тренажёре', 'back', 'hpull', 'machine', 1],
    ['tt_podtiagivanie_smit', 'Подтягивания в Смите', 'back', 'hpull', 'smith', 1],
    ['band_row', 'Тяга с резиной в наклоне', 'back', 'hpull', 'bands', 1],
    ['pullover', 'Пуловер на блоке', 'back', 'lat_iso', 'cable', 1],
    ['pullover_db', 'Пуловер с гантелью', 'back', 'lat_iso', 'dumbbell', 1],
    ['tt_rezina_tiaga', 'Тяга резины на прямых руках', 'back', 'lat_iso', 'bands', 1],
    ['ohp', 'Жим штанги стоя', 'shoulders', 'vpush', 'barbell', 2],
    ['oh_press_behind', 'Жим штанги из-за головы', 'shoulders', 'vpush', 'barbell', 2],
    ['db_ohp', 'Жим гантелей сидя', 'shoulders', 'vpush', 'dumbbell', 1],
    ['arnold', 'Жим Арнольда', 'shoulders', 'vpush', 'dumbbell', 2],
    ['machine_ohp', 'Жим в тренажёре на плечи', 'shoulders', 'vpush', 'machine', 1],
    ['tt_rezina_gim_s_grydi', 'Жим резины над головой', 'shoulders', 'vpush', 'bands', 1],
    ['tt_otgimania_vniz_golovoi', 'Отжимания вниз головой', 'shoulders', 'vpush', 'bodyweight', 2],
    ['lat_raise', 'Махи гантелями в стороны', 'shoulders', 'delt_iso', 'dumbbell', 1],
    ['cable_lat', 'Махи в стороны в кроссовере', 'shoulders', 'delt_iso', 'cable', 1],
    ['tt_mahi_v_storoni_trenager', 'Махи в стороны в тренажёре', 'shoulders', 'delt_iso', 'machine', 1],
    ['front_raise', 'Подъём гантелей перед собой', 'shoulders', 'delt_iso', 'dumbbell', 1],
    ['tt_mahi_shtangoi', 'Подъём штанги перед собой', 'shoulders', 'delt_iso', 'barbell', 1],
    ['tt_mahi_vpered3', 'Подъём руки перед собой с нижнего блока', 'shoulders', 'delt_iso', 'cable', 1],
    ['upright_row', 'Протяжка со штангой', 'shoulders', 'delt_iso', 'barbell', 2],
    ['tt_protiajka_petli', 'Протяжка с резиной', 'shoulders', 'delt_iso', 'bands', 1],
    ['tt_rezina_mahi_v_storoni', 'Махи в стороны с резиной', 'shoulders', 'delt_iso', 'bands', 1],
    ['tt_trx_mahi', 'Подъём рук на TRX', 'shoulders', 'delt_iso', 'bodyweight', 1],
    ['rear_fly', 'Разведение гантелей в наклоне', 'shoulders', 'rear_delt', 'dumbbell', 1],
    ['reverse_pec', 'Обратная бабочка', 'shoulders', 'rear_delt', 'machine', 1],
    ['rear_cable', 'Разведения на заднюю дельту в кроссовере', 'shoulders', 'rear_delt', 'cable', 1],
    ['face_pull', 'Тяга к лицу', 'shoulders', 'rear_delt', 'cable', 1],
    ['band_pull_apart', 'Разведение резины на заднюю дельту', 'shoulders', 'rear_delt', 'bands', 1],
    ['tt_trx_zadniy_delty', 'Разведения на заднюю дельту на TRX', 'shoulders', 'rear_delt', 'bodyweight', 1],
    ['shrug_bb', 'Шраги со штангой', 'traps', 'traps', 'barbell', 1],
    ['shrug_db', 'Шраги с гантелями', 'traps', 'traps', 'dumbbell', 1],
    ['shrug_machine', 'Шраги в тренажёре', 'traps', 'traps', 'machine', 1],
    ['tt_rezina_shragi', 'Шраги с резиной', 'traps', 'traps', 'bands', 1],
    ['farmer', 'Фермерская прогулка', 'traps', 'traps', 'dumbbell', 1],
    ['bb_curl', 'Подъём штанги на бицепс', 'biceps', 'biceps', 'barbell', 1],
    ['tt_bizeps_ez', 'Сгибание рук на бицепс EZ-грифом', 'biceps', 'biceps', 'barbell', 1],
    ['bb_curl_rev', 'Подъём штанги на бицепс обратным хватом', 'biceps', 'biceps', 'barbell', 2],
    ['db_curl', 'Подъём гантелей на бицепс', 'biceps', 'biceps', 'dumbbell', 1],
    ['hammer', 'Молотки', 'biceps', 'biceps', 'dumbbell', 1],
    ['incline_curl', 'Сгибание рук на наклонной скамье', 'biceps', 'biceps', 'dumbbell', 1],
    ['conc_curl', 'Концентрированные сгибания', 'biceps', 'biceps', 'dumbbell', 1],
    ['scott', 'Сгибание рук на скамье Скотта', 'biceps', 'biceps', 'machine', 1],
    ['cable_curl', 'Сгибания на бицепс в кроссовере', 'biceps', 'biceps', 'cable', 1],
    ['band_curl', 'Сгибания рук с резиной', 'biceps', 'biceps', 'bands', 1],
    ['tt_rezina_molotok', 'Молотки с резиной', 'biceps', 'biceps', 'bands', 1],
    ['tt_trx_sgibanie_ryk', 'Сгибания рук на TRX', 'biceps', 'biceps', 'bodyweight', 1],
    ['cg_bench', 'Жим штанги узким хватом', 'triceps', 'triceps', 'barbell', 2],
    ['french', 'Французский жим со штангой', 'triceps', 'triceps', 'barbell', 2],
    ['french_db', 'Французский жим с гантелями лёжа', 'triceps', 'triceps', 'dumbbell', 1],
    ['oh_ext', 'Разгибание гантели из-за головы', 'triceps', 'triceps', 'dumbbell', 1],
    ['kickback', 'Разгибание гантели в наклоне', 'triceps', 'triceps', 'dumbbell', 1],
    ['pushdown', 'Разгибания на блоке', 'triceps', 'triceps', 'cable', 1],
    ['tt_razgibanie_ryk_verhnii_blok2', 'Разгибания на блоке обратным хватом', 'triceps', 'triceps', 'cable', 1],
    ['rope_pushdown', 'Разгибания на блоке верёвкой', 'triceps', 'triceps', 'cable', 1],
    ['tt_jim_tricepc', 'Жим в тренажёре на трицепс', 'triceps', 'triceps', 'machine', 1],
    ['tt_triceps_v_trenagere', 'Французский жим в тренажёре', 'triceps', 'triceps', 'machine', 1],
    ['tt_otjimania_ot_brysiev_grav', 'Отжимания на брусьях в гравитроне', 'triceps', 'triceps', 'machine', 1],
    ['dip_tri', 'Отжимания на брусьях на трицепс', 'triceps', 'triceps', 'bodyweight', 2],
    ['diamond_pushup', 'Бриллиантовые отжимания', 'triceps', 'triceps', 'bodyweight', 1],
    ['tt_otjimaniy_ot_lavki_szadi', 'Отжимания от скамьи на трицепс', 'triceps', 'triceps', 'bodyweight', 1],
    ['tt_trx_triceps', 'Разгибания рук на TRX', 'triceps', 'triceps', 'bodyweight', 1],
    ['tt_trx_otjimaniy_uzko', 'Отжимания на TRX узким хватом', 'triceps', 'triceps', 'bodyweight', 1],
    ['tt_rezina_razgibanie_ryk', 'Разгибания рук с резиной', 'triceps', 'triceps', 'bands', 1],
    ['squat', 'Приседания со штангой', 'quads', 'squat', 'barbell', 1],
    ['front_squat', 'Фронтальные приседания', 'quads', 'squat', 'barbell', 3],
    ['tt_prisedania_shtanga3', 'Приседания сумо со штангой', 'quads', 'squat', 'barbell', 2],
    ['smith_squat', 'Приседания в Смите', 'quads', 'squat', 'smith', 1],
    ['goblet', 'Гоблет-приседания', 'quads', 'squat', 'dumbbell', 1],
    ['leg_press', 'Жим ногами', 'quads', 'squat', 'machine', 1],
    ['hack_squat', 'Приседания в ГАКК-тренажёре', 'quads', 'squat', 'machine', 1],
    ['band_squat', 'Приседания с резиной', 'quads', 'squat', 'bands', 1],
    ['tt_prisedania_no_odnoi_noge', 'Приседания на одной ноге', 'quads', 'squat', 'bodyweight', 3],
    ['lunge', 'Выпады с гантелями', 'quads', 'lunge', 'dumbbell', 1],
    ['rev_lunge', 'Обратные выпады', 'quads', 'lunge', 'dumbbell', 1],
    ['bb_lunge', 'Выпады со штангой', 'quads', 'lunge', 'barbell', 2],
    ['bulgarian', 'Болгарские выпады', 'quads', 'lunge', 'dumbbell', 2],
    ['step_up', 'Зашагивания на платформу', 'quads', 'lunge', 'dumbbell', 2],
    ['tt_vipadi_v_bok', 'Выпады в бок', 'quads', 'lunge', 'bodyweight', 1],
    ['tt_rezina_vipadi', 'Выпады с резиной', 'quads', 'lunge', 'bands', 1],
    ['leg_ext', 'Разгибания ног в тренажёре', 'quads', 'quad_iso', 'machine', 1],
    ['hyperext', 'Гиперэкстензия', 'ham', 'hinge', 'bodyweight', 1],
    ['deadlift', 'Становая тяга', 'ham', 'hinge', 'barbell', 2],
    ['rdl', 'Румынская тяга со штангой', 'ham', 'hinge', 'barbell', 1],
    ['db_rdl', 'Румынская тяга с гантелями', 'ham', 'hinge', 'dumbbell', 1],
    ['sl_rdl', 'Румынская тяга на одной ноге', 'ham', 'hinge', 'dumbbell', 3],
    ['goodmorning', 'Наклоны со штангой', 'ham', 'hinge', 'barbell', 2],
    ['gakk', 'Наклоны в ГАКК-тренажёре', 'ham', 'hinge', 'machine', 2],
    ['tt_nakloni_petli', 'Наклоны с резиной', 'ham', 'hinge', 'bands', 1],
    ['kb_swing', 'Кетлбелл-свинг', 'ham', 'hinge', 'kettlebell', 2],
    ['hip_thrust', 'Ягодичный мост со штангой', 'glutes', 'hinge', 'barbell', 1],
    ['hip_thrust_m', 'Ягодичный мост в тренажёре', 'glutes', 'hinge', 'machine', 1],
    ['sumo_dl', 'Становая тяга сумо', 'glutes', 'hinge', 'barbell', 2],
    ['sl_bridge', 'Ягодичный мост на одной ноге', 'glutes', 'hinge', 'bodyweight', 1],
    ['tt_mostik', 'Ягодичный мост на полу', 'glutes', 'hinge', 'bodyweight', 1],
    ['reverse_hyperext', 'Обратная гиперэкстензия', 'glutes', 'hinge', 'bodyweight', 1],
    ['leg_curl', 'Сгибание ног лёжа', 'ham', 'ham_iso', 'machine', 1],
    ['leg_curl_sit', 'Сгибание ног сидя', 'ham', 'ham_iso', 'machine', 1],
    ['tt_sgibanie_nog_v_trenajere', 'Сгибание ног стоя в тренажёре', 'ham', 'ham_iso', 'machine', 1],
    ['tt_sgibanie_nog_fik', 'Сгибание ног с фиксацией голени', 'ham', 'ham_iso', 'bodyweight', 3],
    ['tt_rezina_sgibanie_nog', 'Сгибание ног лёжа с резиной', 'ham', 'ham_iso', 'bands', 1],
    ['cable_kick', 'Отведение ноги назад в кроссовере', 'glutes', 'glute_iso', 'cable', 1],
    ['tt_razgibanie_bedra_trenajer2', 'Разгибание бедра в тренажёре', 'glutes', 'glute_iso', 'machine', 1],
    ['tt_razgibanie_bedra', 'Разгибание бедра на четвереньках', 'glutes', 'glute_iso', 'bodyweight', 1],
    ['tt_otvedenie_na_polu', 'Отведение ноги на четвереньках', 'glutes', 'glute_iso', 'bodyweight', 1],
    ['hip_abduct', 'Разведение ног в тренажёре', 'glutes', 'glute_iso', 'machine', 1],
    ['tt_rezina_otvedenie', 'Отведение ноги с резиной', 'glutes', 'glute_iso', 'bands', 1],
    ['calf_stand', 'Подъём на носки стоя в тренажёре', 'calves', 'calves', 'machine', 1],
    ['calf_sit', 'Подъём на носки сидя', 'calves', 'calves', 'machine', 1],
    ['calf_press', 'Подъём на носки в жиме ногами', 'calves', 'calves', 'machine', 1],
    ['calf_bb', 'Подъём на носки со штангой', 'calves', 'calves', 'barbell', 2],
    ['tt_golen', 'Подъём на носки с собственным весом', 'calves', 'calves', 'bodyweight', 1],
    ['crunch', 'Скручивания на полу', 'abs', 'core', 'bodyweight', 1],
    ['crunch_incline', 'Скручивания на наклонной лавке', 'abs', 'core', 'bodyweight', 1],
    ['crunch_cable', 'Скручивания на блоке', 'abs', 'core', 'cable', 1],
    ['crunch_machine', 'Скручивания в тренажёре', 'abs', 'core', 'machine', 1],
    ['reverse_crunch', 'Обратные скручивания', 'abs', 'core', 'bodyweight', 1],
    ['leg_raise', 'Подъём ног в висе', 'abs', 'core', 'bodyweight', 2],
    ['leg_raise_bench', 'Подъём ног на наклонной скамье', 'abs', 'core', 'bodyweight', 1],
    ['tt_podem_nog_leja', 'Подъём ног лёжа на полу', 'abs', 'core', 'bodyweight', 1],
    ['ab_wheel', 'Ролик для пресса', 'abs', 'core', 'bodyweight', 2],
    ['bicycle', 'Велосипед', 'abs', 'core', 'bodyweight', 1],
    ['plank', 'Планка', 'abs', 'core', 'bodyweight', 1],
    ['side_plank', 'Боковая планка', 'abs', 'core', 'bodyweight', 1],
    ['russian_twist', 'Русский твист', 'abs', 'core', 'bodyweight', 1],
    ['tt_nakloni_v_bok_ganteli', 'Наклоны в стороны с гантелью', 'abs', 'core', 'dumbbell', 1],
    ['tt_rezina_skrychivania2', 'Скручивания сидя с резиной', 'abs', 'core', 'bands', 1]
  ];

  /* Старые id, объединённые при чистке каталога: старый id → канонический id в RAW.
     Нужны, чтобы сохранённые программы, веса и история не теряли упражнения. */
  var ALIAS = {
    gakk_squat: 'hack_squat',
    hip_bridge: 'hip_thrust',
    knee_raise: 'leg_raise',
    tt_jim_leja: 'bench',
    tt_jim_leja_pod_yglom: 'bench_incline',
    tt_jim_leja_vniz_golovoi: 'bench_decline',
    tt_jim_leja_uzkim_hvatom: 'cg_bench',
    tt_jim_gantelei_lega: 'db_bench',
    tt_jim_gantelei_vverh: 'db_incline',
    tt_jim_v_trenajere: 'machine_press',
    tt_otjimaniy_ot_pola: 'pushup',
    tt_otjimaniy_ot_lavki: 'pushup',
    tt_giliotina: 'bench',
    tt_otjimania_ot_brysiev: 'dip_tri',
    tt_otjimaniy_ot_brusiev: 'dip_tri',
    tt_otjimaniy_ot_pola2: 'diamond_pushup',
    tt_rezina_otjimaniy: 'diamond_pushup',
    tt_prostin_otjimaniy: 'tt_otjimaniy_ot_trx',
    tt_otjimaniy_ot_lent: 'tt_otjimaniy_ot_trx',
    tt_rezina_jim: 'band_press',
    tt_svedenie_ryk: 'pec_deck',
    tt_svedenie_ryk2: 'cable_fly',
    tt_svedenie_ryk3: 'cable_fly',
    tt_svedenie_ryk_v_krossovere: 'cable_fly',
    tt_pazvodi_ganteli: 'db_fly_incline',
    tt_pazvodi_ganteli_gorizontalno: 'db_fly',
    tt_rezina_svedenie2: 'tt_rezina_svedenie',
    tt_prostin_svedenie: 'tt_trx_svedenie',
    tt_tiaga_shtangi_v_naklone: 'bb_row',
    tt_tiaga_ganteli: 'db_row',
    tt_tiaga_ganteli2: 'db_row',
    tt_tiaga_gantelei_leja: 'db_row_sup',
    tt_tiaga_leja: 'tbar_row',
    tt_tiaga_v_naklone: 'tbar_row',
    tt_tiaga_gorizontalnogo_bloka: 'seated_row',
    tt_tiaga_lega: 'seated_row',
    tt_tiaga_v_naklone2: 'seated_row',
    tt_rezina_gorizontalno: 'band_row',
    tt_rezina_tiaga_v_naklone: 'band_row',
    tt_tiaga_naklon_petli: 'band_row',
    tt_rezina_tiaga_ganteli: 'band_row',
    tt_tiaga_s_verhnego_bloka: 'pulldown',
    tt_tiaga_s_verhnego_bloka2: 'pulldown',
    tt_podtiagivania_shiroko: 'pullup_wide',
    tt_podtiagivania_obratnim_hvatom: 'pullup_rev',
    tt_podtiagivania_shiroko_grav: 'gravitron',
    tt_podtiagivania_obratnim_hvatom_grav: 'gravitron',
    tt_prostin_podtiagivania: 'tt_trx_podtiagivania',
    tt_podtiagivanie_liamki: 'tt_trx_podtiagivania',
    tt_prostin_bokovie: 'tt_trx_podtiagivania',
    tt_trx_bokovie: 'tt_trx_podtiagivania',
    tt_tiaga_s_verhnego_bloka4: 'pullover',
    tt_privedenie_loktei: 'pullover',
    tt_prostin_pylover: 'pullover',
    tt_pylover_s_gantelei: 'pullover_db',
    tt_pylover_so_shtangoi: 'pullover_db',
    tt_gim_shtangi_s_grydi: 'ohp',
    tt_gim_shtangi_iz_za_golovi: 'oh_press_behind',
    tt_jim_gantelei_sidia: 'db_ohp',
    tt_jim_arnolda: 'arnold',
    tt_jim_vverh: 'machine_ohp',
    tt_brusia_vniz_golovoi: 'tt_otgimania_vniz_golovoi',
    tt_mahi_v_storoni: 'lat_raise',
    tt_mahi_krossover: 'cable_lat',
    tt_mahi_v_krossovere: 'cable_lat',
    tt_mahi_vpered: 'front_raise',
    tt_mahi_vpered2: 'front_raise',
    tt_rezina_mahi: 'front_raise',
    tt_protiajka: 'upright_row',
    tt_mahi_v_naklone: 'rear_fly',
    tt_mahi_leja2: 'rear_fly',
    tt_pazvedenie_ryk_nazad_trenajer: 'reverse_pec',
    tt_mahi_nazad: 'rear_cable',
    tt_mahi_v_krossovere2: 'rear_cable',
    tt_tiaga_na_zadniy_delty: 'face_pull',
    tt_rezina_mahi_nazad: 'band_pull_apart',
    tt_rezina_nazad: 'band_pull_apart',
    tt_rezina_mahi_v_naklone: 'band_pull_apart',
    tt_tiaga_zadniy_delty: 'band_pull_apart',
    tt_prostin_mahi: 'tt_trx_mahi',
    tt_prostin_zadniy_delty: 'tt_trx_zadniy_delty',
    tt_prostin_mahi_nazad: 'tt_trx_zadniy_delty',
    tt_trx_mahi_nazad: 'tt_trx_zadniy_delty',
    tt_shragi_shtanga: 'shrug_bb',
    tt_shragi_ganteli: 'shrug_db',
    tt_shragi_trenajer: 'shrug_machine',
    tt_sgibanie_ryk_so_shtangoi: 'bb_curl',
    tt_sgibanie_ryk_so_shtangoi2: 'bb_curl_rev',
    tt_bizeps_sidia_poperemenno: 'db_curl',
    tt_biceps_molotok: 'hammer',
    tt_bizeps_sidia: 'incline_curl',
    tt_cherez_koleno: 'conc_curl',
    tt_biceps_skotta: 'scott',
    tt_biceps_v_trenagere: 'scott',
    tt_bizeps_v_krossovere2: 'cable_curl',
    tt_bizeps_v_krossovere: 'cable_curl',
    tt_bizeps_za_golovy: 'cable_curl',
    tt_sgibanie_ryk_rezina: 'band_curl',
    tt_rezina_biceps: 'band_curl',
    tt_rezina_cherez_koleno: 'band_curl',
    tt_prostin_sgibanie_ryk: 'tt_trx_sgibanie_ryk',
    tt_trx_biceps: 'tt_trx_sgibanie_ryk',
    tt_trx_molotok: 'tt_trx_sgibanie_ryk',
    tt_prostin_molotok: 'tt_trx_sgibanie_ryk',
    tt_francyzckii_jim_leja: 'french',
    tt_francyzckii_jim_stoia3: 'french',
    tt_francyzckii_jim_leja2: 'french_db',
    tt_francyzckii_jim_stoia: 'oh_ext',
    tt_francyzckii_jim_stoia2: 'oh_ext',
    tt_razgibanie_ryk_verhnii_blok: 'pushdown',
    tt_triceps_s_verhnego_bloka: 'pushdown',
    tt_triceps_v_naklone: 'kickback',
    tt_prostin_triceps: 'tt_trx_triceps',
    tt_prostin_otjimaniy_uzko: 'tt_trx_otjimaniy_uzko',
    tt_rezina_francyzckii: 'tt_rezina_razgibanie_ryk',
    tt_rezina_francyzckii_jim: 'tt_rezina_razgibanie_ryk',
    tt_rezina_triceps_v_naklone: 'tt_rezina_razgibanie_ryk',
    tt_rezina_lavki_szadi: 'tt_otjimaniy_ot_lavki_szadi',
    tt_trx_otjimaniy_szadi: 'tt_otjimaniy_ot_lavki_szadi',
    tt_prisedania_shtanga2: 'squat',
    tt_prisedania_sed: 'squat',
    tt_prisedania_shtanga: 'front_squat',
    tt_prisedania_ganteli: 'goblet',
    tt_prisedania_mejdy_nog: 'goblet',
    tt_jim_nogami: 'leg_press',
    tt_prisedania_gakk_trenajer: 'hack_squat',
    tt_prisedania_rezina: 'band_squat',
    tt_rezina_prisedania: 'band_squat',
    tt_prostin_prisedania: 'tt_prisedania_no_odnoi_noge',
    tt_trx_prisedania: 'tt_prisedania_no_odnoi_noge',
    tt_vipadi_s_gantelymi: 'lunge',
    tt_vipadi_dorojka: 'lunge',
    tt_vipadi_so_shtangoi: 'bb_lunge',
    tt_bolgarski_prised: 'bulgarian',
    tt_bolgarski_rezina: 'bulgarian',
    tt_trx_bolgarski: 'bulgarian',
    tt_zashagivania: 'step_up',
    tt_podem_odnoi_nogoi: 'step_up',
    tt_rezina_vipadi_v_bok: 'tt_vipadi_v_bok',
    tt_razgibanie_nog_v_trenajere: 'leg_ext',
    tt_stanovaia_tiaga3: 'deadlift',
    tt_stanovaia_tiaga: 'rdl',
    tt_stanovaia_tiaga2: 'db_rdl',
    tt_nakloni_so_shtangoi: 'goodmorning',
    tt_nakloni_v_gakk: 'gakk',
    tt_rezina_stanovaia_tiaga: 'tt_nakloni_petli',
    tt_stanovaia_tiaga_symo: 'sumo_dl',
    tt_mostik_odnoi_nogoi: 'sl_bridge',
    tt_trx_mostik: 'tt_mostik',
    tt_giperekstenzia: 'hyperext',
    tt_giperekstenzia_obratnaia: 'reverse_hyperext',
    tt_giperekstenzia_obratnaia2: 'reverse_hyperext',
    tt_sgibanie_nog_v_trenajere3: 'leg_curl',
    tt_sgibanie_nog_v_trenajere2: 'leg_curl_sit',
    tt_razgibanie_bedra_trenajer: 'cable_kick',
    tt_razgibanie_bedra2: 'cable_kick',
    tt_razvedenie_nog: 'hip_abduct',
    tt_otvedenie_nogi_v_trenajere: 'hip_abduct',
    tt_rezina_bedro: 'tt_rezina_otvedenie',
    tt_rezina_razgibanie_bedra: 'tt_rezina_otvedenie',
    tt_golen_v_trenajere: 'calf_stand',
    tt_golen_v_trenajere2: 'calf_stand',
    tt_golen_v_trenajere3: 'calf_sit',
    tt_golen_sidia: 'calf_sit',
    tt_skrychivania_na_poly2: 'crunch',
    tt_podem_nog_sidia: 'crunch',
    tt_trx_skladka: 'crunch',
    tt_skrychivania_na_lavke: 'crunch_incline',
    tt_skrychivania_rimskii_styl: 'crunch_incline',
    tt_skrychivania_v_vise: 'leg_raise',
    tt_skrychivania_s_verhnego_bloka: 'crunch_cable',
    tt_skrychivania_v_trenajere: 'crunch_machine',
    tt_skrychivania_na_poly: 'reverse_crunch',
    tt_podem_nog_v_vise: 'leg_raise',
    tt_podem_nog_v_ypore: 'leg_raise',
    tt_podem_nog_na_skameike: 'leg_raise_bench',
    tt_rezina_podem_nog_leja: 'tt_podem_nog_leja',
    tt_rzina_nogi: 'tt_podem_nog_leja',
    tt_trx_podem_nog: 'tt_podem_nog_leja',
    tt_press_rolik: 'ab_wheel',
    tt_velosiped: 'bicycle',
    tt_bokovie_skruchivania: 'russian_twist',
    tt_vrachenie_stoia: 'russian_twist',
    tt_vrachenia_v_trenajere: 'russian_twist',
    tt_rezina_vrachenie: 'russian_twist',
    tt_bokovie_nakloni: 'tt_nakloni_v_bok_ganteli',
    tt_rezina_nakloni: 'tt_nakloni_v_bok_ganteli'
  };

  var EXERCISES = RAW.map(function (r) {
    return { id: r[0], n: r[1], g: r[2], pat: r[3], eq: r[4], lvl: r[5] };
  });

  var BY_ID = {};
  EXERCISES.forEach(function (e) { BY_ID[e.id] = e; });

  /* шаблоны тренировочных дней: слоты по паттернам */
  var DAY_TEMPLATES = [
    { key: 'A', name: 'Всё тело A', slots: [
      { pats: ['squat'], t: 'Приседание' },
      { pats: ['hpush'], t: 'Жим' },
      { pats: ['hpull'], t: 'Тяга' },
      { pats: ['hinge'], t: 'Таз' },
      { pats: ['core'], t: 'Пресс' },
      { pats: ['calves'], t: 'Икры' }
    ] },
    { key: 'B', name: 'Тяга и плечи', slots: [
      { pats: ['hinge'], t: 'Таз' },
      { pats: ['vpush'], t: 'Жим' },
      { pats: ['vpull'], t: 'Тяга' },
      { pats: ['quad_iso', 'lunge'], t: 'Ноги' },
      { pats: ['biceps', 'triceps'], t: 'Руки' },
      { pats: ['core'], t: 'Пресс' }
    ] },
    { key: 'C', name: 'Всё тело C', slots: [
      { pats: ['lunge', 'squat'], t: 'Ноги' },
      { pats: ['hpush', 'vpush'], t: 'Жим' },
      { pats: ['hpull', 'vpull'], t: 'Тяга' },
      { pats: ['delt_iso', 'rear_delt'], t: 'Плечи' },
      { pats: ['ham_iso', 'glute_iso'], t: 'Таз' },
      { pats: ['core'], t: 'Пресс' }
    ] },
    { key: 'D', name: 'Объём', slots: [
      { pats: ['squat'], t: 'Приседание' },
      { pats: ['hpush'], t: 'Жим' },
      { pats: ['vpull'], t: 'Тяга' },
      { pats: ['chest_iso', 'delt_iso'], t: 'Изоляция' },
      { pats: ['biceps', 'triceps'], t: 'Руки' },
      { pats: ['core'], t: 'Пресс' }
    ] }
  ];

  /* Недельные сплиты по методике tvoytrener.com (Тимко Илья):
     за тренировку 2 смежные группы мышц, по 2–4 упражнения на группу.
     Слоты задают приоритетные паттерны, генератор добирает день
     отстающими по недельному объёму мышцами. Порядок групп внутри дня
     задаётся orderItems: ноги → спина → грудь → плечи → трапеции →
     бицепс → трицепс → икры → пресс, без возвратов. */

  var LEGS_2 = [
    { pats: ['squat', 'lunge'], t: 'Приседание' },
    { pats: ['quad_iso'], t: 'Квадрицепс' },
    { pats: ['hinge', 'ham_iso'], t: 'Бицепс бедра' },
    { pats: ['glute_iso'], t: 'Ягодицы' },
    { pats: ['vpush'], t: 'Плечи' },
    { pats: ['delt_iso', 'rear_delt'], t: 'Плечи' },
    { pats: ['calves'], t: 'Икры' },
    { pats: ['core'], t: 'Пресс' }
  ];
  var BACK_CHEST = [
    { pats: ['vpull', 'hpull'], t: 'Тяга' },
    { pats: ['hpull', 'vpull'], t: 'Тяга' },
    { pats: ['lat_iso'], t: 'Широчайшие' },
    { pats: ['hpush'], t: 'Жим' },
    { pats: ['hpush'], t: 'Жим' },
    { pats: ['chest_iso'], t: 'Грудь' },
    { pats: ['core'], t: 'Пресс' }
  ];
  var ARMS = [
    { pats: ['biceps'], t: 'Бицепс' },
    { pats: ['biceps'], t: 'Бицепс' },
    { pats: ['biceps'], t: 'Бицепс' },
    { pats: ['triceps'], t: 'Трицепс' },
    { pats: ['triceps'], t: 'Трицепс' },
    { pats: ['triceps'], t: 'Трицепс' },
    { pats: ['vpull', 'hpull'], t: 'Спина' },
    { pats: ['core'], t: 'Пресс' }
  ];

  var SPLITS = {
    2: [
      { key: 'A', name: 'Ноги и плечи', scope: ['quads', 'ham', 'glutes', 'shoulders', 'calves', 'abs'], cap: 3, maxEx: 8, slots: LEGS_2 },
      { key: 'B', name: 'Спина и грудь', scope: ['back', 'chest', 'biceps', 'triceps', 'traps', 'abs'], cap: 3, maxEx: 8, slots: [
        { pats: ['vpull', 'hpull'], t: 'Тяга' },
        { pats: ['hpull', 'vpull'], t: 'Тяга' },
        { pats: ['lat_iso'], t: 'Широчайшие' },
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['chest_iso'], t: 'Грудь' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['triceps'], t: 'Трицепс' }
      ] }
    ],
    3: [
      { key: 'A', name: 'Грудь и спина', scope: ['chest', 'back', 'abs'], cap: 3, maxEx: 8, slots: BACK_CHEST },
      { key: 'B', name: 'Ноги и плечи', scope: ['quads', 'ham', 'glutes', 'shoulders', 'calves', 'abs'], cap: 3, maxEx: 8, slots: LEGS_2 },
      { key: 'C', name: 'Бицепс и трицепс', scope: ['biceps', 'triceps', 'back', 'abs'], cap: 3, maxEx: 8, slots: ARMS }
    ],
    4: [
      { key: 'A', name: 'Ноги и икры', scope: ['quads', 'ham', 'glutes', 'calves', 'abs'], cap: 3, maxEx: 8, slots: [
        { pats: ['squat', 'lunge'], t: 'Приседание' },
        { pats: ['quad_iso'], t: 'Квадрицепс' },
        { pats: ['hinge', 'ham_iso'], t: 'Бицепс бедра' },
        { pats: ['glute_iso'], t: 'Ягодицы' },
        { pats: ['calves'], t: 'Икры' },
        { pats: ['calves'], t: 'Икры' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'B', name: 'Спина и бицепс', scope: ['back', 'biceps', 'traps', 'abs'], cap: 3, maxEx: 8, slots: [
        { pats: ['vpull', 'hpull'], t: 'Тяга' },
        { pats: ['hpull', 'vpull'], t: 'Тяга' },
        { pats: ['lat_iso'], t: 'Широчайшие' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['traps'], t: 'Трапеции' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'C', name: 'Грудь и трицепс', scope: ['chest', 'triceps', 'abs'], cap: 3, maxEx: 8, slots: [
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['chest_iso'], t: 'Грудь' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'D', name: 'Плечи и трапеции', scope: ['shoulders', 'traps', 'abs'], cap: 3, maxEx: 8, slots: [
        { pats: ['vpush'], t: 'Жим' },
        { pats: ['vpush'], t: 'Жим' },
        { pats: ['delt_iso', 'rear_delt'], t: 'Плечи' },
        { pats: ['delt_iso', 'rear_delt'], t: 'Плечи' },
        { pats: ['traps'], t: 'Трапеции' },
        { pats: ['core'], t: 'Пресс' }
      ] }
    ]
  };

  /* крупные группы для конструктора дней */
  var BUILD_GROUPS = [
    { k: 'legs', t: 'Ноги', g: ['quads', 'ham', 'glutes', 'calves'] },
    { k: 'back', t: 'Спина', g: ['back', 'traps'] },
    { k: 'chest', t: 'Грудь', g: ['chest'] },
    { k: 'shoulders', t: 'Плечи', g: ['shoulders'] },
    { k: 'biceps', t: 'Бицепс', g: ['biceps'] },
    { k: 'triceps', t: 'Трицепс', g: ['triceps'] },
    { k: 'abs', t: 'Пресс', g: ['abs'] }
  ];

  /* порядок паттернов внутри группы: сначала база, потом изоляция */
  var GROUP_PATS = {
    legs: ['squat', 'hinge', 'lunge', 'quad_iso', 'ham_iso', 'glute_iso', 'calves'],
    back: ['vpull', 'hpull', 'hinge', 'lat_iso', 'traps'],
    chest: ['hpush', 'chest_iso'],
    shoulders: ['vpush', 'delt_iso', 'rear_delt'],
    biceps: ['biceps'],
    triceps: ['triceps'],
    abs: ['core']
  };

  /* Правила tvoytrener.com (Тимко Илья): программа собирается по цели,
     частоте и физиологии, а не миксуется из справочника.
     base — крупные многосуставные движения, iso — изоляция.
     caps — верхняя граница подходов в упражнении по сайту. */
  var RULES = {
    schemes: {
      mass: {
        base: { sets: 4, cap: 5, lo: 6, hi: 12 }, iso: { sets: 3, cap: 4, lo: 10, hi: 15 },
        rir: [2, 1], method: 'Раздельный метод'
      },
      strength: {
        base: { sets: 4, cap: 5, lo: 2, hi: 6 }, iso: { sets: 3, cap: 3, lo: 8, hi: 12 },
        rir: [2, 1], method: 'Раздельный метод'
      },
      relief: {
        /* комбинированный метод: много повторов, но отдых 1–1,5 мин —
           иначе 12–15 повт. не восстановить и вес встаёт */
        base: { sets: 3, cap: 4, lo: 12, hi: 15, rest: 90 },
        iso: { sets: 2, cap: 4, lo: 12, hi: 15, rest: 90 },
        rir: [2, 1], method: 'Комбинированный метод'
      },
      maintain: {
        base: { sets: 3, cap: 4, lo: 6, hi: 10 }, iso: { sets: 3, cap: 4, lo: 10, hi: 15 },
        rir: [3, 2], method: 'Раздельный метод'
      },
      cut: {
        /* На сайте «сушка» — это рельеф плюс дефицит калорий и ходьба.
           Силовую часть не облегчаем: 3×12–15, база тяжёлая, отдых как
           в планах на рельеф — 2–2,5 мин на базе и 1,5 мин на изоляции. */
        base: { sets: 3, cap: 4, lo: 12, hi: 15, rest: 150 },
        iso: { sets: 3, cap: 4, lo: 12, hi: 20, rest: 90 },
        rir: [2, 1], method: 'Комбинированный метод + ходьба'
      }
    },

    /* отдых между подходами зависит от числа повторений, а не от того,
       сколько минут нужно набрать в тренировке */
    rest: [
      { hi: 4, sec: 240 },   /* 1–4   → 3–5 мин */
      { hi: 7, sec: 150 },   /* 5–7   → 2–3 мин */
      { hi: 12, sec: 90 },   /* 8–12  → 1–2 мин */
      { hi: 99, sec: 60 }    /* >12   → 1 мин */
    ],

    /* специальные паттерны: повторения и отдых по ним же */
    special: {
      core: { lo: 12, hi: 20 },
      calves: { lo: 10, hi: 15 },
      delts: { lo: 12, hi: 20 },
      bwPush: { lo: 8, hi: 15 }
    },
    cutSpecial: {
      /* те же 12–20 повторов, что сайт даёт на рельефе; отдых не режем —
         иначе вес падает и теряется смысл тяжёлой базы на дефиците */
      core: { sets: 3, lo: 12, hi: 20, rest: 90, rir: 1 },
      calves: { sets: 4, lo: 12, hi: 15, rest: 90, rir: 1 },
      delts: { sets: 3, lo: 15, hi: 20, rest: 90, rir: 1 },
      bwPush: { sets: 3, lo: 12, hi: 15, rest: 120, rir: 1 }
    },

    /* кардио — отдельная часть тренировки на сушке, а не замена отдыха */
    cutCardio: 'После силовой — 10–20 мин ходьбы в темпе 5,5–6 км/ч, пульс 120–140. Жир уходит от дефицита калорий, силовая часть сохраняет мышцы.',

    /* как сочетать группы в дне */
    splitRules: {
      maxGroups: 3,
      forbidden: [['shoulders', 'chest']],
      armsLast: ['biceps', 'triceps'],
      absAnywhere: ['abs'],
      lowBackWithLegs: true
    },

    /* таблицы сплитов сайта: порядок групп = порядок выполнения.
       Используются как эталон при проверке сборки. */
    siteSplits: {
      2: [
        ['Ноги → низ спины → грудь → трицепс', 'Плечи → верх спины → бицепс'],
        ['Ноги → плечи → трицепс → бицепс', 'Низ спины → грудь → верх спины']
      ],
      3: [
        ['Ноги → низ спины → плечи', 'Верх спины → бицепс', 'Грудь → трицепс'],
        ['Ноги → плечи', 'Верх спины → грудь', 'Низ спины → бицепс → трицепс']
      ],
      4: [
        ['Грудь → трицепс', 'Ноги', 'Верх спины → бицепс', 'Низ спины → плечи'],
        ['Ноги → плечи', 'Грудь → трицепс', 'Низ спины', 'Верх спины → бицепс']
      ]
    },

    progression: {
      /* «два шага вперёд — шаг назад»: после двух повышений вес чуть
         снижаем и только потом берём новый максимум */
      bumpsBeforeBackoff: 2,
      /* план пересматриваем примерно через 2 месяца */
      reviewWeeks: 8,
      noviceRir: [2, 4]
    }
  };

  var GOALS = {
    mass: { t: 'Масса', short: 'Масса', d: 'База 3–5×6–12, изоляция 3–4×10–15. Раздельный метод.' },
    strength: { t: 'Сила', short: 'Сила', d: 'База 4–5×2–6 с длинным отдыхом, изоляция 3×8–12.' },
    relief: { t: 'Рельеф', short: 'Рельеф', d: 'Комбинированный метод, 2–4×12–15, короткий отдых.' },
    maintain: { t: 'Форма', short: 'Форма', d: '3–4 подхода и заметный запас повторов. Поддержание тонуса.' },
    cut: { t: 'Сушка', short: 'Сушка', d: 'Как рельеф: 3×12–15, полный отдых, тяжёлая база. Жир — дефицит и ходьба.' }
  };

  /* Видимая версия в шапке. Каждая правка поднимает её на 0.01:
     v.1 → v.1.01 → … → v.1.10 → v.2 → v.2.01 и так далее. */
  var VERSION = 'v.1.03';

  function nextVersion(v) {
    var m = /^v\.(\d+)(?:\.(\d+))?$/.exec(v || '');
    if (!m) return VERSION;
    var major = parseInt(m[1], 10), patch = parseInt(m[2] || '0', 10);
    if (patch >= 10) return 'v.' + (major + 1);
    return 'v.' + major + '.' + ('0' + (patch + 1)).slice(-2);
  }

  var STEP = { barbell: 2.5, smith: 2.5, dumbbell: 2, machine: 5, cable: 2.5, kettlebell: 4, bodyweight: 0, bands: 0 };

  var DEFAULT_W = {
    barbell: 40, smith: 40, dumbbell: 12, machine: 30,
    cable: 20, kettlebell: 16, bodyweight: 0, bands: 0
  };

  return {
    EQUIP: EQUIP, GROUP: GROUP, GORDER: GORDER, FILTERS: FILTERS,
    EXERCISES: EXERCISES, BY_ID: BY_ID, ALIAS: ALIAS, DAY_TEMPLATES: DAY_TEMPLATES,
    SPLITS: SPLITS,
    BUILD_GROUPS: BUILD_GROUPS, GROUP_PATS: GROUP_PATS,
    VERSION: VERSION, nextVersion: nextVersion,
    GOALS: GOALS, RULES: RULES, STEP: STEP, DEFAULT_W: DEFAULT_W
  };
})();
