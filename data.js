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
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['chest_iso'], t: 'Грудь' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['core'], t: 'Пресс' }
      ] }
    ],
    3: [
      { key: 'A', name: 'Грудь и спина', scope: ['chest', 'back', 'abs'], cap: 3, maxEx: 8, slots: BACK_CHEST },
      { key: 'B', name: 'Ноги и плечи', scope: ['quads', 'ham', 'glutes', 'shoulders', 'calves', 'abs'], cap: 3, maxEx: 8, slots: LEGS_2 },
      { key: 'C', name: 'Бицепс и трицепс', scope: ['biceps', 'triceps', 'back', 'abs'], cap: 3, maxEx: 8, slots: ARMS }
    ],
    4: [
      { key: 'A', name: 'Ноги и икры', scope: ['quads', 'ham', 'glutes', 'calves', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['squat', 'lunge'], t: 'Приседание' },
        { pats: ['squat', 'lunge'], t: 'Приседание / выпад' },
        { pats: ['quad_iso'], t: 'Квадрицепс' },
        { pats: ['hinge'], t: 'Таз / задняя поверхность' },
        { pats: ['ham_iso'], t: 'Бицепс бедра (изоляция)' },
        { pats: ['glute_iso'], t: 'Ягодицы' },
        { pats: ['calves'], t: 'Икры' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'B', name: 'Спина и бицепс', scope: ['back', 'biceps', 'traps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['vpull', 'hpull'], t: 'Тяга' },
        { pats: ['hpull', 'vpull'], t: 'Тяга' },
        { pats: ['lat_iso'], t: 'Широчайшие' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'C', name: 'Грудь и трицепс', scope: ['chest', 'triceps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['hpush'], t: 'Жим' },
        { pats: ['chest_iso'], t: 'Грудь' },
        { pats: ['chest_iso'], t: 'Грудь (2)' },
        { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['triceps'], t: 'Трицепс (2)' },
        { pats: ['triceps'], t: 'Трицепс (3)' },
        { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'D', name: 'Плечи и трапеции', scope: ['shoulders', 'traps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['vpush'], t: 'Жим' },
        { pats: ['vpush'], t: 'Жим' },
        { pats: ['delt_iso'], t: 'Средняя дельта' },
        { pats: ['rear_delt'], t: 'Задняя дельта' },
        { pats: ['traps'], t: 'Трапеции' },
        { pats: ['traps'], t: 'Трапеции (2)' },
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

  /* Центральные параметры адаптивной методики (v.1.04).
     Все пороги прогрессии, стагнации, усталости, разгрузки и блока живут здесь,
     а не размазаны по UI. Движок детерминирован: случайность не используется. */
  var METHOD = {
    version: 1,
    /* Пять кнопок целей: cut — снижение жира с сохранением мышц (силовая как на рельефе). */
    goals: {
      mass:     { label: 'Гипертрофия', rirRange: [1, 3] },
      strength: { label: 'Сила', rirRange: [2, 3] },
      relief:   { label: 'Рельеф', rirRange: [1, 2] },
      cut:      { label: 'Снижение жира с сохранением мышц', rirRange: [1, 2] },
      maintain: { label: 'Общая физическая форма', rirRange: [2, 3] }
    },
    volume: {
      windowsDays: 7,
      /* коэффициенты участия мышц: основная = 1, косвенные 0.25–0.6 (как в плане) */
      patAff: {
        squat: { quads: 1, glutes: 0.4, ham: 0.25 },
        lunge: { quads: 1, glutes: 0.4, ham: 0.25 },
        hpush: { chest: 1, shoulders: 0.25, triceps: 0.5 },
        vpush: { shoulders: 1, triceps: 0.5 },
        hpull: { back: 1, biceps: 0.5 },
        vpull: { back: 1, biceps: 0.5 },
        rear_delt: { shoulders: 1, back: 0.25 },
        lat_iso: { back: 1 },
        core: { abs: 1 }
      },
      hingeGlute: { glutes: 1, ham: 0.4, back: 0.25 },
      hingeHam: { ham: 1, glutes: 0.6, back: 0.4 }
    },
    progression: {
      maxWeightLog: 40,
      bodyweightUsesRepsOnly: true
    },
    analysis: {
      possibleStallSessions: 3,   /* 3 сопоставимых без прогресса — наблюдение, не стагнация */
      minSessionsForStall: 4,     /* вероятный стагн — не раньше 4 сопоставимых сессий */
      declineWindow: 3,
      loadTolerancePct: 3,        /* рабочий вес в пределах 3% — сопоставимая нагрузка */
      e1rmDiv: 30                 /* e1RM = w * (1 + r/30), для своего веса — повторения */
    },
    fatigue: {
      windowSessions: 6,
      hardFeelPoints: 2,          /* одна «тяжёлая» тренировка = 2 балла нагрузки усталости */
      missedSetPoints: 1,         /* невыполненный плановый подход = 1 балл (при ухудшении) */
      repDropPoints: 2,           /* падение повторений на 2+ при сопоставимом весе = 2 балла */
      lowRirPoints: 1,            /* RIR ниже цели = 1 балл */
      recommendScore: 4,          /* с какого счёта рекомендуем разгрузку (не приказываем) */
      postponeDays: 5,            /* «Отложить» — тихо минимум столько дней */
      postponeWorkouts: 2         /* …и минимум столько новых тренировок */
    },
    deload: {
      cutPct: 40,                 /* срез подходов 30–50%, по умолчанию 40% */
      cutPctMin: 30,
      cutPctMax: 50,
      minSets: 1,
      minRir: 3,                  /* в разгрузке уводим RIR подальше от отказа */
      durationDays: 7
    },
    block: {
      minWeeks: 4,                /* стабильный блок 4–6 недель */
      maxWeeks: 6,
      reviewMinWeeks: 4,          /* обзор не раньше 4 недель */
      reviewMinSessions: 8,       /* и только при достаточном числе тренировок в блоке */
      reviewLateWeeks: 6,         /* после 6 недель — предложить разобрать блок, всё ещё мягко */
      reviewLateMinSessions: 4,
      snoozeDays: 7               /* «Оставить как есть» прячет карточку на неделю */
    },
    settings: {
      rirEnabled: true,
      rirMode: 'minimal',         /* 'minimal' — RIR упражнения, 'extended' — RIR каждого подхода */
      feelEnabled: true
    }
  };


  /* RP-ядро (v.1.06): приоритеты RP 70% / Helms 20% / Тимко и legacy 10% — это приоритет
     при конфликте правил, а не доля эффективности. Цифры MV/MEV/MAV/MRV — из гайдов Майка. */
  METHOD.rp = {
    version: 1,
    rulesVersion: 'rp-1.06',
    priorities: { rp: 70, helms: 20, other: 10 },
    repRanges: { bands: [[5, 10], [10, 20], [20, 30]], mainBand: 1, mainShare: 0.5, workWeightPct: [30, 85], workReps: [5, 30] },
    rirWaves: {
      beginner: [4, 3, 3, 2, 2, 2, 3, 3],
      intermediate: [4, 3, 2, 1],
      advanced: [3, 2, 2, 1, 1, 0]
    },
    steps: { barbellKgPerWeek: 2.5, dumbbellEveryWeeks: 2, returnRirWeek1: [4, 5], returnSetsRange: [1, 3] },
    levels: {
      beginner:     { label: 'Новичок',     startFraction: 0.25, rirStart: 4, rirEnd: 2, itemRirFloor: 2, mesoWeeks: [6, 8], sessionMin: 50, sessionMax: 75, setCapScale: 0.8, mrvShare: 0.45, itRirCap: 2 },
      intermediate: { label: 'Средний',     startFraction: 0.4,  rirStart: 3, rirEnd: 1, itemRirFloor: 1, mesoWeeks: [4, 7], sessionMin: 50, sessionMax: 90, setCapScale: 1,   mrvShare: 0.65 },
      advanced:     { label: 'Продвинутый', startFraction: 0.5,  rirStart: 3, rirEnd: 0, itemRirFloor: 0, mesoWeeks: [3, 6], sessionMin: 50, sessionMax: 90, setCapScale: 1.1, mrvShare: 0.75 }
    },
    landmarks: {
      directOnly: true, weightLoPct: 30, weightHiPct: 85, rirLo: 0, rirHi: 4,
      mrvIsTarget: false, autoVolumeGrowth: false, confidenceMinMesocycles: 2,
      selfCheckText: 'Самопроверка MEV (не диагноз): памп, ощущение работы мышцы и лёгкая крепатура суммарно 0–6 баллов: 0–1 — ниже MEV, 2–4 — около MEV, 5–6 — уже выше MEV. Ориентир для наблюдения, а не для авто-добавления подходов.',
      localMrvText: 'Локальный MRV мышцы (протокол проверки порога): если в сопоставимом весе регулярно падают повторы и растёт усталость — сначала снизьте число подходов примерно вдвое (до ½ подходов), затем повторы до ~½, затем вес до ½. Когда острота спадёт — поднимайтесь к середине между стартовым и достигнутым весом при запасе примерно 2 повтора (RIR ≈ 2).',
      systemicMrvText: 'Системный MRV — не одна мышца: одновременно несколько мышц на локальном MRV плюс признаки общего истощения (болезни/частые недомогания, ухудшение сна, снижение аппетита). Разгрузка начинается от сигналов восстановления, а не по календарю.'
    },
    signals: { underSessionsMin: 2, stallSessionsMin: 4, possibleStallSessions: 3, breakDays: 14, maxFactorsPerDecision: 2, mesoRefineMinCycles: 2 },
    adaptation: { underSessionsMin: 2, stallSessionsMin: 4, possibleStallSessions: 3, breakDays: 14, maxFactorsPerDecision: 2, mesoRefineMinCycles: 2 },
    logs: { adaptMax: 300, planHistoryMax: 40, painLogMax: 300, mesocyclesMax: 24, deloadRecheckDays: 7 },
    auto: {
      defaultMode: 'recommend',
      modes: ['recommend', 'auto', 'manual'],
      /* increase_weight / increase_reps разрешены ТОЛЬКО при подтверждённой двойной прогрессии,
         autoSafe=true, хорошем восстановлении и шаге не больше D.STEP; объём авто-не растёт. */
      allowedActions: ['hold_weight', 'increase_weight', 'increase_reps', 'backoff_weight', 'reduce_volume', 'reduce_intensity', 'reduce_load', 'swap_pain_exercise', 'start_deload', 'no_change', 'manual_weight_respect', 'return_from_break', 'equipment_adjust'],
      neverAuto: ['increase_volume', 'add_sets', 'auto_mrv_target', 'replace_anchor_on_stall', 'ignore_pain', 'deload_by_calendar_only', 'overwrite_manual_weight'],
      appliedFlag: 'appliedAutomatically'
    },
    recovery: {
      insufficientScore: 3, insufficientSignals: 2, decliningMinSessions: 4,
      krepaturaRequired: false, singleMetricDecision: false, painSeparate: true,
      states: {
        good:         { code: 'good',         label: 'Переносится хорошо',                        actions: ['Сохранять текущую схему', 'Объём автоматически не повышать', 'Продолжать отслеживать сон, питание и ощущения'] },
        normal:       { code: 'normal',       label: 'Переносится нормально',                      actions: ['Сохранять текущий объём и интенсивность', 'Объём автоматически не повышать', 'Следить за сном и регулярностью'] },
        insufficient: { code: 'insufficient', label: 'Признаки недостаточного восстановления',     actions: ['Вес и объём не повышать', 'Рассмотреть снижение подходов на 20–30% или веса на 5–10%, либо запас +1–2 повтора', 'Проверить сон и питание', 'При серии сигналов — рассмотреть разгрузку (start_deload)'] },
        declining:    { code: 'declining',    label: 'Устойчивое ухудшение результатов',           actions: ['Вес и объём не повышать', 'Рекомендовать разгрузку (start_deload)', 'Не переписывать программу в случайный сплит — разобрать восстановление и факторы'] }
      },
      scenarioLabels: { A: 'Сценарий А', B: 'Сценарий Б', V: 'Сценарий В', G: 'Сценарий Г' }
    },
    recoveryScenarioLabels: { A: 'Сценарий А', B: 'Сценарий Б', V: 'Сценарий В', G: 'Сценарий Г' },
    scenarioLabels: { A: 'Сценарий А', B: 'Сценарий Б', V: 'Сценарий В', G: 'Сценарий Г' },
    troles: {
      compound_base:       { label: 'Базовое многосуставное',                 why: 'Основной драйвер прогрессии силы и мышечного объёма в начале тренировки.', repHint: '5–10 / 10–20', rirHint: '2–3 в начале блока, 1–2 к концу' },
      secondary_compound:  { label: 'Многосуставное в тренажёре',             why: 'Стабильная траектория снижает затраты на стабилизацию — проще дозировать усилие.', repHint: '8–15', rirHint: '1–3' },
      isolation_single:    { label: 'Изоляция односуставная целевая',         why: 'Точечная дозировка целевой мышцы с малым системным утомлением.', repHint: '10–20 / 20–30', rirHint: '1–2 (до 0–1 в последней неделе у средних/продвинутых)' },
      isolation_multi:     { label: 'Изоляция многофункциональной группы',    why: 'Небольшие мышечные группы и зоны дельт/трапеций хорошо отвечают на умеренно-высокие повторы и частоту.', repHint: '10–20 / 15–30', rirHint: '1–2' },
      lengthened_bias:     { label: 'Акцент на растянутой позиции',           why: 'Нагрузка в растянутой позиции — сильный стимул гипертрофии; дозируется аккуратно из-за микроповреждений.', repHint: '8–15', rirHint: '2–3, без частого отказа' },
      shortened_bias:      { label: 'Акцент на сокращённой позиции',          why: 'Пиковое сокращение и хорошая связь с мышцей при мягкой нагрузке на суставы в растянутой точке.', repHint: '12–20', rirHint: '1–2' },
      stability_core:      { label: 'Стабильность и кор',                     why: 'Кор работает на стабилизацию; не ставится перед тяжёлой базой.', repHint: '10–20 или время под нагрузкой', rirHint: '2–3' },
      high_rep_pump:       { label: 'Высокоповторный памп/добор',             why: 'Метаболический стресс и памп без большой суставной и нервной нагрузки.', repHint: '20–30', rirHint: '1–2 (ближе к концу — 0–1 при переносимости)' }
    },
    troleOrder: ['compound_base', 'secondary_compound', 'isolation_single', 'isolation_multi', 'lengthened_bias', 'shortened_bias', 'stability_core', 'high_rep_pump'],
    troleRules: {
      lengthenedIds: ['incline_curl', 'db_fly_incline', 'db_fly'],
      shortenedIds: ['pec_deck', 'conc_curl', 'kickback'],
      multiPats: ['delt_iso', 'rear_delt', 'traps', 'calves', 'quad_iso'],
      multiEqPats: []
    },
    splits5: [
      { key: 'A', name: 'Грудь и трицепс', scope: ['chest', 'triceps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['hpush'], t: 'Жим (база)' }, { pats: ['hpush'], t: 'Жим' },
        { pats: ['hpush', 'chest_iso'], t: 'Грудь' }, { pats: ['chest_iso'], t: 'Грудь (добор)' },
        { pats: ['triceps'], t: 'Трицепс' }, { pats: ['triceps'], t: 'Трицепс' },
        { pats: ['triceps'], t: 'Трицепс (добор)' }, { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'B', name: 'Спина и бицепс', scope: ['back', 'biceps', 'traps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['hpull', 'vpull'], t: 'Тяга (база)' }, { pats: ['hpull', 'vpull'], t: 'Тяга' },
        { pats: ['hpull', 'vpull', 'lat_iso'], t: 'Спина' }, { pats: ['traps'], t: 'Трапеции' },
        { pats: ['biceps'], t: 'Бицепс' }, { pats: ['biceps'], t: 'Бицепс' },
        { pats: ['biceps'], t: 'Бицепс (добор)' }, { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'C', name: 'Ноги и икры', scope: ['quads', 'ham', 'glutes', 'calves', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['squat', 'lunge'], t: 'Приседание / выпад' }, { pats: ['squat', 'lunge'], t: 'Квадрицепс база' },
        { pats: ['hinge', 'ham_iso'], t: 'Бицепс бедра' }, { pats: ['ham_iso'], t: 'Бицепс бедра (изоляция)' },
        { pats: ['glute_iso'], t: 'Ягодицы' }, { pats: ['quad_iso'], t: 'Квадрицепс (изоляция)' },
        { pats: ['calves'], t: 'Икры' }, { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'D', name: 'Плечи и трапеции', scope: ['shoulders', 'traps', 'abs'], cap: 5, maxEx: 8, slots: [
        { pats: ['vpush'], t: 'Жим стоя/сидя (база)' }, { pats: ['vpush'], t: 'Жим на плечи' },
        { pats: ['delt_iso'], t: 'Средняя дельта' }, { pats: ['delt_iso'], t: 'Средняя дельта (2)' },
        { pats: ['rear_delt', 'delt_iso'], t: 'Задняя дельта' }, { pats: ['rear_delt', 'delt_iso'], t: 'Задняя дельта (2)' },
        { pats: ['traps'], t: 'Трапеции' }, { pats: ['core'], t: 'Пресс' }
      ] },
      { key: 'E', name: 'Руки и пресс', scope: ['biceps', 'triceps', 'abs', 'calves'], cap: 3, maxEx: 8, slots: [
        { pats: ['biceps'], t: 'Бицепс' }, { pats: ['biceps'], t: 'Бицепс (2)' }, { pats: ['biceps'], t: 'Бицепс (3)' },
        { pats: ['triceps'], t: 'Трицепс' }, { pats: ['triceps'], t: 'Трицепс (2)' }, { pats: ['triceps'], t: 'Трицепс (3)' },
        { pats: ['calves'], t: 'Икры' }, { pats: ['core'], t: 'Пресс' }
      ] }
    ],
    sources: []
  };

  (function () {
    var RP_ART = 'https://rpstrength.com/blogs/articles/';
    var src = [];
    function add(id, url, author, kind, note) { src.push({ id: id, url: url, author: author, kind: kind, note: note || '' }); }

    var mikeMuscles = [
      ['chest-hypertrophy-training-tips', 'Dr. Mike Israetel and RP Strength'],
      ['back-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['quad-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['glute-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['hamstring-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['side-delt-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['front-delt-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['rear-delt-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['bicep-hypertrophy-training-tips', 'Dr. Mike Israetel and RP Strength'],
      ['triceps-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['calf-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['trap-hypertrophy-training-tips', 'Dr. Mike Israetel'],
      ['ab-hypertrophy-training-tips', 'Dr. Mike Israetel']
    ];
    mikeMuscles.forEach(function (m) {
      add('guide-' + m[0], RP_ART + m[0], m[1], 'mike', 'Гайд по мышце RP Strength (авторство по JSON-LD): MV/MEV/MAV/MRV, частота, повторы, разгрузка.');
    });

    [
      ['training-volume-landmarks-muscle-growth', 'Dr. Mike Israetel'],
      ['progressing-for-hypertrophy', 'Dr. Mike Israetel'],
      ['complete-hypertrophy-training-guide', 'Dr. Mike Israetel'],
      ['in-defense-of-set-increases-within-the-hypertrophy-mesocycle', 'Dr. Mike Israetel'],
      ['gym-return-guide', 'Dr. Mike Israetel']
    ].forEach(function (m) {
      add(m[0], RP_ART + m[0], m[1], 'mike', 'Статья/гайд Dr. Mike Israetel (JSON-LD author).');
    });
    add('dr-mike-israetel-compilation', RP_ART + 'dr-mike-israetel-compilation', 'посты Майка в компиляции Nick Shaw', 'mike', 'Компиляция постов Майка Исраэтела; сборник оформлен Nick Shaw.');

    add('book-spht', '', 'Israetel M., et al.', 'book', 'Книга Scientific Principles of Hypertrophy Training (Israetel et al.): 6 принципов тренировки. Номера страниц и дословные цитаты не выдумываются.');

    add('video-beginners-intermediates-advanced',
      'https://rpstrength.com/blogs/videos/how-beginners-intermediates-advanced-lifters-should-train-differently',
      'гайд RP Strength', 'rp_guide',
      'Материал от 16.04.2026: видимого byline в тексте нет (в JSON-LD указан Hotan Mazrouee, canonical с «-and-»). YouTube-видео канала @RenaissancePeriodization напрямую не транскрибировались.');
    add('yt-rp-channel', 'https://www.youtube.com/@RenaissancePeriodization', 'RP Strength (YouTube)', 'rp_guide', 'Официальный канал RP Strength; отдельные видео напрямую не транскрибировались.');

    add('rp-example-beginner-home', RP_ART + 'beginner-at-home-training-program', 'Dr. Mel Davis, PhD [@regressive_underload on Instagram]', 'rp_example', 'пример программы RP, не предписание новичку');
    add('rp-example-thor', 'https://rpstrength.com/blogs/video-guides/transform-your-body-like-thor-full-scientific-workout-plan', 'Hotan Mazrouee', 'rp_example', 'пример программы RP, не предписание новичку');
    add('rp-example-split', 'https://rpstrength.com/blogs/video-guides/how-to-build-a-training-split-that-actually-works', 'Hotan Mazrouee', 'rp_example', 'пример программы RP, не предписание новичку');

    add('hc-exercise-swap', 'https://help.rpstrength.com/hc/en-us/articles/44224213235479', 'RP Strength Help Center', 'rp_guide', '4 критерия замены упражнения и боль как безусловный повод для замены.');
    add('hc-back-session-mav', 'https://help.rpstrength.com/hc/en-us/articles/32433434201879', 'RP Strength Help Center', 'rp_guide', 'Сессионный MAV спины 4–12 и недельный MRV спины в зависимости от частоты (~20 при 2, ~25 при 3, ~30 при 4, до ~35 при 5–6 днях).');

    add('autoregulation-101', RP_ART + 'autoregulation-101', 'Trevor Fullbright', 'rp_other', 'Не Майк: автор по JSON-LD Trevor Fullbright.');
    add('return-to-gym-guide', RP_ART + 'return-to-gym-guide', 'Trevor Fullbright', 'rp_other', 'Не Майк: Trevor Fullbright. Не путать с gym-return-guide Майка.');
    add('your-training-split-doesn-t-matter', RP_ART + 'your-training-split-doesn-t-matter', 'Trevor Fullbright', 'rp_other', 'Не Майк: Trevor Fullbright.');
    add('20-min-workout', 'https://rpstrength.com/blogs/video-guides/time-efficient-workouts-science-backed-20-minute-plan', 'Hotan Mazrouee', 'rp_other', 'Не Майк: Hotan Mazrouee (канонический URL video-guides).');
    add('how-hard-are-you-really-training', RP_ART + 'how-hard-are-you-really-training', 'Nick Harden', 'rp_other', 'Не Майк: Nick Harden.');
    add('many-days-train-per-week', RP_ART + 'many-days-train-per-week', 'Tiago Vasconcelos', 'rp_other', 'Не Майк: Tiago Vasconcelos (в JSON-LD «Tiago Vasconcelos, RP Research Editor»).');
    add('when-should-you-switch-exercises', RP_ART + 'when-should-you-switch-exercises', 'Trevor Fullbright', 'rp_other', 'Не Майк: автор по JSON-LD Trevor Fullbright.');
    add('training-fat-loss-vs-muscle-gain', RP_ART + 'training-fat-loss-vs-muscle-gain', 'Trevor Fullbright', 'rp_other', 'Не Майк: автор по JSON-LD Trevor Fullbright.');
    add('intensity-techniques-for-maximum-mass', RP_ART + 'intensity-techniques-for-maximum-mass', 'Trevor Fullbright', 'rp_other', 'Не Майк: автор по JSON-LD Trevor Fullbright.');

    add('helms-2020-autoreg', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7706636/', 'Helms ER et al.', 'helms', 'Helms ER et al. (2020), DOI 10.2478/hukin-2020-0011: авторегуляция RPE/RIR. Конверсия RPE↔RIR (10−RPE) расширяет шкалу Zourdos (6–10) до 0–10 — инженерное допущение.');
    add('book-helms-pyramid', '', 'Helms E., Morgan A., Greystar C.', 'book', 'Книга The Muscle and Strength Pyramid: Training (Helms et al.). Сайт muscleandstrengthpyramids.com вернул 403 при проверке — как прочитанный веб-источник не цитируется; 3dmusclejourney.com также дал 403 и не цитируется как прочитанный.');

    var timkoPaths = [
      '/metodiki_obhcie/sostavit_programmy_trenirovok.php',
      '/metodiki_obhcie/trenirovki_massa.php',
      '/metodiki_obhcie/poriadok_upragnenii.php',
      '/metodiki_obhcie/kolichestvo_upragneniy.php',
      '/metodiki_obhcie/otdih_megdy_podhodami.php',
      '/fiziologua/kolichestvo_trenerovok.php',
      '/fiziologua/kak_chasto_trenirovatsia.php',
      '/fiziologua/izmenenie_vesa_snariadov.php',
      '/fiziologua/trenirovochniy_plan.php',
      '/metodiki_obhcie/meniat_programmu_trenirovok.php',
      '/metodiki_obhcie/periodizacia.php',
      '/metodiki_obhcie/razdelnii_metod.php',
      '/metodiki_obhcie/kak_podobrat_ves.php'
    ];
    timkoPaths.forEach(function (p, i) {
      add('timko-' + (i + 1), 'https://tvoytrener.com' + p, 'Тимко / tvoytrener.com', 'timko', 'Методика Ильи Тимко (legacy-слой 10%): частота >=1, сплиты 2/3/4 дня, порядок упражнений. При конфликте уступает RP.');
    });
    METHOD.rp.sources = src;
  })();

  /* Таблицы объёма RP по мышцам (из гайдов Майка; '+' в верхней границе отражён в note). */
  (function () {
    var RP_ART = 'https://rpstrength.com/blogs/articles/';
    function sessMav(mav, freq) {
      return [Math.max(2, Math.round(mav[0] / freq[0] * 2)), Math.max(4, Math.round(mav[1] / freq[0] * 1.5))];
    }
    function plusNote(hi) { return 'верхняя граница в источнике указана как ' + hi + '+'; }
    function mk(label, sourceGroup, slug, mv, mev, mav, mrv, mavP, mrvP, freq, extraNote, customSessionMav, plusHi, noPlus) {
      var sm = customSessionMav || sessMav(mav, freq);
      var notes = [];
      if (plusHi) notes.push(plusNote(plusHi)); else if (!noPlus) notes.push(plusNote(mrv[1]));
      if (customSessionMav) notes.push('сессионный MAV ' + sm[0] + '–' + sm[1] + ' — из Help Center RP');
      else notes.push('sessionMav ' + sm[0] + '–' + sm[1] + ' — инженерная оценка по недельному MAV и частоте');
      if (extraNote) notes.push(extraNote);
      return {
        label: label, sourceGroup: sourceGroup,
        mv: mv, mev: mev, mav: mav, mrv: mrv, mavP: mavP, mrvP: mrvP,
        sessionMav: sm, freq: freq,
        url: RP_ART + slug,
        note: notes.join('. ') + '.'
      };
    }
    METHOD.rp.muscles = {
      chest: mk('Грудь', 'chest', 'chest-hypertrophy-training-tips', [2, 4], [4, 6], [6, 16], [16, 24], [16, 24], [24, 32], [2, 4], 'Старт новичка ближе к MV/MEV; подходы жима частично грузят трицепс и переднюю дельту косвенно.', null, 32),
      back: mk('Спина', 'back', 'back-hypertrophy-training-tips', [2, 6], [6, 8], [8, 20], [20, 26], [20, 26], [26, 34], [2, 4], 'MRV по частоте (Help Center RP): ~20 при 2 тренировках/нед, ~25 при 3, ~30 при 4 и до ~35 при 5–6 днях. Подтягивания/тяги косвенно грузят бицепс.', [4, 12], 34),
      quads: mk('Квадрицепс', 'quads', 'quad-hypertrophy-training-tips', [2, 4], [4, 6], [6, 14], [14, 18], [10, 18], [18, 24], [2, 5], 'Приседания и выпады нагружают также ягодицы.', null, 24),
      glutes: mk('Ягодицы', 'glutes', 'glute-hypertrophy-training-tips', [2, 6], [6, 8], [8, 24], [24, 30], [24, 30], [30, 40], [2, 5], 'Ягодичные получают косвенную нагрузку в приседаниях, выпадах и тягах.', null, 40),
      ham: mk('Бицепс бедра', 'hamstrings', 'hamstring-hypertrophy-training-tips', [0, 2], [2, 4], [2, 8], [8, 14], [8, 14], [14, 20], [2, 3], 'В источнике верхний предел MRV указан как 20 без «+». Сгибания и наклоны учитываются как прямая работа на ham.', null, 0, true),
      shoulders: mk('Плечи (средняя дельта)', 'side delts', 'side-delt-hypertrophy-training-tips', [2, 6], [6, 8], [8, 24], [24, 30], [24, 30], [30, 40], [3, 6], 'Гайд side delts описывает преимущественно среднюю дельту: передняя дельта уже получает много работы в жимах (её MV/MEV близки к 0–2), задняя дельта — в тягах. Учитывать раздельно.', null, 40),
      biceps: mk('Бицепс', 'biceps', 'bicep-hypertrophy-training-tips', [6, 8], [8, 10], [14, 20], [20, 26], [20, 26], [26, 35], [3, 6], 'Бицепс дополнительно работает в тягах. В источнике верхняя граница 35 без «+».', null, 0, true),
      triceps: mk('Трицепс', 'triceps', 'triceps-hypertrophy-training-tips', [0, 4], [4, 6], [6, 16], [16, 20], [16, 20], [20, 26], [2, 4], 'Трицепс получает значительную косвенную нагрузку в жимах лёжа, под углом и стоя — прямые подходы не должны механически дублировать весь объём жимов.', null, 26),
      calves: mk('Икры', 'calves', 'calf-hypertrophy-training-tips', [2, 4], [4, 6], [6, 16], [16, 24], [16, 24], [24, 32], [3, 6], 'Высокая частота и полная амплитуда с паузой в растянутой точке.', null, 32),
      traps: mk('Трапеции', 'traps', 'trap-hypertrophy-training-tips', [0, 4], [0, 4], [4, 12], [12, 20], [16, 24], [24, 32], [2, 4], 'Трапеции получают косвенную нагрузку в тягах и шрагах; прямые подходы не обязаны быть большими.', null, 32),
      abs: mk('Пресс', 'abs', 'ab-hypertrophy-training-tips', [0, 4], [0, 4], [4, 12], [12, 20], [16, 24], [24, 32], [3, 6], 'Прямая работа на пресс дозируется отдельно от косвенной стабилизации в базе.', null, 32)
    };
    METHOD.rp.muscles.shoulders.deltDetail = {
      front: {
        mv: [0, 2], mev: [0, 2], mav: [4, 8], mrv: [8, 12], mavP: [12, 16], mrvP: [16, 20], freq: [2, 3],
        url: RP_ART + 'front-delt-hypertrophy-training-tips',
        note: 'Передняя дельта получает много косвенной работы в жимах: прямые подходы часто не нужны или минимальны. ' + plusNote(20) + '.'
      },
      rear: {
        mv: [0, 4], mev: [0, 4], mav: [4, 12], mrv: [12, 20], mavP: [24, 30], mrvP: [30, 40], freq: [3, 6],
        url: RP_ART + 'rear-delt-hypertrophy-training-tips',
        note: 'Задняя дельта работает в тягах к лицу/груди и разведениях; частота 3–6. ' + plusNote(40) + '.'
      }
    };
  })();

  /* Видимая версия в шапке. Каждая правка поднимает её на 0.01:
     v.1 → v.1.01 → … → v.1.10 → v.2 → v.2.01 и так далее. */
  var VERSION = 'v.1.16';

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
    GOALS: GOALS, RULES: RULES, METHOD: METHOD, STEP: STEP, DEFAULT_W: DEFAULT_W
  };
})();
