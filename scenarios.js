/* ============================================================================
   NegarKhodro Gen-3 Diag AI Agent — Phase 1 Realistic Scenario & Vehicle Data
   ============================================================================ */

window.PHASE1_DATA = {
  starters: [
    {
      id: 'water_temp',
      title: 'دمای آب این ماشینو بخون و نمودارش رو نشون بده',
      prompt: 'دمای آب این ماشینو بخون و نمودارش رو نشون بده'
    },
    {
      id: 'live_rpm',
      title: 'دور موتور رو بصورت زنده نشون بده',
      prompt: 'دور موتور رو بصورت زنده نشون بده'
    },
    {
      id: 'check_engine',
      title: 'چراغ چکم روشن شده برو ببین داستان چیه',
      prompt: 'چراغ چکم روشن شده برو ببین داستان چیه'
    },
    {
      id: 'high_consumption',
      title: 'ماشین مصرفش رفته بالا و بوی بنزین خام میده، یه چک بکن',
      prompt: 'ماشین مصرفش رفته بالا و بوی بنزین خام میده، یه چک بکن'
    },
    {
      id: 'smart_checkup',
      title: 'یه چکاپ هوشمند کامل از ماشین بگیر ببین وضعیت موتورش چطوره',
      prompt: 'یه چکاپ هوشمند کامل از ماشین بگیر ببین وضعیت موتورش چطوره'
    },
    {
      id: 'compress_test',
      title: 'ماشین صبح‌ها ریپ می‌زنه و تک‌کار می‌کنه، ببین کمپرسش سالمه یا نه',
      prompt: 'ماشین صبح‌ها ریپ می‌زنه و تک‌کار می‌کنه، ببین کمپرسش سالمه یا نه'
    },
    {
      id: 'tuning_o2_delete',
      title: 'میخوام روی ماشین تیون بزنم و سنسور اکسیژن دومش رو حذف کنم',
      prompt: 'میخوام روی ماشین تیون بزنم و سنسور اکسیژن دومش رو حذف کنم'
    }
  ],

  /* Full From-Zero Vehicle Tree (Brand -> Model/Engine -> ECU) */
  vehicleTree: [
    {
      brand: 'ایران‌خودرو',
      models: [
        {
          name: 'پژو ۲۰۶ تیپ ۵ (TU5)',
          ecus: [
            { node_path: '206_TU5_Bosch_ME17.9.71', vehicle: 'پژو ۲۰۶ تیپ ۵ (TU5)', ecu: 'Bosch ME17.9.71', throttle: 'دریچه گاز برقی', calibration: 'CAL_TU5_EU4_V22', protocol: 'ISO 15765-4 CAN', idleRpm: [780, 880], ectRange: [85, 98], fanOn: 96 },
            { node_path: '206_TU5_EZU', vehicle: 'پژو ۲۰۶ تیپ ۵ (TU5)', ecu: 'EZU', throttle: 'دریچه گاز برقی', calibration: 'CAL_EZU_1402', protocol: 'ISO 15765-4 CAN', idleRpm: [780, 880], ectRange: [85, 98], fanOn: 96 },
            { node_path: '206_TU5_Siemens', vehicle: 'پژو ۲۰۶ / پارس (TU5)', ecu: 'Siemens', throttle: 'دریچه گاز سیمی', calibration: 'CAL_SIM_S104', protocol: 'KWP2000 K-Line', idleRpm: [780, 880], ectRange: [85, 98], fanOn: 96 }
          ]
        },
        {
          name: 'دنا / سمند (EF7)',
          ecus: [
            { node_path: 'EF7_Bosch_7.4.9', vehicle: 'سمند / دنا (EF7)', ecu: 'Bosch 7.4.9', throttle: 'دریچه گاز برقی', calibration: 'CAL_EF7_B749', protocol: 'ISO 15765-4 CAN', idleRpm: [750, 850], ectRange: [86, 99], fanOn: 98 },
            { node_path: 'EF7_Bosch_ME17', vehicle: 'دنا پلاس (EF7)', ecu: 'Bosch ME17', throttle: 'دریچه گاز برقی', calibration: 'CAL_EF7_ME17', protocol: 'ISO 15765-4 CAN', idleRpm: [750, 850], ectRange: [86, 99], fanOn: 98 }
          ]
        },
        {
          name: 'پژو ۴۰۵ / پارس (XU7)',
          ecus: [
            { node_path: 'XU7_Siemens', vehicle: 'پژو ۴۰۵ / پارس (XU7)', ecu: 'Siemens', throttle: 'دریچه گاز سیمی', calibration: 'CAL_XU7_SIM', protocol: 'KWP2000 K-Line', idleRpm: [800, 900], ectRange: [84, 97], fanOn: 95 }
          ]
        }
      ]
    },
    {
      brand: 'سایپا',
      models: [
        {
          name: 'تیبا / ساینا / کوییک (M15)',
          ecus: [
            { node_path: 'M15_Siemens', vehicle: 'تیبا / ساینا (M15)', ecu: 'Siemens', throttle: 'دریچه گاز سیمی', calibration: 'CAL_M15_SIM', protocol: 'KWP2000 K-Line', idleRpm: [800, 900], ectRange: [84, 96], fanOn: 95 },
            { node_path: 'M15_EZU', vehicle: 'کوییک / ساینا (M15)', ecu: 'EZU', throttle: 'دریچه گاز برقی', calibration: 'CAL_M15_EZU', protocol: 'ISO 15765-4 CAN', idleRpm: [800, 900], ectRange: [84, 96], fanOn: 95 },
            { node_path: 'M15_GSI_Kesens', vehicle: 'کوییک GX (M15 GSI)', ecu: 'Kesens', throttle: 'دریچه گاز برقی', calibration: 'CAL_M15_KSN', protocol: 'ISO 15765-4 CAN', idleRpm: [780, 880], ectRange: [84, 96], fanOn: 95 }
          ]
        },
        {
          name: 'پراید (M13)',
          ecus: [
            { node_path: 'M13_Siemens_E4', vehicle: 'پراید یورو ۴ (M13)', ecu: 'Siemens E4', throttle: 'دریچه گاز سیمی', calibration: 'CAL_M13_E4', protocol: 'KWP2000 K-Line', idleRpm: [800, 920], ectRange: [83, 96], fanOn: 94 },
            { node_path: 'M13_ETC_Kesens', vehicle: 'پراید دریچه برقی (M13)', ecu: 'Kesens ETC', throttle: 'دریچه گاز برقی', calibration: 'CAL_M13_KSN', protocol: 'ISO 15765-4 CAN', idleRpm: [800, 900], ectRange: [83, 96], fanOn: 94 }
          ]
        }
      ]
    },
    {
      brand: 'پارس‌خودرو / رنو',
      models: [
        {
          name: 'تندر ۹۰ / ساندرو (K4M)',
          ecus: [
            { node_path: 'K4M_Siemens_MT', vehicle: 'تندر ۹۰ دنده‌ای (K4M)', ecu: 'Siemens MT', throttle: 'دریچه گاز برقی', calibration: 'CAL_K4M_MT', protocol: 'ISO 15765-4 CAN', idleRpm: [720, 820], ectRange: [85, 98], fanOn: 98 },
            { node_path: 'K4M_Siemens_AT', vehicle: 'ساندرو اتومات (K4M)', ecu: 'Siemens AT', throttle: 'دریچه گاز برقی', calibration: 'CAL_K4M_AT', protocol: 'ISO 15765-4 CAN', idleRpm: [720, 820], ectRange: [85, 98], fanOn: 98 }
          ]
        }
      ]
    }
  ],

  defaultAutoVehicle: {
    node_path: '206_TU5_Bosch_ME17.9.71',
    vehicle: 'پژو ۲۰۶ تیپ ۵ (TU5)',
    ecu: 'Bosch ME17.9.71',
    throttle: 'دریچه گاز برقی',
    vin: 'NAAM01CH6NG142891',
    calibration: 'CAL_TU5_EU4_V22',
    protocol: 'ISO 15765-4 CAN',
    idleRpm: [780, 880],
    ectRange: [85, 98],
    fanOn: 96
  },

  dtcs: [
    {
      code: 'P0134',
      state: 'دائم (Permanent)',
      fa_naming: 'عدم فعالیت یا پاسخ بسیار کند سنسور اکسیژن بالادست (Bank 1 Sensor 1)',
      kb_version: 'v1.4.0',
      freezeFrame: 'RPM: 850 | ECT: 87°C | MAP: 34 kPa | INJ: 3.4 ms | O2_1: 0.46 V',
      causes: [
        { label: 'کند یا ضعیف شدن المنت سنسور اکسیژن بالادست', pct: 52 },
        { label: 'جابهجایی سوکت سنسور اکسیژن ۱ و ۲', pct: 21 },
        { label: 'قطعی یا سولفاتگی سوکت و مدار گرمکن سنسور', pct: 17 },
        { label: 'نشتی اگزوز قبل از کاتالیزور', pct: 10 }
      ]
    },
    {
      code: 'P0171',
      state: 'موقت (Pending)',
      fa_naming: 'مخلوط سوخت و هوا بیش از حد فقیر است (System Too Lean)',
      kb_version: 'v1.2.1',
      freezeFrame: 'RPM: 2420 | ECT: 88°C | MAP: 45 kPa | STFT: +16.4% | O2_1: 0.19 V',
      causes: [
        { label: 'فیدبک اشتباه سنسور اکسیژن بالادست به ECU', pct: 43 },
        { label: 'نشتی هوا در منیفولد ورودی یا شلنگ بوستر', pct: 31 },
        { label: 'افت فشار سوخت در ریل انژکتور', pct: 18 },
        { label: 'کثیفی سوزن‌های انژکتور', pct: 8 }
      ]
    }
  ],

  lambdaSlow: {
    code: 'SLOW_SENSOR',
    severity: 'yellow',
    bannerTitle: 'کاهش سرعت نوسان سنسور (واکنش کند)',
    customerDesc: 'سنسور اکسیژن فعال است و نوسان منظم دارد، اما سرعت واکنش آن نسبت به حالت استاندارد کمی کند شده است.',
    badgeClass: 'tag-warn',
    accuracyNote: 'دقت مدل: ۹۹.۴۸٪ (۵۹۶ خودرو) • تست ۱۰۰٪ Passive و مستقل از ECU',
    waveformType: 'slow',
    metrics: {
      samples: 150,
      fsHz: 10.0,
      durationSec: 15.0,
      meanV: '0.47 V',
      stdV: '0.21 V',
      meanPfHz: '0.13 Hz',
      maxPber: '0.79',
      meanPber: '0.74',
      injMeanMs: '3.35 ms',
      injPeakFreqHz: '0.13 Hz',
      outlierPct: '0.7%'
    },
    indicators: [
      { id: 'I1', name: '۱. تناسب مخلوط سوخت و هوا', status: 'g', badge: 'سالم', value: '0.47 V', threshold: 'سبز: 0.30 تا 0.65 V', desc: 'متعادل — نسبت سوخت و هوا در محدوده استوکیومتری است' },
      { id: 'I2', name: '۲. شدت نوسان ولتاژ', status: 'g', badge: 'سالم', value: 'Std = 0.21 V', threshold: 'سبز: > 0.15 V', desc: 'مناسب — دامنه نوسان ولتاژ سنسور کامل و قابل قبول است' },
      { id: 'I3', name: '۳. سرعت نوسان ولتاژ', status: 'y', badge: 'مرزی / کند', value: '0.13 Hz', threshold: 'سبز: 0.15 تا 1.30 Hz', desc: 'کمی کند — سرعت تغییر غنی↔فقیر پایین‌تر از استاندارد است' },
      { id: 'I4', name: '۴. نظم نوسان ولتاژ', status: 'g', badge: 'سالم', value: 'PBER = 0.79', threshold: 'سبز: > 0.68', desc: 'منظم و پایدار — الگوی حلقه بسته حفظ شده است' }
    ],
    checklist: [
      'بررسی شروع استهلاک یا آلودگی نوک سنسور اکسیژن بالادست (پیری حرارتی المنت).',
      'بررسی سلامت مدار هیتر (مقاومت ۶ تا ۱۵ اهم) و کیفیت اتصال بدنه (Ground) سنسور.',
      'بررسی نشتی جزئی اگزوز قبل از سنسور یا ضعف جرقه‌زنی که باعث کندی پاسخ می‌شود.',
      'در صورت سلامت سیم‌کشی و هیتر، تعویض سنسور اکسیژن ۱، پاک کردن خطاها و تکرار تست جهت تأیید.'
    ]
  },

  lambdaSwapped: {
    code: 'SENSOR_SWAPPED',
    severity: 'purple',
    bannerTitle: 'خطای جابه‌جایی سنسورهای اکسیژن ۱ و ۲',
    customerDesc: 'احتمال جابه‌جا وصل شدن سوکت سنسور اکسیژن بالادست و پایین‌دست وجود دارد. این خطا باعث اختلال در تنظیم سوخت و افزایش مصرف می‌شود و نیاز به بررسی و اصلاح دارد.',
    badgeClass: 'tag-purple',
    accuracyNote: 'دقت تشخیص جابه‌جایی سوکت: ۱۰۰٪ (Precision 15/15) • تحلیل همبستگی O2 و انژکتور',
    waveformType: 'swapped',
    metrics: {
      samples: 150,
      fsHz: 10.0,
      durationSec: 15.0,
      meanV: '0.54 V',
      stdV: '0.24 V',
      meanPfHz: '0.09 Hz',
      maxPber: '0.91',
      meanPber: '0.88',
      injMeanMs: '4.92 ms',
      injPeakFreqHz: '0.09 Hz',
      outlierPct: '0.0%'
    },
    indicators: [
      { id: 'I1', name: '۱. تناسب مخلوط سوخت و هوا', status: 'g', badge: 'سالم (میانگین)', value: '0.54 V', threshold: 'سبز: 0.30 تا 0.65 V', desc: 'میانگین ولتاژ ظاهراً در بازه است اما ناشی از سیگنال سنسور پایین‌دست است' },
      { id: 'I2', name: '۲. شدت نوسان ولتاژ', status: 'g', badge: 'سالم', value: 'Std = 0.24 V', threshold: 'شرط SWP: > 0.10 V', desc: 'دامنه بزرگ اما با پریود بسیار طولانی (تأخیر عبور گاز از کاتالیزور)' },
      { id: 'I3', name: '۳. سرعت نوسان ولتاژ', status: 'r', badge: 'خراب / بسیار کند', value: '0.09 Hz', threshold: 'شرط SWP: < 0.17 Hz', desc: 'بسیار کند — هم‌فرکانس با نوسان پاشش انژکتور (0.09 Hz)؛ الگوی قطعی SWP' },
      { id: 'I4', name: '۴. نظم نوسان ولتاژ', status: 'g', badge: 'سالم (بسیار منظم)', value: 'PBER = 0.91', threshold: 'شرط SWP: > 0.85', desc: 'تمرکز بالای انرژی در فرکانس خیلی پایین (موج آرام پس از کاتالیزور)' }
    ],
    checklist: [
      'اولویت اول: نیازی به خرید سنسور اکسیژن جدید نیست! جابه‌جا وصل شدن سوکت سنسور بالادست و پایین‌دست را بررسی و اصلاح کنید.',
      'بررسی دسته‌سیم پس از تعمیرات اخیر اگزوز، کاتالیزور یا تعویض سنسور.',
      'پس از اصلاح جای دو سوکت، ۵ دقیقه موتور را در دور آرام روشن بگذارید و دوباره تست بگیرید تا سلامت سنسور تأیید شود.'
    ]
  },

  highConsumptionParams: [
    { name: 'دمای مایع خنک‌کننده (ECT)', val: '86 °C', range: '85 – 98 °C', status: 'ok', label: 'نرمال' },
    { name: 'فشار منیفولد دور آرام (MAP)', val: '33.5 kPa', range: '30 – 36 kPa', status: 'ok', label: 'نرمال' },
    { name: 'زمان پاشش انژکتور (INJ_PW)', val: '4.92 ms', range: '2.8 – 3.5 ms', status: 'err', label: 'بسیار بالا (پاشش غنی)' },
    { name: 'تصحیح کوتاه‌مدت سوخت (STFT)', val: '+21.4 %', range: '-8% تا +8%', status: 'err', label: 'خارج از محدوده' },
    { name: 'ولتاژ سنسور اکسیژن ۱ (O2_1)', val: '0.54 V (موج خیلی کند)', range: 'نوسان 0.15–1.30 Hz', status: 'err', label: 'رفتار غیرعادی' },
    { name: 'دور آرام موتور (RPM)', val: '860 RPM', range: '800 – 900 RPM', status: 'ok', label: 'نرمال' }
  ],

  /* Authentic Smart Checkup Result (aligned with smart_checkup_resault.jpg & enum.py) */
  smartCheckupResult: {
    checkupId: '05042816134610087',
    generalState: 3, // 1=عالی, 2=خوب, 3=نیازمند بررسی, 4=نامطلوب, 5=بحرانی
    stateLabel: 'نیازمند بررسی',
    stateColor: 'yellow',
    stateDesc: 'نشانه‌هایی از مشکل در سیستم هوا/دریچه گاز وجود دارد و نیاز به بررسی دقیق‌تر است.',
    faults: [
      { code: 'AirLeakage_Fault', title: 'نشتی هوا در مسیر منیفولد ورودی', severity: 'err', desc: 'فشار منیفولد دور آرام و شاخص فازی نشان‌دهنده ورود هوای اضافه (نشتی خلاء) است.' },
      { code: 'THRL_W', title: 'هشدار کثیفی یا انحراف زاویه دریچه گاز', severity: 'warn', desc: 'زاویه دریچه گاز در دور آرام کمی بالاتر از بازه مرجع موتور است.' }
    ],
    healthyParts: [
      'سنسور MAP سالم',
      'سنسور اکسیژن ۱ سالم',
      'کویل و انژکتور سالم',
      'پمپ بنزین و فشار ریل سالم',
      'تایمینگ میل‌سوپاپ سالم',
      'فشار برگشتی اگزوز سالم',
      'باتری و دینام سالم',
      'کاتالیزور سالم'
    ],
    parameterRanges: [
      { name: 'فشار منیفولد دور آرام (MAP Idle)', min: '30', val: '38.4', max: '35', unit: 'kPa', status: 'F' },
      { name: 'فشار منیفولد دور بالا (MAP 3500)', min: '25', val: '29.2', max: '32', unit: 'kPa', status: 'H' },
      { name: 'زاویه دریچه گاز دور آرام', min: '2.1', val: '4.6', max: '3.8', unit: '°', status: 'W' },
      { name: 'زمان پاشش انژکتور (دور آرام)', min: '2.8', val: '3.65', max: '3.5', unit: 'ms', status: 'W' },
      { name: 'آوانس جرقه دور آرام', min: '4.0', val: '6.5', max: '10.0', unit: '°', status: 'H' },
      { name: 'ولتاژ باتری حین استارت', min: '9.8', val: '10.6', max: '12.2', unit: 'V', status: 'H' },
      { name: 'ولتاژ شارژ دینام (بعد استارت)', min: '13.6', val: '14.1', max: '14.5', unit: 'V', status: 'H' }
    ],
    emsStatus: [
      { name: 'نسبت هوا به سوخت (AFR)', status: 'W', label: 'کمی رقیق در دور آرام' },
      { name: 'رفتار سنسور اکسیژن ۱', status: 'H', label: 'نرمال و فعال' },
      { name: 'بازده کاتالیزور و لامبدا ۲', status: 'H', label: 'سالم' },
      { name: 'بار موتور (Overload)', status: 'H', label: 'نرمال' },
      { name: 'مصرف سوخت', status: 'W', label: 'کمی بالاتر از استاندارد' },
      { name: 'کنترل پاشش سوخت توسط ECU', status: 'H', label: 'در محدوده تصحیح' },
      { name: 'پایداری و نوسانات دور موتور', status: 'W', label: 'نوسان جزئی در دور آرام' }
    ],
    dtcSummary: [
      { group: 'احتراق ناقص / سنسورها', state: 'بدون خطای بحرانی مسدودکننده (۰ خطای فعال)' }
    ]
  },

  /* Qualitative-Only Non-Invasive Compression Test Result (No numbers, No charts) */
  compressResult: {
    statusLevel: 'problem', // 'good' (خوب) | 'weak' (ضعیف) | 'problem' (دارای مشکل)
    bannerTitle: 'تعادل کمپرس موتور دارای مشکل است',
    customerDesc: 'در ارزیابی غیرتهاجمی حین استارت‌زنی، عدم تعادل واضح در کمپرس سیلندرها تشخیص داده شد. این وضعیت با خطای احتراق ناقص ثبت‌شده هم‌راستاست و نیاز به بررسی مکانیکی دارد.',
    levels: [
      { id: 'good', label: 'خوب', desc: 'تعادل کمپرس سیلندرها سالم و یکنواخت است' },
      { id: 'weak', label: 'ضعیف', desc: 'افت جزئی در تعادل کمپرس مشاهده می‌شود' },
      { id: 'problem', label: 'دارای مشکل', desc: 'عدم تعادل واضح در کمپرس سیلندرها وجود دارد' }
    ],
    limitationNote: 'این تست به‌صورت غیرتهاجمی و بدون باز کردن شمع‌ها، وضعیت کلی تعادل کمپرس را در سه سطح «خوب»، «ضعیف» یا «دارای مشکل» اعلام می‌کند.',
    checklist: [
      'پیش از تعویض شمع، کویل یا سوزن انژکتور، وضعیت مکانیکی سیلندرها بررسی شود.',
      'تست گیج مکانیکی و بررسی نشتی سیلندر برای تفکیک ایراد سوپاپ، رینگ پیستون یا واشر سرسیلندر انجام شود.',
      'بررسی لقی سوپاپ‌ها (فیلرگیری) و سلامت تایمینگ موتور توصیه می‌شود.'
    ]
  },

  /* 10 Most Common Live Diagnostic Parameters (simultaneous multi-param support) */
  liveParamsCatalog: [
    {
      id: 'ect',
      nameFa: 'دمای آب (ECT)',
      shortFa: 'دمای آب',
      unit: '°C',
      minY: 65, maxY: 115,
      normMin: 85, normMax: 98,
      base: 88.4, amp: 0.35, decimals: 1,
      color: '#1a428a',
      mode: 'drift',
      keys: ['دمای آب', 'دما آب', 'فشنگی', 'آب', 'ect', 'حرارت', 'آمپر']
    },
    {
      id: 'rpm',
      nameFa: 'دور موتور (RPM)',
      shortFa: 'دور موتور',
      unit: 'RPM',
      minY: 500, maxY: 1200,
      normMin: 780, normMax: 880,
      base: 835, amp: 20, decimals: 0,
      color: '#ea8a00',
      mode: 'jitter',
      keys: ['دور موتور', 'دورموتور', 'دور آرام', 'rpm', 'دور']
    },
    {
      id: 'map',
      nameFa: 'فشار منیفولد (MAP)',
      shortFa: 'فشار مپ',
      unit: 'kPa',
      minY: 15, maxY: 60,
      normMin: 30, normMax: 36,
      base: 33.2, amp: 0.6, decimals: 1,
      color: '#0284c7',
      mode: 'jitter',
      keys: ['فشار مپ', 'سنسور مپ', 'مپ', 'منیفولد', 'مکش', 'map']
    },
    {
      id: 'battery',
      nameFa: 'ولتاژ باتری (VBAT)',
      shortFa: 'ولتاژ باتری',
      unit: 'V',
      minY: 11.5, maxY: 15.5,
      normMin: 13.6, normMax: 14.5,
      base: 14.1, amp: 0.08, decimals: 2,
      color: '#16a34a',
      mode: 'jitter',
      keys: ['ولتاژ باتری', 'باتری', 'باطری', 'دینام', 'شارژ', 'vbat', 'battery']
    },
    {
      id: 'inj_pw',
      nameFa: 'زمان پاشش انژکتور (INJ)',
      shortFa: 'پاشش انژکتور',
      unit: 'ms',
      minY: 1.5, maxY: 5.5,
      normMin: 2.8, normMax: 3.5,
      base: 3.18, amp: 0.09, decimals: 2,
      color: '#9333ea',
      mode: 'jitter',
      keys: ['زمان پاشش', 'پاشش', 'انژکتور', 'سوزن', 'inj']
    },
    {
      id: 'throttle',
      nameFa: 'زاویه دریچه گاز (TPS)',
      shortFa: 'دریچه گاز',
      unit: '°',
      minY: 0, maxY: 12,
      normMin: 2.0, normMax: 4.0,
      base: 3.1, amp: 0.12, decimals: 1,
      color: '#0d9488',
      mode: 'jitter',
      keys: ['دریچه گاز', 'دریچه', 'زاویه دریچه', 'tps', 'پدال']
    },
    {
      id: 'o2_1',
      nameFa: 'سنسور اکسیژن ۱ (O2_1)',
      shortFa: 'اکسیژن ۱',
      unit: 'V',
      minY: 0.0, maxY: 1.0,
      normMin: 0.15, normMax: 0.85,
      base: 0.48, amp: 0.34, decimals: 2,
      color: '#d97706',
      mode: 'sine',
      keys: ['اکسیژن ۱', 'اکسیژن 1', 'لامبدا ۱', 'لامبدا 1', 'o2_1', 'اکسیژن بالا', 'سنسور اکسیژن']
    },
    {
      id: 'o2_2',
      nameFa: 'سنسور اکسیژن ۲ (O2_2)',
      shortFa: 'اکسیژن ۲',
      unit: 'V',
      minY: 0.0, maxY: 1.0,
      normMin: 0.60, normMax: 0.78,
      base: 0.68, amp: 0.025, decimals: 2,
      color: '#7c3aed',
      mode: 'drift',
      keys: ['اکسیژن ۲', 'اکسیژن 2', 'لامبدا ۲', 'لامبدا 2', 'o2_2', 'اکسیژن پایین', 'کاتالیزور']
    },
    {
      id: 'spark_adv',
      nameFa: 'آوانس جرقه (SPARK)',
      shortFa: 'آوانس جرقه',
      unit: '°',
      minY: 0, maxY: 18,
      normMin: 4.0, normMax: 10.0,
      base: 7.2, amp: 0.9, decimals: 1,
      color: '#dc2626',
      mode: 'jitter',
      keys: ['آوانس', 'ادونس', 'جرقه', 'spark', 'advance']
    },
    {
      id: 'stepper',
      nameFa: 'گام استپر موتور (ISC)',
      shortFa: 'گام استپر',
      unit: 'step',
      minY: 0, maxY: 80,
      normMin: 25, normMax: 45,
      base: 34, amp: 2.2, decimals: 0,
      color: '#4f46e5',
      mode: 'jitter',
      keys: ['استپر', 'گام استپر', 'isc', 'ساسات']
    },
    {
      id: 'iat',
      nameFa: 'دمای هوای ورودی (IAT)',
      shortFa: 'دمای هوا',
      unit: '°C',
      minY: 10, maxY: 70,
      normMin: 22, normMax: 48,
      base: 34.2, amp: 0.4, decimals: 1,
      color: '#0891b2',
      mode: 'drift',
      keys: ['دمای هوا', 'هوای ورودی', 'iat']
    },
    {
      id: 'stft',
      nameFa: 'تصحیح کوتاه‌مدت سوخت (STFT)',
      shortFa: 'تصحیح کوتاه‌مدت',
      unit: '%',
      minY: -25, maxY: 25,
      normMin: -8, normMax: 8,
      base: 1.8, amp: 1.6, decimals: 1,
      color: '#2563eb',
      mode: 'jitter',
      keys: ['تصحیح کوتاه', 'stft', 'فیدبک سوخت']
    },
    {
      id: 'ltft',
      nameFa: 'تصحیح بلندمدت سوخت (LTFT)',
      shortFa: 'تصحیح بلندمدت',
      unit: '%',
      minY: -25, maxY: 25,
      normMin: -8, normMax: 8,
      base: 2.4, amp: 0.25, decimals: 1,
      color: '#1d4ed8',
      mode: 'drift',
      keys: ['تصحیح بلند', 'ltft']
    },
    {
      id: 'fuel_press',
      nameFa: 'فشار ریل سوخت (FRP)',
      shortFa: 'فشار ریل',
      unit: 'bar',
      minY: 2.0, maxY: 5.0,
      normMin: 3.2, normMax: 3.8,
      base: 3.52, amp: 0.06, decimals: 2,
      color: '#0d9488',
      mode: 'jitter',
      keys: ['فشار ریل', 'ریل سوخت', 'فشار بنزین', 'frp']
    },
    {
      id: 'fan_duty',
      nameFa: 'درصد عملکرد فن رادیاتور (FAN)',
      shortFa: 'عملکرد فن',
      unit: '%',
      minY: 0, maxY: 100,
      normMin: 0, normMax: 100,
      base: 48, amp: 2.5, decimals: 0,
      color: '#0284c7',
      mode: 'drift',
      keys: ['دور فن', 'فن رادیاتور', 'وضعیت فن', 'fan']
    },
    {
      id: 'engine_load',
      nameFa: 'بار محاسبه‌شده موتور (LOAD)',
      shortFa: 'بار موتور',
      unit: '%',
      minY: 0, maxY: 100,
      normMin: 18, normMax: 32,
      base: 24.6, amp: 1.4, decimals: 1,
      color: '#7c3aed',
      mode: 'jitter',
      keys: ['بار موتور', 'load', 'لود موتور']
    },
    {
      id: 'knock_ret',
      nameFa: 'پس‌زدن جرقه / ناک (KNOCK)',
      shortFa: 'سنسور ناک',
      unit: '°',
      minY: 0, maxY: 12,
      normMin: 0, normMax: 2.5,
      base: 0.4, amp: 0.35, decimals: 1,
      color: '#e11d48',
      mode: 'jitter',
      keys: ['ناک', 'کوبش', 'knock']
    },
    {
      id: 'cam_phase',
      nameFa: 'فاز میل‌سوپاپ / تایمینگ (VVT)',
      shortFa: 'فاز تایمینگ',
      unit: '°',
      minY: -10, maxY: 25,
      normMin: -2.0, normMax: 4.0,
      base: 0.8, amp: 0.45, decimals: 1,
      color: '#059669',
      mode: 'jitter',
      keys: ['تایمینگ', 'میل‌سوپاپ', 'cvvt', 'vvt']
    },
    {
      id: 'cat_temp',
      nameFa: 'دمای کاتالیزور (CAT_T)',
      shortFa: 'دمای کاتالیست',
      unit: '°C',
      minY: 200, maxY: 850,
      normMin: 380, normMax: 680,
      base: 468, amp: 6, decimals: 0,
      color: '#ea580c',
      mode: 'drift',
      keys: ['دمای کاتالیزور', 'دمای کاتالیست', 'cat_t']
    },
    {
      id: 'alt_load',
      nameFa: 'بار و درصد شارژ دینام (ALT)',
      shortFa: 'بار دینام',
      unit: '%',
      minY: 0, maxY: 100,
      normMin: 25, normMax: 65,
      base: 39, amp: 1.8, decimals: 0,
      color: '#15803d',
      mode: 'jitter',
      keys: ['بار دینام', 'شارژ دینام', 'alt']
    },
    {
      id: 'crank_drop',
      nameFa: 'افت ولتاژ حین استارت (CRANK)',
      shortFa: 'ولتاژ استارت',
      unit: 'V',
      minY: 8.5, maxY: 13.5,
      normMin: 10.0, normMax: 11.8,
      base: 10.9, amp: 0.14, decimals: 2,
      color: '#be123c',
      mode: 'jitter',
      keys: ['ولتاژ استارت', 'افت استارت', 'crank']
    },
    {
      id: 'clutch_slip',
      nameFa: 'شاخص لغزش صفحه کلاچ (SLIP)',
      shortFa: 'لغزش کلاچ',
      unit: '%',
      minY: 0, maxY: 20,
      normMin: 0, normMax: 4.0,
      base: 1.2, amp: 0.25, decimals: 1,
      color: '#0f766e',
      mode: 'jitter',
      keys: ['لغزش کلاچ', 'صفحه کلاچ', 'clutch']
    },
    {
      id: 'pedal_pos',
      nameFa: 'موقعیت پدال گاز (APP)',
      shortFa: 'پدال گاز',
      unit: '%',
      minY: 0, maxY: 100,
      normMin: 0, normMax: 100,
      base: 0.4, amp: 0.2, decimals: 1,
      color: '#0369a1',
      mode: 'jitter',
      keys: ['پدال گاز', 'پتانسیومتر پدال', 'app']
    },
    {
      id: 'canister_duty',
      nameFa: 'درصد باز بودن شیر کنیستر (EVAP)',
      shortFa: 'شیر کنیستر',
      unit: '%',
      minY: 0, maxY: 100,
      normMin: 0, normMax: 45,
      base: 14, amp: 1.6, decimals: 0,
      color: '#0e7490',
      mode: 'jitter',
      keys: ['کنیستر', 'evap', 'بخار بنزین']
    },
    {
      id: 'o2_heater',
      nameFa: 'جریان گرمکن سنسور اکسیژن (HTR)',
      shortFa: 'گرمکن اکسیژن',
      unit: 'A',
      minY: 0, maxY: 2.5,
      normMin: 0.6, normMax: 1.4,
      base: 0.94, amp: 0.04, decimals: 2,
      color: '#b45309',
      mode: 'jitter',
      keys: ['گرمکن اکسیژن', 'هیتر اکسیژن', 'o2_heater']
    }
  ],

  /* Authentic Tuning & O2-2 Delete Scenario Data (Tier 3 Pre-Tune Health Gate) */
  tuningData: {
    backupFile: 'ORI_TU5_ME17_CAL_V22_2026.bin',
    backupHash: 'SHA256: 9f4c...e81a',
    tunedFile: 'TUN_TU5_ME17_STG1_O2OFF_FAN91.bin',
    detectedDtcs: [
      { code: 'P0420', state: 'دائم', desc: 'کاهش راندمان کاتالیزور (Catalyst Efficiency Below Threshold)' },
      { code: 'P0136', state: 'دائم', desc: 'خطای مدار سنسور اکسیژن پایین‌دست (Bank 1 Sensor 2)' }
    ],
    whyNeeded: 'سنسور اکسیژن ۱ (بالادست) برای تنظیم مخلوط سوخت و هوا حیاتی است و دست‌نخورده باقی می‌ماند؛ اما سنسور اکسیژن ۲ (پایین‌دست) صرفاً راندمان کاتالیزور را پایش می‌کند. به دلیل تخلیه/افت راندمان کاتالیزور و خطای دائم P0420/P0136، حذف نرم‌افزاری سنسور دوم به همراه تیونینگ ایمن (کاهش دمای فن و رفع کپ دریچه گاز) از روشن شدن مجدد چراغ چک جلوگیری می‌کند.',
    healthGate: [
      { name: 'ولتاژ باتری و تغذیه پایدار', val: '13.2 V', req: 'حداقل 12.5 V', ok: true },
      { name: 'پایداری ارتباط دانگل (CAN Link)', val: 'پایدار (0% خطا)', req: 'بدون قطع‌شدگی', ok: true },
      { name: 'سلامت سنسور اکسیژن ۱ (بالادست)', val: 'فعال / حلقه بسته', req: 'الزامی برای تنظیم سوخت', ok: true },
      { name: 'سلامت موتور و نبود خطای بحرانی دیگر', val: 'فقط P0420/P0136', req: 'نبود خطای مپ/جرقه/دما', ok: true },
      { name: 'بکاپ کامل فایل فابریک (Stock Backup)', val: 'ذخیره شد ✓', req: 'امکان بازگشت کامل', ok: true }
    ],
    calChanges: [
      { item: 'پایش سنسور اکسیژن ۲ و خطاهای P0420 / P0136', before: 'فعال (چراغ چک روشن)', after: 'حذف نرم‌افزاری تمیز (O2_1 کاملاً فعال)' },
      { item: 'دمای روشن شدن فن کند / تند', before: '96°C / 105°C', after: '91°C / 98°C (کاهش فشار حرارتی)' },
      { item: 'پاسخ دریچه گاز برقی (Throttle Map)', before: 'تأخیر اولیه (کپ شروع حرکت)', after: 'اصلاح شیب پاسخ برای شتاب نرم‌تر' },
      { item: 'جدول آوانس جرقه و سوخت', before: 'کالیبراسیون فابریک', after: 'بهینه‌سازی ایمن برای بنزین داخلی (بدون ناک)' }
    ]
  },

  intentRules: [
    { id: 'tuning_o2_delete', keys: ['تیون', 'ریمپ', 'دانلود', 'حذف سنسور', 'حذف اکسیژن', 'اکسیژن دوم', 'کاتالیزور', 'p0420', 'دمای فن'] },
    { id: 'compress_test', keys: ['کمپرس', 'ریپ', 'تک کار', 'تک‌کار', 'تککار', 'سه کار', 'میس فایر', 'p0302'] },
    { id: 'smart_checkup', keys: ['چکاپ', 'چک اپ', 'سلامت موتور', 'وضعیت موتور', 'چکاب'] },
    { id: 'high_consumption', keys: ['مصرف', 'بنزین خام', 'بوی بنزین', 'جابهجا', 'سوکت'] },
    { id: 'check_engine', keys: ['چراغ چک', 'کد خطا', 'خطاها', 'خطای', 'dtc', 'چک روشن'] }
  ]
};
