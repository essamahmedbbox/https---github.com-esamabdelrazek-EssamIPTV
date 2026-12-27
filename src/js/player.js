var Player = (function () {
  var video = null;
  var hls = null;
  var token = 0;
  var callback = null;
  var expectUrl = "";

  function emit(type, message) {
    if (callback) callback(type, message || "");
  }

  function mediaErrorText() {
    if (!video || !video.error) return "Playback failed.";
    var code = video.error.code;
    if (code === 1) return "Playback was aborted.";
    if (code === 2) return "The network dropped the stream.";
    if (code === 3) return "This stream could not be decoded.";
    if (code === 4) return "This stream format is not supported.";
    return "Playback failed.";
  }

  function destroyHls() {
    if (!hls) return;
    try { hls.destroy(); } catch (err) {}
    hls = null;
  }

  function clearVideo() {
    if (!video) return;
    expectUrl = "";
    try { video.pause(); } catch (err) {}
    try { video.removeAttribute("src"); } catch (err2) {}
    while (video.firstChild) video.removeChild(video.firstChild);
    try { video.load(); } catch (err3) {}
  }

  var LANG = {
    en: "English", eng: "English", ar: "Arabic", ara: "Arabic",
    fr: "French", fre: "French", fra: "French", de: "German", ger: "German", deu: "German",
    es: "Spanish", spa: "Spanish", pt: "Portuguese", por: "Portuguese",
    ru: "Russian", rus: "Russian", tr: "Turkish", tur: "Turkish",
    it: "Italian", ita: "Italian", hi: "Hindi", hin: "Hindi",
    ur: "Urdu", urd: "Urdu", fa: "Persian", fas: "Persian", per: "Persian",
    zh: "Chinese", chi: "Chinese", zho: "Chinese", ja: "Japanese", jpn: "Japanese",
    ko: "Korean", kor: "Korean", nl: "Dutch", dut: "Dutch", nld: "Dutch",
    pl: "Polish", pol: "Polish", sv: "Swedish", swe: "Swedish",
    da: "Danish", dan: "Danish", no: "Norwegian", nor: "Norwegian",
    fi: "Finnish", fin: "Finnish", el: "Greek", gre: "Greek", ell: "Greek",
    he: "Hebrew", heb: "Hebrew", id: "Indonesian", ind: "Indonesian",
    ms: "Malay", may: "Malay", msa: "Malay", th: "Thai", tha: "Thai",
    vi: "Vietnamese", vie: "Vietnamese", uk: "Ukrainian", ukr: "Ukrainian",
    ro: "Romanian", rum: "Romanian", ron: "Romanian", cs: "Czech", cze: "Czech", ces: "Czech",
    hu: "Hungarian", hun: "Hungarian", bg: "Bulgarian", bul: "Bulgarian",
    hr: "Croatian", hrv: "Croatian", sr: "Serbian", srp: "Serbian",
    sk: "Slovak", slk: "Slovak", slo: "Slovak"
  };
  var CANON = {
    eng: "en", ara: "ar", fre: "fr", fra: "fr", ger: "de", deu: "de", spa: "es",
    por: "pt", rus: "ru", tur: "tr", ita: "it", hin: "hi", urd: "ur", fas: "fa", per: "fa",
    chi: "zh", zho: "zh", jpn: "ja", kor: "ko", dut: "nl", nld: "nl", pol: "pl",
    swe: "sv", dan: "da", nor: "no", fin: "fi", gre: "el", ell: "el", heb: "he",
    ind: "id", may: "ms", msa: "ms", tha: "th", vie: "vi", ukr: "uk", rum: "ro", ron: "ro",
    cze: "cs", ces: "cs", hun: "hu", bul: "bg", hrv: "hr", srp: "sr", slk: "sk", slo: "sk"
  };
  var NAME_CODE = {
    english: "en", arabic: "ar", french: "fr", german: "de", spanish: "es",
    portuguese: "pt", russian: "ru", turkish: "tr", italian: "it", hindi: "hi",
    urdu: "ur", persian: "fa", farsi: "fa", chinese: "zh", japanese: "ja",
    korean: "ko", dutch: "nl", polish: "pl", swedish: "sv", danish: "da",
    norwegian: "no", finnish: "fi", greek: "el", hebrew: "he", indonesian: "id",
    malay: "ms", thai: "th", vietnamese: "vi", ukrainian: "uk", romanian: "ro",
    czech: "cs", hungarian: "hu", bulgarian: "bg", croatian: "hr", serbian: "sr",
    slovak: "sk"
  };

  function canonLang(name, lang) {
    var code = String(lang || "").toLowerCase().replace(/^\s+|\s+$/g, "");
    var dash = code.indexOf("-");
    if (dash > 0) code = code.substring(0, dash);
    if (CANON[code]) code = CANON[code];
    if (code === "und") code = "";
    if (code && LANG[code]) return code;
    if (code.length === 2) return code;
    var spoken = String(name || "").toLowerCase().replace(/^\s+|\s+$/g, "");
    if (NAME_CODE[spoken]) return NAME_CODE[spoken];
    return "";
  }

  function trackLabel(name, lang, index, fallback) {
    var raw = String(name || "").replace(/^\s+|\s+$/g, "");
    var code = canonLang(raw, lang);
    var mapped = code && LANG[code] ? LANG[code] : "";
    var rawKey = raw.toLowerCase();
    var langKey = String(lang || "").toLowerCase();
    if (raw && rawKey !== langKey && rawKey !== "und" && rawKey !== code) {
      if (!(mapped && raw.length <= 3)) return raw;
    }
    if (mapped) return mapped;
    return fallback + " " + (index + 1);
  }

  function uniquify(list) {
    var seen = {};
    var i;
    for (i = 0; i < list.length; i++) {
      var label = list[i].label;
      if (seen[label]) {
        seen[label] += 1;
        list[i].label = label + " " + seen[label];
      } else seen[label] = 1;
    }
    return list;
  }

  function hlsAudio() {
    if (!hls || !hls.audioTracks || !hls.audioTracks.length) return null;
    var current = hls.audioTrack;
    var out = [];
    var i;
    for (i = 0; i < hls.audioTracks.length; i++) {
      var t = hls.audioTracks[i] || {};
      out.push({
        id: "h:" + i,
        label: trackLabel(t.name, t.lang, i, "Audio"),
        lang: canonLang(t.name, t.lang),
        selected: i === current
      });
    }
    if (current < 0 && out.length) out[0].selected = true;
    return uniquify(out);
  }

  function hlsSubs() {
    if (!hls || !hls.subtitleTracks || !hls.subtitleTracks.length) return null;
    var current = hls.subtitleTrack;
    var out = [{ id: "off", label: "Off", lang: "", selected: !(current >= 0) }];
    var i;
    for (i = 0; i < hls.subtitleTracks.length; i++) {
      var t = hls.subtitleTracks[i] || {};
      var label = trackLabel(t.name, t.lang, i, "Subtitles");
      if (t.forced && label.indexOf("forced") === -1) label += " (forced)";
      out.push({
        id: "h:" + i,
        label: label,
        lang: canonLang(t.name, t.lang),
        selected: i === current
      });
      if (i === current) out[0].selected = false;
    }
    return uniquify(out);
  }

  function nativeAudio() {
    var list = video && video.audioTracks;
    if (!list || !list.length) return null;
    var out = [];
    var any = false;
    var i;
    for (i = 0; i < list.length; i++) {
      var t = list[i];
      var on = !!t.enabled;
      if (on) any = true;
      out.push({
        id: "n:" + i,
        label: trackLabel(t.label, t.language, i, "Audio"),
        lang: canonLang(t.label, t.language),
        selected: on
      });
    }
    if (!any && out.length) out[0].selected = true;
    return uniquify(out);
  }

  function nativeSubs() {
    var list = video && video.textTracks;
    var found = [];
    var showing = false;
    if (list) {
      var i;
      for (i = 0; i < list.length; i++) {
        var kind = String(list[i].kind || "");
        if (kind === "metadata" || kind === "chapters" || kind === "descriptions") continue;
        found.push({ track: list[i], index: i });
        if (list[i].mode === "showing") showing = true;
      }
    }
    var out = [{ id: "off", label: "Off", lang: "", selected: !showing }];
    var j;
    for (j = 0; j < found.length; j++) {
      var item = found[j];
      out.push({
        id: "n:" + item.index,
        label: trackLabel(item.track.label, item.track.language, j, "Subtitles"),
        lang: canonLang(item.track.label, item.track.language),
        selected: item.track.mode === "showing"
      });
    }
    return uniquify(out);
  }

  function audioTracks() {
    var fromHls = hlsAudio();
    if (fromHls && fromHls.length) return fromHls;
    var native = nativeAudio();
    if (native && native.length) return native;
    return [{ id: "default", label: "Default", lang: "", selected: true }];
  }

  function subTracks() {
    var fromHls = hlsSubs();
    if (fromHls && fromHls.length > 1) return fromHls;
    return nativeSubs();
  }

  function selectAudio(id) {
    if (!id || id === "default") return;
    try {
      if (id.indexOf("h:") === 0 && hls) {
        hls.audioTrack = parseInt(id.substring(2), 10);
        return;
      }
      if (id.indexOf("n:") === 0 && video && video.audioTracks) {
        var n = parseInt(id.substring(2), 10);
        var i;
        for (i = 0; i < video.audioTracks.length; i++) video.audioTracks[i].enabled = i === n;
      }
    } catch (err) {}
  }

  function selectSub(id) {
    try {
      if (hls && hls.subtitleTracks && hls.subtitleTracks.length && (id === "off" || id.indexOf("h:") === 0)) {
        if (id === "off") {
          hls.subtitleTrack = -1;
          hls.subtitleDisplay = false;
        } else {
          hls.subtitleDisplay = true;
          hls.subtitleTrack = parseInt(id.substring(2), 10);
        }
        return;
      }
      if (!video || !video.textTracks) return;
      var pick = id.indexOf("n:") === 0 ? parseInt(id.substring(2), 10) : -1;
      var s;
      for (s = 0; s < video.textTracks.length; s++) {
        var kind = String(video.textTracks[s].kind || "");
        if (kind === "metadata" || kind === "chapters" || kind === "descriptions") continue;
        video.textTracks[s].mode = s === pick ? "showing" : "disabled";
      }
    } catch (err2) {}
  }

  function watchTrackList(list) {
    if (!list || !list.addEventListener) return;
    list.addEventListener("addtrack", function () { emit("tracks"); });
    list.addEventListener("removetrack", function () { emit("tracks"); });
    list.addEventListener("change", function () { emit("tracks"); });
  }

  function init(el) {
    video = el;
    try {
      video.setAttribute("mediaOption", JSON.stringify({
        htmlMediaOption: { useMediaOption: true, useStillImage: true }
      }));
    } catch (errStill) {}
    watchTrackList(video.textTracks);
    watchTrackList(video.audioTracks);
    video.addEventListener("loadedmetadata", function () { emit("tracks"); });
    video.addEventListener("playing", function () { emit("playing"); });
    video.addEventListener("pause", function () { emit("pause"); });
    video.addEventListener("ended", function () { emit("ended"); });
    video.addEventListener("timeupdate", function () {
      if (video.currentTime > 0 && !video.paused) emit("playing");
    });
    video.addEventListener("error", function () {
      var myToken = token;
      var myUrl = expectUrl;
      setTimeout(function () {
        if (myToken !== token || !myUrl) return;
        var current = video.currentSrc || video.src || "";
        if (current && current !== myUrl && current.indexOf(myUrl) === -1 && myUrl.indexOf(current) === -1) return;
        emit("error", mediaErrorText());
      }, 30);
    });
  }

  function startNative(url, myToken) {
    expectUrl = url;
    video.src = url;
    var playResult;
    try { playResult = video.play(); } catch (err) {
      emit("error", "Could not start playback.");
      return;
    }
    if (playResult && typeof playResult.then === "function") {
      playResult.then(function () {}, function (err) {
        if (myToken !== token) return;
        if (err && err.name === "AbortError") return;
        emit("error", (err && err.message) || "Could not start playback.");
      });
    }
  }

  function startHls(url, myToken) {
    expectUrl = url;
    try {
      hls = new window.Hls({
        enableWorker: false,
        lowLatencyMode: false,
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 1,
        levelLoadingTimeOut: 12000,
        fragLoadingTimeOut: 20000,
        fragLoadingMaxRetry: 2
      });
    } catch (err) {
      emit("error", "HLS player failed to start.");
      return;
    }
    hls.on(window.Hls.Events.ERROR, function (eventName, data) {
      if (myToken !== token || !data || !data.fatal) return;
      var type = window.Hls.ErrorTypes;
      if (data.type === type.NETWORK_ERROR) {
        try { hls.startLoad(); } catch (err) { emit("error", "Network error while loading the stream."); }
        return;
      }
      if (data.type === type.MEDIA_ERROR) {
        try { hls.recoverMediaError(); } catch (err2) { emit("error", "The stream could not be decoded."); }
        return;
      }
      emit("error", "Playback failed.");
    });
    function onTracks() {
      if (myToken !== token) return;
      emit("tracks");
    }
    if (window.Hls.Events.AUDIO_TRACKS_UPDATED) hls.on(window.Hls.Events.AUDIO_TRACKS_UPDATED, onTracks);
    if (window.Hls.Events.AUDIO_TRACK_SWITCHED) hls.on(window.Hls.Events.AUDIO_TRACK_SWITCHED, onTracks);
    if (window.Hls.Events.SUBTITLE_TRACKS_UPDATED) hls.on(window.Hls.Events.SUBTITLE_TRACKS_UPDATED, onTracks);
    if (window.Hls.Events.SUBTITLE_TRACK_SWITCH) hls.on(window.Hls.Events.SUBTITLE_TRACK_SWITCH, onTracks);
    hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
      if (myToken !== token) return;
      emit("tracks");
      var playResult;
      try { playResult = video.play(); } catch (err) { return; }
      if (playResult && typeof playResult.then === "function") {
        playResult.then(function () {}, function () {});
      }
    });
    hls.loadSource(url);
    hls.attachMedia(video);
  }

  function play(url, engine, cb) {
    token += 1;
    var myToken = token;
    callback = null;
    destroyHls();
    clearVideo();
    callback = function (type, message) {
      if (myToken !== token) return;
      cb(type, message);
    };
    if (!url) {
      emit("error", "This item has no stream address.");
      return;
    }
    if (engine === "hlsjs" && Util.hlsJsOk()) startHls(url, myToken);
    else startNative(url, myToken);
  }

  function stop() {
    token += 1;
    callback = null;
    destroyHls();
    clearVideo();
  }

  function togglePause() {
    if (!video) return false;
    if (video.paused) {
      try {
        var result = video.play();
        if (result && typeof result.then === "function") result.then(function () {}, function () {});
      } catch (err) {}
      return false;
    }
    try { video.pause(); } catch (err2) {}
    return true;
  }

  function seekBy(seconds) {
    if (!video) return false;
    var dur = video.duration;
    if (!isFinite(dur) || dur === Infinity || dur <= 0) return false;
    var next = (video.currentTime || 0) + seconds;
    if (next < 0) next = 0;
    if (next > dur - 0.4) next = Math.max(0, dur - 0.4);
    try { video.currentTime = next; } catch (err) { return false; }
    return true;
  }

  function seekTo(seconds) {
    if (!video) return false;
    var dur = video.duration;
    if (!isFinite(dur) || dur === Infinity || dur <= 0) return false;
    var next = seconds || 0;
    if (next < 0) next = 0;
    if (next > dur - 0.4) next = Math.max(0, dur - 0.4);
    try { video.currentTime = next; } catch (err) { return false; }
    return true;
  }

  function currentTime() {
    if (!video || !isFinite(video.currentTime)) return 0;
    return video.currentTime || 0;
  }

  function duration() {
    if (!video) return 0;
    var dur = video.duration;
    if (!isFinite(dur) || dur === Infinity || dur < 0) return 0;
    return dur;
  }

  function isPaused() {
    return !!(video && video.paused);
  }

  return {
    init: init,
    play: play,
    stop: stop,
    togglePause: togglePause,
    seekBy: seekBy,
    seekTo: seekTo,
    currentTime: currentTime,
    duration: duration,
    isPaused: isPaused,
    audioTracks: audioTracks,
    subTracks: subTracks,
    selectAudio: selectAudio,
    selectSub: selectSub
  };
})();
