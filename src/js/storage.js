var Storage = (function () {
  var FAV_KEY = "iptv.favorites.v1";
  var LAST_KEY = "iptv.last.v1";
  var CW_KEY = "iptv.continue.v1";
  var HIST_KEY = "iptv.history.v1";
  var PREF_KEY = "iptv.prefs.v1";
  var INTRO_KEY = "iptv.intro.v1";
  var OPEN_KEY = "iptv.opened.v1";
  var CONN_KEY = "iptv.connection.v1";
  var OPEN_CAP = 8;
  var MOVIE_CAP = 500;
  var EPISODE_CAP = 5000;
  var CHANNEL_CAP = 20;

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {}
  }

  function idOf(item) {
    if (!item) return "";
    return String(item.kind || "live") + ":" + String(item.id);
  }

  function favorites() {
    var list = read(FAV_KEY, []);
    return Object.prototype.toString.call(list) === "[object Array]" ? list : [];
  }

  function isFavorite(item) {
    var key = idOf(item);
    var list = favorites();
    for (var i = 0; i < list.length; i++) {
      if (idOf(list[i]) === key) return true;
    }
    return false;
  }

  function toggleFavorite(item) {
    if (!item || item.id == null) return false;
    var key = idOf(item);
    var list = favorites();
    var next = [];
    var removed = false;
    for (var i = 0; i < list.length; i++) {
      if (idOf(list[i]) === key) removed = true;
      else next.push(list[i]);
    }
    if (!removed) {
      next.unshift(compactItem(item));
      if (next.length > 400) next = next.slice(0, 400);
    }
    write(FAV_KEY, next);
    return !removed;
  }

  function compactItem(item) {
    return {
      kind: item.kind,
      id: String(item.id),
      name: item.name || "",
      icon: item.icon || "",
      number: item.number || "",
      categoryId: item.categoryId || "",
      categoryName: item.categoryName || "",
      extension: item.extension || "",
      direct: item.direct || "",
      seriesId: item.seriesId || "",
      seriesName: item.seriesName || "",
      season: item.season || "",
      episodeNum: item.episodeNum || ""
    };
  }

  function last() {
    var item = read(LAST_KEY, null);
    if (!item || !item.id) return null;
    return item;
  }

  function setLast(item) {
    if (!item || item.id == null) return;
    write(LAST_KEY, compactItem(item));
  }

  function cw() {
    var data = read(CW_KEY, null);
    if (!data || typeof data !== "object") data = { m: [], e: [] };
    if (Object.prototype.toString.call(data.m) !== "[object Array]") data.m = [];
    if (Object.prototype.toString.call(data.e) !== "[object Array]") data.e = [];
    return data;
  }

  function saveCw(data) {
    data.m = data.m.slice(0, MOVIE_CAP);
    data.e = data.e.slice(0, EPISODE_CAP);
    write(CW_KEY, data);
  }

  function movieRecord(id) {
    var rows = cw().m;
    var key = String(id);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === key) return rows[i];
    }
    return null;
  }

  function episodeRecord(id) {
    var rows = cw().e;
    var key = String(id);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].eid) === key) return rows[i];
    }
    return null;
  }

  function seriesRecord(seriesId) {
    var rows = cw().e;
    var key = String(seriesId);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].sid) === key) return rows[i];
    }
    return null;
  }

  function saveProgress(item, position, duration) {
    if (!item || item.id == null) return;
    var pos = Math.floor(position || 0);
    var dur = Math.floor(duration || 0);
    if (pos < 0) pos = 0;
    var data = cw();
    var now = Date.now();
    if (item.kind === "movie") {
      var movies = [];
      for (var i = 0; i < data.m.length; i++) {
        if (String(data.m[i].id) !== String(item.id)) movies.push(data.m[i]);
      }
      movies.unshift({
        id: String(item.id),
        name: item.name || "",
        icon: item.icon || "",
        cat: item.categoryName || "",
        catId: item.categoryId || "",
        ext: item.extension || "",
        direct: item.direct || "",
        p: pos,
        u: dur,
        t: now
      });
      data.m = movies;
      saveCw(data);
      return;
    }
    if (item.kind === "episode" && item.seriesId) {
      var episodes = [];
      for (var j = 0; j < data.e.length; j++) {
        if (String(data.e[j].eid) !== String(item.id)) episodes.push(data.e[j]);
      }
      episodes.unshift({
        sid: String(item.seriesId),
        eid: String(item.id),
        name: item.name || "",
        sn: item.seriesName || item.categoryName || "",
        icon: item.icon || "",
        se: String(item.season || ""),
        en: String(item.episodeNum || ""),
        ext: item.extension || "",
        direct: item.direct || "",
        p: pos,
        u: dur,
        t: now
      });
      data.e = episodes;
      saveCw(data);
    }
  }

  function clearContinue() {
    saveCw({ m: [], e: [] });
  }

  function dropProgress(item) {
    if (!item) return;
    var data = cw();
    if (item.kind === "movie") {
      var movies = [];
      for (var i = 0; i < data.m.length; i++) {
        if (String(data.m[i].id) !== String(item.id)) movies.push(data.m[i]);
      }
      data.m = movies;
      saveCw(data);
      return;
    }
    if (item.kind === "episode") {
      var episodes = [];
      for (var j = 0; j < data.e.length; j++) {
        if (String(data.e[j].eid) !== String(item.id)) episodes.push(data.e[j]);
      }
      data.e = episodes;
      saveCw(data);
      return;
    }
    if (item.kind === "series") {
      var kept = [];
      for (var s = 0; s < data.e.length; s++) {
        if (String(data.e[s].sid) !== String(item.id)) kept.push(data.e[s]);
      }
      data.e = kept;
      saveCw(data);
    }
  }

  function ratioOf(record) {
    if (!record || !record.u || record.p < 20) return 0;
    var ratio = record.p / record.u;
    if (ratio < 0.02) return 0;
    if (ratio > 0.98) return 0;
    return ratio;
  }

  function ratioFor(desc) {
    if (!desc) return 0;
    if (desc.kind === "movie") return ratioOf(movieRecord(desc.id));
    if (desc.kind === "episode") return ratioOf(episodeRecord(desc.id));
    if (desc.kind === "series") return ratioOf(seriesRecord(desc.id));
    return 0;
  }

  function movieCard(row) {
    return {
      kind: "movie",
      id: String(row.id),
      name: row.name || "Movie",
      icon: row.icon || "",
      number: "",
      categoryId: row.catId || "",
      categoryName: row.cat || "",
      extension: row.ext || "mp4",
      direct: row.direct || "",
      note: row.u ? (formatNote(row.p) + " / " + formatNote(row.u)) : formatNote(row.p),
      updated: row.t || 0
    };
  }

  function seriesCard(row) {
    var label = "S" + (row.se || "?") + " E" + (row.en || "?");
    return {
      kind: "series",
      id: String(row.sid),
      name: row.sn || row.name || "Series",
      icon: row.icon || "",
      number: "",
      categoryId: "",
      categoryName: label,
      extension: "",
      direct: "",
      note: label + "  ·  " + formatNote(row.p),
      updated: row.t || 0
    };
  }

  function formatNote(seconds) {
    seconds = Math.floor(seconds || 0);
    if (seconds < 0) seconds = 0;
    var hours = Math.floor(seconds / 3600);
    var mins = Math.floor((seconds % 3600) / 60);
    var secs = seconds % 60;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    if (hours > 0) return hours + ":" + pad(mins) + ":" + pad(secs);
    return mins + ":" + pad(secs);
  }

  function continueCards() {
    var data = cw();
    var cards = [];
    var seen = {};
    var i;
    for (i = 0; i < data.m.length; i++) cards.push(movieCard(data.m[i]));
    for (i = 0; i < data.e.length; i++) {
      var sid = String(data.e[i].sid);
      if (seen[sid]) continue;
      seen[sid] = true;
      cards.push(seriesCard(data.e[i]));
    }
    cards.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
    return cards;
  }

  function episodeItem(row) {
    if (!row) return null;
    var label = row.name || ("S" + (row.se || "?") + " E" + (row.en || "?"));
    return {
      kind: "episode",
      id: String(row.eid),
      seriesId: String(row.sid),
      seriesName: row.sn || "",
      name: label,
      icon: row.icon || "",
      number: "",
      categoryId: "",
      categoryName: row.sn || "",
      extension: row.ext || "mkv",
      direct: row.direct || "",
      season: row.se || "",
      episodeNum: row.en || ""
    };
  }

  function pushChannel(item) {
    if (!item || item.kind !== "live" || item.id == null) return;
    var list = read(HIST_KEY, []);
    if (Object.prototype.toString.call(list) !== "[object Array]") list = [];
    var next = [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) !== String(item.id)) next.push(list[i]);
    }
    next.unshift(compactItem(item));
    write(HIST_KEY, next.slice(0, CHANNEL_CAP));
  }

  function channelHistory() {
    var list = read(HIST_KEY, []);
    return Object.prototype.toString.call(list) === "[object Array]" ? list : [];
  }

  function openedMap() {
    var data = read(OPEN_KEY, null);
    if (!data || typeof data !== "object") return {};
    return data;
  }

  function openedCategories(section) {
    var list = openedMap()[section];
    return Object.prototype.toString.call(list) === "[object Array]" ? list : [];
  }

  function rememberCategory(section, id, name) {
    if (!section || id == null || id === "") return;
    var data = openedMap();
    var list = data[section];
    if (Object.prototype.toString.call(list) !== "[object Array]") list = [];
    var key = String(id);
    var next = [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (!list[i] || String(list[i].id) !== key) next.push(list[i]);
    }
    next.unshift({ id: key, name: name || "Category", t: Date.now() });
    data[section] = next.slice(0, OPEN_CAP);
    write(OPEN_KEY, data);
  }

  function prefs() {
    var data = read(PREF_KEY, null);
    if (!data || typeof data !== "object") data = { autoplay: true };
    if (typeof data.autoplay !== "boolean") data.autoplay = true;
    return data;
  }

  function autoplay() {
    return !!prefs().autoplay;
  }

  function setAutoplay(on) {
    var data = prefs();
    data.autoplay = !!on;
    write(PREF_KEY, data);
    return data.autoplay;
  }

  function toggleAutoplay() {
    return setAutoplay(!autoplay());
  }

  function audioLang() {
    var value = prefs().audioLang;
    if (value == null || value === "") return "";
    return String(value);
  }

  function setAudioLang(lang) {
    var data = prefs();
    data.audioLang = lang ? String(lang) : "";
    write(PREF_KEY, data);
    return data.audioLang;
  }

  function subLang() {
    var value = prefs().subLang;
    if (value == null || value === "") return "";
    return String(value);
  }

  function setSubLang(lang) {
    var data = prefs();
    data.subLang = lang ? String(lang) : "";
    write(PREF_KEY, data);
    return data.subLang;
  }

  function introMap() {
    var data = read(INTRO_KEY, null);
    if (!data || typeof data !== "object") return {};
    return data;
  }

  function introFor(seriesId) {
    if (seriesId == null || seriesId === "") return null;
    var value = introMap()[String(seriesId)];
    if (value == null || value === "") return null;
    var num = parseInt(value, 10);
    if (!isFinite(num) || num < 0) return null;
    if (num > 600) num = 600;
    return num;
  }

  function connection() {
    var data = read(CONN_KEY, null);
    if (!data || typeof data !== "object") return null;
    var server = data.server == null ? "" : String(data.server);
    var username = data.username == null ? "" : String(data.username);
    var password = data.password == null ? "" : String(data.password);
    if (!server || !username || !password) return null;
    return { server: server, username: username, password: password };
  }

  function setConnection(server, username, password) {
    write(CONN_KEY, {
      server: String(server || ""),
      username: String(username || ""),
      password: password == null ? "" : String(password)
    });
  }

  function cycleIntro(seriesId) {
    var steps = [85, 60, 45, 30, 120, 150, 0];
    var current = introFor(seriesId);
    if (current == null) current = 85;
    var idx = 0;
    var i;
    for (i = 0; i < steps.length; i++) {
      if (steps[i] === current) idx = i;
    }
    var next = steps[(idx + 1) % steps.length];
    var data = introMap();
    data[String(seriesId)] = next;
    write(INTRO_KEY, data);
    return next;
  }

  return {
    favorites: favorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    last: last,
    setLast: setLast,
    saveProgress: saveProgress,
    dropProgress: dropProgress,
    clearContinue: clearContinue,
    movieRecord: movieRecord,
    episodeRecord: episodeRecord,
    seriesRecord: seriesRecord,
    ratioFor: ratioFor,
    continueCards: continueCards,
    episodeItem: episodeItem,
    pushChannel: pushChannel,
    channelHistory: channelHistory,
    openedCategories: openedCategories,
    rememberCategory: rememberCategory,
    autoplay: autoplay,
    setAutoplay: setAutoplay,
    toggleAutoplay: toggleAutoplay,
    audioLang: audioLang,
    setAudioLang: setAudioLang,
    subLang: subLang,
    setSubLang: setSubLang,
    introFor: introFor,
    cycleIntro: cycleIntro,
    connection: connection,
    setConnection: setConnection
  };
})();
