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
    ['bench_incline', 'Жим в тренажёре на наклонной', 'chest', 'hpush', 'machine', 1],
    ['db_bench', 'Жим гантелей лёжа', 'chest', 'hpush', 'dumbbell', 1],
    ['db_incline', 'Жим гантелей на наклонной', 'chest', 'hpush', 'dumbbell', 1],
    ['machine_press', 'Жим в тренажёре', 'chest', 'hpush', 'machine', 1],
    ['pushup', 'Отжимания от пола', 'chest', 'hpush', 'bodyweight', 1],
    ['dip_chest', 'Отжимания на брусьях', 'chest', 'hpush', 'bodyweight', 2],
    ['db_fly', 'Разведение гантелей лёжа', 'chest', 'chest_iso', 'dumbbell', 1],
    ['db_fly_incline', 'Разведение гантелей на наклонной', 'chest', 'chest_iso', 'dumbbell', 1],
    ['cable_fly', 'Сведение в кроссовере', 'chest', 'chest_iso', 'cable', 1],
    ['pec_deck', 'Бабочка', 'chest', 'chest_iso', 'machine', 1],
    ['bench_decline', 'Жим штанги на наклонной вниз', 'chest', 'hpush', 'barbell', 2],
    ['deadlift', 'Становая тяга', 'back', 'hinge', 'barbell', 2],
    ['rdl', 'Румынская тяга', 'back', 'hinge', 'barbell', 1],
    ['bb_row', 'Тяга штанги в наклоне', 'back', 'hpull', 'barbell', 2],
    ['db_row', 'Тяга гантели в наклоне', 'back', 'hpull', 'dumbbell', 1],
    ['pulldown', 'Тяга верхнего блока', 'back', 'vpull', 'cable', 1],
    ['pullup', 'Подтягивания', 'back', 'vpull', 'bodyweight', 2],
    ['gravitron', 'Подтягивания в гравитроне', 'back', 'vpull', 'machine', 1],
    ['seated_row', 'Тяга горизонтального блока', 'back', 'hpull', 'cable', 1],
    ['tbar_row', 'Тяга Т-грифа', 'back', 'hpull', 'barbell', 2],
    ['bb_row_rev', 'Тяга штанги обратным хватом', 'back', 'hpull', 'barbell', 2],
    ['db_row_sup', 'Тяга гантелей лёжа на наклонной', 'back', 'hpull', 'dumbbell', 1],
    ['pullup_rev', 'Подтягивания обратным хватом', 'back', 'vpull', 'bodyweight', 2],
    ['shrug_bb', 'Шраги со штангой', 'traps', 'traps', 'barbell', 1],
    ['shrug_db', 'Шраги с гантелями', 'traps', 'traps', 'dumbbell', 1],
    ['shrug_machine', 'Шраги в тренажёре', 'traps', 'traps', 'machine', 1],
    ['hyperext', 'Гиперэкстензия', 'back', 'hinge', 'bodyweight', 1],
    ['pullover', 'Пуловер на блоке', 'back', 'lat_iso', 'cable', 1],
    ['pullover_db', 'Пуловер с гантелью', 'back', 'lat_iso', 'dumbbell', 1],
    ['ohp', 'Жим штанги стоя', 'shoulders', 'vpush', 'barbell', 2],
    ['db_ohp', 'Жим гантелей сидя', 'shoulders', 'vpush', 'dumbbell', 1],
    ['machine_ohp', 'Жим в тренажёре на плечи', 'shoulders', 'vpush', 'machine', 1],
    ['lat_raise', 'Махи гантелями в стороны', 'shoulders', 'delt_iso', 'dumbbell', 1],
    ['cable_lat', 'Махи в кроссовере', 'shoulders', 'delt_iso', 'cable', 1],
    ['rear_fly', 'Разведения в наклоне', 'shoulders', 'rear_delt', 'dumbbell', 1],
    ['reverse_pec', 'Обратная бабочка', 'shoulders', 'rear_delt', 'machine', 1],
    ['rear_cable', 'Разведения на заднюю дельту в кроссовере', 'shoulders', 'rear_delt', 'cable', 1],
    ['face_pull', 'Тяга к лицу', 'shoulders', 'rear_delt', 'cable', 1],
    ['arnold', 'Жим Арнольда', 'shoulders', 'vpush', 'dumbbell', 2],
    ['front_raise', 'Подъём гантелей перед собой', 'shoulders', 'delt_iso', 'dumbbell', 1],
    ['bb_curl', 'Подъём штанги на бицепс', 'biceps', 'biceps', 'barbell', 1],
    ['db_curl', 'Подъём гантелей на бицепс', 'biceps', 'biceps', 'dumbbell', 1],
    ['hammer', 'Молотки', 'biceps', 'biceps', 'dumbbell', 1],
    ['scott', 'Подъём на скамье Скотта', 'biceps', 'biceps', 'machine', 2],
    ['cable_curl', 'Сгибания в кроссовере', 'biceps', 'biceps', 'cable', 1],
    ['bb_curl_rev', 'Подъём штанги обратным хватом', 'biceps', 'biceps', 'barbell', 2],
    ['incline_curl', 'Сгибания на наклонной скамье', 'biceps', 'biceps', 'dumbbell', 1],
    ['conc_curl', 'Концентрированные сгибания', 'biceps', 'biceps', 'dumbbell', 1],
    ['cg_bench', 'Жим узким хватом', 'triceps', 'triceps', 'barbell', 2],
    ['french', 'Французский жим', 'triceps', 'triceps', 'barbell', 2],
    ['pushdown', 'Разгибания на блоке', 'triceps', 'triceps', 'cable', 1],
    ['oh_ext', 'Разгибания гантели из-за головы', 'triceps', 'triceps', 'dumbbell', 1],
    ['dip_tri', 'Отжимания на брусьях (трицепс)', 'triceps', 'triceps', 'bodyweight', 2],
    ['diamond_pushup', 'Бриллиантовые отжимания', 'triceps', 'triceps', 'bodyweight', 1],
    ['rope_pushdown', 'Разгибания на блоке верёвкой', 'triceps', 'triceps', 'cable', 1],
    ['kickback', 'Разгибания гантели в наклоне', 'triceps', 'triceps', 'dumbbell', 1],
    ['squat', 'Приседания со штангой', 'quads', 'squat', 'barbell', 1],
    ['smith_squat', 'Приседания в Смите', 'quads', 'squat', 'smith', 1],
    ['goblet', 'Гоблет-приседания', 'quads', 'squat', 'dumbbell', 1],
    ['leg_press', 'Жим ногами', 'quads', 'squat', 'machine', 1],
    ['leg_ext', 'Разгибания ног', 'quads', 'quad_iso', 'machine', 1],
    ['lunge', 'Выпады с гантелями', 'quads', 'lunge', 'dumbbell', 1],
    ['bulgarian', 'Болгарские выпады', 'quads', 'lunge', 'dumbbell', 2],
    ['step_up', 'Зашагивания на платформу', 'quads', 'lunge', 'dumbbell', 2],
    ['front_squat', 'Фронтальные приседания', 'quads', 'squat', 'barbell', 3],
    ['hack_squat', 'Гакк-приседания', 'quads', 'squat', 'machine', 1],
    ['rev_lunge', 'Обратные выпады', 'quads', 'lunge', 'dumbbell', 1],
    ['bb_lunge', 'Выпады со штангой', 'quads', 'lunge', 'barbell', 2],
    ['db_rdl', 'Румынская тяга с гантелями', 'ham', 'hinge', 'dumbbell', 1],
    ['leg_curl', 'Сгибания ног лёжа', 'ham', 'ham_iso', 'machine', 1],
    ['leg_curl_sit', 'Сгибания ног сидя', 'ham', 'ham_iso', 'machine', 1],
    ['goodmorning', 'Наклоны со штангой', 'ham', 'hinge', 'barbell', 2],
    ['hip_bridge', 'Ягодичный мост со штангой', 'glutes', 'hinge', 'barbell', 1],
    ['hip_thrust', 'Хип-траст', 'glutes', 'hinge', 'barbell', 1],
    ['hip_thrust_m', 'Хип-траст в тренажёре', 'glutes', 'hinge', 'machine', 1],
    ['sumo_dl', 'Становая тяга сумо', 'glutes', 'hinge', 'barbell', 2],
    ['cable_kick', 'Отведение ноги в кроссовере', 'glutes', 'glute_iso', 'cable', 1],
    ['hip_abduct', 'Разведение ног в тренажёре', 'glutes', 'glute_iso', 'machine', 1],
    ['calf_stand', 'Подъём на носки стоя', 'calves', 'calves', 'machine', 1],
    ['calf_sit', 'Подъём на носки сидя', 'calves', 'calves', 'machine', 1],
    ['calf_press', 'Подъём на носки в жиме ногами', 'calves', 'calves', 'machine', 1],
    ['calf_bb', 'Подъём на носки со штангой', 'calves', 'calves', 'barbell', 2],
    ['crunch_cable', 'Скручивания на блоке', 'abs', 'core', 'cable', 1],
    ['leg_raise', 'Подъём ног в висе', 'abs', 'core', 'bodyweight', 2],
    ['plank', 'Планка', 'abs', 'core', 'bodyweight', 1],
    ['ab_wheel', 'Ролик для пресса', 'abs', 'core', 'bodyweight', 2],
    ['bicycle', 'Велосипед', 'abs', 'core', 'bodyweight', 1],
    ['crunch', 'Скручивания', 'abs', 'core', 'bodyweight', 1],
    ['knee_raise', 'Подъём коленей в висе', 'abs', 'core', 'bodyweight', 1],
    ['side_plank', 'Боковая планка', 'abs', 'core', 'bodyweight', 1],
    ['russian_twist', 'Русский твист', 'abs', 'core', 'bodyweight', 1],
    ['kb_swing', 'Кетлбелл-свинг', 'ham', 'hinge', 'kettlebell', 2],
    ['farmer', 'Фермерская прогулка', 'back', 'core', 'dumbbell', 1],
    ['sl_rdl', 'Становая на одной ноге', 'ham', 'hinge', 'dumbbell', 3],
    ['sl_bridge', 'Ягодичный мостик на одной ноге', 'glutes', 'hinge', 'bodyweight', 1],
    ['band_row', 'Тяга резинки', 'back', 'hpull', 'bands', 1],
    ['band_press', 'Жим резинки стоя', 'shoulders', 'vpush', 'bands', 1],
    ['band_curl', 'Сгибания с резинкой', 'biceps', 'biceps', 'bands', 1],
    ['band_pull_apart', 'Разведения резинки', 'shoulders', 'rear_delt', 'bands', 1],
    ['band_squat', 'Приседания с резинкой', 'quads', 'squat', 'bands', 1],
    ['gakk', 'Наклоны в ГАКК тренажёре', 'back', 'lat_iso', 'machine', 2],
    ['gakk_squat', 'Приседания в ГАКК-тренажёре', 'quads', 'squat', 'machine', 1],
    ['reverse_hyperext', 'Обратная гиперэкстензия', 'glutes', 'hinge', 'bodyweight', 1],
    ['pullup_wide', 'Подтягивания широким хватом', 'back', 'vpull', 'bodyweight', 1],
    ['pullup_behind', 'Подтягивания за голову', 'back', 'vpull', 'bodyweight', 2],
    ['upright_row', 'Протяжка со штангой', 'shoulders', 'vpush', 'barbell', 2],
    ['oh_press_behind', 'Жим штанги из-за головы', 'shoulders', 'vpush', 'barbell', 2],
    ['french_db', 'Французский жим гантелями лёжа', 'triceps', 'triceps', 'dumbbell', 1],
    ['crunch_incline', 'Скручивания на наклонной лавке', 'abs', 'core', 'bodyweight', 1],
    ['crunch_machine', 'Скручивания на тренажёре', 'abs', 'core', 'machine', 1],
    ['leg_raise_bench', 'Подъём ног на наклонной скамье', 'abs', 'core', 'bodyweight', 1],
    ['reverse_crunch', 'Скручивания с поднятыми ногами', 'abs', 'core', 'bodyweight', 1],
    ['tt_biceps_molotok', 'Сгибание рук с гантелями "молот"', 'biceps', 'biceps', 'dumbbell', 2],
    ['tt_biceps_skotta', 'Сгибание рук на скамье скотта', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_biceps_v_trenagere', 'Сгибание рук в тренажёре', 'biceps', 'biceps', 'machine', 2],
    ['tt_bizeps_ez', 'Сгибание рук с EZ грифом', 'biceps', 'biceps', 'barbell', 2],
    ['tt_bizeps_sidia', 'Сгибание рук с гантелями сидя под углом', 'biceps', 'biceps', 'dumbbell', 2],
    ['tt_bizeps_sidia_poperemenno', 'Сгибания рук с гантелями сидя / стоя', 'biceps', 'biceps', 'dumbbell', 2],
    ['tt_bizeps_v_krossovere', 'Сгибание рук с верх. блока в кроссовере', 'biceps', 'biceps', 'cable', 2],
    ['tt_bizeps_v_krossovere2', 'Сгибание рук с нижнего блока', 'biceps', 'biceps', 'cable', 2],
    ['tt_bizeps_za_golovy', 'Сгибание рук с верхнего блока за голову', 'biceps', 'biceps', 'cable', 2],
    ['tt_bokovie_nakloni', 'Боковые наклоны через «козла»', 'abs', 'core', 'bodyweight', 2],
    ['tt_bokovie_skruchivania', 'Скручивания лёжа на боку', 'abs', 'core', 'bodyweight', 2],
    ['tt_bolgarski_prised', 'Болгарские приседания', 'quads', 'squat', 'bodyweight', 2],
    ['tt_bolgarski_rezina', 'Болгарские приседания с резиной', 'quads', 'squat', 'bands', 2],
    ['tt_brusia_vniz_golovoi', 'Отжимания от брусьев вниз головой', 'shoulders', 'vpush', 'bodyweight', 2],
    ['tt_cgibanie_zapiastii', 'Сгибание запястий сидя со штангой', 'biceps', 'biceps', 'barbell', 2],
    ['tt_cherez_koleno', 'Сгибание руки сидя через колено', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_francyzckii_jim_leja', 'Французский жим со штангой лёжа', 'triceps', 'triceps', 'barbell', 2],
    ['tt_francyzckii_jim_leja2', 'Французский жим с гантелями лёжа', 'triceps', 'triceps', 'dumbbell', 2],
    ['tt_francyzckii_jim_stoia', 'Французский жим с гантелью 1-й рукой', 'triceps', 'triceps', 'dumbbell', 2],
    ['tt_francyzckii_jim_stoia2', 'Французский жим с гантелей стоя и сидя', 'triceps', 'triceps', 'dumbbell', 2],
    ['tt_francyzckii_jim_stoia3', 'Французский жим со штангой сидя или стоя', 'triceps', 'triceps', 'barbell', 2],
    ['tt_giliotina', 'Упражнение «Гильотина»', 'chest', 'chest_iso', 'bodyweight', 2],
    ['tt_gim_shtangi_iz_za_golovi', 'Жим штанги из-за головы стоя или сидя', 'shoulders', 'vpush', 'barbell', 2],
    ['tt_gim_shtangi_s_grydi', 'Жим штанги с груди стоя или сидя', 'shoulders', 'vpush', 'barbell', 2],
    ['tt_giperekstenzia', 'Гиперэкстензия (наклоны через козла)', 'back', 'hinge', 'bodyweight', 2],
    ['tt_giperekstenzia_obratnaia', 'Обратная гиперэкстензия', 'back', 'hinge', 'bodyweight', 2],
    ['tt_giperekstenzia_obratnaia2', 'Обратная гиперэкстензия без тренажёра', 'back', 'hinge', 'bodyweight', 2],
    ['tt_giperekstenzia_trenajer', 'Разгибание спины в тренажёре', 'back', 'hpull', 'machine', 2],
    ['tt_golen', 'Подъём на носки стоя', 'calves', 'calves', 'bodyweight', 2],
    ['tt_golen_sidia', 'Подъём на носки сидя со штангой', 'calves', 'calves', 'barbell', 2],
    ['tt_golen_v_trenajere', 'Подъём на носки в тренажёре стоя', 'calves', 'calves', 'machine', 2],
    ['tt_golen_v_trenajere2', 'Подъём на носки стоя в наклоне (ослик)', 'calves', 'calves', 'bodyweight', 2],
    ['tt_golen_v_trenajere3', 'Подъём на носки в тренажёре сидя', 'calves', 'calves', 'machine', 2],
    ['tt_jim_arnolda', 'Жим Арнольда: техника выполнения и видео', 'shoulders', 'vpush', 'bodyweight', 2],
    ['tt_jim_gantelei_lega', 'Жим гантелей горизонтально', 'chest', 'hpush', 'dumbbell', 2],
    ['tt_jim_gantelei_sidia', 'Жим гантелей сидя / стоя', 'shoulders', 'vpush', 'dumbbell', 2],
    ['tt_jim_gantelei_vverh', 'Жим гантелей лёжа под углом вверх', 'chest', 'hpush', 'dumbbell', 2],
    ['tt_jim_leja', 'Жим штанги лёжа классический', 'chest', 'hpush', 'barbell', 2],
    ['tt_jim_leja_pod_yglom', 'Жим штанги лёжа под углом вверх', 'chest', 'hpush', 'barbell', 2],
    ['tt_jim_leja_uzkim_hvatom', 'Жим штанги лёжа узким хватом', 'chest', 'hpush', 'barbell', 2],
    ['tt_jim_leja_vniz_golovoi', 'Жим штанги головой вниз', 'chest', 'hpush', 'barbell', 2],
    ['tt_jim_leja_vniz_golovoi2', 'Жим гантелей лёжа под углом вниз', 'chest', 'hpush', 'dumbbell', 2],
    ['tt_jim_nogami', 'Жим ногами в тренажёре под углом', 'quads', 'quad_iso', 'machine', 2],
    ['tt_jim_tricepc', 'Жим в тренажёре на трицепс', 'triceps', 'triceps', 'machine', 2],
    ['tt_jim_v_trenajere', 'Жим в грудном тренажёре сидя', 'chest', 'hpush', 'machine', 2],
    ['tt_jim_vverh', 'Жим сидя вверх в тренажёре', 'shoulders', 'vpush', 'machine', 2],
    ['tt_mahi_krossover', 'Махи руками в стороны в кроссовере', 'shoulders', 'delt_iso', 'cable', 2],
    ['tt_mahi_leja', 'Махи гантели в сторону лёжа', 'shoulders', 'delt_iso', 'dumbbell', 2],
    ['tt_mahi_leja2', 'Махи гантелями в стороны лёжа', 'shoulders', 'rear_delt', 'dumbbell', 2],
    ['tt_mahi_nazad', 'Махи руками назад в кроссовере', 'shoulders', 'rear_delt', 'cable', 2],
    ['tt_mahi_shtangoi', 'Махи штангой перед собой', 'shoulders', 'delt_iso', 'barbell', 2],
    ['tt_mahi_v_krossovere', 'Махи рукой в сторону с нижнего блока', 'shoulders', 'delt_iso', 'cable', 2],
    ['tt_mahi_v_krossovere2', 'Махи руками назад с нижнего блока в наклоне', 'shoulders', 'rear_delt', 'cable', 2],
    ['tt_mahi_v_naklone', 'Махи гантелями в стороны в наклоне', 'shoulders', 'rear_delt', 'dumbbell', 2],
    ['tt_mahi_v_storoni', 'Махи гантелями в стороны', 'shoulders', 'delt_iso', 'dumbbell', 2],
    ['tt_mahi_v_storoni_trenager', 'Махи руками в стороны в тренажёре', 'shoulders', 'delt_iso', 'machine', 2],
    ['tt_mahi_vpered', 'Махи гантелями вперёд', 'shoulders', 'delt_iso', 'dumbbell', 2],
    ['tt_mahi_vpered2', 'Махи вперёд одной гантелей', 'shoulders', 'delt_iso', 'dumbbell', 2],
    ['tt_mahi_vpered3', 'Махи руками вперёд с нижнего блока', 'shoulders', 'delt_iso', 'cable', 2],
    ['tt_mostik', 'Подъём таза лёжа на полу (мостик)', 'glutes', 'hinge', 'bodyweight', 2],
    ['tt_mostik_odnoi_nogoi', 'Подъём таза лёжа одной ногой', 'glutes', 'hinge', 'bodyweight', 2],
    ['tt_nakloni_petli', 'Наклоны с резиной', 'back', 'hpull', 'bands', 2],
    ['tt_nakloni_so_shtangoi', 'Наклоны со штангой на плечах', 'back', 'hpull', 'barbell', 2],
    ['tt_nakloni_v_bok_ganteli', 'Наклоны в бок с гантелей стоя', 'abs', 'core', 'dumbbell', 2],
    ['tt_nakloni_v_gakk', 'Наклоны в ГАКК тренажёре', 'back', 'hinge', 'machine', 2],
    ['tt_otgimania_vniz_golovoi', 'Отжимания вниз головой с помощью ног', 'shoulders', 'vpush', 'bodyweight', 2],
    ['tt_otjimania_ot_brysiev', 'Отжимание от брусьев', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimania_ot_brysiev_grav', 'Отжимания от брусьев в гравитроне', 'chest', 'hpush', 'machine', 2],
    ['tt_otjimaniy_hlopki', 'Отжимания от пола с хлопками', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_brusiev', 'Отжимания от брусьев горизонтально', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_lavki', 'Отжимания широким хватом от лавки', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_lavki_szadi', 'Отжимания от лавки сзади', 'triceps', 'triceps', 'bodyweight', 2],
    ['tt_otjimaniy_ot_lent', 'Отжимания от лент / петель: техника выполнения и видео', 'chest', 'hpush', 'bands', 2],
    ['tt_otjimaniy_ot_pola', 'Отжимания от пола широким хватом', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_pola2', 'Отжимания от пола узким хватом', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otjimaniy_ot_trx', 'Отжимания на TRX широким хватом: техника выполнения и видео', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_otvedenie_na_polu', 'Отведение ноги на четвереньках', 'glutes', 'glute_iso', 'bodyweight', 2],
    ['tt_otvedenie_nogi_v_trenajere', 'Отведение ноги в тренажёре / кроссовере', 'glutes', 'glute_iso', 'machine', 2],
    ['tt_pazvedenie_ryk_nazad_trenajer', 'Разведение рук назад в тренажёре', 'shoulders', 'rear_delt', 'machine', 2],
    ['tt_pazvodi_ganteli', 'Разводы с гантелями лёжа под углом вверх', 'chest', 'chest_iso', 'dumbbell', 2],
    ['tt_pazvodi_ganteli_gorizontalno', 'Разводы с гантелями лёжа горизонтально', 'chest', 'chest_iso', 'dumbbell', 2],
    ['tt_podem_nog_leja', 'Подъём ног лёжа', 'abs', 'core', 'bodyweight', 2],
    ['tt_podem_nog_na_skameike', 'Подъём ног на наклонной скамье', 'abs', 'core', 'bodyweight', 2],
    ['tt_podem_nog_sidia', 'Подъём ног сидя (складка)', 'abs', 'core', 'bodyweight', 2],
    ['tt_podem_nog_v_vise', 'Подъём ног в висе на перекладине', 'abs', 'core', 'bodyweight', 2],
    ['tt_podem_nog_v_ypore', 'Подъём ног в упоре', 'abs', 'core', 'bodyweight', 2],
    ['tt_podem_odnoi_nogoi', 'Подъём одной ногой на подставку', 'quads', 'lunge', 'bodyweight', 2],
    ['tt_podtiagivania_lega', 'Подтягивания лёжа на полу', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivania_obratnim_hvatom', 'Подтягивания обратным хватом', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivania_obratnim_hvatom_grav', 'Подтягивания обратным хватом в гравитроне', 'back', 'vpull', 'machine', 2],
    ['tt_podtiagivania_shiroko', 'Подтягивания широким хватом к груди', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivania_shiroko_grav', 'Подтягивания широким хватом в гравитроне', 'back', 'vpull', 'machine', 2],
    ['tt_podtiagivania_yzko', 'Подтягивания узким хватом', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivanie_brysia', 'Подтягивания на брусьях', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivanie_brysia2', 'Подтягивания на брусьях с ногами', 'back', 'vpull', 'bodyweight', 2],
    ['tt_podtiagivanie_liamki', 'Подтягивания на лентах / петлях', 'back', 'vpull', 'bands', 2],
    ['tt_podtiagivanie_smit', 'Подтягивания в машине смита', 'back', 'vpull', 'machine', 2],
    ['tt_polotence_gorizontalno', 'Тяга горизонтальная с полотенцем', 'back', 'hpull', 'bodyweight', 2],
    ['tt_press_rolik', 'Скручивания c роликом для пресса', 'abs', 'core', 'bodyweight', 2],
    ['tt_prisedania_gakk_trenajer', 'Приседания в ГАКК-тренажёре', 'quads', 'squat', 'machine', 2],
    ['tt_prisedania_ganteli', 'Приседания с гантелями', 'quads', 'squat', 'dumbbell', 2],
    ['tt_prisedania_mejdy_nog', 'Приседания с весом между ног', 'quads', 'squat', 'bodyweight', 2],
    ['tt_prisedania_no_odnoi_noge', 'Приседания на одной ноге', 'quads', 'squat', 'bodyweight', 2],
    ['tt_prisedania_rezina', 'Приседания с резиной между ног', 'quads', 'squat', 'bands', 2],
    ['tt_prisedania_sed', 'Приседания с паузой в седе', 'quads', 'squat', 'bodyweight', 2],
    ['tt_prisedania_shtanga', 'Приседания со штангой на груди', 'quads', 'squat', 'barbell', 2],
    ['tt_prisedania_shtanga2', 'Приседания со штангой на плечах', 'quads', 'squat', 'barbell', 2],
    ['tt_prisedania_shtanga3', 'Приседания со штангой «сумо» (плие)', 'quads', 'squat', 'barbell', 2],
    ['tt_privedenie_bedra', 'Приведение бедра в кроссовере с нижнего блока', 'back', 'hpull', 'cable', 2],
    ['tt_privedenie_loktei', 'Приведение локтей в кроссовере', 'back', 'lat_iso', 'cable', 2],
    ['tt_privedenie_na_boky', 'Приведение ноги лёжа на боку', 'back', 'hpull', 'bodyweight', 2],
    ['tt_prostin_bokovie', 'Боковые подтягивания на простыне', 'back', 'vpull', 'bodyweight', 2],
    ['tt_prostin_mahi', 'Подъём рук вверх на простыне', 'shoulders', 'delt_iso', 'bodyweight', 2],
    ['tt_prostin_mahi_nazad', 'Разведение рук назад на простыне', 'shoulders', 'rear_delt', 'bodyweight', 2],
    ['tt_prostin_molotok', 'Сгибание рук «молот» на простыне', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_prostin_otjimaniy', 'Отжимания от простыни широким хватом', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_prostin_otjimaniy_uzko', 'Отжимания от простыни узким хватом', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_prostin_podtiagivania', 'Подтягивания на простыне', 'back', 'vpull', 'bodyweight', 2],
    ['tt_prostin_predp', 'Сгибание рук хватом сверху на простыне', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_prostin_prisedania', 'Приседания на одной ноге с простынёй', 'quads', 'squat', 'bodyweight', 2],
    ['tt_prostin_pylover', 'Пуловер на простыне', 'back', 'lat_iso', 'bodyweight', 2],
    ['tt_prostin_sgibanie_ryk', 'Сгибания рук на простыне', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_prostin_svedenie', 'Сведение рук на простыне', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_prostin_triceps', 'Разгибание рук на простыне', 'triceps', 'triceps', 'bodyweight', 2],
    ['tt_prostin_zadniy_delty', 'Подтягивания на заднюю дельту на простыне', 'shoulders', 'rear_delt', 'bodyweight', 2],
    ['tt_protiajka', 'Протяжка со штангой', 'shoulders', 'vpush', 'barbell', 2],
    ['tt_protiajka_petli', 'Протяжка с резиной', 'shoulders', 'delt_iso', 'bands', 2],
    ['tt_pylover_s_gantelei', 'Пуловер лёжа с гантелей', 'back', 'lat_iso', 'dumbbell', 2],
    ['tt_pylover_so_shtangoi', 'Пуловер лёжа со штангой', 'back', 'lat_iso', 'barbell', 2],
    ['tt_razgibanie_bedra', 'Разгибание бедра на четвереньках', 'glutes', 'hinge', 'bodyweight', 2],
    ['tt_razgibanie_bedra2', 'Разгибание бедра в кроссовере на четвереньках', 'glutes', 'hinge', 'cable', 2],
    ['tt_razgibanie_bedra_trenajer', 'Разгибание бедра в кроссовере с нижнего блока', 'glutes', 'hinge', 'cable', 2],
    ['tt_razgibanie_bedra_trenajer2', 'Разгибание бедра в тренажёре', 'glutes', 'hinge', 'machine', 2],
    ['tt_razgibanie_nog_v_trenajere', 'Разгибание ног в тренажёре', 'quads', 'quad_iso', 'machine', 2],
    ['tt_razgibanie_ryk_verhnii_blok', 'Разгибание рук с верхнего блока', 'triceps', 'triceps', 'cable', 2],
    ['tt_razgibanie_ryk_verhnii_blok2', 'Разгибание рук с верхнего блока хватом снизу', 'triceps', 'triceps', 'cable', 2],
    ['tt_razgibanie_zapiastii', 'Разгибание запястий сидя со штангой', 'biceps', 'biceps', 'barbell', 2],
    ['tt_razvedenie_nog', 'Разведение ног в тренажёре', 'glutes', 'glute_iso', 'machine', 2],
    ['tt_rezina_bedro', 'Разгибание бедра с резиной на полу', 'glutes', 'hinge', 'bands', 2],
    ['tt_rezina_biceps', 'Сгибание руки с резиной сверху', 'biceps', 'biceps', 'bands', 2],
    ['tt_rezina_cherez_koleno', 'Сгибание руки через колено с резиной', 'biceps', 'biceps', 'bands', 2],
    ['tt_rezina_francyzckii', 'Французский жим с резиной лёжа', 'triceps', 'triceps', 'bands', 2],
    ['tt_rezina_francyzckii_jim', 'Французский жим с резиной стоя', 'triceps', 'triceps', 'bands', 2],
    ['tt_rezina_gim_s_grydi', 'Жим резины с груди стоя', 'shoulders', 'vpush', 'bands', 2],
    ['tt_rezina_gorizontalno', 'Тяга горизонтальная с резиной', 'back', 'hpull', 'bands', 2],
    ['tt_rezina_jim', 'Жим перед собой с резиной', 'chest', 'hpush', 'bands', 2],
    ['tt_rezina_lavki_szadi', 'Отжимания от лавки сзади с резиной', 'triceps', 'triceps', 'bands', 2],
    ['tt_rezina_mahi', 'Махи перед собой с резиной', 'shoulders', 'delt_iso', 'bands', 2],
    ['tt_rezina_mahi_nazad', 'Разведение рук назад с резиной', 'shoulders', 'rear_delt', 'bands', 2],
    ['tt_rezina_mahi_v_naklone', 'Махи рукой в наклоне с резиной', 'shoulders', 'rear_delt', 'bands', 2],
    ['tt_rezina_mahi_v_storoni', 'Махи рукой в сторону с резиной', 'shoulders', 'delt_iso', 'bands', 2],
    ['tt_rezina_molotok', 'Сгибание рук с резиной «молот»', 'biceps', 'biceps', 'bands', 2],
    ['tt_rezina_nakloni', 'Наклоны в бок с резиной стоя', 'abs', 'core', 'bands', 2],
    ['tt_rezina_nazad', 'Отведение руки назад с резиной', 'shoulders', 'rear_delt', 'bands', 2],
    ['tt_rezina_otjimaniy', 'Отжимания от пола узким хватом с резиной', 'chest', 'hpush', 'bands', 2],
    ['tt_rezina_otjimaniy_ot_pola', 'Отжимания от пола широким хватом с резиной', 'chest', 'hpush', 'bands', 2],
    ['tt_rezina_otvedenie', 'Отведение ноги с резиной', 'glutes', 'glute_iso', 'bands', 2],
    ['tt_rezina_podem_nog_leja', 'Подъём ног лёжа с резиной', 'abs', 'core', 'bands', 2],
    ['tt_rezina_prisedania', 'Приседания с резиной', 'quads', 'squat', 'bands', 2],
    ['tt_rezina_privedenie', 'Приведение ноги с резиной', 'back', 'hpull', 'bands', 2],
    ['tt_rezina_razgibanie_bedra', 'Разгибание бедра стоя с резиной', 'glutes', 'hinge', 'bands', 2],
    ['tt_rezina_razgibanie_ryk', 'Разгибание рук с резиной сверху', 'triceps', 'triceps', 'bands', 2],
    ['tt_rezina_sgibanie_nog', 'Сгибание ног лёжа с резиной', 'ham', 'ham_iso', 'bands', 2],
    ['tt_rezina_sgibanie_ryk', 'Сгибание рук с резиной хватом сверху', 'biceps', 'biceps', 'bands', 2],
    ['tt_rezina_shragi', 'Шраги с резиной', 'traps', 'traps', 'bands', 2],
    ['tt_rezina_skrychivania2', 'Скручивания сидя с резиной', 'abs', 'core', 'bands', 2],
    ['tt_rezina_stanovaia_tiaga', 'Становая тяга с резиной', 'back', 'hinge', 'bands', 2],
    ['tt_rezina_svedenie', 'Сведение рук с резиной стоя', 'chest', 'hpush', 'bands', 2],
    ['tt_rezina_svedenie2', 'Приведение руки с резиной', 'chest', 'chest_iso', 'bands', 2],
    ['tt_rezina_tiaga', 'Тяга резины сверху на прямых руках', 'back', 'lat_iso', 'bands', 2],
    ['tt_rezina_tiaga_ganteli', 'Тяга одной рукой в наклоне с резиной', 'back', 'hpull', 'bands', 2],
    ['tt_rezina_tiaga_v_naklone', 'Тяга резины снизу в наклоне', 'back', 'hpull', 'bands', 2],
    ['tt_rezina_triceps_v_naklone', 'Разгибание рук с резиной в наклоне', 'triceps', 'triceps', 'bands', 2],
    ['tt_rezina_vipadi', 'Выпады с резиной', 'quads', 'lunge', 'bands', 2],
    ['tt_rezina_vipadi_v_bok', 'Выпады в бок с резиной', 'quads', 'lunge', 'bands', 2],
    ['tt_rezina_vrachenie', 'Вращение корпуса с резиной стоя', 'abs', 'core', 'bands', 2],
    ['tt_rezina_zapiastia', 'Сгибание запястий сидя с резиной', 'biceps', 'biceps', 'bands', 2],
    ['tt_richajnaia_tiaga', 'Рычажная тяга в тренажёре', 'back', 'hpull', 'machine', 2],
    ['tt_rzina_nogi', 'Подтягивание ног с резиной в упоре лёжа', 'abs', 'core', 'bands', 2],
    ['tt_sandbag_biceps', 'Сгибания рук с сэндбэгом', 'biceps', 'biceps', 'kettlebell', 2],
    ['tt_sandbag_nakloni', 'Наклоны с сэндбэгом перед собой', 'back', 'hpull', 'kettlebell', 2],
    ['tt_sandbag_prisedania', 'Приседания с сэндбэгом спереди', 'quads', 'squat', 'kettlebell', 2],
    ['tt_sandbag_tiaga', 'Тяга сэндбэга в наклоне', 'back', 'hpull', 'kettlebell', 2],
    ['tt_sandbag_vipadi', 'Выпады с сэндбэгом перед собой', 'quads', 'lunge', 'kettlebell', 2],
    ['tt_sandbag_zaprigivania', 'Запрыгивания с сэндбэгом', 'quads', 'quad_iso', 'kettlebell', 2],
    ['tt_sgibanie_nog_fik', 'Сгибание ног с фиксацией голени', 'ham', 'ham_iso', 'bodyweight', 2],
    ['tt_sgibanie_nog_v_trenajere', 'Сгибание ноги в тренажёре стоя', 'ham', 'ham_iso', 'machine', 2],
    ['tt_sgibanie_nog_v_trenajere2', 'Сгибание ног в тренажёре сидя', 'ham', 'ham_iso', 'machine', 2],
    ['tt_sgibanie_nog_v_trenajere3', 'Сгибание ног в тренажёре лёжа', 'ham', 'ham_iso', 'machine', 2],
    ['tt_sgibanie_ryk_rezina', 'Сгибания рук с резиной стоя', 'biceps', 'biceps', 'bands', 2],
    ['tt_sgibanie_ryk_so_shtangoi', 'Сгибание рук со штангой стоя', 'biceps', 'biceps', 'barbell', 2],
    ['tt_sgibanie_ryk_so_shtangoi2', 'Сгибание рук со штангой хватом сверху', 'biceps', 'biceps', 'barbell', 2],
    ['tt_sgibanie_stop', 'Сгибание стоп сидя в тренажёре', 'calves', 'calves', 'machine', 2],
    ['tt_shragi_ganteli', 'Шраги с гантелями стоя', 'traps', 'traps', 'dumbbell', 2],
    ['tt_shragi_shtanga', 'Шраги со штангой стоя', 'traps', 'traps', 'barbell', 2],
    ['tt_shragi_trenajer', 'Шраги в тренажёре', 'traps', 'traps', 'machine', 2],
    ['tt_skrychivania_na_lavke', 'Скручивания на наклонной лавке', 'abs', 'core', 'bodyweight', 2],
    ['tt_skrychivania_na_poly', 'Скручивания на полу (ноги вверху)', 'abs', 'core', 'bodyweight', 2],
    ['tt_skrychivania_na_poly2', 'Скручивания лёжа на полу', 'abs', 'core', 'bodyweight', 2],
    ['tt_skrychivania_rimskii_styl', 'Скручивания в римском стуле', 'abs', 'core', 'bodyweight', 2],
    ['tt_skrychivania_s_verhnego_bloka', 'Скручивания с верхнего блока сидя', 'abs', 'core', 'cable', 2],
    ['tt_skrychivania_v_trenajere', 'Скручивания на тренажёре', 'abs', 'core', 'machine', 2],
    ['tt_skrychivania_v_vise', 'Скручивания в висе вниз головой', 'abs', 'core', 'bodyweight', 2],
    ['tt_stanovaia_tiaga', 'Становая тяга на прямых ногах', 'back', 'hinge', 'bodyweight', 2],
    ['tt_stanovaia_tiaga2', 'Становая тяга с гантелями', 'back', 'hinge', 'dumbbell', 2],
    ['tt_stanovaia_tiaga3', 'Становая тяга со штангой классическая', 'back', 'hinge', 'barbell', 2],
    ['tt_stanovaia_tiaga_symo', 'Становая тяга «сумо»', 'back', 'hinge', 'bodyweight', 2],
    ['tt_svedenie_lega', 'Сведение рук в упоре лёжа', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_svedenie_nog_v_trenajere', 'Сведение ног в тренажёре', 'back', 'hpull', 'machine', 2],
    ['tt_svedenie_ryk', 'Сведение рук в тренажёре «бабочка»', 'chest', 'hpush', 'machine', 2],
    ['tt_svedenie_ryk2', 'Сведение рук с верхнего блока в кроссовере', 'chest', 'hpush', 'cable', 2],
    ['tt_svedenie_ryk3', 'Сведение рук в кроссовере лёжа', 'chest', 'hpush', 'cable', 2],
    ['tt_svedenie_ryk_v_krossovere', 'Сведение рук в кроссовере с нижнего блока', 'chest', 'hpush', 'cable', 2],
    ['tt_tiaga_gantelei_leja', 'Тяга гантелей лёжа', 'back', 'hpull', 'dumbbell', 2],
    ['tt_tiaga_ganteli', 'Тяга одной гантели в наклоне', 'back', 'hpull', 'dumbbell', 2],
    ['tt_tiaga_ganteli2', 'Тяга гантелей в наклоне', 'back', 'hpull', 'dumbbell', 2],
    ['tt_tiaga_gorizontalnogo_bloka', 'Тяга горизонтального блока', 'back', 'hpull', 'cable', 2],
    ['tt_tiaga_lega', 'Тяга лёжа с нижнего блока', 'back', 'hpull', 'cable', 2],
    ['tt_tiaga_leja', 'Тяга Т-грифа лёжа', 'back', 'hpull', 'barbell', 2],
    ['tt_tiaga_na_zadniy_delty', 'Тяга с верхнего блока на заднюю дельту', 'shoulders', 'rear_delt', 'cable', 2],
    ['tt_tiaga_naklon_petli', 'Тяга в наклоне с резиной', 'back', 'hpull', 'bands', 2],
    ['tt_tiaga_richajnaia', 'Тяга рычажная вертикальная', 'back', 'vpull', 'cable', 2],
    ['tt_tiaga_s_verhnego_bloka', 'Тяга к груди с верхнего блока широким хватом', 'back', 'vpull', 'cable', 2],
    ['tt_tiaga_s_verhnego_bloka2', 'Тяга за голову с верхнего блока', 'back', 'vpull', 'cable', 2],
    ['tt_tiaga_s_verhnego_bloka3', 'Тяга с верхнего блока узким хватом', 'back', 'vpull', 'cable', 2],
    ['tt_tiaga_s_verhnego_bloka4', 'Тяга с верхнего блока на прямых руках', 'back', 'vpull', 'cable', 2],
    ['tt_tiaga_shtangi_v_naklone', 'Тяга штанги в наклоне', 'back', 'hpull', 'barbell', 2],
    ['tt_tiaga_v_naklone', 'Тяга Т-грифа в наклоне', 'back', 'hpull', 'barbell', 2],
    ['tt_tiaga_v_naklone2', 'Тяга в наклоне с нижнего блока', 'back', 'hpull', 'cable', 2],
    ['tt_tiaga_zadniy_delty', 'Тяга с резиной на заднюю дельту', 'shoulders', 'rear_delt', 'bands', 2],
    ['tt_triceps_s_verhnego_bloka', 'Разгибание руки с верхнего блока', 'triceps', 'triceps', 'cable', 2],
    ['tt_triceps_v_naklone', 'Разгибание руки в наклоне', 'triceps', 'triceps', 'bodyweight', 2],
    ['tt_triceps_v_trenagere', 'Французский жим в тренажёре', 'triceps', 'triceps', 'machine', 2],
    ['tt_trx_biceps', 'Сгибание одной руки на TRX', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_trx_bokovie', 'Боковые подтягивания на TRX', 'back', 'vpull', 'bodyweight', 2],
    ['tt_trx_bolgarski', 'Болгарские приседания на TRX', 'quads', 'squat', 'bodyweight', 2],
    ['tt_trx_mahi', 'Подъём рук вверх на TRX', 'shoulders', 'delt_iso', 'bodyweight', 2],
    ['tt_trx_mahi_nazad', 'Разведение рук назад на TRX', 'shoulders', 'rear_delt', 'bodyweight', 2],
    ['tt_trx_molotok', 'Сгибание рук «молот» на TRX', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_trx_mostik', 'Подъём таза лёжа на TRX', 'ham', 'ham_iso', 'bodyweight', 2],
    ['tt_trx_otjimaniy_szadi', 'Отжимания сзади на TRX', 'triceps', 'triceps', 'bodyweight', 2],
    ['tt_trx_otjimaniy_uzko', 'Отжимания на TRX узким хватом', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_trx_podem_nog', 'Подтягивания ног к груди на TRX', 'abs', 'core', 'bodyweight', 2],
    ['tt_trx_podtiagivania', 'Подтягивания вертикальные на TRX', 'back', 'vpull', 'bodyweight', 2],
    ['tt_trx_predp', 'Сгибание рук хватом сверху на TRX', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_trx_prisedania', 'Приседания на одной ноге с TRX', 'quads', 'squat', 'bodyweight', 2],
    ['tt_trx_sgibanie_ryk', 'Сгибания рук на TRX-петлях', 'biceps', 'biceps', 'bodyweight', 2],
    ['tt_trx_skladka', 'Упражнение «Складка» на TRX', 'abs', 'core', 'bodyweight', 2],
    ['tt_trx_svedenie', 'Сведение рук на TRX', 'chest', 'hpush', 'bodyweight', 2],
    ['tt_trx_triceps', 'Разгибание рук на TRX-петлях', 'triceps', 'triceps', 'bodyweight', 2],
    ['tt_trx_zadniy_delty', 'Подтягивания на заднюю дельту на TRX', 'shoulders', 'rear_delt', 'bodyweight', 2],
    ['tt_velosiped', 'Упражнение «велосипед»: техника выполнения и видео', 'abs', 'core', 'bodyweight', 2],
    ['tt_vipadi_dorojka', 'Выпады на беговой дорожке', 'quads', 'lunge', 'bodyweight', 2],
    ['tt_vipadi_s_gantelymi', 'Выпады с гантелями', 'quads', 'lunge', 'dumbbell', 2],
    ['tt_vipadi_so_shtangoi', 'Выпады со штангой', 'quads', 'lunge', 'barbell', 2],
    ['tt_vipadi_v_bok', 'Выпады в бок', 'quads', 'lunge', 'bodyweight', 2],
    ['tt_viprigivania_so_stangoi', 'Выпрыгивания со штангой на плечах', 'quads', 'quad_iso', 'barbell', 2],
    ['tt_vrachenia_v_trenajere', 'Вращения в тренажёре', 'abs', 'core', 'machine', 2],
    ['tt_vrachenie_stoia', 'Вращение корпуса стоя/сидя', 'abs', 'core', 'bodyweight', 2],
    ['tt_zaprigivania_na_kozla', 'Запрыгивания на «козла» из седа', 'quads', 'quad_iso', 'bodyweight', 2],
    ['tt_zashagivania', 'Зашагивания на подставку с гантелями', 'quads', 'lunge', 'dumbbell', 2]
  ];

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
  var VERSION = 'v.1.02';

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
    EXERCISES: EXERCISES, BY_ID: BY_ID, DAY_TEMPLATES: DAY_TEMPLATES,
    SPLITS: SPLITS,
    BUILD_GROUPS: BUILD_GROUPS, GROUP_PATS: GROUP_PATS,
    VERSION: VERSION, nextVersion: nextVersion,
    GOALS: GOALS, RULES: RULES, STEP: STEP, DEFAULT_W: DEFAULT_W
  };
})();
