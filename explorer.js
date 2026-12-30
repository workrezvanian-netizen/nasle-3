// Companion welcome panel (inside #screenAgent) + Interactive Vehicle Explorer
// (moved from Notch Tab 2 into #screenCheckup!).
// Coordinates are percentages of each image, independent of screen size.
(() => {
  const el = id => document.getElementById(id);
  const agent = el('screenAgent');
  if (new URLSearchParams(location.search).get('preview') === 'assistant') return;
  const tabs = el('assistantTabs');
  const companion = el('companionPanel');
  const vehicle = el('vehiclePanel');
  const checkupScreen = el('screenCheckup');
  const stage = el('scanStage');
  const car = el('scanCar');
  const part = el('scanPart');
  const macro = el('scanMacro');
  const labels = el('scanLabels');
  const lines = stage?.querySelector('svg');
  const homeTitle = el('scanTitle')?.textContent || 'کدوم بخش رو بررسی کنیم؟';
  const sheet = el('voiceSheet');
  const back = el('wholeCar');
  const backArrowSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg>';
  const inspect = el('runInspection');
  const toggleShutterBtn = el('toggleShutter');
  const shutterBody = el('shutterBody');
  const shutterCountPill = el('shutterCountPill');
  const paramCountEl = el('paramCount');
  const actCountEl = el('actCount');
  const suggestedParamsList = el('suggestedParamsList');
  const suggestedActuatorsList = el('suggestedActuatorsList');
  const runAllParamsBtn = el('runAllSuggestedParams');
  const ideas = el('agentWelcome').querySelector('.tasks');
  const starters = new Map([...ideas.children].map(b => [b.dataset.starter, b]));
  const prompts = {
    check_engine: 'چرا چراغ چکم روشن شده؟',
    high_consumption: 'مصرف بنزینم زیاد شده',
    smart_checkup: 'یه چکاپ کامل بگیر',
    tuning_o2_delete: 'تیون بزن و سنسور اکسیژن ۲ رو حذف کن',
    live_rpm: 'دور موتور رو نشونم بده',
    water_temp: 'الان دمای آب چنده؟',
    compress_test: 'کمپرس سیلندرها رو تست کن'
  };

  // Categorized real NegarKhodro diagnostic items across 6 subsystems + 24 sub-parts,
  // each equipped with tailored Live Parameter suggestions & Safe Actuator Tests.
  const sections = [
    {
      id:'live_rpm', x:48, y:29, tile:1,
      label:'هوا و دور آرام',
      sub:'نشتی هوا، مپ، دریچه گاز، استپر',
      title:'هوا، دریچه گاز و دور آرام',
      action:'بررسی سیستم هوا و دور آرام',
      params:['rpm', 'map', 'throttle', 'stepper'],
      actuators:[
        {name:'تست حرکت استپر موتور (باز و بسته)', code:'IO_IAC_SWEEP', precond:'سوئیچ باز / دور آرام', feedback:'استپر موتور در کل بازه ۰ تا ۶۰ گام بدون گیرکردگی حرکت کرد.'},
        {name:'کالیبراسیون و تست دریچه گاز برقی', code:'IO_ETC_LEARN', precond:'سوئیچ باز، موتور خاموش', feedback:'صفحه دریچه گاز برقی تا ۹۸٪ باز و مجدداً روی نقطه صفر تثبیت شد.'},
        {name:'تست شیر برقی کنیستر (EVAP)', code:'IO_EVAP_VALVE', precond:'دور آرام پایدار', feedback:'پالس شیر برقی کنیستر فعال شد و صدای کلیک/تغییر خلاء تأیید گردید.'}
      ],
      parts:[
        {
          label:'استپر موتور', x:84, y:31,
          note:'بررسی عملکرد استپر موتور و پایداری دور آرام.',
          channels:'stepper,rpm', action:'بررسی استپر موتور',
          params:['stepper', 'rpm', 'ect', 'map'],
          actuators:[
            {name:'حرکت گام‌به‌گام استپر (۰ تا ۶۰ گام)', code:'IO_IAC_STEP', precond:'موتور در دور آرام', feedback:'دور موتور متناسب با تغییر گام استپر از ۷۸۰ به ۱۲۵۰ RPM افزایش یافت.'},
            {name:'تست پایداری دور آرام و ساسات', code:'IO_IDLE_TARGET', precond:'دمای آب نرمال', feedback:'کنترلر دور آرام نوسان را در کمتر از ۲ ثانیه به محدوده ±۱۵ RPM تثبیت کرد.'},
            {name:'ریست حافظه تطبیقی استپر موتور', code:'IO_IAC_RESET', precond:'سوئیچ باز، موتور خاموش', feedback:'مقادیر تطبیقی گام استپر با موفقیت ریست و روی مقدار مرجع ذخیره شد.'}
          ]
        },
        {
          label:'سنسور فشار منیفولد', x:54, y:17,
          note:'پایش فشار منیفولد ورودی (MAP) در مقایسه با بازه سالم.',
          channels:'map', action:'بررسی سنسور مپ',
          params:['map', 'iat', 'rpm', 'engine_load'],
          actuators:[
            {name:'تست شیر کنیستر و بررسی تغییر خلاء', code:'IO_EVAP_VACUUM', precond:'دور آرام پایدار', feedback:'با باز شدن شیر کنیستر تغییر ۱.۸ kPa در فشار منیفولد ثبت و تأیید شد.'},
            {name:'پایش پاسخ مپ حین پالس استپر', code:'IO_IAC_MAP_CHECK', precond:'موتور در دور آرام', feedback:'سنسور مپ بدون تأخیر به تغییر حجم هوای ورودی واکنش نشان داد.'}
          ]
        },
        {
          label:'دریچه گاز', x:78, y:51,
          note:'بررسی زاویه و عملکرد دریچه گاز در کنار دور موتور.',
          channels:'throttle,rpm', action:'بررسی دریچه گاز',
          params:['throttle', 'pedal_pos', 'rpm', 'engine_load'],
          actuators:[
            {name:'تست باز و بسته شدن دریچه گاز برقی', code:'IO_ETC_SWEEP', precond:'سوئیچ باز، موتور خاموش', feedback:'زاویه دریچه گاز به نرمی از ۲.۱° تا ۸۴° حرکت کرد و خطای پتانسیومتر نداشت.'},
            {name:'آموزش مجدد دریچه گاز (Adaptation)', code:'IO_ETC_ADAPT', precond:'سوئیچ باز ۱۰ ثانیه بدون پدال', feedback:'نقاط انتهایی بسته و باز دریچه گاز در حافظه ECU ذخیره شد.'},
            {name:'تست رله تغذیه موتور دریچه گاز', code:'IO_ETC_RELAY', precond:'سوئیچ باز', feedback:'ولتاژ تغذیه موتور DC دریچه گاز پایدار و جریان کشی نرمال است.'}
          ]
        },
        {
          label:'نشتی هوا', x:29, y:62,
          note:'تشخیص نشتی هوا در مسیر منیفولد ورودی و خلاء موتور.',
          scenario:'smart_checkup', action:'بررسی نشتی هوا',
          params:['map', 'stft', 'ltft', 'stepper'],
          actuators:[
            {name:'بستن کامل شیر کنیستر (ایزوله خلاء)', code:'IO_EVAP_CLOSE', precond:'دور آرام گرم', feedback:'شیر کنیستر به‌صورت کامل بسته شد؛ فشار مپ جهت بررسی نشتی ایزوله است.'},
            {name:'کاهش گام استپر جهت تست مکش اضافی', code:'IO_IAC_LEAK_TEST', precond:'دور آرام پایدار', feedback:'با کاهش گام استپر افت دور موتور طبیعی بود و مکش کنترل‌شده تأیید شد.'}
          ]
        }
      ]
    },
    {
      id:'check_engine', x:32, y:43, tile:2,
      label:'چراغ چک و اگزوز',
      sub:'سنسور اکسیژن، گرفتگی کاتالیست',
      title:'چراغ چک، سنسور اکسیژن و کاتالیست',
      action:'بررسی چراغ چک و خطاها',
      params:['o2_1', 'o2_2', 'stft', 'cat_temp'],
      actuators:[
        {name:'تست روشن و خاموش کردن چراغ چک (MIL)', code:'IO_MIL_LAMP', precond:'سوئیچ باز', feedback:'چراغ چک پشت‌آمپر ۳ مرتبه چشمک زد و فرمان خط فرمان MIL تأیید شد.'},
        {name:'تست مدار گرمکن سنسور اکسیژن ۱', code:'IO_O2_HTR1', precond:'موتور در دور آرام', feedback:'جریان گرمکن اکسیژن بالادست ۰.۹۴ آمپر ثبت شد و قطعی مدار ندارد.'},
        {name:'تست مدار گرمکن سنسور اکسیژن ۲', code:'IO_O2_HTR2', precond:'موتور در دور آرام', feedback:'مدار گرمکن اکسیژن پایین‌دست با موفقیت فعال و پاسخ ECU مثبت بود.'}
      ],
      parts:[
        {
          label:'تیونینگ و حذف اکسیژن ۲', x:82, y:37,
          note:'دروازه سلامت پیش از تیونینگ و حذف نرم‌افزاری سنسور اکسیژن ۲.',
          scenario:'tuning_o2_delete', action:'تیونینگ و حذف اکسیژن ۲',
          params:['o2_2', 'o2_1', 'battery', 'spark_adv'],
          actuators:[
            {name:'تست چراغ چک (MIL) پیش از تیونینگ', code:'IO_MIL_LAMP', precond:'سوئیچ باز', feedback:'عملکرد چراغ چک پشت‌آمپر پیش از تغییر کالیبراسیون تأیید شد.'},
            {name:'تست فعال‌سازی فن کند (آستانه جدید)', code:'IO_FAN_LOW', precond:'سوئیچ باز / دور آرام', feedback:'رله فن دور کند با تأخیر کمتر از ۰.۴ ثانیه فعال و تأیید شد.'},
            {name:'پاک‌سازی حافظه تطبیقی ECU', code:'IO_ECU_ADAPT_RST', precond:'سوئیچ باز، موتور خاموش', feedback:'جدول تطبیقی سوخت و جرقه برای شروع کالیبراسیون جدید ریست شد.'}
          ]
        },
        {
          label:'سنسور اکسیژن', x:20, y:42,
          note:'تست تخصصی سنسور اکسیژن بالادست و بررسی نوسان ولتاژ.',
          scenario:'check_engine', action:'تست سنسور اکسیژن',
          params:['o2_1', 'o2_heater', 'stft', 'inj_pw'],
          actuators:[
            {name:'فعال‌سازی گرمکن سنسور اکسیژن ۱', code:'IO_O2_HTR1', precond:'دور آرام پایدار', feedback:'گرمکن المنت فعال شد و جریان پایدار ۰.۹۴A بدون خطای اتصال کوتاه ثبت شد.'},
            {name:'پالس غنی‌سازی کوتاه (واکنش لامبدا)', code:'IO_FUEL_ENRICH', precond:'دمای آب بالای ۸۰°C', feedback:'ولتاژ سنسور اکسیژن در واکنش به پالس غنی‌سازی به ۰.۸۲V رسید.'}
          ]
        },
        {
          label:'گرفتگی کاتالیست', x:59, y:56,
          note:'بررسی فشار برگشتی اگزوز و مقایسه سنسور اکسیژن ۱ و ۲.',
          channels:'o2_1,o2_2', action:'بررسی گرفتگی کاتالیست',
          params:['o2_1', 'o2_2', 'cat_temp', 'map'],
          actuators:[
            {name:'تست گرمکن سنسور اکسیژن پایین‌دست', code:'IO_O2_HTR2', precond:'موتور در دور آرام', feedback:'مدار گرمکن سنسور دوم سالم است و ولتاژ مرجع ۰.۶۸V پایدار ماند.'},
            {name:'تست پاسخ دمایی و اکسیژن کاتالیست', code:'IO_CAT_EFF_STEP', precond:'موتور گرم در دور آرام', feedback:'پایش تفاضل دامنه بین O2_1 و O2_2 انجام شد و پاسخ کنترلر مثبت بود.'}
          ]
        },
        {
          label:'چراغ چک', x:13, y:65,
          note:'خواندن کدهای خطای ECU، تحلیل علل احتمالی و راهکار رفع عیب.',
          scenario:'check_engine', action:'بررسی چراغ چک',
          params:['rpm', 'ect', 'o2_1', 'battery'],
          actuators:[
            {name:'تست روشن/خاموش چراغ چک (MIL)', code:'IO_MIL_LAMP', precond:'سوئیچ باز', feedback:'چراغ چک پشت‌آمپر به فرمان ECU پاسخ کامل داد.'},
            {name:'تست رله دوبل / رله اصلی ECU', code:'IO_MAIN_RELAY', precond:'سوئیچ باز، موتور خاموش', feedback:'رله اصلی با افت ولتاژ کمتر از ۰.۱V عمل کرد و مدار تغذیه سالم است.'},
            {name:'تست نشانگر اخطار پشت‌آمپر', code:'IO_CLUSTER_WARN', precond:'سوئیچ باز', feedback:'ارتباط CAN با صفحه کیلومتر و نشانگر خطا تأیید شد.'}
          ]
        }
      ]
    },
    {
      id:'smart_checkup', x:83, y:36, tile:4,
      label:'عملکرد، تغذیه و کلاچ',
      sub:'دینام و باتری، تایمینگ، AFR، کلاچ',
      title:'تغذیه، تایمینگ، عملکرد موتور و کلاچ',
      action:'شروع چکاپ هوشمند کامل',
      params:['battery', 'spark_adv', 'engine_load', 'cam_phase'],
      actuators:[
        {name:'تست جرقه کوئل سیلندرهای ۱ تا ۴', code:'IO_COIL_ALL', precond:'سوئیچ باز، موتور خاموش', feedback:'پالس تحریک اولیه کوئل‌ها ارسال و جریان شارژ کوئل سالم گزارش شد.'},
        {name:'تست رله کولر و بارگیری دینام', code:'IO_AC_LOAD_RELAY', precond:'دور آرام پایدار', feedback:'کلاچ کمپرسور درگیر شد و دینام ولتاژ شارژ را روی ۱۴.۰V حفظ کرد.'},
        {name:'تست شیر برقی تایمینگ (CVVT)', code:'IO_CVVT_SOL', precond:'موتور گرم در دور آرام', feedback:'شیر برقی CVVT با تغییر فاز کنترل‌شده واکنش نرمال نشان داد.'}
      ],
      parts:[
        {
          label:'تایمینگ موتور', x:88, y:34,
          note:'بررسی زمان‌بندی سوپاپ‌ها (ادونس / ریتارد تایمینگ) در چکاپ هوشمند.',
          scenario:'smart_checkup', action:'بررسی تایمینگ',
          params:['cam_phase', 'spark_adv', 'map', 'rpm'],
          actuators:[
            {name:'تست شیر برقی CVVT (تغییر فاز سوپاپ)', code:'IO_CVVT_SOL', precond:'موتور گرم، فشار روغن نرمال', feedback:'فاز میل‌سوپاپ با فرمان PWM به نرمی جابه‌جا شد و گیرکردگی ندارد.'},
            {name:'بررسی همگام‌سازی سنسور میل‌لنگ/سوپاپ', code:'IO_CAM_CRANK_SYNC', precond:'موتور در دور آرام', feedback:'همگام‌سازی سیگنال CKP/CMP بدون خطای پرش دنده تأیید شد.'}
          ]
        },
        {
          label:'نوسان دور، بار موتور و AFR', x:37, y:25,
          note:'تحلیل نوسان دور موتور، بار اضافی موتور و نسبت هم‌ارزی سوخت و هوا.',
          scenario:'smart_checkup', action:'بررسی عملکرد موتور',
          params:['rpm', 'engine_load', 'o2_1', 'knock_ret'],
          actuators:[
            {name:'تست جرقه کوئل ۱ و ۴', code:'IO_COIL_14', precond:'سوئیچ باز، موتور خاموش', feedback:'مدار سیم‌پیچ اولیه کوئل ۱ و ۴ بدون خطای اتصال کوتاه فعال شد.'},
            {name:'تست جرقه کوئل ۲ و ۳', code:'IO_COIL_23', precond:'سوئیچ باز، موتور خاموش', feedback:'مدار سیم‌پیچ اولیه کوئل ۲ و ۳ با پاسخ مثبت ECU تأیید شد.'},
            {name:'قطع موقت کمپرسور کولر (تست بار)', code:'IO_AC_CLUTCH', precond:'دور آرام پایدار', feedback:'بار موتور پس از قطع کمپرسور ۴.۲٪ کاهش یافت و عملکرد طبیعی است.'}
          ]
        },
        {
          label:'سیستم تغذیه (دینام و باتری)', x:82, y:59,
          note:'ارزیابی سلامت باتری، افت ولتاژ استارت و عملکرد شارژ دینام.',
          channels:'battery,rpm', action:'بررسی دینام و باتری',
          params:['battery', 'alt_load', 'crank_drop', 'rpm'],
          actuators:[
            {name:'تست چراغ اخطار شارژ باتری', code:'IO_BAT_LAMP', precond:'سوئیچ باز', feedback:'چراغ باتری پشت‌آمپر به فرمان ECU روشن و خاموش شد.'},
            {name:'تست بارگیری دینام (روشن کردن فن تند)', code:'IO_ALT_LOAD_TEST', precond:'موتور در دور آرام', feedback:'تحت بار الکتریکی بالا ولتاژ شارژ دینام روی ۱۳.۸۵V پایدار ماند.'},
            {name:'تست رله اصلی تغذیه ECU', code:'IO_MAIN_RELAY', precond:'سوئیچ باز', feedback:'تغذیه اصلی ECU پایدار و بدون افت ولتاژ در مسیر سیم‌کشی است.'}
          ]
        },
        {
          label:'تست صفحه کلاچ (قابل انجام)', x:34, y:65,
          note:'ارزیابی وضعیت سلامت و لغزش صفحه کلاچ (قابلیت قابل انجام).',
          scenario:'smart_checkup', action:'تست صفحه کلاچ',
          params:['clutch_slip', 'rpm', 'engine_load', 'throttle'],
          actuators:[
            {name:'تست کلید پدال کلاچ (Clutch Switch)', code:'IO_CLUTCH_SW', precond:'سوئیچ باز، فشردن پدال کلاچ', feedback:'تغییر وضعیت کلید پدال کلاچ از رها به فشرده توسط ECU ثبت شد.'},
            {name:'تست صحت سیگنال سرعت خودرو (VSS)', code:'IO_VSS_CHECK', precond:'سوئیچ باز', feedback:'مدار سنسور سرعت برای محاسبه نسبت دور و لغزش کلاچ آماده است.'}
          ]
        }
      ]
    },
    {
      id:'compress_test', x:18, y:50, tile:5,
      label:'تعادل کمپرس',
      sub:'وضعیت خوب، ضعیف یا دارای مشکل',
      title:'تست تعادل کمپرس موتور',
      action:'ارزیابی تعادل کمپرس',
      params:['crank_drop', 'rpm', 'map', 'spark_adv'],
      actuators:[
        {name:'قطع پاشش سوخت حین استارت (Clear Flood)', code:'IO_INJ_CUT_ALL', precond:'موتور خاموش، آماده استارت', feedback:'پاشش هر ۴ انژکتور به‌طور موقت برای تست کمپرس غیرفعال شد.'},
        {name:'تست تعادل سیلندرها (قطع نوبتی)', code:'IO_CYL_BALANCE', precond:'موتور گرم در دور آرام', feedback:'قطع نوبتی سیلندرها اجرا و میزان افت دور هر سیلندر مقایسه شد.'}
      ],
      parts:[
        {
          label:'سیلندر ۳', x:56, y:31,
          note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.',
          params:['crank_drop', 'rpm', 'inj_pw', 'knock_ret'],
          actuators:[
            {name:'تست قطع انژکتور سیلندر ۳', code:'IO_CUT_INJ_3', precond:'موتور گرم در دور آرام', feedback:'انژکتور سیلندر ۳ به مدت ۳ ثانیه قطع شد و افت دور موتور ثبت گردید.'},
            {name:'تست تحریک کوئل سیلندر ۳', code:'IO_COIL_3', precond:'سوئیچ باز، موتور خاموش', feedback:'مدار جرقه سیلندر ۳ با پالس استاندارد فعال و تأیید شد.'}
          ]
        },
        {
          label:'سیلندر ۱', x:22, y:36,
          note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.',
          params:['crank_drop', 'rpm', 'inj_pw', 'spark_adv'],
          actuators:[
            {name:'تست قطع انژکتور سیلندر ۱', code:'IO_CUT_INJ_1', precond:'موتور گرم در دور آرام', feedback:'انژکتور سیلندر ۱ قطع شد و میزان مشارکت احتراق سیلندر ۱ اندازه‌گیری شد.'},
            {name:'تست تحریک کوئل سیلندر ۱', code:'IO_COIL_1', precond:'سوئیچ باز، موتور خاموش', feedback:'مدار کوئل جرقه سیلندر ۱ سالم و بدون قطعی است.'}
          ]
        },
        {
          label:'سیلندر ۴', x:75, y:43,
          note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.',
          params:['crank_drop', 'rpm', 'inj_pw', 'map'],
          actuators:[
            {name:'تست قطع انژکتور سیلندر ۴', code:'IO_CUT_INJ_4', precond:'موتور گرم در دور آرام', feedback:'انژکتور سیلندر ۴ به‌صورت کنترل‌شده قطع و افت دور ثبت گردید.'},
            {name:'تست تحریک کوئل سیلندر ۴', code:'IO_COIL_4', precond:'سوئیچ باز، موتور خاموش', feedback:'پالس تحریک کوئل سیلندر ۴ با پاسخ مثبت ECU تأیید شد.'}
          ]
        },
        {
          label:'سیلندر ۲', x:39, y:45,
          note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.',
          params:['crank_drop', 'rpm', 'inj_pw', 'knock_ret'],
          actuators:[
            {name:'تست قطع انژکتور سیلندر ۲', code:'IO_CUT_INJ_2', precond:'موتور گرم در دور آرام', feedback:'انژکتور سیلندر ۲ قطع شد؛ افت دور کمتر از میانگین (نیازمند بررسی سیلندر ۲).'},
            {name:'تست تحریک کوئل سیلندر ۲', code:'IO_COIL_2', precond:'سوئیچ باز، موتور خاموش', feedback:'مدار الکتریکی کوئل سیلندر ۲ سالم و آماده جرقه‌زنی است.'}
          ]
        }
      ]
    },
    {
      id:'high_consumption', x:74, y:56, tile:3,
      label:'سوخت‌رسانی و مصرف',
      sub:'انژکتور، فشار ریل، مصرف سوخت',
      title:'سیستم سوخت‌رسانی و مصرف سوخت',
      action:'بررسی سیستم سوخت و مصرف',
      params:['inj_pw', 'fuel_press', 'stft', 'ltft'],
      actuators:[
        {name:'تست رله و پمپ بنزین (پریم ۵ ثانیه‌ای)', code:'IO_FUEL_PUMP', precond:'سوئیچ باز، موتور خاموش', feedback:'پمپ بنزین به مدت ۵ ثانیه فعال شد و فشار ریل به ۳.۵۲ بار رسید.'},
        {name:'تست پاشش تک‌تک سوزن‌های انژکتور', code:'IO_INJ_PULSE', precond:'سوئیچ باز، موتور خاموش', feedback:'صدای کلیک هر ۴ سوزن انژکتور به‌صورت منظم و هم‌امپدانس تأیید شد.'},
        {name:'تست شیر برقی کنیستر (بخار بنزین)', code:'IO_EVAP_VALVE', precond:'دور آرام پایدار', feedback:'شیر برقی کنیستر باز و بسته شد و نشتی دائمی بخار سوخت مشاهده نشد.'}
      ],
      parts:[
        {
          label:'فشار ریل سوخت', x:78, y:13,
          note:'بررسی عملکرد سیستم سوخت‌رسانی و فشار ریل در کنار فشار منیفولد.',
          channels:'inj_pw,map', action:'بررسی فشار ریل سوخت',
          params:['fuel_press', 'inj_pw', 'map', 'stft'],
          actuators:[
            {name:'فعال‌سازی رله پمپ برای فشارسازی ریل', code:'IO_FUEL_PUMP', precond:'سوئیچ باز، موتور خاموش', feedback:'فشار ریل سوخت در ۲ ثانیه به ۳.۵ بار رسید و پایدار ماند.'},
            {name:'تست حفظ فشار پس از توقف پمپ', code:'IO_RAIL_HOLD', precond:'پس از خاموش شدن پمپ', feedback:'افت فشار ریل پس از توقف پمپ در محدوده مجاز (کمتر از ۰.۱ بار) بود.'}
          ]
        },
        {
          label:'سیستم سوخت‌رسانی کامل', x:32, y:50,
          note:'ارزیابی یکپارچه پمپ بنزین، فشار ریل و کنترل پاشش در چکاپ هوشمند.',
          scenario:'smart_checkup', action:'بررسی کامل سوخت‌رسانی',
          params:['fuel_press', 'battery', 'inj_pw', 'ltft'],
          actuators:[
            {name:'تست رله پمپ بنزین (روشن/خاموش)', code:'IO_FUEL_PUMP', precond:'سوئیچ باز، موتور خاموش', feedback:'رله و موتور پمپ بنزین با جریان استاندارد و صدای یکنواخت عمل کردند.'},
            {name:'تست شیر برقی کنیستر (EVAP)', code:'IO_EVAP_VALVE', precond:'دور آرام پایدار', feedback:'شیر کنیستر به پالس PWM پاسخ کامل داد.'},
            {name:'ریست حافظه تطبیقی سوخت (Fuel Trim)', code:'IO_FUEL_TRIM_RST', precond:'سوئیچ باز، موتور خاموش', feedback:'مقادیر تصحیح کوتاه‌مدت و بلندمدت سوخت با موفقیت روی صفر ریست شد.'}
          ]
        },
        {
          label:'انژکتورها', x:77, y:28,
          note:'پایش زمان پاشش و عملکرد سوزن‌های انژکتور به‌صورت زنده.',
          channels:'inj_pw', action:'بررسی انژکتورها',
          params:['inj_pw', 'stft', 'o2_1', 'rpm'],
          actuators:[
            {name:'تست پالس سوزن انژکتور ۱ و ۲', code:'IO_INJ_12', precond:'سوئیچ باز، موتور خاموش', feedback:'پالس ۵۰ میلی‌ثانیه‌ای به انژکتور ۱ و ۲ ارسال و مدار درایور تأیید شد.'},
            {name:'تست پالس سوزن انژکتور ۳ و ۴', code:'IO_INJ_34', precond:'سوئیچ باز، موتور خاموش', feedback:'پالس تحریک انژکتور ۳ و ۴ با پاسخ مثبت و بدون خطای مدار انجام شد.'},
            {name:'تست تعادل پاشش (قطع نوبتی)', code:'IO_CYL_BALANCE', precond:'موتور گرم در دور آرام', feedback:'مقایسه افت دور هر ۴ انژکتور جهت تشخیص سوزن ضعیف یا نشتی انجام شد.'}
          ]
        },
        {
          label:'مصرف سوخت (قابل انجام)', x:52, y:77,
          note:'بررسی علت افزایش مصرف سوخت و تحلیل پارامترهای سوخت و هوا (قابل انجام).',
          scenario:'high_consumption', action:'بررسی مصرف سوخت',
          params:['stft', 'ltft', 'inj_pw', 'canister_duty'],
          actuators:[
            {name:'تست شیر برقی کنیستر (رفع بوی بنزین)', code:'IO_EVAP_VALVE', precond:'موتور در دور آرام', feedback:'عملکرد باز و بسته شدن شیر کنیستر بررسی و نشتی بخار سوخت چک شد.'},
            {name:'تست گرمکن سنسور اکسیژن ۱', code:'IO_O2_HTR1', precond:'دور آرام پایدار', feedback:'گرمکن اکسیژن ۱ برای ورود سریع به حلقه بسته سوخت فعال و تأیید شد.'}
          ]
        }
      ]
    },
    {
      id:'water_temp', x:10, y:69, tile:0,
      label:'سیستم خنک‌کاری',
      sub:'دمای آب، فن و خنک‌کاری (قابل انجام)',
      title:'سیستم خنک‌کاری (قابل انجام)',
      action:'بررسی سیستم خنک‌کاری',
      params:['ect', 'fan_duty', 'battery', 'rpm'],
      actuators:[
        {name:'تست فن رادیاتور دور کند (Low Speed)', code:'IO_FAN_LOW', precond:'سوئیچ باز / دور آرام', feedback:'رله فن دور کند فعال شد و پروانه با دور نرمال به گردش درآمد.'},
        {name:'تست فن رادیاتور دور تند (High Speed)', code:'IO_FAN_HIGH', precond:'سوئیچ باز / دور آرام', feedback:'رله فن دور تند با حداکثر سرعت فعال و افت ولتاژ ۰.۳V نرمال ثبت شد.'},
        {name:'تست چراغ اخطار دمای بالای آب (STOP)', code:'IO_TEMP_LAMP', precond:'سوئیچ باز', feedback:'چراغ هشدار داغ کردن موتور روی صفحه کیلومتر با موفقیت تست شد.'}
      ],
      parts:[
        {
          label:'منبع انبساط', x:86, y:36,
          note:'پایش پایداری دمای مایع خنک‌کننده در دور آرام.',
          channels:'ect', action:'پایش دمای آب',
          params:['ect', 'fan_duty', 'rpm'],
          actuators:[
            {name:'فعال‌سازی فن دور کند برای کاهش دما', code:'IO_FAN_LOW', precond:'موتور در دور آرام', feedback:'فن دور کند روشن شد و روند افت دمای مایع خنک‌کننده آغاز گردید.'},
            {name:'تست چراغ هشدار داغ کردن (STOP)', code:'IO_TEMP_LAMP', precond:'سوئیچ باز', feedback:'نشانگر هشدار حرارت بالا در پشت‌آمپر سالم و فعال است.'}
          ]
        },
        {
          label:'سیستم خنک‌کاری (قابل انجام)', x:13, y:26,
          note:'بررسی کامل روند گرمایش موتور، ترموستات و عملکرد خنک‌کاری (قابل انجام).',
          channels:'ect,rpm', action:'بررسی سیستم خنک‌کاری',
          params:['ect', 'fan_duty', 'iat', 'rpm'],
          actuators:[
            {name:'تست فن رادیاتور دور کند (Low)', code:'IO_FAN_LOW', precond:'سوئیچ باز / دور آرام', feedback:'فن دور کند بدون لرزش و با پاسخ مثبت ECU فعال شد.'},
            {name:'تست فن رادیاتور دور تند (High)', code:'IO_FAN_HIGH', precond:'سوئیچ باز / دور آرام', feedback:'فن دور تند با جریان نرمال روشن شد و پس از ۴ ثانیه به حالت خودکار برگشت.'},
            {name:'تست رله کولر (درگیر شدن همزمان فن)', code:'IO_AC_CLUTCH', precond:'دور آرام پایدار', feedback:'با فعال‌سازی فرمان کولر، فن رادیاتور همزمان وارد مدار شد.'}
          ]
        },
        {
          label:'سنسور دمای آب', x:76, y:64,
          note:'نمایش زنده دمای مایع خنک‌کننده و مقایسه با بازه نرمال.',
          channels:'ect', action:'نمودار دمای آب',
          params:['ect', 'iat', 'inj_pw', 'stepper'],
          actuators:[
            {name:'تست حرکت آمپر آب پشت‌آمپر', code:'IO_ECT_GAUGE', precond:'سوئیچ باز', feedback:'عقربه آمپر آب به‌طور کامل از سرد تا گرم حرکت کرد و دقیق است.'},
            {name:'تست چراغ اخطار دمای آب', code:'IO_TEMP_LAMP', precond:'سوئیچ باز', feedback:'مدار اخطار دمای بیش از حد آب در صفحه کیلومتر تأیید شد.'}
          ]
        },
        {
          label:'فن رادیاتور', x:44, y:51,
          note:'پایش دمای آب و ولتاژ باتری در لحظه عملکرد فن رادیاتور.',
          channels:'ect,battery', action:'بررسی فن رادیاتور',
          params:['fan_duty', 'ect', 'battery', 'alt_load'],
          actuators:[
            {name:'فعال‌سازی رله فن دور کند (Low Speed)', code:'IO_FAN_LOW', precond:'سوئیچ باز / دور آرام', feedback:'رله دور کند و مقاومت فن سالم هستند؛ گردش پروانه تأیید شد.'},
            {name:'فعال‌سازی رله فن دور تند (High Speed)', code:'IO_FAN_HIGH', precond:'سوئیچ باز / دور آرام', feedback:'رله دور تند فعال شد و دور حداکثری فن بدون افت ولتاژ شدید کار کرد.'},
            {name:'تست رله سوم و مقاومت فن رادیاتور', code:'IO_FAN_RES', precond:'سوئیچ باز', feedback:'تست سوئیچینگ رله‌های فن بدون ثبت خطای مدار باز تکمیل شد.'}
          ]
        }
      ]
    }
  ];
  for (const section of sections) {
    const source = starters.get(section.id);
    if (!section.label && source) section.label = source.querySelector('strong').textContent;
    if (source) section.icon = source.querySelector('.task-icon');
  }
  let current = null;
  let selected = null;
  let secondSet = false;
  let shutterOpen = true;
  let shutterTimer = null;
  let markerTrackRaf = null;
  let currentParamIds = [];

  const toFaNum = n => Number(n).toLocaleString('fa-IR');
  function lookupParamDef(id) {
    return window.PHASE1_DATA?.liveParamsCatalog?.find(p => p.id === id) || null;
  }

  // Smoothly keep SVG leader lines synchronized while the roller-shutter resizes #scanStage
  function trackMarkersDuringShutter(durationMs = 540) {
    if (markerTrackRaf) cancelAnimationFrame(markerTrackRaf);
    const start = performance.now();
    const tick = (now) => {
      placeMarkers();
      if (now - start < durationMs) {
        markerTrackRaf = requestAnimationFrame(tick);
      } else {
        markerTrackRaf = null;
      }
    };
    markerTrackRaf = requestAnimationFrame(tick);
  }

  function setShutterState(open, immediate = false) {
    if (!shutterBody || !toggleShutterBtn) return;
    if (shutterTimer) {
      clearTimeout(shutterTimer);
      shutterTimer = null;
    }
    if (immediate) {
      shutterBody.classList.toggle('open', open);
      toggleShutterBtn.setAttribute('aria-expanded', String(open));
      vehicle?.classList.toggle('shutter-open', open);
      trackMarkersDuringShutter(120);
      return;
    }
    shutterBody.classList.toggle('open', open);
    toggleShutterBtn.setAttribute('aria-expanded', String(open));
    vehicle?.classList.toggle('shutter-open', open);
    trackMarkersDuringShutter(560);
  }

  function renderShutterRecommendations(target, delayMs = 150) {
    if (!shutterBody || !suggestedParamsList || !suggestedActuatorsList || !target) return;
    const paramIds = target.params || current?.params || [];
    const actuators = target.actuators || current?.actuators || [];
    const contextName = target.label || current?.label || '';
    currentParamIds = [...paramIds];

    if (shutterCountPill) {
      shutterCountPill.innerHTML = `<span class="sc-p">${toFaNum(paramIds.length)} پارامتر</span><span class="sc-sep" aria-hidden="true"></span><span class="sc-a">${toFaNum(actuators.length)} عملگر</span>`;
    }
    if (paramCountEl) paramCountEl.textContent = toFaNum(paramIds.length);
    if (actCountEl) actCountEl.textContent = toFaNum(actuators.length);
    if (runAllParamsBtn) {
      runAllParamsBtn.hidden = paramIds.length < 2;
    }

    // Build Parameter Slats
    suggestedParamsList.replaceChildren();
    paramIds.forEach((pid, idx) => {
      const def = lookupParamDef(pid);
      if (!def) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shutter-slat is-param';
      btn.style.setProperty('--slat-i', idx);
      btn.style.setProperty('--p-color', def.color || '#2563eb');
      const sampleVal = `${def.base.toFixed(def.decimals)} ${def.unit}`;
      const rangeVal = `${def.normMin}–${def.normMax} ${def.unit}`;
      btn.innerHTML = `
        <span class="slat-main">
          <span class="slat-dot" aria-hidden="true"></span>
          <span class="slat-copy">
            <strong>${def.shortFa}</strong>
            <small>نرمال: <span dir="ltr">${rangeVal}</span></small>
          </span>
        </span>
        <span class="slat-meta">
          <span class="slat-val" dir="ltr">${sampleVal}</span>
          <span class="slat-pill">پایش</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        btn.classList.add('triggered');
        setTimeout(() => btn.classList.remove('triggered'), 700);
        window.NelinCheckupBridge?.openParams([def.id], `نمایش زنده ${def.nameFa} (${contextName})`);
      });
      suggestedParamsList.append(btn);
    });

    // Build Actuator Test Slats
    suggestedActuatorsList.replaceChildren();
    actuators.forEach((act, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shutter-slat is-actuator';
      btn.style.setProperty('--slat-i', idx);
      btn.innerHTML = `
        <span class="slat-main">
          <span class="slat-act-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8z"/></svg>
          </span>
          <span class="slat-copy">
            <strong>${act.name}</strong>
            <small>${act.precond || 'سوئیچ باز / دور آرام'}</small>
          </span>
        </span>
        <span class="slat-meta">
          <span class="slat-act-pill">اجرای تست</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        btn.classList.add('triggered');
        setTimeout(() => btn.classList.remove('triggered'), 900);
        window.NelinCheckupBridge?.openActuator({ ...act, contextName });
      });
      suggestedActuatorsList.append(btn);
    });

    // Replay smooth roller-shutter unfurl animation!
    if (shutterTimer) {
      clearTimeout(shutterTimer);
      shutterTimer = null;
    }
    if (shutterOpen) {
      const alreadyOpen = shutterBody.classList.contains('open');
      if (alreadyOpen) {
        // Keep stage height rock-steady while replaying the full top-to-bottom shutter curtain & slat cascade!
        shutterBody.classList.remove('shutter-cascade');
        void shutterBody.offsetWidth;
        shutterBody.classList.add('shutter-cascade');
      } else {
        shutterBody.classList.remove('open', 'shutter-cascade');
        vehicle?.classList.remove('shutter-open');
        toggleShutterBtn?.setAttribute('aria-expanded', 'false');
        void shutterBody.offsetWidth;
        shutterTimer = setTimeout(() => {
          shutterTimer = null;
          if (!current) return;
          setShutterState(true, false);
        }, delayMs);
      }
    } else {
      setShutterState(false, true);
    }
  }

  toggleShutterBtn?.addEventListener('click', () => {
    shutterOpen = !shutterOpen;
    setShutterState(shutterOpen, false);
  });

  runAllParamsBtn?.addEventListener('click', () => {
    if (!currentParamIds.length) return;
    const targetName = selected?.label || current?.label || 'بخش انتخاب‌شده';
    window.NelinCheckupBridge?.openParams(currentParamIds, `پایش همزمان پارامترهای پیشنهادی ${targetName}`);
  });

  // Keep the 3x2 mechanical assembly sprite preloaded for smooth Level-2 cutaway zoom-in
  const assemblies = new Image();
  function drawAssembly() {
    if (!current || !assemblies.naturalWidth || !part) return;
    const w = assemblies.naturalWidth / 3;
    const h = assemblies.naturalHeight / 2;
    const ctx = part.getContext('2d');
    ctx.clearRect(0, 0, part.width, part.height);
    ctx.drawImage(assemblies, (current.tile % 3) * w, Math.floor(current.tile / 3) * h,
      w, h, 0, 0, part.width, part.height);
  }
  assemblies.onload = drawAssembly;
  assemblies.src = 'assets/subsystems.png';

  // Level-3 ultra-detailed component close-up sprite sheets (6 sheets x 4 parts = 24 parts!)
  const partSheets = new Map();
  function preloadPartSheet(tile) {
    if (partSheets.has(tile)) return partSheets.get(tile);
    const img = new Image();
    img.onload = () => {
      if (current && selected && current.tile === tile) drawMacro();
    };
    img.src = `assets/parts-${tile}.png`;
    partSheets.set(tile, img);
    return img;
  }

  function drawMacro() {
    if (!current || !selected || !macro) return;
    const sheetImg = preloadPartSheet(current.tile);
    const idx = current.parts.indexOf(selected);
    if (idx < 0) return;
    const ctx = macro.getContext('2d');
    ctx.clearRect(0, 0, macro.width, macro.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (sheetImg.complete && sheetImg.naturalWidth > 0) {
      const tw = sheetImg.naturalWidth / 2;
      const th = sheetImg.naturalHeight / 2;
      ctx.drawImage(sheetImg, (idx % 2) * tw, Math.floor(idx / 2) * th,
        tw, th, 0, 0, macro.width, macro.height);
    } else if (assemblies.naturalWidth > 0) {
      // Instant zoomed fallback crop from subsystems.png if high-res sheet is still decoding
      const w = assemblies.naturalWidth / 3;
      const h = assemblies.naturalHeight / 2;
      const cx = (current.tile % 3) * w + (selected.x / 100) * w;
      const cy = Math.floor(current.tile / 3) * h + (selected.y / 100) * h;
      const crop = Math.min(w, h) * 0.48;
      const sx = Math.max((current.tile % 3) * w, Math.min((current.tile % 3 + 1) * w - crop, cx - crop / 2));
      const sy = Math.max(Math.floor(current.tile / 3) * h, Math.min((Math.floor(current.tile / 3) + 1) * h - crop, cy - crop / 2));
      ctx.drawImage(assemblies, sx, sy, crop, crop, 0, 0, macro.width, macro.height);
    }
  }

  function cycleIdeas() {
    const keys = Object.keys(prompts);
    keys.forEach((id, index) => {
      const button = starters.get(id);
      if (!button) return;
      button.querySelector('strong').textContent = prompts[id];
      const half = Math.ceil(keys.length / 2);
      button.hidden = (index < half) === secondSet;
      button.style.animationDelay = (index % half) * 65 + 'ms';
      ideas.append(button);
    });
  }
  function stopSpeech() {
    if (sheet && !sheet.hidden) el('btnCloseVoice').click();
  }

  el('moreIdeas')?.addEventListener('click', () => {
    secondSet = !secondSet;
    cycleIdeas();
  });
  el('voiceOrb')?.addEventListener('click', () => el('btnMic').click());
  if (sheet) {
    new MutationObserver(() => {
      el('voiceOrb').setAttribute('aria-expanded', String(!sheet.hidden));
      el('voiceOrb').setAttribute('aria-label', sheet.hidden ? 'شروع فرمان صوتی' : 'پایان فرمان صوتی');
      if (!sheet.hidden) el('btnCloseVoice').focus({ preventScroll: true });
    }).observe(sheet, { attributeFilter: ['hidden'] });
  }

  function setBackLabel(text) {
    if (!back) return;
    back.innerHTML = backArrowSvg + text;
  }

  function updateInspection(item) {
    const wasZoomed = !!selected;
    selected = item;
    el('componentName').textContent = item ? item.label : current.label;
    el('componentNote').textContent = !item
      ? 'برای زوم و دیدن جزئیات بیشتر، یکی از قطعه‌ها را انتخاب کن.'
      : item.note || 'تست کمپرس هر چهار سیلندر را با هم مقایسه می‌کند.';
    inspect.textContent = item?.action || current.action;
    inspect.dataset.channelIds = item?.channels || '';
    inspect.dataset.starterId = item?.channels ? '' : item?.scenario || current.id;
    inspect.dataset.request = item && !item.action
      ? item.label + '، ' + inspect.textContent
      : inspect.textContent;
    current.parts.forEach((point, index) => {
      labels.children[index]?.setAttribute('aria-pressed', String(point === item));
      lines.children[index]?.classList.toggle('picked', point === item);
    });

    // Level-3 Macro Zoom choreography: dive smoothly onto the selected part!
    if (item) {
      part.style.setProperty('--part-shift-x', (50 - item.x) + '%');
      part.style.setProperty('--part-shift-y', (50 - item.y) + '%');
      drawMacro();
      macro?.setAttribute('aria-label', item.label + ' — نمای نزدیک با جزئیات');
      vehicle.classList.remove('part-zoom-out');
      vehicle.classList.add('part-zoom');
      if (wasZoomed && macro) {
        macro.classList.remove('swapping');
        void macro.offsetWidth;
        macro.classList.add('swapping');
      }
      el('scanTitle').innerHTML = `${item.label} <span class="scan-zoom-badge">نمای جزئیات</span>`;
      setBackLabel(current.label);
      renderShutterRecommendations(item, 60);
    } else {
      macro?.classList.remove('swapping');
      if (wasZoomed) vehicle.classList.add('part-zoom-out');
      vehicle.classList.remove('part-zoom');
      el('scanTitle').textContent = current.title;
      setBackLabel('نمای خودرو');
      renderShutterRecommendations(current, wasZoomed ? 60 : 90);
      requestAnimationFrame(placeMarkers);
    }
  }

  function choose(item) {
    if (current) {
      updateInspection(selected === item ? null : item);
      return;
    }
    stopSpeech();
    current = item;
    // Preload this subsystem's 4 high-detail Level-3 close-up renders immediately!
    preloadPartSheet(item.tile);
    // Focus the original car on the chosen coordinate, then reveal the full 3D assembly.
    car.style.setProperty('--shift-x', (50 - item.x) + '%');
    car.style.setProperty('--shift-y', (50 - item.y) + '%');
    drawAssembly();
    part.setAttribute('aria-label', item.title);
    vehicle.classList.remove('zoom-out', 'part-zoom', 'part-zoom-out');
    vehicle.classList.add('detail');
    el('scanTitle').textContent = item.title;
    setBackLabel('نمای خودرو');
    back.hidden = el('inspection').hidden = false;
    buildMap();
    updateInspection(null);
    back.focus({ preventScroll: true });
  }

  function showCar(returnFocus = true) {
    if (!current) return;
    const source = current;
    current = selected = null;
    if (shutterTimer) {
      clearTimeout(shutterTimer);
      shutterTimer = null;
    }
    setShutterState(false, true);
    macro?.classList.remove('swapping');
    vehicle.classList.toggle('zoom-out', returnFocus);
    vehicle.classList.remove('detail', 'part-zoom', 'part-zoom-out', 'shutter-open');
    el('scanTitle').textContent = homeTitle;
    setBackLabel('نمای خودرو');
    back.hidden = el('inspection').hidden = true;
    buildMap();
    if (returnFocus) labels.children[sections.indexOf(source)]?.focus({ preventScroll: true });
  }

  // Draw in CSS pixels so the leaders follow the art accurately across all tablet/side-by-side sizes.
  function placeMarkers() {
    if (!stage || !stage.clientWidth || !car || !part || !lines) return;
    const art = stage.querySelector('.scan-art');
    const image = current ? part : car;
    if (!image.offsetWidth || !image.offsetHeight) return;
    const left = art.offsetLeft + image.offsetLeft;
    const top = art.offsetTop + image.offsetTop;
    const points = current ? current.parts : sections;
    const boxes = [...labels.children].map(button => ({
      x: labels.offsetLeft + button.offsetLeft + button.offsetWidth / 2,
      y: labels.offsetTop + button.offsetTop + button.offsetHeight / 2
    }));
    points.forEach(({ x, y }, i) => {
      const mark = lines.children[i];
      const b = boxes[i];
      if (!mark || !b) return;
      const px = left + x * image.offsetWidth / 100;
      const py = top + y * image.offsetHeight / 100;
      const elbow = b.x + (px - b.x) * .51;
      mark.querySelector('path').setAttribute('d', 'M' + b.x + ' ' + b.y + ' H' + elbow + ' L' + px + ' ' + py);
      mark.querySelector('g').setAttribute('transform', 'translate(' + px + ' ' + py + ')');
    });
  }

  function buildMap() {
    if (!labels || !lines) return;
    labels.replaceChildren();
    lines.replaceChildren();
    const points = current ? current.parts : sections;
    points.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scan-label';
      const textWrap = document.createElement('span');
      textWrap.className = 'scan-label-text';
      const text = document.createElement('strong');
      text.textContent = item.label;
      textWrap.append(text);
      if (item.sub) {
        const sub = document.createElement('small');
        sub.textContent = item.sub;
        textWrap.append(sub);
      }
      const badge = document.createElement('span');
      badge.className = 'map-number';
      badge.textContent = item.label.match(/[۱-۴]$/)?.[0] || (i + 1).toLocaleString('fa-IR');
      badge.setAttribute('aria-hidden', 'true');
      if (item.icon) {
        button.append(item.icon.cloneNode(true));
        button.dataset.system = item.id;
      } else {
        button.setAttribute('aria-pressed', 'false');
      }
      button.append(badge, textWrap);
      const mark = document.createElementNS(lines.namespaceURI, 'g');
      mark.setAttribute('focusable', 'false');
      mark.addEventListener('pointerdown', event => event.preventDefault());
      mark.innerHTML = '<path pathLength="1"/><g><circle class="target" r="20"/><circle class="halo" r="11"/><circle class="point" r="5"/><text y=".36em">' + badge.textContent + '</text></g>';
      button.style.setProperty('--i', i);
      mark.style.setProperty('--i', i);
      for (const control of [button, mark]) {
        control.addEventListener('click', () => choose(item));
        for (const type of ['pointerenter', 'focus', 'pointerleave', 'blur']) {
          control.addEventListener(type, () => {
            const on = type === 'pointerenter' || type === 'focus';
            button.classList.toggle('over', on);
            mark.classList.toggle('over', on);
          });
        }
      }
      lines.append(mark);
      labels.append(button);
    });
    placeMarkers();
  }

  if (car && part) {
    for (const image of [car, part]) {
      image.addEventListener('click', event => {
        const rect = image.getBoundingClientRect();
        const distance = item => Math.hypot(
          event.clientX - rect.x - rect.width * item.x / 100,
          event.clientY - rect.y - rect.height * item.y / 100
        );
        const points = current ? current.parts : sections;
        choose(points.reduce((a, b) => distance(a) < distance(b) ? a : b));
      });
    }
  }
  // Clicking the macro close-up canvas zooms smoothly back out to its subsystem assembly!
  macro?.addEventListener('click', () => {
    if (current && selected) updateInspection(null);
  });
  back?.addEventListener('click', () => {
    if (current && selected) updateInspection(null);
    else showCar();
  });

  window.addEventListener('nelin-agent-closed', () => {
    secondSet = false;
    cycleIdeas();
    agent.querySelector('.agent-workspace').scrollTop = 0;
  });

  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (agent.classList.contains('active') && sheet && !sheet.hidden) {
      stopSpeech();
      el('btnMic').focus();
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (checkupScreen?.classList.contains('active') && current && selected) {
      updateInspection(null);
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (checkupScreen?.classList.contains('active') && current) {
      showCar();
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Notch Assistant stays purely on Companion view (Car Explorer lives in #screenCheckup!)
  agent.classList.add('with-explorer');
  if (tabs) tabs.hidden = true;
  if (companion) companion.hidden = false;
  agent.dataset.layout = '4';
  el('chatInput').placeholder = 'اینجا بنویس یا با میکروفون بگو…';

  ideas.id = 'ideasList';
  companion.append(ideas);
  cycleIdeas();
  buildMap();

  const resize = new ResizeObserver(placeMarkers);
  for (const node of [stage, labels, car, part]) {
    if (node) resize.observe(node);
  }
  car?.addEventListener('load', placeMarkers);
  document.fonts.ready.then(placeMarkers);

  window.NelinVehicleExplorer = {
    refresh: placeMarkers,
    reset: () => showCar(false)
  };
})();
