var Util = (function () {
  function trim(value) {
    return String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
  }

  function configProblem() {
    var c = window.IPTV_CONFIG;
    if (!c || typeof c !== "object") {
      return "src/config.js did not load. Keep it as valid JavaScript: quotes around each value, and a semicolon at the end.";
    }
    var server = trim(c.server);
    var username = trim(c.username);
    var password = c.password == null ? "" : String(c.password);
    if (!server || !username || !password) {
      return "Set server, username, and password in src/config.js.";
    }
    if (username === "YOUR_USERNAME" || password === "YOUR_PASSWORD" || server.indexOf("example.com") !== -1) {
      return "placeholder";
    }
    if (server.indexOf("http://") !== 0 && server.indexOf("https://") !== 0) {
      return "The server URL in src/config.js must start with http:// or https://.";
    }
    return "";
  }

  function isWebOS() {
    var ua = (navigator && navigator.userAgent) || "";
    if (ua.indexOf("Web0S") !== -1 || ua.indexOf("webOS") !== -1) return true;
    if (window.PalmSystem) return true;
    return false;
  }

  function isTizen() {
    try { if (window.tizen) return true; } catch (err) {}
    var ua = (navigator && navigator.userAgent) || "";
    if (ua.indexOf("Tizen") !== -1) return true;
    if (ua.indexOf("SMART-TV") !== -1 && ua.indexOf("Samsung") !== -1) return true;
    return false;
  }

  function preferNativeHls(video) {
    if (isWebOS() || isTizen()) return true;
    if (!video || !video.canPlayType) return false;
    var a = video.canPlayType("application/vnd.apple.mpegurl") || "";
    var b = video.canPlayType("application/x-mpegURL") || "";
    return a === "probably" || a === "maybe" || b === "probably" || b === "maybe";
  }

  function hlsJsOk() {
    try {
      return !!(window.Hls && typeof window.Hls.isSupported === "function" && window.Hls.isSupported());
    } catch (err) {
      return false;
    }
  }

  function isDesktop() {
    if (isWebOS() || isTizen()) return false;
    var host = "";
    try { host = String(window.location.hostname || ""); } catch (err) {}
    return host === "127.0.0.1" || host === "localhost";
  }

  /* On the laptop, media is loaded through the local desktop server so the
     browser is allowed to play it. The television keeps the original URL. */
  function mediaUrl(url) {
    if (!url) return "";
    var str = String(url);
    if (str.indexOf("/desktop-media?u=") === 0) return str;
    if (!isDesktop()) return str;
    return "/desktop-media?u=" + encodeURIComponent(str);
  }

  function decodeText(value) {
    if (value == null) return "";
    var str = String(value);
    if (!str) return "";
    if (/\s/.test(str) || str.length < 8 || str.length % 4 !== 0) return str;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(str)) return str;
    try {
      var binary = atob(str);
      var encoded = "";
      for (var i = 0; i < binary.length; i++) {
        var hex = binary.charCodeAt(i).toString(16);
        if (hex.length < 2) hex = "0" + hex;
        encoded += "%" + hex;
      }
      var text = decodeURIComponent(encoded);
      if (!text) return str;
      for (var j = 0; j < text.length; j++) {
        var code = text.charCodeAt(j);
        if (code < 32 && code !== 9 && code !== 10 && code !== 13) return str;
      }
      return text;
    } catch (err) {
      return str;
    }
  }

  function pad2(n) {
    n = Math.floor(Math.abs(n));
    return (n < 10 ? "0" : "") + n;
  }

  function formatClock(date) {
    return pad2(date.getHours()) + ":" + pad2(date.getMinutes());
  }

  function formatDuration(seconds) {
    if (seconds == null || !isFinite(seconds) || seconds < 0) return "--:--";
    seconds = Math.floor(seconds);
    var hours = Math.floor(seconds / 3600);
    var mins = Math.floor((seconds % 3600) / 60);
    var secs = seconds % 60;
    if (hours > 0) return hours + ":" + pad2(mins) + ":" + pad2(secs);
    return mins + ":" + pad2(secs);
  }

  function formatTime(ts) {
    if (!ts) return "";
    var date = new Date(ts * 1000);
    if (isNaN(date.getTime())) return "";
    return formatClock(date);
  }

  function parseStamp(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number") return value > 2000000000 ? Math.floor(value / 1000) : value;
    var str = String(value);
    if (/^\d+$/.test(str)) {
      var n = parseInt(str, 10);
      return n > 2000000000 ? Math.floor(n / 1000) : n;
    }
    var match = str.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!match) return 0;
    var date = new Date(
      parseInt(match[1], 10),
      parseInt(match[2], 10) - 1,
      parseInt(match[3], 10),
      parseInt(match[4], 10),
      parseInt(match[5], 10),
      parseInt(match[6] || "0", 10)
    );
    var ms = date.getTime();
    if (isNaN(ms)) return 0;
    return Math.floor(ms / 1000);
  }

  function parseEpg(data) {
    var list = [];
    if (!data) return list;
    if (Object.prototype.toString.call(data) === "[object Array]") list = data;
    else if (data.epg_listings && Object.prototype.toString.call(data.epg_listings) === "[object Array]") list = data.epg_listings;
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i] || {};
      var start = parseStamp(item.start_timestamp || item.start);
      var end = parseStamp(item.stop_timestamp || item.end_timestamp || item.end || item.stop);
      out.push({
        title: decodeText(item.title || item.name || "") || "No title",
        description: decodeText(item.description || ""),
        start: start,
        end: end
      });
    }
    out.sort(function (a, b) { return (a.start || 0) - (b.start || 0); });
    return out;
  }

  function nowNext(items) {
    var nowSec = Math.floor(Date.now() / 1000);
    var nowItem = null;
    var nextItem = null;
    var i;
    for (i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.start && item.end && item.start <= nowSec && nowSec < item.end) nowItem = item;
    }
    if (nowItem) {
      for (i = 0; i < items.length; i++) {
        if (items[i].start && nowItem.end && items[i].start >= nowItem.end) {
          nextItem = items[i];
          break;
        }
      }
    } else if (items.length) {
      nowItem = items[0];
      nextItem = items.length > 1 ? items[1] : null;
    }
    return { now: nowItem, next: nextItem };
  }

  function progress(item) {
    if (!item || !item.start || !item.end || item.end <= item.start) return 0;
    var nowSec = Math.floor(Date.now() / 1000);
    var p = (nowSec - item.start) / (item.end - item.start);
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    return p;
  }

  function withTimeout(promise, ms, label) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error(label || "The server took too long to answer."));
      }, ms);
      promise.then(function (value) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(value);
      }, function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      });
    });
  }

  function asArray(data) {
    if (!data) return [];
    if (Object.prototype.toString.call(data) === "[object Array]") return data;
    return [];
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function letter(name) {
    var str = trim(name);
    if (!str) return "?";
    var ch = str.charAt(0).toUpperCase();
    if (ch < "A" || ch > "Z") {
      if (ch < "0" || ch > "9") return "#";
    }
    return ch;
  }

  function platformBack() {
    try {
      if (isTizen() && window.tizen && tizen.application) {
        tizen.application.getCurrentApplication().exit();
        return;
      }
    } catch (errTizen) {}
    try {
      if (window.webOS && typeof webOS.platformBack === "function") {
        webOS.platformBack();
        return;
      }
    } catch (err) {}
    try {
      if (window.PalmSystem && typeof PalmSystem.platformBack === "function") {
        PalmSystem.platformBack();
        return;
      }
    } catch (err2) {}
    try { window.close(); } catch (err3) {}
  }

  return {
    trim: trim,
    configProblem: configProblem,
    isWebOS: isWebOS,
    isTizen: isTizen,
    isDesktop: isDesktop,
    preferNativeHls: preferNativeHls,
    hlsJsOk: hlsJsOk,
    mediaUrl: mediaUrl,
    decodeText: decodeText,
    pad2: pad2,
    formatClock: formatClock,
    formatDuration: formatDuration,
    formatTime: formatTime,
    parseEpg: parseEpg,
    nowNext: nowNext,
    progress: progress,
    withTimeout: withTimeout,
    asArray: asArray,
    clearNode: clearNode,
    letter: letter,
    platformBack: platformBack
  };
})();
