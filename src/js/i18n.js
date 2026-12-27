var I18n = (function () {
  var KEY = "iptv.lang.v1";
  var lang = "en";
  var onChange = null;

  var en = {
    live: "Live",
    liveTv: "Live TV",
    movies: "Movies",
    series: "Series",
    categoriesWord: "categories",
    movie: "Movie",
    episode: "Episode",
    favorites: "Favorites",
    search: "Search",
    history: "History",
    continueWatching: "Continue watching",
    continueKicker: "Pick up where you stopped",
    becauseWatched: "Because you watched",
    retry: "Retry",
    category: "Category",
    pickCategory: "Choose a category",
    categoriesOpened: "Categories you opened",
    loadingCategories: "Loading categories…",
    noCategories: "No categories.",
    nothingToShow: "Nothing to show",
    continueEmpty: "Movies and series you started",
    continueCount: "{n} movies and series",
    historyEmpty: "Channels you opened",
    historyCount: "Last {n} channels",
    findChannel: "Find a channel by name",
    findName: "Find by name",
    sectionFailed: "Could not load this section.",
    searchPlaceholder: "Search by name",
    channels: "channels",
    titles: "titles",
    moviesWord: "movies",
    seriesWord: "series",
    savedWord: "saved",
    noMatches: "No matches.",
    listEmpty: "This list is empty.",
    noSeriesContinue: "No series in continue watching.",
    noMoviesContinue: "No movies in continue watching.",
    loadingSuggestions: "Loading suggestions…",
    openCategorySuggest: "Open a category to see suggestions.",
    nothingToSuggest: "Nothing to suggest from those categories.",
    loading: "Loading…",
    categoryFailed: "Could not load this category.",
    listFailed: "Could not load the list.",
    noFavoritesYet: "No favorites yet. Use the heart on a poster, or the green button.",
    loadingFullList: "Loading the full list…",
    clearAll: "Clear all",
    continueAlreadyEmpty: "Continue watching is already empty",
    clearTitle: "Clear the whole list?",
    clearBody: "This removes every movie and series you started. Favorites stay.",
    cancel: "Cancel",
    continueCleared: "Continue watching cleared",
    removedContinue: "Removed from continue watching",
    historyEmptyList: "Channels you open will show up here.",
    stoppedAt: "You stopped at {at}{of}.",
    stoppedOf: " of {total}",
    resumeWho: "Resume {who} at {at}?",
    continueBtn: "Continue",
    startOver: "Start over",
    browseEpisodes: "Browse episodes",
    notNow: "Not now",
    loadingEpisodes: "Loading episodes…",
    episodesFailed: "Could not load episodes.",
    episodeNum: "Episode {n}",
    youtubeUnavailable: "YouTube is not available on this TV",
    youtubeFailed: "Could not open YouTube",
    play: "Play",
    resume: "Resume",
    trailer: "Trailer",
    favorite: "Favorite",
    favorited: "Favorited",
    autoplayOn: "Autoplay on",
    autoplayOff: "Autoplay off",
    skipIntroOff: "Skip intro off",
    skipIntroSecs: "Skip intro {n}s",
    savedFavorite: "Saved to favorites",
    removedFavorite: "Removed from favorites",
    autoplayNext: "Next episode will play automatically",
    skipIntroOffSeries: "Skip intro is off for this series",
    skipIntroSet: "Skip intro set to {n} seconds",
    noDescription: "No description from the server for this title.",
    directorLabel: "Director",
    castLabel: "Cast",
    episodesCount: "{n} episodes",
    seasonsCount: "{n} seasons",
    season: "Season {n}",
    seasons: "Seasons",
    noEpisodes: "No episodes in this season.",
    continueFrom: "Continue from {at}?",
    now: "Now",
    next: "Next",
    noGuide: "No guide data",
    guideLoading: "Guide loading…",
    noNextProgramme: "No next programme",
    ch: "CH {n}",
    liveBadge: "LIVE",
    movieBadge: "MOVIE",
    episodeBadge: "EPISODE",
    trying: "Trying {name}…",
    mpegts: "MPEG-TS",
    direct: "Direct",
    reconnect: "Reconnect",
    playbackFailed: "Playback failed",
    pressOkRetry: "Press OK to retry.",
    okRetry: "OK  retry",
    streamDidNotStart: "This stream did not start. Press OK to retry.",
    playbackStopped: "Playback stopped. Press OK to retry.",
    lastEpisode: "Last episode",
    firstEpisode: "First episode",
    nextEpisodeMissing: "Couldn't find the next episode",
    episodeMissing: "Couldn't find another episode",
    skippedIntro: "Skipped intro",
    findingPrev: "Finding the previous episode",
    findingNext: "Finding the next episode",
    onlyOne: "Only one item in this list",
    liveNoSkip: "Live TV can't be skipped",
    waitVideo: "Wait until the video starts",
    noOtherAudio: "No other audio in this stream",
    noSubtitles: "No subtitles in this stream",
    subtitlesOff: "Subtitles off",
    subtitlesName: "Subtitles: {name}",
    audioName: "Audio: {name}",
    audioDefault: "Audio: Default",
    noChannel: "No channel {n}",
    skipIntro: "Skip intro",
    skipIntroCount: "Skip intro  {n}",
    skipCredits: "Skip credits",
    nextEpisode: "Next episode",
    playingIn: "Playing in {n}",
    upNext: "Up next",
    playNow: "Play now",
    paused: "Paused",
    audio: "Audio",
    subtitles: "Subtitles",
    off: "Off",
    defaultAudio: "Default",
    fullscreenBlocked: "Full screen was blocked",
    fullscreenUnavailable: "Full screen is not available in this window",
    quitHint: "Close this window, or the black console, to quit.",
    yourConnection: "Your connection",
    connectionHelp: "Enter the host, username, and password from your provider. They stay on this computer.",
    host: "Host",
    username: "Username",
    password: "Password",
    connect: "Connect",
    hostRequired: "Host, username, and password are all required.",
    hostHttp: "The host must start with http:// or https://.",
    checking: "Checking the connection…",
    connected: "Connected",
    serverUnreachable: "Could not reach that server.",
    addLogin: "Add your Xtream login",
    sampleBody: "This copy still has the sample server and password. Playback stays off until you replace them.",
    sampleSteps: "Open the config file, set the three values, save, then run npm run build and install the app again.",
    sampleFine: "Desktop preview is only for the interface. The television plays the stream itself, so it does not need the browser CORS headers a computer does.",
    playlistFailed: "Couldn't load the playlist",
    playlistFine: "Check the server URL, username, and password. The TV must be able to reach that server.",
    checkConfig: "Check the config file",
    configFine: "Fix src/config.js, run npm run build, and install the app again.",
    appFailed: "The app did not start",
    unknownError: "Unknown error",
    packageFine: "Package with ares-package --no-minify so the television runs these scripts unchanged.",
    configLoad: "src/config.js did not load. Keep it as valid JavaScript: quotes around each value, and a semicolon at the end.",
    configSet: "Set server, username, and password in src/config.js.",
    configHttp: "The server URL in src/config.js must start with http:// or https://.",
    language: "Language",
    settings: "Settings",
    seeAll: "See all"
  };

  var ar = {
    live: "مباشر",
    liveTv: "البث المباشر",
    movies: "أفلام",
    series: "مسلسلات",
    categoriesWord: "تصنيفات",
    movie: "فيلم",
    episode: "حلقة",
    favorites: "المفضلة",
    search: "بحث",
    history: "السجل",
    continueWatching: "متابعة المشاهدة",
    continueKicker: "أكمل من حيث توقفت",
    becauseWatched: "لأنك شاهدت",
    retry: "إعادة المحاولة",
    category: "تصنيف",
    pickCategory: "اختر تصنيفاً",
    categoriesOpened: "التصنيفات التي فتحتها",
    loadingCategories: "جارٍ تحميل التصنيفات…",
    noCategories: "لا توجد تصنيفات.",
    nothingToShow: "لا يوجد شيء للعرض",
    continueEmpty: "أفلام ومسلسلات بدأت بمشاهدتها",
    continueCount: "{n} من الأفلام والمسلسلات",
    historyEmpty: "قنوات فتحتها",
    historyCount: "آخر {n} قنوات",
    findChannel: "ابحث عن قناة بالاسم",
    findName: "ابحث بالاسم",
    sectionFailed: "تعذر تحميل هذا القسم.",
    searchPlaceholder: "ابحث بالاسم",
    channels: "قنوات",
    titles: "عناوين",
    moviesWord: "أفلام",
    seriesWord: "مسلسلات",
    savedWord: "محفوظ",
    noMatches: "لا توجد نتائج.",
    listEmpty: "هذه القائمة فارغة.",
    noSeriesContinue: "لا مسلسلات في متابعة المشاهدة.",
    noMoviesContinue: "لا أفلام في متابعة المشاهدة.",
    loadingSuggestions: "جارٍ تحميل الاقتراحات…",
    openCategorySuggest: "افتح تصنيفاً لرؤية الاقتراحات.",
    nothingToSuggest: "لا اقتراحات من هذه التصنيفات.",
    loading: "جارٍ التحميل…",
    categoryFailed: "تعذر تحميل هذا التصنيف.",
    listFailed: "تعذر تحميل القائمة.",
    noFavoritesYet: "لا مفضلات بعد. استخدم القلب على الملصق، أو الزر الأخضر.",
    loadingFullList: "جارٍ تحميل القائمة كاملة…",
    clearAll: "مسح الكل",
    continueAlreadyEmpty: "متابعة المشاهدة فارغة بالفعل",
    clearTitle: "مسح القائمة بالكامل؟",
    clearBody: "سيُزال كل فيلم ومسلسل بدأته. المفضلة تبقى.",
    cancel: "إلغاء",
    continueCleared: "تم مسح متابعة المشاهدة",
    removedContinue: "أُزيل من متابعة المشاهدة",
    historyEmptyList: "القنوات التي تفتحها ستظهر هنا.",
    stoppedAt: "توقفت عند {at}{of}.",
    stoppedOf: " من {total}",
    resumeWho: "استئناف {who} عند {at}؟",
    continueBtn: "متابعة",
    startOver: "من البداية",
    browseEpisodes: "تصفح الحلقات",
    notNow: "ليس الآن",
    loadingEpisodes: "جارٍ تحميل الحلقات…",
    episodesFailed: "تعذر تحميل الحلقات.",
    episodeNum: "الحلقة {n}",
    youtubeUnavailable: "يوتيوب غير متاح على هذا التلفاز",
    youtubeFailed: "تعذر فتح يوتيوب",
    play: "تشغيل",
    resume: "استئناف",
    trailer: "الإعلان",
    favorite: "مفضلة",
    favorited: "في المفضلة",
    autoplayOn: "التشغيل التلقائي يعمل",
    autoplayOff: "التشغيل التلقائي متوقف",
    skipIntroOff: "تخطي المقدمة متوقف",
    skipIntroSecs: "تخطي المقدمة {n} ث",
    savedFavorite: "تمت الإضافة إلى المفضلة",
    removedFavorite: "تمت الإزالة من المفضلة",
    autoplayNext: "ستُشغَّل الحلقة التالية تلقائياً",
    skipIntroOffSeries: "تخطي المقدمة متوقف لهذا المسلسل",
    skipIntroSet: "تم ضبط تخطي المقدمة على {n} ثانية",
    noDescription: "لا يوجد وصف من الخادم لهذا العنوان.",
    directorLabel: "المخرج",
    castLabel: "الممثلون",
    episodesCount: "{n} حلقات",
    seasonsCount: "{n} مواسم",
    season: "الموسم {n}",
    seasons: "المواسم",
    noEpisodes: "لا حلقات في هذا الموسم.",
    continueFrom: "المتابعة من {at}؟",
    now: "الآن",
    next: "التالي",
    noGuide: "لا توجد بيانات دليل",
    guideLoading: "جارٍ تحميل الدليل…",
    noNextProgramme: "لا يوجد برنامج تالٍ",
    ch: "قناة {n}",
    liveBadge: "مباشر",
    movieBadge: "فيلم",
    episodeBadge: "حلقة",
    trying: "تجربة {name}…",
    mpegts: "MPEG-TS",
    direct: "مباشر",
    reconnect: "إعادة الاتصال",
    playbackFailed: "فشل التشغيل",
    pressOkRetry: "اضغط موافق لإعادة المحاولة.",
    okRetry: "موافق  إعادة",
    streamDidNotStart: "لم يبدأ هذا البث. اضغط موافق لإعادة المحاولة.",
    playbackStopped: "توقف التشغيل. اضغط موافق لإعادة المحاولة.",
    lastEpisode: "آخر حلقة",
    firstEpisode: "أول حلقة",
    nextEpisodeMissing: "تعذر العثور على الحلقة التالية",
    episodeMissing: "تعذر العثور على حلقة أخرى",
    skippedIntro: "تم تخطي المقدمة",
    findingPrev: "جارٍ البحث عن الحلقة السابقة",
    findingNext: "جارٍ البحث عن الحلقة التالية",
    onlyOne: "عنصر واحد فقط في هذه القائمة",
    liveNoSkip: "لا يمكن التقديم في البث المباشر",
    waitVideo: "انتظر حتى يبدأ الفيديو",
    noOtherAudio: "لا يوجد صوت آخر في هذا البث",
    noSubtitles: "لا ترجمة في هذا البث",
    subtitlesOff: "الترجمة متوقفة",
    subtitlesName: "الترجمة: {name}",
    audioName: "الصوت: {name}",
    audioDefault: "الصوت: الافتراضي",
    noChannel: "لا توجد قناة {n}",
    skipIntro: "تخطي المقدمة",
    skipIntroCount: "تخطي المقدمة  {n}",
    skipCredits: "تخطي النهاية",
    nextEpisode: "الحلقة التالية",
    playingIn: "يبدأ خلال {n}",
    upNext: "التالي",
    playNow: "تشغيل الآن",
    paused: "متوقف",
    audio: "الصوت",
    subtitles: "الترجمة",
    off: "إيقاف",
    defaultAudio: "الافتراضي",
    fullscreenBlocked: "تم منع ملء الشاشة",
    fullscreenUnavailable: "ملء الشاشة غير متاح في هذه النافذة",
    quitHint: "أغلق هذه النافذة، أو الشاشة السوداء، للخروج.",
    yourConnection: "الاتصال",
    connectionHelp: "أدخل العنوان واسم المستخدم وكلمة المرور من مزود الخدمة. تبقى على هذا الجهاز.",
    host: "العنوان",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    connect: "اتصال",
    hostRequired: "العنوان واسم المستخدم وكلمة المرور كلها مطلوبة.",
    hostHttp: "يجب أن يبدأ العنوان بـ http:// أو https://.",
    checking: "جارٍ فحص الاتصال…",
    connected: "تم الاتصال",
    serverUnreachable: "تعذر الوصول إلى هذا الخادم.",
    addLogin: "أضف بيانات Xtream",
    sampleBody: "هذه النسخة ما زالت تستخدم الخادم وكلمة المرور التجريبيين. التشغيل يتوقف حتى تستبدلهما.",
    sampleSteps: "افتح ملف الإعداد، اكتب القيم الثلاث، احفظ، ثم شغّل npm run build وثبّت التطبيق من جديد.",
    sampleFine: "معاينة الحاسوب للواجهة فقط. التلفاز يشغّل البث بنفسه، لذلك لا يحتاج ترويسات المتصفح.",
    playlistFailed: "تعذر تحميل القائمة",
    playlistFine: "راجع عنوان الخادم واسم المستخدم وكلمة المرور. يجب أن يصل التلفاز إلى هذا الخادم.",
    checkConfig: "راجع ملف الإعداد",
    configFine: "أصلح src/config.js، ثم شغّل npm run build وثبّت التطبيق من جديد.",
    appFailed: "لم يبدأ التطبيق",
    unknownError: "خطأ غير معروف",
    packageFine: "استخدم ares-package --no-minify حتى يعمل التلفاز بهذه الملفات كما هي.",
    configLoad: "لم يُحمَّل src/config.js. أبقه جافاسكربت صحيحاً: علامات اقتباس حول كل قيمة، وفاصلة منقوطة في النهاية.",
    configSet: "اكتب الخادم واسم المستخدم وكلمة المرور في src/config.js.",
    configHttp: "عنوان الخادم في src/config.js يجب أن يبدأ بـ http:// أو https://.",
    language: "اللغة",
    settings: "الإعدادات",
    seeAll: "عرض الكل"
  };

  var dict = { en: en, ar: ar };

  function table() {
    return dict[lang] || en;
  }

  function t(key) {
    var current = table();
    if (current[key] != null && current[key] !== "") return current[key];
    if (en[key] != null) return en[key];
    return key;
  }

  function has(key) {
    return en[key] != null || (table()[key] != null);
  }

  function f(key, map) {
    var text = t(key);
    var name;
    if (!map) return text;
    for (name in map) {
      if (Object.prototype.hasOwnProperty.call(map, name)) {
        text = text.split("{" + name + "}").join(map[name] == null ? "" : String(map[name]));
      }
    }
    return text;
  }

  function count(n, kind) {
    var v = parseInt(n, 10) || 0;
    return v + " " + t(kind);
  }

  var categoryPhrases = [
    ["SYLVESTER STALLONE", "سيلفستر ستالون"],
    ["LEONARDO DICAPRIO", "ليوناردو دي كابريو"],
    ["DENZEL WASHINGTON", "دينزل واشنطن"],
    ["AMITABH BACHCHAN", "أميتاب باتشان"],
    ["SHAH RUKH KHAN", "شاه روخ خان"],
    ["STEVEN SEAGAL", "ستيفن سيغال"],
    ["JASON STATHAM", "جيسون ستاثام"],
    ["DWAYNE JOHNSON", "دواين جونسون"],
    ["NICOLAS CAGE", "نيكولاس كيج"],
    ["BEN AFFIECK", "بن أفليك"],
    ["LIAM NEESON", "ليام نيسون"],
    ["JACKIE CHAN", "جاكي شان"],
    ["BRUCE WILLIS", "بروس ويليس"],
    ["WILL SMITH", "ويل سميث"],
    ["MEL GIBSON", "ميل جيبسون"],
    ["VIN DIESEL", "فين ديزل"],
    ["VAN DAMME", "فان دام"],
    ["TOM CRUISE", "توم كروز"],
    ["BRAD PITT", "براد بيت"],
    ["KEANU REEVES", "كيانو ريفز"],
    ["BRUCE LEE", "بروس لي"],
    ["AL PACINO", "آل باتشينو"],
    ["JET LI", "جيت لي"],
    ["TOM & JERRY", "توم وجيري"],
    ["MARVEL & DC", "مارفل ودي سي"],
    ["MOVIES & SERIES", "أفلام ومسلسلات"],
    ["TOP IMDB RATING", "الأعلى تقييماً"],
    ["TOP IMDB", "الأعلى على IMDB"],
    ["AUDIO BOOKS", "كتب صوتية"],
    ["WORLD CUP", "كأس العالم"],
    ["SPORT CLUB", "نادي رياضي"],
    ["BEL ARABI", "بالعربي"],
    ["TV SHOW", "برنامج"],
    ["SCI-FI", "خيال علمي"],
    ["DOCUMENTARY", "وثائقي"],
    ["ANIMATION", "رسوم متحركة"],
    ["ADVENTURE", "مغامرة"],
    ["TVSHOW", "برنامج"],
    ["THRILLER", "إثارة"],
    ["ROMANCE", "رومانسي"],
    ["RAMADAN", "رمضان"],
    ["NETFLIX", "نتفليكس"],
    ["MASRAHYAT", "مسرحيات"],
    ["LEBANON", "لبنان"],
    ["KUWAIT", "الكويت"],
    ["JORDAN", "الأردن"],
    ["ISLAMIC", "إسلامي"],
    ["HISTORY", "تاريخ"],
    ["HISTORE", "تاريخ"],
    ["GENERAL", "عام"],
    ["FANTASY", "فانتازيا"],
    ["ENGLISH", "إنجليزي"],
    ["DISCOVERY", "ديسكفري"],
    ["COMEDY", "كوميدي"],
    ["CLASSIC", "كلاسيكي"],
    ["CINEMA", "سينما"],
    ["ARNOLD", "أرنولد"],
    ["ARABIC", "عربي"],
    ["ANIME", "أنمي"],
    ["ACTION", "أكشن"],
    ["ZAMAN", "زمان"],
    ["WORLD", "العالم"],
    ["WAR", "حرب"],
    ["TURKY", "تركي"],
    ["TRILOGY", "ثلاثية"],
    ["TARAB", "طرب"],
    ["SYRIA", "سوريا"],
    ["SPORT", "رياضة"],
    ["SPANISH", "إسباني"],
    ["SILENT", "صامت"],
    ["SERIES", "مسلسلات"],
    ["SCIENCE", "علوم"],
    ["RUSSIA", "روسي"],
    ["PODCAST", "بودكاست"],
    ["PARTIES", "حفلات"],
    ["NATURE", "طبيعة"],
    ["MUSIC", "موسيقى"],
    ["MOVIES", "أفلام"],
    ["MOSAR3A", "مصارعة"],
    ["MASRAH", "مسرح"],
    ["MARVEL", "مارفل"],
    ["ITALIAN", "إيطالي"],
    ["HORROR", "رعب"],
    ["HENDY", "هندي"],
    ["FRENCH", "فرنسي"],
    ["EGYPT", "مصر"],
    ["DRAMA", "دراما"],
    ["CRIME", "جريمة"],
    ["CLUB", "نادي"],
    ["CATEGORY", "تصنيف"],
    ["ASIAN", "آسيوي"],
    ["ARABI", "عربي"],
    ["MOVIE", "فيلم"],
    ["KIDS", "أطفال"],
    ["IRAQ", "العراق"],
    ["GULF", "الخليج"],
    ["FIFA", "فيفا"],
    ["CAM", "كام"],
    ["TOP", "الأفضل"],
    ["SUB", "مترجم"],
    ["SPY", "جاسوسية"],
    ["SHOW", "برنامج"],
    ["OLD", "قديم"],
    ["NOVA", "نوفا"],
    ["MASR", "مصر"],
    ["EG", "مصر"],
    ["TV", "تلفزيون"],
    ["TO", "حتى"]
  ];

  function escapeCategoryToken(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  categoryPhrases.sort(function (a, b) { return b[0].length - a[0].length; });

  function category(text) {
    var value = text == null ? "" : String(text);
    var i;
    var phrase;
    var pattern;
    if (lang !== "ar" || !value) return value;
    for (i = 0; i < categoryPhrases.length; i++) {
      phrase = categoryPhrases[i];
      pattern = new RegExp("(^|[^A-Za-z0-9])" + escapeCategoryToken(phrase[0]) + "(?=$|[^A-Za-z0-9])", "gi");
      value = value.replace(pattern, function (all, lead) { return lead + phrase[1]; });
    }
    return value.replace(/[ \t]{2,}/g, " ").replace(/^\s+|\s+$/g, "");
  }

  function read() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "ar" || saved === "en") return saved;
    } catch (err) {}
    return "en";
  }

  function paint() {
    var roots = document.querySelectorAll(".lang-switch");
    var i;
    var j;
    var opts;
    var pick;
    for (i = 0; i < roots.length; i++) {
      opts = roots[i].getElementsByClassName("lang-opt");
      for (j = 0; j < opts.length; j++) {
        pick = opts[j].getAttribute("data-lang");
        opts[j].className = "lang-opt" + (pick === lang ? " is-on" : "");
      }
    }
  }

  function apply() {
    var root = document.documentElement;
    var stage = document.getElementById("stage");
    var nodes;
    var i;
    var node;
    var key;
    var attr;
    root.setAttribute("lang", lang === "ar" ? "ar" : "en");
    root.setAttribute("dir", "ltr");
    if (stage) {
      stage.setAttribute("dir", "ltr");
      stage.setAttribute("lang", lang === "ar" ? "ar" : "en");
    }
    nodes = document.querySelectorAll("[data-i18n]");
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      key = node.getAttribute("data-i18n");
      attr = node.getAttribute("data-i18n-attr");
      if (attr) node.setAttribute(attr, t(key));
      else node.textContent = t(key);
    }
    paint();
  }

  function set(next) {
    var value = next === "ar" ? "ar" : "en";
    if (value === lang) return;
    lang = value;
    try { localStorage.setItem(KEY, lang); } catch (err) {}
    if (onChange) onChange();
    else apply();
  }

  function toggle() {
    set(lang === "ar" ? "en" : "ar");
  }

  function bind(fn) {
    onChange = fn;
  }

  lang = read();

  return {
    t: t,
    f: f,
    has: has,
    count: count,
    category: category,
    lang: function () { return lang; },
    set: set,
    toggle: toggle,
    apply: apply,
    paint: paint,
    bind: bind
  };
})();
