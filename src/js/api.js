var Api = (function () {
  var resolvedRoot = "";

  function configuredRoot() {
    var raw = Util.trim(window.IPTV_CONFIG && IPTV_CONFIG.server);
    raw = raw.split("?")[0];
    raw = raw.replace(/\/+$/g, "");
    raw = raw.replace(/\/player_api\.php$/i, "");
    raw = raw.replace(/\/get\.php$/i, "");
    return raw;
  }

  function root() {
    return resolvedRoot || configuredRoot();
  }

  /* Some panels advertise :8080, but that port is a dead Cloudflare address
     while the same host on port 80 serves the playlist. */
  function alternateRoot(current) {
    var match = String(current).match(/^(https?:\/\/)([^\/:#]+):(\d+)$/i);
    if (!match) return "";
    if (match[3] === "80" || match[3] === "443") return "";
    return match[1] + match[2];
  }

  function enc(value) {
    return encodeURIComponent(value == null ? "" : String(value));
  }

  function playerUrl(params) {
    var c = window.IPTV_CONFIG || {};
    var url = root() + "/player_api.php?username=" + enc(c.username) + "&password=" + enc(c.password);
    if (params) {
      for (var key in params) {
        if (!Object.prototype.hasOwnProperty.call(params, key)) continue;
        if (params[key] == null || params[key] === "") continue;
        url += "&" + enc(key) + "=" + enc(params[key]);
      }
    }
    url += "&_=" + Date.now();
    return url;
  }

  function requestOnce(params, timeoutMs) {
    var host = root();
    return Util.withTimeout(fetch(Util.mediaUrl(playerUrl(params))).then(function (res) {
      if (!res.ok) throw new Error("The server at " + host + " returned HTTP " + res.status + ".");
      return res.text();
    }).then(function (text) {
      var data;
      try {
        data = JSON.parse(String(text || "").replace(/^\uFEFF/, ""));
      } catch (err) {
        throw new Error("The server at " + host + " did not return playlist data.");
      }
      if (data && data.user_info && String(data.user_info.auth) === "0") {
        throw new Error("Login failed. Check the host, username, and password.");
      }
      if (data && data.server_info && data.server_info.url) {
        var protocol = String(data.server_info.server_protocol || "http");
        var port = String(data.server_info.port || "");
        var announced = protocol + "://" + data.server_info.url;
        if (port && port !== "80" && port !== "443") announced += ":" + port;
        resolvedRoot = announced.replace(/\/+$/g, "");
      }
      return data;
    }), timeoutMs || 20000, "The server at " + host + " took too long to answer.");
  }

  function canRetry(err) {
    var msg = err && err.message ? String(err.message) : "";
    if (msg.indexOf("Login failed") !== -1) return false;
    if (msg.indexOf("did not return playlist") !== -1) return false;
    return true;
  }

  function get(params, timeoutMs) {
    return requestOnce(params, timeoutMs).then(null, function (err) {
      var alt = alternateRoot(root());
      if (!alt || !canRetry(err)) throw err;
      resolvedRoot = alt;
      return requestOnce(params, timeoutMs).then(null, function () {
        resolvedRoot = "";
        throw err;
      });
    });
  }

  function media(kind, id, ext) {
    var c = window.IPTV_CONFIG || {};
    return root() + "/" + kind + "/" + enc(c.username) + "/" + enc(c.password) + "/" + enc(id) + "." + ext;
  }

  function abs(url) {
    if (!url) return "";
    var str = String(url);
    if (str.indexOf("http://") === 0 || str.indexOf("https://") === 0) return str;
    if (str.indexOf("//") === 0) return "http:" + str;
    if (str.charAt(0) === "/") return root() + str;
    return str;
  }

  function reset() {
    resolvedRoot = "";
  }

  return {
    reset: reset,
    root: root,
    abs: abs,
    liveCategories: function () { return get({ action: "get_live_categories" }); },
    liveStreams: function (categoryId) {
      var params = { action: "get_live_streams" };
      if (categoryId) params.category_id = categoryId;
      return get(params, categoryId ? 25000 : 60000);
    },
    shortEpg: function (streamId) {
      return get({ action: "get_short_epg", stream_id: streamId, limit: 4 }, 12000);
    },
    vodCategories: function () { return get({ action: "get_vod_categories" }); },
    vodStreams: function (categoryId) {
      var params = { action: "get_vod_streams" };
      if (categoryId) params.category_id = categoryId;
      return get(params, categoryId ? 25000 : 60000);
    },
    seriesCategories: function () { return get({ action: "get_series_categories" }); },
    seriesList: function (categoryId) {
      var params = { action: "get_series" };
      if (categoryId) params.category_id = categoryId;
      return get(params, categoryId ? 25000 : 60000);
    },
    seriesInfo: function (seriesId) {
      return get({ action: "get_series_info", series_id: seriesId }, 30000);
    },
    vodInfo: function (vodId) {
      return get({ action: "get_vod_info", vod_id: vodId }, 20000);
    },
    liveUrl: function (id, ext) { return media("live", id, ext); },
    movieUrl: function (id, ext) { return media("movie", id, ext); },
    seriesUrl: function (id, ext) { return media("series", id, ext); }
  };
})();
