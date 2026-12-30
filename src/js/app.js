(function () {
  var SECTIONS = [
    { id: "live", label: "Live" },
    { id: "movies", label: "Movies" },
    { id: "series", label: "Series" }
  ];

  var current = "setup";
  var connectCanCancel = false;
  var connectBusy = false;
  var settingsOpen = false;
  var settingsRow = 0;
  var settingsLangOnly = true;
  var stack = [];
  var homeFocus = "hub";
  var homeView = "hub";
  var homeCard = "movies";
  var homeSlot = -1;
  var sectionIndex = 0;
  var categoryCache = { live: null, movies: null, series: null };
  var categoryError = { live: "", movies: "", series: "" };
  var categoryFresh = { movies: null, series: null };
  var categoryFreshLoading = { movies: false, series: false };
  var streamCache = {};
  var epgCache = {};
  var toastTimer = 0;
  var digitBuffer = "";
  var digitTimer = 0;
  var overlayTimer = 0;
  var lastMouseX = -1;
  var lastMouseY = -1;
  var introCount = 0;
  var introTimer = 0;
  var introOfferedId = "";
  var SKIP_STEP = 30;
  var INTRO_SKIP = 180;
  var listEpgTimer = 0;
  var playToken = 0;
  var playTimer = 0;
  var reconnects = 0;
  var playPhase = "loading";
  var userPaused = false;
  var pauseStillOn = false;
  var playerCtl = 2;
  var trackOpen = false;
  var trackCol = "audio";
  var trackIndex = 0;
  var audioPrefApplied = false;
  var subPrefApplied = false;
  var errorText = "";
  var stepLabel = "";
  var playerList = [];
  var playerIndex = 0;
  var playerEpg = null;
  var playerEpgReady = false;
  var listEpg = null;
  var listKind = "live";
  var listTitle = "";
  var listTitleId = "";
  var listKicker = "";
  var listKickerId = "";
  var listCategoryId = "";
  var listCategoryName = "";
  var listItems = [];
  var listFocus = "list";
  var continueTab = "movies";
  var searchQuery = "";
  var detailTitle = "";
  var detailCategory = "";
  var detailSeasons = [];
  var detailSeasonIndex = 0;
  var detailEpisodes = {};
  var detailFocus = "episodes";
  var detailCover = "";
  var detailMode = "series";
  var detailSeriesId = "";
  var detailInfo = null;
  var detailTrailer = "";
  var detailCast = [];
  var detailActions = [];
  var detailAction = 0;
  var detailCastIndex = 0;
  var detailMovie = null;
  var messageRetry = null;
  var pendingResume = 0;
  var lastCwAt = 0;
  var skipDoneId = "";
  var skipHold = "";
  var creditsDoneId = "";
  var creditsHold = "";
  var modalOpen = false;
  var modalIndex = 0;
  var modalYes = null;
  var modalNo = null;
  var nextCard = null;

  var homeList;
  var channelList;
  var episodeList;
  var browseList;
  var browseCategoryId = "";
  var browseCategoryName = "";
  var browseLoading = false;
  var browseLoadToken = 0;
  var browseSource = [];
  var browseQuery = "";
  var browsePane = "";
  var browseFadeTimer = 0;
  var browseFadeAt = 0;
  var browseAllLoading = { movies: false, series: false };
  var browseAllError = { movies: "", series: "" };
  var browseSearchTimer = 0;

  function $(id) { return document.getElementById(id); }

  function splashOpen() {
    var splash = $("splash");
    if (!splash) return false;
    var name = splash.className || "";
    return name.indexOf("is-gone") === -1 && name.indexOf("is-off") === -1;
  }

  function dismissSplash() {
    var splash = $("splash");
    if (!splash || !splashOpen()) return;
    splash.className = "splash is-off";
    setTimeout(function () {
      if (splash.className.indexOf("is-off") !== -1) splash.className = "splash is-gone";
    }, 420);
  }

  function sectionId() { return SECTIONS[sectionIndex].id; }

  function toast(text) {
    var node = $("toast");
    node.textContent = text;
    node.className = "is-on";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.className = ""; }, 2200);
  }

  function showOnly(id) {
    var ids = ["screen-setup", "screen-connect", "screen-home", "screen-list", "screen-detail", "screen-player"];
    for (var i = 0; i < ids.length; i++) {
      $(ids[i]).className = ids[i] === id ? "screen is-on" : "screen";
    }
    syncDeskBack();
  }

  function heartMarkup(on) {
    var fill = on ? "#FF2BD6" : "none";
    var stroke = on ? "#FF2BD6" : "#FFFFFF";
    return "<svg class=\"heart\" viewBox=\"0 0 24 24\"><path fill=\"" + fill + "\" stroke=\"" + stroke + "\" stroke-width=\"2\" d=\"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z\"></path></svg>";
  }

  function paintHeart(node, on) {
    if (!node) return;
    node.innerHTML = heartMarkup(!!on);
  }

  function syncDeskBack() {
    if (!Util.isDesktop()) return;
    var btn = $("desk-back");
    if (!btn) return;
    if (current === "home") {
      btn.className = "desk-back is-close";
      btn.innerHTML = "<svg viewBox=\"0 0 24 24\"><path fill=\"#FFFFFF\" d=\"M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z\"></path></svg>";
    } else {
      btn.className = "desk-back";
      btn.innerHTML = "<svg viewBox=\"0 0 24 24\"><path fill=\"#FFFFFF\" d=\"M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20z\"></path></svg>";
    }
  }

  function fullscreenOn() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.webkitCurrentFullScreenElement);
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    if (fullscreenOn()) {
      if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.webkitCancelFullScreen) document.webkitCancelFullScreen();
      else if (document.exitFullscreen) document.exitFullscreen();
    } else {
      try {
        if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        else if (root.webkitRequestFullScreen) root.webkitRequestFullScreen();
        else if (root.requestFullscreen) {
          var pending = root.requestFullscreen();
          if (pending && pending.catch) pending.catch(function () { toast(I18n.t("fullscreenBlocked")); });
        } else toast(I18n.t("fullscreenUnavailable"));
      } catch (err) {
        toast(I18n.t("fullscreenBlocked"));
      }
    }
    setTimeout(syncFullButton, 250);
  }

  function syncFullButton() {
    var btn = $("desk-full");
    if (!btn) return;
    btn.className = fullscreenOn() ? "desk-full is-window" : "desk-full";
  }

  function closeDesktop() {
    Util.platformBack();
    setTimeout(function () {
      if (current === "home") toast(I18n.t("quitHint"));
    }, 400);
  }

  function fitStage() {
    var stage = $("stage");
    var sx = window.innerWidth / 1920;
    var sy = window.innerHeight / 1080;
    var scale = sx < sy ? sx : sy;
    if (!scale || scale <= 0) scale = 1;
    var x = Math.round((window.innerWidth - 1920 * scale) / 2);
    var y = Math.round((window.innerHeight - 1080 * scale) / 2);
    stage.style.left = x + "px";
    stage.style.top = y + "px";
    stage.style.webkitTransformOrigin = "0 0";
    stage.style.transformOrigin = "0 0";
    stage.style.webkitTransform = "scale(" + scale + ")";
    stage.style.transform = "scale(" + scale + ")";
  }

  function VirtualList(mount, options) {
    this.mount = mount;
    this.rowHeight = options.rowHeight || 96;
    this.renderRow = options.renderRow;
    this.onActivate = options.onActivate || function () {};
    this.onChange = options.onChange || function () {};
    this.emptyText = options.emptyText || I18n.t("nothingToShow");
    this.columns = options.columns || 1;
    this.insetTop = options.insetTop || 0;
    this.cover = options.cover || 0;
    this.items = [];
    this.index = 0;
    this.active = true;
    this.top = 0;
    this._lock = false;
    this._gen = 0;
    this._key = "";
    this._scrollTimer = 0;
    var self = this;
    mount.addEventListener("scroll", function () {
      if (self._lock) return;
      self.top = mount.scrollTop;
      if (self._scrollTimer) clearTimeout(self._scrollTimer);
      self._scrollTimer = setTimeout(function () {
        self._scrollTimer = 0;
        if (!self._lock) self.paint();
      }, 50);
    });
  }

  VirtualList.prototype.viewHeight = function () {
    return this.mount.clientHeight || 700;
  };

  VirtualList.prototype.current = function () {
    if (!this.items.length) return null;
    return this.items[this.index];
  };

  VirtualList.prototype.ensure = function () {
    if (!this.items.length) { this.top = 0; return; }
    var view = this.viewHeight();
    var rowIndex = Math.floor(this.index / this.columns);
    var rowTop = rowIndex * this.rowHeight;
    var rowBottom = rowTop + this.rowHeight;
    var pad = this.rowHeight * 0.2;
    var origin = this.insetTop || 0;
    var cover = this.cover || 0;
    var contentTop = origin + rowTop;
    var contentBottom = origin + rowBottom;
    if (contentTop < this.top + cover + pad) this.top = contentTop - cover - pad;
    else if (contentBottom > this.top + view - pad) this.top = contentBottom - view + pad;
    if (this.top < 0) this.top = 0;
  };

  VirtualList.prototype.windowKey = function () {
    var cols = this.columns || 1;
    var visualRows = Math.ceil(this.items.length / cols);
    var scrolled = this.top - (this.insetTop || 0);
    if (scrolled < 0) scrolled = 0;
    var start = Math.floor(scrolled / this.rowHeight) - 2;
    var end = Math.ceil((scrolled + this.viewHeight()) / this.rowHeight) + 2;
    if (start < 0) start = 0;
    if (end > visualRows) end = visualRows;
    return { start: start, end: end, key: this._gen + ":" + start + ":" + end };
  };

  VirtualList.prototype.syncFocus = function () {
    var spacer = this.mount.firstChild;
    if (!spacer) return;
    var cols = this.columns || 1;
    var rows = spacer.childNodes;
    var i;
    var c;
    for (i = 0; i < rows.length; i++) {
      if (cols === 1) {
        var idx = parseInt(rows[i].getAttribute("data-i"), 10);
        var focused = this.active && idx === this.index;
        var name = this.rowName(idx, focused, false);
        if (rows[i].className !== name) rows[i].className = name;
      } else {
        var cells = rows[i].childNodes;
        for (c = 0; c < cells.length; c++) {
          var index = parseInt(cells[c].getAttribute("data-i"), 10);
          var on = this.active && index === this.index;
          var cls = "tile" + (on ? " is-focused" : "");
          if (cells[c].className !== cls) cells[c].className = cls;
        }
      }
    }
  };

  VirtualList.prototype.placeScroll = function () {
    var mount = this.mount;
    this._lock = true;
    if (mount.scrollTop !== this.top) mount.scrollTop = this.top;
    this._lock = false;
  };

  VirtualList.prototype.paint = function () {
    if (this._scrollTimer) {
      clearTimeout(this._scrollTimer);
      this._scrollTimer = 0;
    }
    var mount = this.mount;
    var self = this;
    var cols = this.columns || 1;
    if (!this.items.length) {
      this._key = "";
      this._lock = true;
      Util.clearNode(mount);
      var empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = this.emptyText;
      mount.appendChild(empty);
      this.top = 0;
      mount.scrollTop = 0;
      this._lock = false;
      return;
    }
    var win = this.windowKey();
    if (this._key === win.key && mount.firstChild) {
      this.syncFocus();
      this.placeScroll();
      return;
    }
    this._key = win.key;
    var start = win.start;
    var end = win.end;
    this._lock = true;
    Util.clearNode(mount);
    var visualRows = Math.ceil(this.items.length / cols);
    var spacer = document.createElement("div");
    spacer.className = "vlist-spacer";
    spacer.style.height = (visualRows * this.rowHeight) + "px";
    for (var r = start; r < end; r++) {
      (function (rowIndex) {
        var row = document.createElement("div");
        row.className = self.rowName(rowIndex * cols, self.active && cols === 1 && (rowIndex * cols) === self.index, cols > 1);
        row.style.top = (rowIndex * self.rowHeight) + "px";
        row.style.height = self.rowHeight + "px";
        var from = rowIndex * cols;
        var to = from + cols;
        if (to > self.items.length) to = self.items.length;
        if (cols === 1) {
          row.setAttribute("data-i", String(from));
          self.renderRow(row, self.items[from], from);
          row.onclick = function () {
            self.index = from;
            self.active = true;
            self.ensure();
            self.paint();
            self.onChange(self.current(), self.index);
            self.onActivate(self.items[from], from);
          };
        } else {
          for (var c = from; c < to; c++) {
            (function (index) {
              var cell = document.createElement("div");
              cell.setAttribute("data-i", String(index));
              cell.className = "tile" + (self.active && index === self.index ? " is-focused" : "");
              self.renderRow(cell, self.items[index], index);
              cell.onclick = function () {
                self.index = index;
                self.active = true;
                self.ensure();
                self.paint();
                self.onChange(self.current(), self.index);
                self.onActivate(self.items[index], index);
              };
              row.appendChild(cell);
            })(c);
          }
        }
        spacer.appendChild(row);
      })(r);
    }
    mount.appendChild(spacer);
    if (mount.scrollTop !== this.top) mount.scrollTop = this.top;
    this._lock = false;
  };

  VirtualList.prototype.setItems = function (items, index) {
    this._gen = (this._gen || 0) + 1;
    this.items = items || [];
    if (typeof index === "number") this.index = index;
    if (this.index >= this.items.length) this.index = this.items.length - 1;
    if (this.index < 0) this.index = 0;
    this.ensure();
    this.paint();
    this.onChange(this.current(), this.index);
  };

  VirtualList.prototype.move = function (delta) {
    if (!this.items.length) return;
    var next = this.index + delta;
    if (next < 0) next = 0;
    if (next > this.items.length - 1) next = this.items.length - 1;
    if (next === this.index) return;
    this.index = next;
    this.ensure();
    this.paint();
    this.onChange(this.current(), this.index);
  };

  VirtualList.prototype.setIndex = function (index) {
    if (!this.items.length) return;
    if (index < 0) index = 0;
    if (index > this.items.length - 1) index = this.items.length - 1;
    this.index = index;
    this.active = true;
    this.ensure();
    this.paint();
    this.onChange(this.current(), this.index);
  };

  VirtualList.prototype.setActive = function (on) {
    this.active = !!on;
    this.paint();
  };

  VirtualList.prototype.refresh = function () {
    this._key = "";
    this.paint();
  };

  VirtualList.prototype.rowName = function (index, focused, grid) {
    var name = "vrow" + (grid ? " grid-row" : "") + (focused ? " is-focused" : "");
    if (!grid && this.mark) name += this.mark(index) || "";
    return name;
  };

  function attachImage(parent, url) {
    var img = document.createElement("img");
    img.alt = "";
    img.onload = function () { img.className = "is-on"; };
    img.onerror = function () {
      if (img.parentNode) img.parentNode.removeChild(img);
    };
    parent.appendChild(img);
    img.src = url;
    if (img.complete && img.naturalWidth) img.className = "is-on";
  }

  function playbackKind() {
    if (listKind === "movies") return "movie";
    return listKind;
  }

  function asDescriptor(item) {
    if (!item) return null;
    if (item.kind && item.id != null && item.name && item.stream_id == null && item.series_id == null) return item;
    return describeStream(item, playbackKind(), listCategoryName, listCategoryId);
  }

  function logoBox(url, name, className) {
    var box = document.createElement("div");
    box.className = className || "logo";
    var letter = document.createElement("div");
    letter.className = "logo-letter";
    letter.textContent = Util.letter(name);
    box.appendChild(letter);
    if (url) attachImage(box, url);
    return box;
  }

  function fillLogo(box, url, name) {
    var src = url || "";
    var label = name || "";
    if (box.getAttribute("data-src") === src && box.getAttribute("data-name") === label) return;
    box.setAttribute("data-src", src);
    box.setAttribute("data-name", label);
    Util.clearNode(box);
    var letter = document.createElement("div");
    letter.className = "logo-letter";
    letter.textContent = Util.letter(name);
    box.appendChild(letter);
    if (url) attachImage(box, url);
  }

  function textBlock(title, sub) {
    var wrap = document.createElement("div");
    wrap.className = "row-text";
    var h = document.createElement("div");
    h.className = "row-title ellipsis";
    h.textContent = title || "";
    wrap.appendChild(h);
    if (sub) {
      var s = document.createElement("div");
      s.className = "row-sub ellipsis";
      s.textContent = sub;
      wrap.appendChild(s);
    }
    return wrap;
  }

  function favPill(item) {
    var pill = document.createElement("div");
    var saved = Storage.isFavorite(item);
    pill.className = "fav-pill" + (saved ? " is-on" : "");
    paintHeart(pill, saved);
    return pill;
  }

  function describeStream(raw, kind, categoryName, categoryId) {
    if (!raw) return null;
    if (raw.kind && raw.id != null && raw.name && !raw.stream_id && !raw.series_id) return raw;
    if (kind === "series") {
      return {
        kind: "series",
        id: String(raw.series_id != null ? raw.series_id : raw.id),
        name: Util.decodeText(raw.name || I18n.t("series")),
        icon: Api.abs(raw.cover || raw.stream_icon || ""),
        number: "",
        categoryId: categoryId || raw.category_id || "",
        categoryName: categoryName || "",
        extension: "",
        direct: ""
      };
    }
    var id = raw.stream_id != null ? raw.stream_id : raw.id;
    return {
      kind: kind,
      id: String(id),
      name: Util.decodeText(raw.name || raw.title || I18n.t("category")),
      icon: Api.abs(raw.stream_icon || raw.cover || ""),
      number: raw.num != null ? String(raw.num) : "",
      categoryId: categoryId || raw.category_id || "",
      categoryName: categoryName || "",
      extension: raw.container_extension || (kind === "movie" ? "mp4" : ""),
      direct: raw.direct_source || ""
    };
  }

  function sortByNumber(items) {
    var copy = items.slice();
    var numbered = false;
    for (var i = 0; i < copy.length; i++) {
      if (copy[i] && copy[i].num != null && copy[i].num !== "") numbered = true;
    }
    if (!numbered) return copy;
    copy.sort(function (a, b) {
      return (parseInt(a.num, 10) || 0) - (parseInt(b.num, 10) || 0);
    });
    return copy;
  }

  function showMessage(opts) {
    current = "message";
    messageRetry = opts.retry || null;
    showOnly("screen-setup");
    var card = $("setup-card");
    Util.clearNode(card);
    var h = document.createElement("h1");
    h.textContent = opts.title;
    card.appendChild(h);
    var parts = opts.paragraphs || [];
    for (var i = 0; i < parts.length; i++) {
      var p = document.createElement("p");
      p.textContent = parts[i];
      card.appendChild(p);
    }
    if (opts.path) {
      var path = document.createElement("div");
      path.className = "path";
      path.textContent = opts.path;
      card.appendChild(path);
    }
    if (opts.fields) {
      var fields = document.createElement("div");
      fields.className = "fields";
      fields.textContent = opts.fields;
      card.appendChild(fields);
    }
    if (messageRetry) {
      var retry = document.createElement("div");
      retry.className = "retry";
      retry.textContent = I18n.t("retry");
      card.appendChild(retry);
    }
    if (opts.fine) {
      var fine = document.createElement("p");
      fine.className = "fine";
      fine.textContent = opts.fine;
      card.appendChild(fine);
    }
  }

  function showPlaceholder() {
    showMessage({
      title: I18n.t("addLogin"),
      paragraphs: [
        I18n.t("sampleBody"),
        I18n.t("sampleSteps")
      ],
      path: "src/config.js",
      fields: "server:    http://your-server:8080\nusername:  your user\npassword:  your password",
      fine: I18n.t("sampleFine")
    });
  }

  function showBootError(message) {
    if (Util.isDesktop()) {
      showConnect(message, false);
      return;
    }
    showMessage({
      title: I18n.t("playlistFailed"),
      paragraphs: [configText(message)],
      path: "src/config.js",
      retry: function () { bootData(); },
      fine: I18n.t("playlistFine")
    });
  }

  function normalizeHost(raw) {
    var host = Util.trim(raw);
    if (!host) return "";
    if (host.indexOf("http://") !== 0 && host.indexOf("https://") !== 0) host = "http://" + host;
    host = host.split("?")[0];
    host = host.replace(/\/+$/g, "");
    host = host.replace(/\/player_api\.php$/i, "");
    host = host.replace(/\/get\.php$/i, "");
    return host;
  }

  function applySavedConnection() {
    if (!Util.isDesktop()) return;
    var saved = Storage.connection();
    if (!saved) return;
    window.IPTV_CONFIG = {
      server: saved.server,
      username: saved.username,
      password: saved.password
    };
    Api.reset();
  }

  function showConnect(message, canCancel) {
    connectCanCancel = !!canCancel;
    connectBusy = false;
    current = "connect";
    showOnly("screen-connect");
    var saved = Storage.connection();
    var c = saved || window.IPTV_CONFIG || {};
    $("conn-host").value = c.server || "";
    $("conn-user").value = c.username || "";
    $("conn-pass").value = c.password || "";
    $("conn-error").textContent = message && message !== "placeholder" ? message : "";
    $("conn-cancel").style.display = connectCanCancel ? "inline-block" : "none";
    var focusId = "conn-host";
    if ($("conn-host").value && !$("conn-user").value) focusId = "conn-user";
    else if ($("conn-host").value && $("conn-user").value && !$("conn-pass").value) focusId = "conn-pass";
    setTimeout(function () {
      var field = $(focusId);
      if (field && field.focus) field.focus();
    }, 30);
  }

  function cancelConnect() {
    if (!connectCanCancel || connectBusy) return;
    connectBusy = false;
    bootData();
  }

  function commitConnection(host, username, password, errorNode, onOk) {
    if (!host || !username || !password) {
      errorNode.textContent = I18n.t("hostRequired");
      return;
    }
    if (host.indexOf("http://") !== 0 && host.indexOf("https://") !== 0) {
      errorNode.textContent = I18n.t("hostHttp");
      return;
    }
    connectBusy = true;
    errorNode.textContent = I18n.t("checking");
    window.IPTV_CONFIG = { server: host, username: username, password: password };
    Api.reset();
    Api.liveCategories().then(function () {
      connectBusy = false;
      Storage.setConnection(host, username, password);
      if (onOk) onOk();
      else bootData();
      toast(I18n.t("connected"));
    }, function (err) {
      connectBusy = false;
      errorNode.textContent = err && err.message ? err.message : I18n.t("serverUnreachable");
    });
  }

  function submitConnect() {
    if (connectBusy) return;
    var host = normalizeHost($("conn-host").value);
    $("conn-host").value = host;
    commitConnection(host, Util.trim($("conn-user").value), $("conn-pass").value == null ? "" : String($("conn-pass").value), $("conn-error"), null);
  }

  function submitSettingsConnect() {
    if (connectBusy) return;
    var host = normalizeHost($("set-host").value);
    $("set-host").value = host;
    commitConnection(host, Util.trim($("set-user").value), $("set-pass").value == null ? "" : String($("set-pass").value), $("set-error"), function () {
      closeSettings();
      bootData();
    });
  }

  function enter(name) {
    stack.push(name);
    current = name;
  }

  function leavePlayer() {
    rememberProgress(true);
    clearNext();
    hidePauseStill();
    playToken += 1;
    if (playTimer) clearTimeout(playTimer);
    playTimer = 0;
    if (overlayTimer) clearTimeout(overlayTimer);
    setChromeHidden(false);
    stopIntroOffer();
    Player.stop();
  }

  function goBack() {
    if (trailerOpen()) {
      closeTrailer();
      return;
    }
    if (current === "player" && trackOpen) {
      closeTracks();
      showOverlay();
      return;
    }
    if (current === "player") {
      leavePlayer();
      stack.pop();
      while (stack.length && stack[stack.length - 1] === "player") stack.pop();
      if (!stack.length) stack.push("home");
      restore(stack[stack.length - 1]);
      return;
    }
    if (current === "detail" || current === "list") {
      stack.pop();
      if (!stack.length) stack.push("home");
      restore(stack[stack.length - 1]);
      return;
    }
    Util.platformBack();
  }

  function restore(name) {
    current = name;
    if (name === "home") renderHome();
    else if (name === "list") renderList();
    else if (name === "detail") renderDetail();
    else if (name === "player") showOnly("screen-player");
    else renderHome();
  }

  function hubIcon(name) {
    var paths = {
      tv: "M4 7h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm4 14h8",
      movie: "M8 5v14l11-7z",
      series: "M4 6h16v12H4zM8 6v12M4 10h16M4 14h16",
      heart: "M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z"
    };
    var wrap = document.createElement("div");
    wrap.className = "hub-icon";
    wrap.innerHTML = "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#FFFFFF\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"" + (paths[name] || paths.tv) + "\"></path></svg>";
    return wrap;
  }

  function hubSubtitle(id) {
    var cats;
    if (id === "favorites") return I18n.count(Storage.favorites().length, "savedWord");
    cats = categoryCache[id];
    if (!cats) return categoryError[id] || I18n.t("loadingCategories");
    return I18n.count(cats.length, "categoriesWord");
  }

  function hubStructureKey() {
    var fav = Storage.favorites();
    var cw = Storage.continueCards();
    var bits = [I18n.lang(), String(fav.length), String(cw.length)];
    var i;
    for (i = 0; i < fav.length && i < 3; i++) bits.push("f" + String(fav[i].id));
    for (i = 0; i < cw.length && i < 4; i++) bits.push("c" + String(cw[i].id) + ":" + (cw[i].note || ""));
    return bits.join("|");
  }

  function paintHubFocus() {
    var mount = $("home-hub");
    var focused = homeFocus === "hub" ? homeCard : "";
    var nodes;
    var i;
    var node;
    var id;
    var on;
    var cls;
    if (!mount) return;
    nodes = mount.childNodes;
    for (i = 0; i < nodes.length; i++) {
      node = nodes[i];
      if (!node.getAttribute) continue;
      id = node.getAttribute("data-hub");
      on = focused === id;
      cls = String(node.className || "").replace(/\s*is-focused/g, "").replace(/\s*is-active/g, "");
      if (id === "favorites" || id === "continue") {
        if (on && homeSlot < 0) cls += " is-focused";
        else if (on && homeSlot >= 0) cls += " is-active";
      } else if (on) cls += " is-focused";
      node.className = cls;
    }
    var liveSub = mount.querySelector(".hub-live .hub-sub");
    var movieSub = mount.querySelector(".hub-movies .hub-sub");
    var seriesSub = mount.querySelector(".hub-series .hub-sub");
    if (liveSub) liveSub.textContent = hubSubtitle("live");
    if (movieSub) movieSub.textContent = hubSubtitle("movies");
    if (seriesSub) seriesSub.textContent = hubSubtitle("series");
    var favSub = mount.querySelector(".hub-fav .hub-sub");
    if (favSub) favSub.textContent = I18n.count(Storage.favorites().length, "savedWord");
    var cwSub = mount.querySelector(".hub-side-sub");
    var cards = Storage.continueCards();
    if (cwSub) cwSub.textContent = cards.length ? I18n.f("continueCount", { n: cards.length }) : I18n.t("continueKicker");
    var sees = mount.querySelectorAll(".hub-see");
    for (i = 0; i < sees.length; i++) {
      var seeId = sees[i].getAttribute("data-see");
      sees[i].className = "hub-see" + (focused === seeId && homeSlot === 0 ? " is-focused" : "");
    }
    var favs = mount.querySelectorAll(".hub-fav-item");
    for (i = 0; i < favs.length; i++) {
      var fi = parseInt(favs[i].getAttribute("data-fav"), 10);
      favs[i].className = "hub-fav-item" + (focused === "favorites" && homeSlot === fi + 1 ? " is-focused" : "");
    }
    var rows = mount.querySelectorAll(".hub-cw");
    for (i = 0; i < rows.length; i++) {
      var ci = parseInt(rows[i].getAttribute("data-cw"), 10);
      rows[i].className = "hub-cw" + (focused === "continue" && homeSlot === ci + 1 ? " is-focused" : "");
    }
  }

  function renderHub() {
    var mount = $("home-hub");
    var cards = [
      { id: "live", cls: "hub-live", title: "liveTv", icon: "tv" },
      { id: "movies", cls: "hub-movies", title: "movies", icon: "movie" },
      { id: "series", cls: "hub-series", title: "series", icon: "series" }
    ];
    var focused = homeFocus === "hub" ? homeCard : "";
    var i;
    if (mount && mount.getAttribute("data-key") === hubStructureKey() && mount.childNodes.length === 5) {
      paintHubFocus();
      return;
    }
    Util.clearNode(mount);
    for (i = 0; i < cards.length; i++) {
      var spec = cards[i];
      var card = document.createElement("div");
      var title = document.createElement("div");
      var sub = document.createElement("div");
      card.className = "hub-card " + spec.cls + (focused === spec.id ? " is-focused" : "");
      card.setAttribute("data-hub", spec.id);
      title.className = "hub-title";
      title.textContent = I18n.t(spec.title);
      sub.className = "hub-sub";
      sub.textContent = hubSubtitle(spec.id);
      card.appendChild(hubIcon(spec.icon));
      card.appendChild(title);
      card.appendChild(sub);
      mount.appendChild(card);
    }
    mount.appendChild(renderHubFavorites(focused === "favorites"));
    mount.appendChild(renderHubContinue(focused === "continue"));
    mount.setAttribute("data-key", hubStructureKey());
  }

  function hubInnerCount(id) {
    var rows;
    if (id === "continue") {
      rows = Storage.continueCards();
      return rows.length < 4 ? rows.length : 4;
    }
    if (id === "favorites") {
      rows = Storage.favorites();
      return rows.length < 3 ? rows.length : 3;
    }
    return 0;
  }

  function renderHubFavorites(focused) {
    var card = document.createElement("div");
    var items = Storage.favorites();
    var i;
    card.className = "hub-card hub-fav" + (items.length ? " has-items" : "") + (focused && homeSlot < 0 ? " is-focused" : "") + (focused && homeSlot >= 0 ? " is-active" : "");
    card.setAttribute("data-hub", "favorites");
    if (!items.length) {
      var title = document.createElement("div");
      var sub = document.createElement("div");
      title.className = "hub-title";
      title.textContent = I18n.t("favorites");
      sub.className = "hub-sub";
      sub.textContent = I18n.count(0, "savedWord");
      card.appendChild(hubIcon("heart"));
      card.appendChild(title);
      card.appendChild(sub);
      card.appendChild(seeAllButton("favorites", focused && homeSlot === 0));
      return card;
    }
    var head = document.createElement("div");
    var heading = document.createElement("div");
    var count = document.createElement("div");
    head.className = "hub-fav-head";
    heading.className = "hub-title";
    heading.textContent = I18n.t("favorites");
    count.className = "hub-sub";
    count.textContent = I18n.count(items.length, "savedWord");
    head.appendChild(hubIcon("heart"));
    head.appendChild(heading);
    head.appendChild(count);
    head.appendChild(seeAllButton("favorites", focused && homeSlot === 0));
    card.appendChild(head);
    var row = document.createElement("div");
    row.className = "hub-fav-row";
    for (i = 0; i < items.length && i < 3; i++) row.appendChild(renderHubFavoriteItem(items[i], i, focused && homeSlot === i + 1));
    card.appendChild(row);
    return card;
  }

  function renderHubFavoriteItem(item, index, focused) {
    var tile = document.createElement("div");
    var name = document.createElement("div");
    tile.className = "hub-fav-item" + (focused ? " is-focused" : "");
    tile.setAttribute("data-fav", String(index));
    tile.appendChild(logoBox(item.icon, item.name, "hub-fav-art"));
    name.className = "hub-fav-name ellipsis";
    name.textContent = item.name || "";
    tile.appendChild(name);
    return tile;
  }

  function activateFavoriteCard(item) {
    var resume = 0;
    var rec;
    if (!item) return;
    if (item.kind === "series") {
      promptSeries(item);
      return;
    }
    if (item.kind === "movie") {
      promptMovie(item);
      return;
    }
    if (item.kind === "episode") {
      rec = Storage.episodeRecord(item.id);
      if (rec && rec.p >= 30) resume = rec.p;
    }
    playDescriptor(item, [item], 0, false, resume);
  }

  function seeAllButton(id, focused) {
    var btn = document.createElement("div");
    btn.className = "hub-see" + (focused ? " is-focused" : "");
    btn.setAttribute("data-see", id);
    btn.textContent = I18n.t("seeAll");
    return btn;
  }

  function renderHubContinue(focused) {
    var side = document.createElement("div");
    var head = document.createElement("div");
    var copy = document.createElement("div");
    var title = document.createElement("div");
    var sub = document.createElement("div");
    var cards = Storage.continueCards();
    var i;
    side.className = "hub-side" + (focused && homeSlot < 0 ? " is-focused" : "") + (focused && homeSlot >= 0 ? " is-active" : "");
    side.setAttribute("data-hub", "continue");
    head.className = "hub-side-head";
    copy.className = "hub-side-copy";
    title.className = "hub-side-title";
    title.textContent = I18n.t("continueWatching");
    sub.className = "hub-side-sub";
    sub.textContent = cards.length ? I18n.f("continueCount", { n: cards.length }) : I18n.t("continueKicker");
    copy.appendChild(title);
    copy.appendChild(sub);
    head.appendChild(copy);
    head.appendChild(seeAllButton("continue", focused && homeSlot === 0));
    side.appendChild(head);
    if (!cards.length) {
      var empty = document.createElement("div");
      empty.className = "hub-empty";
      empty.textContent = I18n.t("continueEmpty");
      side.appendChild(empty);
      return side;
    }
    for (i = 0; i < cards.length && i < 4; i++) {
      side.appendChild(renderHubContinueRow(cards[i], i, focused && homeSlot === i + 1));
    }
    return side;
  }

  function renderHubContinueRow(card, index, focused) {
    var row = document.createElement("div");
    var copy = document.createElement("div");
    var name = document.createElement("div");
    var note = document.createElement("div");
    var ratio = Storage.ratioFor(card);
    var art = logoBox(card.icon, card.name, "hub-cw-art");
    var mark = art.firstChild;
    row.className = "hub-cw" + (focused ? " is-focused" : "");
    row.setAttribute("data-cw", String(index));
    if (mark && mark.className === "logo-letter" && mark.textContent === "#") art.removeChild(mark);
    row.appendChild(art);
    copy.className = "hub-cw-copy";
    name.className = "hub-cw-name ellipsis";
    name.textContent = card.name || "";
    note.className = "hub-cw-note ellipsis";
    note.textContent = card.note || "";
    copy.appendChild(name);
    copy.appendChild(note);
    if (ratio > 0) {
      var track = document.createElement("div");
      var fill = document.createElement("div");
      track.className = "hub-cw-bar";
      track.appendChild(fill);
      copy.appendChild(track);
      setTimeout(function () { fill.style.width = Math.round(ratio * 100) + "%"; }, 40);
    }
    row.appendChild(copy);
    return row;
  }

  function hubTarget(ev) {
    var node = ev.target || ev.srcElement;
    var hub = $("home-hub");
    while (node && node !== hub) {
      if (node.getAttribute && node.getAttribute("data-see")) return { see: node.getAttribute("data-see") };
      if (node.getAttribute && node.getAttribute("data-cw") != null) return { cw: node.getAttribute("data-cw") };
      if (node.getAttribute && node.getAttribute("data-fav") != null) return { fav: node.getAttribute("data-fav") };
      if (node.getAttribute && node.getAttribute("data-hub")) return { hub: node.getAttribute("data-hub") };
      node = node.parentNode;
    }
    return null;
  }

  function activateContinueCard(card) {
    if (!card) return;
    if (card.kind === "series") promptSeries(card);
    else if (card.kind === "movie") promptMovie(card);
  }

  function activateHub(id) {
    var index;
    if (id === "live" || id === "movies" || id === "series") {
      for (index = 0; index < SECTIONS.length; index++) {
        if (SECTIONS[index].id === id) {
          selectSection(index);
          return;
        }
      }
    }
    if (id === "favorites") {
      openAllFavorites();
      return;
    }
    if (id === "continue") openContinue();
  }

  function activateHubSlot() {
    var index = homeSlot - 1;
    var rows;
    if (homeSlot <= 0) {
      if (homeCard === "continue") openContinue();
      else openAllFavorites();
      return;
    }
    if (homeCard === "continue") {
      rows = Storage.continueCards();
      activateContinueCard(rows[index]);
      return;
    }
    rows = Storage.favorites();
    activateFavoriteCard(rows[index]);
  }

  function moveHub(code) {
    var next = {
      live: { 37: "", 39: "movies", 38: "settings", 40: "favorites" },
      movies: { 37: "live", 39: "series", 38: "settings", 40: "favorites" },
      series: { 37: "movies", 39: "continue", 38: "settings", 40: "favorites" },
      favorites: { 37: "live", 39: "continue", 38: "movies", 40: "" },
      continue: { 37: "series", 39: "", 38: "settings", 40: "" }
    };
    var count;
    var row;
    var target;
    if (homeCard === "favorites" && homeSlot >= 0) {
      count = hubInnerCount("favorites");
      if (code === 38) {
        if (homeSlot >= 1) homeSlot = 0;
        else {
          homeSlot = -1;
          homeCard = "movies";
        }
      } else if (code === 40) {
        if (homeSlot === 0 && count > 0) homeSlot = 1;
      } else if (code === 37) {
        if (homeSlot > 1) homeSlot -= 1;
        else {
          homeSlot = -1;
          homeCard = "live";
        }
      } else if (code === 39) {
        if (homeSlot >= 1 && homeSlot < count) homeSlot += 1;
        else if (homeSlot === 0 && count > 0) homeSlot = 1;
        else {
          homeSlot = -1;
          homeCard = "continue";
        }
      } else return;
      renderHome();
      return;
    }
    if (homeCard === "continue" || homeCard === "favorites") {
      count = hubInnerCount(homeCard);
      if (homeSlot >= 0) {
        if (code === 40 && homeSlot < count) homeSlot += 1;
        else if (code === 38 && homeSlot > 0) homeSlot -= 1;
        else if (code === 37) {
          homeSlot = -1;
          homeCard = "series";
        } else return;
        renderHome();
        return;
      }
      if (code === 40) {
        homeSlot = 0;
        renderHome();
        return;
      }
    }
    row = next[homeCard] || next.movies;
    target = row[code] || "";
    if (!target) return;
    homeSlot = -1;
    if (target === "settings") homeFocus = "settings";
    else homeCard = target;
    renderHome();
  }

  function homeItems() {
    var items = [];
    var section = sectionId();
    if (section === "live") {
      items.push({ type: "history", count: Storage.channelHistory().length });
    } else {
      items.push({ type: "continue", count: sectionContinueRows().length });
    }
    var opened = Storage.openedCategories(section);
    if (opened.length) items.push({ type: "because", opened: opened });
    items.push({ type: "favorites", label: "Favorites" });
    if (section === "live") items.push({ type: "search", label: "Search" });
    var cats = orderCategories(section, (categoryCache[section] || []).slice());
    for (var i = 0; i < cats.length; i++) items.push({ type: "category", category: cats[i] });
    return items;
  }

  function renderHomeRow(row, item) {
    var title = "";
    var sub = "";
    if (item.type === "continue") {
      title = I18n.t("continueWatching");
      if (sectionId() === "series") sub = item.count ? I18n.count(item.count, "seriesWord") : I18n.t("noSeriesContinue");
      else if (sectionId() === "movies") sub = item.count ? I18n.count(item.count, "moviesWord") : I18n.t("noMoviesContinue");
      else sub = item.count ? I18n.f("continueCount", { n: item.count }) : I18n.t("continueEmpty");
    } else if (item.type === "history") {
      title = I18n.t("history");
      sub = item.count ? I18n.f("historyCount", { n: item.count }) : I18n.t("historyEmpty");
    } else if (item.type === "because") {
      title = I18n.t("becauseWatched");
      sub = becauseSubtitle(item.opened);
    } else if (item.type === "favorites") {
      title = I18n.t("favorites");
      sub = I18n.count(favoritesInSection(sectionId()).length, "savedWord");
    } else if (item.type === "search") {
      title = I18n.t("search");
      sub = sectionId() === "live" ? I18n.t("findChannel") : I18n.t("findName");
    } else if (item.type === "retry") {
      title = I18n.t("retry");
      sub = item.message || I18n.t("sectionFailed");
    } else {
      title = Util.decodeText(item.category.category_name || "") || I18n.t("category");
      if (sectionId() !== "live") title = I18n.category(title);
    }
    row.appendChild(textBlock(title, sub));
  }

  function renderHome() {
    var screen = $("screen-home");
    var heading = $("home-heading");
    current = "home";
    showOnly("screen-home");
    if (homeView !== "browse") homeView = "hub";
    if (homeView === "hub") {
      screen.className = "screen is-on is-hub";
      if (heading) heading.textContent = "";
      renderHub();
      if (homeList) homeList.setActive(false);
      syncLangFocus();
      return;
    }
    screen.className = "screen is-on is-browse" + (isSplitBrowse() ? " is-split" : "");
    if (isSplitBrowse()) {
      homeList.insetTop = 0;
      homeList.cover = 0;
    } else {
      homeList.insetTop = 104;
      homeList.cover = 80;
    }
    if (heading) heading.textContent = sectionId() === "live" ? I18n.t("liveTv") : I18n.t(sectionId());
    var items = homeItems();
    if (!categoryCache[sectionId()]) {
      homeList.emptyText = I18n.t("loadingCategories");
      homeList.setItems([], 0);
      syncLangFocus();
      return;
    }
    if (!items.length) homeList.emptyText = I18n.t("noCategories");
    else homeList.emptyText = I18n.t("nothingToShow");
    var keep = homeKeepIndex(items);
    homeList.setActive(homeFocus === "list");
    homeList.setItems(items, keep);
    homeList.setActive(homeFocus === "list");
    if (isSplitBrowse() && browseList) {
      browseList.setActive(homeFocus === "items");
      if (browseSearchActive()) {
        applyBrowseFilter(false);
      } else if (browsePane === "continue" || browsePane === "favorites") {
        showShelf(browsePane, true);
      } else if (browsePane === "because") {
        if (!browseLoading) applyBrowseFilter(false);
      } else if (!browseCategoryId && !browseLoading) {
        browseList.emptyText = I18n.t("pickCategory");
        if (!browseList.items.length) browseList.refresh();
      } else if (browseCategoryName && !browseLoading) {
        setBrowseHead(browseCategoryName, I18n.count(browseList.items.length, sectionId() === "series" ? "seriesWord" : "titles"));
      }
      var loadingLabel = $("browse-loading");
      if (loadingLabel) loadingLabel.textContent = I18n.t("loading");
      syncBrowseSearch();
    }
    syncLangFocus();
  }

  function categoryLoader(section) {
    if (section === "live") return Api.liveCategories;
    if (section === "movies") return Api.vodCategories;
    return Api.seriesCategories;
  }

  function sortCategories(rows, section) {
    if (section === "movies" || section === "series") return rows;
    rows.sort(function (a, b) {
      var an = (a.category_name || "").toLowerCase();
      var bn = (b.category_name || "").toLowerCase();
      if (an < bn) return -1;
      if (an > bn) return 1;
      return 0;
    });
    return rows;
  }

  function rowStamp(row) {
    if (!row) return 0;
    var raw = row.added || row.last_modified || "";
    if (raw === "" || raw == null) return 0;
    var text = String(raw);
    if (/^\d+$/.test(text)) {
      var n = parseInt(text, 10);
      if (!n) return 0;
      if (text.length <= 10) n = n * 1000;
      return n;
    }
    var parsed = Date.parse(text.replace(/ /g, "T"));
    return parsed && parsed > 0 ? parsed : 0;
  }

  function noteFresh(map, id, stamp) {
    if (id == null || id === "" || !stamp) return;
    var key = String(id);
    if (stamp > (map[key] || 0)) map[key] = stamp;
  }

  function orderCategories(section, cats) {
    var fresh = categoryFresh[section];
    var i;
    if (section === "live" || !fresh) return cats;
    for (i = 0; i < cats.length; i++) cats[i]._ord = i;
    cats.sort(function (a, b) {
      var at = fresh[String(a.category_id)] || 0;
      var bt = fresh[String(b.category_id)] || 0;
      if (at !== bt) return bt - at;
      return a._ord - b._ord;
    });
    for (i = 0; i < cats.length; i++) delete cats[i]._ord;
    return cats;
  }

  function homeKeepIndex(items) {
    var currentItem = homeList.current();
    var fallback = homeList.index;
    var i;
    if (fallback >= items.length) fallback = 0;
    if (!currentItem) return fallback;
    if (currentItem.type === "category" && currentItem.category) {
      var id = String(currentItem.category.category_id);
      for (i = 0; i < items.length; i++) {
        if (items[i].type === "category" && items[i].category && String(items[i].category.category_id) === id) return i;
      }
    }
    for (i = 0; i < items.length; i++) {
      if (items[i].type === currentItem.type && items[i].type !== "category") return i;
    }
    return fallback;
  }

  function loadCategoryOrder(section) {
    if (section !== "movies" && section !== "series") return;
    if (categoryFresh[section] || categoryFreshLoading[section]) return;
    categoryFreshLoading[section] = true;
    var loader = section === "movies" ? Api.vodStreams : Api.seriesList;
    loader(null).then(function (data) {
      var rows = Util.asArray(data);
      var map = {};
      var i;
      var j;
      for (i = 0; i < rows.length; i++) {
        var row = rows[i];
        var stamp = rowStamp(row);
        if (!stamp || !row) continue;
        noteFresh(map, row.category_id, stamp);
        var extra = row.category_ids;
        if (extra && extra.length) {
          for (j = 0; j < extra.length; j++) noteFresh(map, extra[j], stamp);
        }
      }
      if (!streamCache[section + ":all"]) rememberBrowseAll(section, rows);
      categoryFresh[section] = map;
      categoryFreshLoading[section] = false;
      if (current === "home" && homeView === "browse" && sectionId() === section) renderHome();
    }, function () {
      categoryFreshLoading[section] = false;
    });
  }

  function loadSection(section) {
    categoryLoader(section)().then(function (data) {
      categoryError[section] = "";
      categoryCache[section] = sortCategories(Util.asArray(data), section);
      loadCategoryOrder(section);
      if (current !== "home") return;
      if (homeView === "hub") renderHome();
      else if (sectionId() === section) {
        homeFocus = "list";
        if (browsePane !== "continue" && browsePane !== "favorites") homeList.index = 0;
        renderHome();
        if (browsePane === "continue" || browsePane === "favorites") moveHomeToPane(browsePane);
      }
    }, function (err) {
      var message = err.message || I18n.t("sectionFailed");
      categoryError[section] = message;
      if (section === "live" && !categoryCache.live && homeView !== "browse") {
        showBootError(message);
        return;
      }
      if (current !== "home") return;
      if (homeView === "hub") {
        renderHome();
        return;
      }
      if (sectionId() !== section) return;
      toast(message);
      homeFocus = "list";
      homeList.emptyText = message;
      homeList.index = 0;
      homeList.setItems([{ type: "retry", message: message }], 0);
    });
  }

  function loadHubCatalog() {
    var i;
    for (i = 0; i < SECTIONS.length; i++) {
      if (!categoryCache[SECTIONS[i].id]) loadSection(SECTIONS[i].id);
    }
  }

  function loadCategories() {
    var section = sectionId();
    categoryCache[section] = null;
    categoryError[section] = "";
    categoryFresh[section] = null;
    categoryFreshLoading[section] = false;
    if (homeView === "browse") {
      homeList.emptyText = I18n.t("loadingCategories");
      homeList.setItems([], 0);
    }
    loadSection(section);
  }

  function selectSection(index) {
    var count = SECTIONS.length;
    index = ((index % count) + count) % count;
    var changed = index !== sectionIndex;
    sectionIndex = index;
    homeView = "browse";
    homeFocus = "list";
    if (changed) {
      homeList.index = 0;
      clearBrowseSelection();
    }
    renderHome();
    if (!categoryCache[sectionId()]) loadSection(sectionId());
    else loadCategoryOrder(sectionId());
  }

  function backFromHome() {
    if (homeView === "browse" && (homeFocus === "items" || homeFocus === "browseSearch")) {
      leaveBrowseSearch("list");
      return;
    }
    if (homeView === "browse") {
      homeView = "hub";
      homeFocus = "hub";
      renderHome();
      return;
    }
    Util.platformBack();
  }

  function openAllFavorites() {
    var section = sectionId();
    var all;
    var i;
    var kind;
    if (section !== "movies" && section !== "series") {
      all = Storage.favorites();
      section = "movies";
      for (i = 0; i < all.length; i++) {
        kind = all[i] && all[i].kind;
        if (kind === "series" || kind === "episode") { section = "series"; break; }
        if (kind === "movie") { section = "movies"; break; }
      }
    }
    revealShelf(section, "favorites");
  }

  function activateHome(item) {
    if (!item) return;
    if (item.type === "continue") {
      if (isSplitBrowse()) revealShelf(sectionId(), "continue");
      else openContinue();
      return;
    }
    if (item.type === "because") {
      if (isSplitBrowse()) showBecause();
      else openBecause();
      return;
    }
    if (item.type === "history") {
      openHistory();
      return;
    }
    if (item.type === "favorites") {
      if (isSplitBrowse()) revealShelf(sectionId(), "favorites");
      else openFavorites();
      return;
    }
    if (item.type === "search") {
      openGlobalSearch();
      return;
    }
    if (item.type === "retry") {
      loadCategories();
      return;
    }
    if (item.type === "category") {
      if (isSplitBrowse()) showBrowseCategory(item.category);
      else openCategory(item.category);
    }
  }

  function filteredItems() {
    var q = Util.trim(searchQuery).toLowerCase();
    if (!q) return listItems.slice();
    var out = [];
    for (var i = 0; i < listItems.length; i++) {
      var item = listItems[i];
      var label = asDescriptor(item).name || "";
      if (label.toLowerCase().indexOf(q) !== -1) out.push(item);
    }
    return out;
  }

  function renderTile(cell, desc) {
    var poster = document.createElement("div");
    poster.className = "tile-poster";
    poster.appendChild(logoBox(desc.icon, desc.name, "tile-art"));
    var badge = document.createElement("div");
    var saved = Storage.isFavorite(desc);
    badge.className = "tile-fav" + (saved ? " is-on" : "");
    paintHeart(badge, saved);
    badge.onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var added = Storage.toggleFavorite(desc);
      toast(added ? I18n.t("savedFavorite") : I18n.t("removedFavorite"));
      if (current === "list" && channelList) channelList.refresh();
      else if (current === "home" && browseList && homeFocus === "items") browseList.refresh();
      else if (current === "detail" && episodeList) episodeList.refresh();
    };
    poster.appendChild(badge);
    if (listKind === "continue") {
      var remove = document.createElement("div");
      remove.className = "tile-remove";
      remove.textContent = "×";
      remove.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        removeContinueItem(desc);
      };
      poster.appendChild(remove);
    }
    if (desc.note) {
      var note = document.createElement("div");
      note.className = "tile-note";
      note.textContent = desc.note;
      poster.appendChild(note);
    }
    var ratio = Storage.ratioFor(desc);
    if (ratio > 0) {
      var track = document.createElement("div");
      track.className = "tile-progress";
      var fill = document.createElement("div");
      track.appendChild(fill);
      poster.appendChild(track);
      setTimeout(function () { fill.style.width = Math.round(ratio * 100) + "%"; }, 40);
    }
    var name = document.createElement("div");
    name.className = "tile-name";
    name.textContent = desc.name || "";
    cell.appendChild(poster);
    cell.appendChild(name);
  }

  function renderChannelRow(row, item) {
    renderTile(row, asDescriptor(item));
  }

  function renderList() {
    current = "list";
    showOnly("screen-list");
    $("list-kicker").textContent = listKickerId ? I18n.t(listKickerId) : listKicker;
    $("list-title").textContent = listTitleId ? I18n.t(listTitleId) : listTitle;
    var input = $("search-input");
    if (input.value !== searchQuery) input.value = searchQuery;
    $("search-wrap").className = "search-wrap" + (listFocus === "search" ? " is-focused" : "");
    if (listKind === "continue") {
      var played = playerList[playerIndex];
      var keepId = "";
      if (played && played.kind === "episode" && played.seriesId) keepId = String(played.seriesId);
      else if (played && played.id != null && (played.kind === "movie" || played.kind === "series")) keepId = String(played.id);
      listItems = continueSource();
      if (keepId) {
        var fresh = filteredItems();
        var ci;
        for (ci = 0; ci < fresh.length; ci++) {
          if (String(fresh[ci].id) === keepId) {
            channelList.index = ci;
            break;
          }
        }
      }
    }
    if (listKind === "continue") {
      channelList.insetTop = 248;
      channelList.cover = 228;
    } else {
      channelList.insetTop = 172;
      channelList.cover = 144;
    }
    var rows = filteredItems();
    var countKind = listKind === "live" ? "channels" : (listKind === "continue" ? (continueTab === "series" ? "seriesWord" : "moviesWord") : "titles");
    $("list-count").textContent = I18n.count(rows.length, countKind);
    channelList.emptyText = searchQuery ? I18n.t("noMatches") : (listKind === "continue" ? (continueTab === "series" ? I18n.t("noSeriesContinue") : I18n.t("noMoviesContinue")) : I18n.t("listEmpty"));
    channelList.setActive(listFocus === "list");
    if (channelList.index >= rows.length) channelList.index = 0;
    channelList.setItems(rows, listFocus === "list" ? channelList.index : 0);
    channelList.setActive(listFocus === "list");
    if (listFocus === "search") {
      if (document.activeElement !== input) input.focus();
    } else input.blur();
    renderCwTabs();
    if (listKind === "live") scheduleListEpg();
    else Util.clearNode($("epg-bar"));
    syncLangFocus();
  }

  function openList(opts) {
    listKind = opts.kind;
    listTitleId = opts.titleId || "";
    listTitle = opts.title || "";
    listKickerId = opts.kickerId || "";
    listKicker = opts.kicker || "";
    listCategoryId = opts.categoryId || "";
    listCategoryName = opts.categoryName || "";
    listItems = opts.items || [];
    searchQuery = "";
    listFocus = opts.focus || "list";
    listEpg = null;
    channelList.index = 0;
    enter("list");
    renderList();
  }

  function becauseSubtitle(opened) {
    var names = [];
    var i;
    for (i = 0; i < opened.length && names.length < 3; i++) {
      names.push(sectionId() === "live" ? (opened[i].name || I18n.t("category")) : I18n.category(opened[i].name || I18n.t("category")));
    }
    var text = names.join(", ");
    if (opened.length > names.length) text += "  +" + (opened.length - names.length);
    return text || I18n.t("categoriesOpened");
  }

  function watchedKeys(section) {
    var skip = {};
    var i;
    if (section === "live") {
      var hist = Storage.channelHistory();
      for (i = 0; i < hist.length; i++) skip["live:" + hist[i].id] = true;
      return skip;
    }
    var cards = Storage.continueCards();
    var want = section === "movies" ? "movie" : "series";
    for (i = 0; i < cards.length; i++) {
      if (cards[i].kind === want) skip[want + ":" + cards[i].id] = true;
    }
    return skip;
  }

  function mixBecause(section, cats, buckets, skip) {
    var kind = section === "movies" ? "movie" : section;
    var cap = 60;
    var out = [];
    var seen = {};
    var cursor = [];
    var i;
    for (i = 0; i < buckets.length; i++) cursor.push(0);
    var moved = true;
    while (out.length < cap && moved) {
      moved = false;
      for (i = 0; i < buckets.length; i++) {
        var rows = buckets[i] || [];
        while (cursor[i] < rows.length) {
          var raw = rows[cursor[i]];
          cursor[i] += 1;
          var cat = cats[i] || {};
          var desc = describeStream(raw, kind, cat.name || "", cat.id || "");
          if (!desc || desc.id == null || desc.id === "") continue;
          var key = kind + ":" + desc.id;
          if (seen[key]) continue;
          if (skip && skip[key]) continue;
          seen[key] = true;
          out.push(desc);
          moved = true;
          break;
        }
        if (out.length >= cap) break;
      }
    }
    return out;
  }

  function openBecause() {
    var section = sectionId();
    var cats = Storage.openedCategories(section);
    openList({
      kind: section,
      titleId: "becauseWatched",
      kickerId: SECTIONS[sectionIndex].id,
      items: []
    });
    channelList.emptyText = I18n.t("loadingSuggestions");
    channelList.setItems([], 0);
    if (!cats.length) {
      channelList.emptyText = I18n.t("openCategorySuggest");
      channelList.setItems([], 0);
      return;
    }
    var buckets = [];
    var left = cats.length;
    function finish() {
      left -= 1;
      if (left > 0) return;
      if (current !== "list" || listTitleId !== "becauseWatched") return;
      var mixed = mixBecause(section, cats, buckets, watchedKeys(section));
      if (!mixed.length) mixed = mixBecause(section, cats, buckets, null);
      listItems = mixed;
      channelList.index = 0;
      if (!listItems.length) {
        channelList.emptyText = I18n.t("nothingToSuggest");
        channelList.setItems([], 0);
        return;
      }
      renderList();
    }
    var i;
    for (i = 0; i < cats.length; i++) {
      (function (index, cat) {
        var cacheKey = section + ":" + cat.id;
        if (streamCache[cacheKey]) {
          buckets[index] = streamCache[cacheKey];
          finish();
          return;
        }
        var loader = section === "live" ? Api.liveStreams : section === "movies" ? Api.vodStreams : Api.seriesList;
        loader(cat.id).then(function (data) {
          var rows = sortByNumber(Util.asArray(data));
          streamCache[cacheKey] = rows;
          buckets[index] = rows;
          finish();
        }, function () {
          buckets[index] = [];
          finish();
        });
      })(i, cats[i]);
    }
  }

  function isSplitBrowse() {
    var section = sectionId();
    return homeView === "browse" && (section === "movies" || section === "series");
  }

  function setBrowseHead(name, count) {
    var head = $("browse-head");
    if (!head) return;
    Util.clearNode(head);
    if (!name) return;
    var title = document.createElement("div");
    title.className = "browse-title ellipsis";
    title.textContent = I18n.category(name);
    head.appendChild(title);
    if (!count) return;
    var note = document.createElement("div");
    note.className = "browse-count";
    note.textContent = count;
    head.appendChild(note);
  }

  function browsePaneHas(name) {
    var pane = $("browse-pane");
    return !!(pane && (" " + (pane.className || "") + " ").indexOf(" " + name + " ") >= 0);
  }

  function fadeBrowsePane() {
    var pane = $("browse-pane");
    if (!pane) return;
    if (browseFadeTimer) {
      clearTimeout(browseFadeTimer);
      browseFadeTimer = 0;
    }
    browseFadeAt = new Date().getTime();
    if (!browsePaneHas("is-swap")) pane.className = (pane.className || "browse-pane") + " is-swap";
  }

  function revealBrowsePane() {
    var pane = $("browse-pane");
    var elapsed;
    var wait;
    if (!pane || !browsePaneHas("is-swap")) return;
    elapsed = new Date().getTime() - browseFadeAt;
    wait = elapsed < 200 ? 200 - elapsed : 16;
    if (browseFadeTimer) clearTimeout(browseFadeTimer);
    browseFadeTimer = setTimeout(function () {
      var now = $("browse-pane");
      browseFadeTimer = 0;
      if (now) now.className = String(now.className || "browse-pane").replace(/\s*is-swap/g, "");
    }, wait);
  }

  function afterBrowseFade(token, fn) {
    var elapsed = browseFadeAt ? new Date().getTime() - browseFadeAt : 200;
    var wait = elapsed < 200 ? 200 - elapsed : 0;
    setTimeout(function () {
      if (token !== browseLoadToken) return;
      fn();
    }, wait);
  }

  function setBrowseStatus(on) {
    var pane = $("browse-pane");
    var box = $("browse-status");
    var swap = browsePaneHas("is-swap");
    if (pane) pane.className = "browse-pane" + (on ? " is-loading" : "") + (swap ? " is-swap" : "");
    if (box) box.className = "browse-status" + (on ? " is-on" : "");
    var label = $("browse-loading");
    if (label) label.textContent = I18n.t("loading");
  }

  function clearBrowseSelection() {
    browseLoadToken += 1;
    browseLoading = false;
    browseCategoryId = "";
    browseCategoryName = "";
    browseSource = [];
    browseQuery = "";
    browsePane = "";
    var searchInput = $("browse-search-input");
    if (searchInput) searchInput.value = "";
    setBrowseStatus(false);
    setBrowseHead("", "");
    if (homeFocus === "items" || homeFocus === "browseSearch") homeFocus = "list";
    syncBrowseSearch();
    if (!browseList) return;
    browseList.emptyText = I18n.t("pickCategory");
    browseList.setActive(false);
    browseList.setItems([], 0);
  }

  function syncBrowseSearch() {
    var box = $("browse-search");
    if (!box) return;
    box.className = "browse-search" + (homeFocus === "browseSearch" ? " is-focused" : "");
  }

  function browseSearchActive() {
    return isSplitBrowse() && !!Util.trim(browseQuery);
  }

  function categoryNameById(section, id) {
    var cats = categoryCache[section] || [];
    var i;
    if (id == null || id === "") return "";
    for (i = 0; i < cats.length; i++) {
      if (String(cats[i].category_id) === String(id)) return Util.decodeText(cats[i].category_name || "");
    }
    return "";
  }

  /* One request for the whole movies (or series) catalog, cached in
     streamCache[section + ":all"] so typing stays responsive. */
  function rememberBrowseAll(section, data) {
    var rows = sortByNumber(Util.asArray(data));
    var kind = section === "movies" ? "movie" : "series";
    var out = [];
    var i;
    var desc;
    for (i = 0; i < rows.length; i++) {
      desc = describeStream(rows[i], kind, "", "");
      if (!desc) continue;
      if (!desc.categoryName) desc.categoryName = categoryNameById(section, desc.categoryId);
      out.push(desc);
    }
    streamCache[section + ":all"] = out;
  }

  function loadBrowseAll(section, retry) {
    var key = section + ":all";
    var loader;
    if (section !== "movies" && section !== "series") return;
    if (streamCache[key] || browseAllLoading[section]) return;
    /* The category-order request already downloads the full list; wait for it
       instead of asking the server for the same list twice. */
    if (categoryFreshLoading[section]) {
      browseAllLoading[section] = true;
      setTimeout(function () {
        browseAllLoading[section] = false;
        if (streamCache[key]) {
          if (browseSearchActive() && sectionId() === section) applyBrowseFilter(true);
          return;
        }
        loadBrowseAll(section, retry);
      }, 250);
      return;
    }
    if (browseAllError[section] && !retry) return;
    browseAllLoading[section] = true;
    browseAllError[section] = "";
    loader = section === "movies" ? Api.vodStreams : Api.seriesList;
    loader(null).then(function (data) {
      rememberBrowseAll(section, data);
      browseAllLoading[section] = false;
      if (browseSearchActive() && sectionId() === section) applyBrowseFilter(true);
    }, function (err) {
      browseAllLoading[section] = false;
      browseAllError[section] = (err && err.message) || I18n.t("listFailed");
      if (browseSearchActive() && sectionId() === section) applyBrowseFilter(true);
    });
  }

  function scheduleBrowseSearch() {
    if (browseSearchTimer) clearTimeout(browseSearchTimer);
    browseSearchTimer = setTimeout(function () {
      browseSearchTimer = 0;
      if (!browseSearchActive()) return;
      applyBrowseFilter(true);
    }, 220);
  }

  function cancelBrowseSearchTimer() {
    if (browseSearchTimer) clearTimeout(browseSearchTimer);
    browseSearchTimer = 0;
  }

  function focusBrowseSearch() {
    var input = $("browse-search-input");
    loadBrowseAll(sectionId(), true);
    homeFocus = "browseSearch";
    if (homeList) homeList.setActive(false);
    if (browseList) browseList.setActive(false);
    syncBrowseSearch();
    if (input && document.activeElement !== input) input.focus();
  }

  function leaveBrowseSearch(next) {
    var input = $("browse-search-input");
    homeFocus = next;
    if (input) input.blur();
    syncBrowseSearch();
    if (homeList) homeList.setActive(next === "list");
    if (browseList) browseList.setActive(next === "items");
  }

  function browseVisibleRows() {
    var q = Util.trim(browseQuery).toLowerCase();
    var out = [];
    var i;
    var desc;
    var label;
    var all;
    if (!q) return browseSource.slice();
    all = streamCache[sectionId() + ":all"] || [];
    for (i = 0; i < all.length; i++) {
      desc = all[i];
      label = desc && desc.name ? String(desc.name) : "";
      if (label.toLowerCase().indexOf(q) !== -1) out.push(desc);
    }
    return out;
  }

  function applyBrowseFilter(reset) {
    var rows;
    var index;
    if (!browseList) return;
    if (browseSearchActive()) {
      applyBrowseSearchResults(reset);
      return;
    }
    if (browseLoading) setBrowseStatus(true);
    else setBrowseStatus(false);
    if (!browsePane) setBrowseHead("", "");
    rows = browseVisibleRows();
    if (browsePane === "continue") {
      setBrowseHead(I18n.t("continueWatching"), I18n.count(rows.length, sectionId() === "series" ? "seriesWord" : "moviesWord"));
    } else if (browsePane === "favorites") {
      setBrowseHead(I18n.t("favorites"), I18n.count(rows.length, "savedWord"));
    } else if (browsePane === "because") {
      setBrowseHead(I18n.t("becauseWatched"), I18n.count(rows.length, sectionId() === "series" ? "seriesWord" : "titles"));
    } else if (browseCategoryName && !browseLoading) {
      setBrowseHead(browseCategoryName, I18n.count(rows.length, sectionId() === "series" ? "seriesWord" : "titles"));
    }
    if (Util.trim(browseQuery)) browseList.emptyText = I18n.t("noMatches");
    else if (browsePane === "continue") browseList.emptyText = sectionId() === "series" ? I18n.t("noSeriesContinue") : I18n.t("noMoviesContinue");
    else if (browsePane === "favorites") browseList.emptyText = I18n.t("noFavoritesYet");
    else if (browsePane === "because") browseList.emptyText = catsOpen() ? I18n.t("nothingToSuggest") : I18n.t("openCategorySuggest");
    else if (browseSource.length) browseList.emptyText = I18n.t("listEmpty");
    else browseList.emptyText = I18n.t("pickCategory");
    index = reset ? 0 : browseList.index;
    if (index >= rows.length) index = 0;
    browseList.setActive(homeFocus === "items");
    browseList.setItems(rows, index);
  }

  function applyBrowseSearchResults(reset) {
    var section = sectionId();
    var rows;
    var index;
    var label;
    setBrowseHead(I18n.t("search"), "");
    if (!streamCache[section + ":all"]) {
      browseList.setActive(homeFocus === "items");
      if (browseAllError[section] && !browseAllLoading[section]) {
        setBrowseStatus(false);
        browseList.emptyText = browseAllError[section];
      } else {
        loadBrowseAll(section, false);
        setBrowseStatus(true);
        label = $("browse-loading");
        if (label) label.textContent = I18n.t("loadingFullList");
        browseList.emptyText = "";
      }
      browseList.setItems([], 0);
      return;
    }
    setBrowseStatus(false);
    rows = browseVisibleRows();
    setBrowseHead(I18n.t("search"), I18n.count(rows.length, section === "series" ? "seriesWord" : "titles"));
    browseList.emptyText = I18n.t("noMatches");
    index = reset ? 0 : browseList.index;
    if (index >= rows.length) index = 0;
    browseList.setActive(homeFocus === "items");
    browseList.setItems(rows, index);
  }

  function prepareBrowsePlayback() {
    listKind = sectionId();
    listCategoryId = browseCategoryId;
    listCategoryName = browseCategoryName;
  }

  function showBrowseRows(rows, name) {
    browseLoading = false;
    browsePane = "category";
    browseSource = rows || [];
    setBrowseStatus(false);
    browseCategoryName = name;
    applyBrowseFilter(true);
    if (homeList) homeList.refresh();
    revealBrowsePane();
  }

  function sectionContinueRows() {
    var cards = Storage.continueCards();
    var want = sectionId() === "series" ? "series" : "movie";
    var out = [];
    var i;
    for (i = 0; i < cards.length; i++) {
      if (cards[i].kind === want) out.push(cards[i]);
    }
    return out;
  }

  function resetBrowseQuery() {
    var input = $("browse-search-input");
    browseQuery = "";
    cancelBrowseSearchTimer();
    if (input) input.value = "";
    syncBrowseSearch();
  }

  function catsOpen() {
    return Storage.openedCategories(sectionId()).length > 0;
  }

  function showBecause() {
    var section;
    var cats;
    var token;
    var buckets;
    var left;
    if (!browseList || !isSplitBrowse()) return;
    if (browseSearchActive()) {
      resetBrowseQuery();
      if (browsePane === "because" && !browseLoading) {
        applyBrowseFilter(true);
        revealBrowsePane();
      }
    }
    if (browsePane === "because" && browseLoading) return;
    if (browsePane === "because" && browseSource.length && !Util.trim(browseQuery)) {
      homeFocus = "items";
      if (homeList) homeList.setActive(false);
      browseList.setActive(true);
      return;
    }
    section = sectionId();
    cats = Storage.openedCategories(section);
    token = ++browseLoadToken;
    if (browsePane !== "because") fadeBrowsePane();
    browsePane = "because";
    browseCategoryId = "";
    browseCategoryName = "";
    browseLoading = true;
    browseSource = [];
    resetBrowseQuery();
    prepareBrowsePlayback();
    setBrowseHead(I18n.t("becauseWatched"), "");
    browseList.emptyText = "";
    browseList.setActive(false);
    if (homeList) homeList.refresh();
    afterBrowseFade(token, function () {
      if (!browseLoading) return;
      setBrowseStatus(true);
      browseList.setItems([], 0);
      revealBrowsePane();
    });
    if (!cats.length) {
      afterBrowseFade(token, function () {
        browseLoading = false;
        setBrowseStatus(false);
        browseList.emptyText = I18n.t("openCategorySuggest");
        browseList.setItems([], 0);
        revealBrowsePane();
      });
      return;
    }
    buckets = [];
    left = cats.length;
    function finish() {
      var mixed;
      left -= 1;
      if (left > 0) return;
      if (token !== browseLoadToken || browsePane !== "because" || !isSplitBrowse()) return;
      mixed = mixBecause(section, cats, buckets, watchedKeys(section));
      if (!mixed.length) mixed = mixBecause(section, cats, buckets, null);
      fadeBrowsePane();
      afterBrowseFade(token, function () {
        if (token !== browseLoadToken || browsePane !== "because" || !isSplitBrowse()) return;
        browseLoading = false;
        setBrowseStatus(false);
        browseSource = mixed;
        applyBrowseFilter(true);
        revealBrowsePane();
      });
    }
    var i;
    for (i = 0; i < cats.length; i++) {
      (function (index, cat) {
        var cacheKey = section + ":" + cat.id;
        var loader;
        if (streamCache[cacheKey]) {
          buckets[index] = streamCache[cacheKey];
          finish();
          return;
        }
        loader = section === "movies" ? Api.vodStreams : Api.seriesList;
        loader(cat.id).then(function (data) {
          var rows = sortByNumber(Util.asArray(data));
          streamCache[cacheKey] = rows;
          buckets[index] = rows;
          finish();
        }, function () {
          buckets[index] = [];
          finish();
        });
      })(i, cats[i]);
    }
  }

  function moveHomeToPane(pane) {
    var want = pane === "favorites" || pane === "because" ? pane : "continue";
    var items = homeList && homeList.items ? homeList.items : [];
    var i;
    if (!homeList) return;
    for (i = 0; i < items.length; i++) {
      if (items[i].type === want) {
        homeList.index = i;
        homeList.setActive(homeFocus === "list");
        homeList.refresh();
        return;
      }
    }
  }

  function showShelf(pane, keepIndex) {
    if (!browseList || !isSplitBrowse()) return;
    browseLoadToken += 1;
    browseLoading = false;
    if (!keepIndex && browsePane !== (pane === "favorites" ? "favorites" : "continue")) fadeBrowsePane();
    if (keepIndex && browseSearchActive()) {
      browseList.setActive(homeFocus === "items");
      applyBrowseFilter(false);
      if (homeList) homeList.refresh();
      return;
    }
    browsePane = pane === "favorites" ? "favorites" : "continue";
    browseCategoryId = "";
    browseCategoryName = "";
    setBrowseStatus(false);
    if (!keepIndex) resetBrowseQuery();
    prepareBrowsePlayback();
    browseSource = browsePane === "favorites" ? favoritesInSection(sectionId()) : sectionContinueRows();
    if (keepIndex) {
      applyBrowseFilter(false);
      if (homeList) homeList.refresh();
      return;
    }
    afterBrowseFade(browseLoadToken, function () {
      applyBrowseFilter(true);
      if (homeList) homeList.refresh();
      revealBrowsePane();
    });
  }

  function revealShelf(section, pane) {
    var index = 0;
    var i;
    var same;
    for (i = 0; i < SECTIONS.length; i++) {
      if (SECTIONS[i].id === section) index = i;
    }
    if (section !== "movies" && section !== "series") return;
    same = homeView === "browse" && sectionIndex === index;
    if (same && browsePane === pane && browseList && browseList.items.length && !Util.trim(browseQuery)) {
      homeFocus = "items";
      if (homeList) homeList.setActive(false);
      browseList.setActive(true);
      return;
    }
    if (!same) selectSection(index);
    else homeFocus = "list";
    showShelf(pane, false);
    homeFocus = "list";
    if (homeList) homeList.setActive(true);
    if (browseList) browseList.setActive(false);
    moveHomeToPane(pane);
  }

  function showBrowseCategory(category) {
    var section = sectionId();
    var id = category.category_id;
    var name = Util.decodeText(category.category_name || "") || I18n.t("category");
    var wasSearching = browseSearchActive();
    if (wasSearching) resetBrowseQuery();
    if (browsePane !== "category" || String(browseCategoryId) !== String(id)) fadeBrowsePane();
    browsePane = "category";
    if (!browseLoading && String(browseCategoryId) === String(id) && browseSource.length) {
      if (wasSearching) {
        showBrowseRows(browseSource, name);
      }
      homeFocus = "items";
      homeList.setActive(false);
      browseList.setActive(true);
      return;
    }
    if (browseLoading && String(browseCategoryId) === String(id)) return;
    Storage.rememberCategory(section, id, name);
    browseCategoryId = id;
    browseCategoryName = name;
    prepareBrowsePlayback();
    homeFocus = "list";
    homeList.setActive(true);
    browseList.setActive(false);
    if (homeList) homeList.refresh();
    setBrowseHead(name, "");
    var token = ++browseLoadToken;
    var cacheKey = section + ":" + id;
    if (streamCache[cacheKey]) {
      afterBrowseFade(token, function () {
        showBrowseRows(streamCache[cacheKey], name);
      });
      return;
    }
    browseLoading = true;
    browseSource = [];
    afterBrowseFade(token, function () {
      if (!browseLoading) return;
      setBrowseStatus(true);
      browseList.emptyText = "";
      browseList.setItems([], 0);
      revealBrowsePane();
    });
    var loader = section === "movies" ? Api.vodStreams : Api.seriesList;
    loader(id).then(function (data) {
      var rows = sortByNumber(Util.asArray(data));
      streamCache[cacheKey] = rows;
      if (token !== browseLoadToken) return;
      if (!isSplitBrowse() || String(browseCategoryId) !== String(id)) return;
      listCategoryId = id;
      listCategoryName = name;
      fadeBrowsePane();
      afterBrowseFade(token, function () {
        showBrowseRows(rows, name);
      });
    }, function (err) {
      if (token !== browseLoadToken) return;
      if (!isSplitBrowse() || String(browseCategoryId) !== String(id)) return;
      browseLoading = false;
      if (browseSearchActive()) {
        toast(err.message || I18n.t("categoryFailed"));
        return;
      }
      setBrowseStatus(false);
      toast(err.message || I18n.t("categoryFailed"));
      browseList.emptyText = err.message || I18n.t("categoryFailed");
      browseList.setItems([], 0);
      revealBrowsePane();
    });
  }

  function openCategory(category) {
    var section = sectionId();
    var id = category.category_id;
    var name = Util.decodeText(category.category_name || "") || I18n.t("category");
    Storage.rememberCategory(section, id, name);
    var cacheKey = section + ":" + id;
    if (streamCache[cacheKey]) {
      openList({
        kind: section,
        title: name,
        kickerId: SECTIONS[sectionIndex].id,
        categoryId: id,
        categoryName: name,
        items: streamCache[cacheKey]
      });
      return;
    }
    openList({
      kind: section,
      title: name,
      kickerId: SECTIONS[sectionIndex].id,
      categoryId: id,
      categoryName: name,
      items: []
    });
    channelList.emptyText = I18n.t("loading");
    channelList.setItems([], 0);
    var loader = section === "live" ? Api.liveStreams : section === "movies" ? Api.vodStreams : Api.seriesList;
    loader(id).then(function (data) {
      var rows = sortByNumber(Util.asArray(data));
      streamCache[cacheKey] = rows;
      if (current !== "list" || listCategoryId !== String(id) && listCategoryId !== id) return;
      listItems = rows;
      channelList.index = 0;
      renderList();
    }, function (err) {
      if (current === "list" && (String(listCategoryId) === String(id))) {
        toast(err.message || I18n.t("categoryFailed"));
        goBack();
      }
    });
  }

  function favoritesInSection(section) {
    var all = Storage.favorites();
    var items = [];
    var i;
    for (i = 0; i < all.length; i++) {
      var kind = all[i] && all[i].kind;
      if (section === "live" && kind === "live") items.push(all[i]);
      else if (section === "movies" && kind === "movie") items.push(all[i]);
      else if (section === "series" && (kind === "series" || kind === "episode")) items.push(all[i]);
    }
    return items;
  }

  function openFavorites() {
    var kind = sectionId();
    var items = favoritesInSection(kind);
    openList({
      kind: kind === "movies" ? "movies" : kind,
      titleId: "favorites",
      kickerId: SECTIONS[sectionIndex].id,
      items: items
    });
    if (!items.length) {
      channelList.emptyText = I18n.t("noFavoritesYet");
      channelList.setItems([], 0);
    }
  }

  function openGlobalSearch() {
    var section = sectionId();
    var cacheKey = section + ":all";
    function show(rows) {
      openList({
        kind: section,
        titleId: "search",
        kickerId: SECTIONS[sectionIndex].id,
        items: rows,
        focus: "search"
      });
    }
    if (streamCache[cacheKey]) {
      show(streamCache[cacheKey]);
      return;
    }
    openList({
      kind: section,
      titleId: "search",
      kickerId: SECTIONS[sectionIndex].id,
      items: [],
      focus: "list"
    });
    channelList.emptyText = I18n.t("loadingFullList");
    channelList.setItems([], 0);
    var loader = section === "live" ? Api.liveStreams : section === "movies" ? Api.vodStreams : Api.seriesList;
    loader(null).then(function (data) {
      var rows = sortByNumber(Util.asArray(data));
      streamCache[cacheKey] = rows;
      if (current !== "list" || listTitleId !== "search") return;
      listItems = rows;
      listFocus = "search";
      renderList();
    }, function (err) {
      if (current === "list" && listTitleId === "search") {
        toast(err.message || I18n.t("listFailed"));
        goBack();
      }
    });
  }

  function epgLine(label, item) {
    var line = document.createElement("div");
    line.className = "epg-line ellipsis" + (label === "now" ? " epg-now" : "");
    var kicker = document.createElement("span");
    kicker.className = "epg-kicker";
    kicker.textContent = I18n.t(label === "now" ? "now" : "next");
    line.appendChild(kicker);
    var text = I18n.t("noGuide");
    if (item) {
      var range = "";
      if (item.start) range = Util.formatTime(item.start) + " - " + Util.formatTime(item.end) + "   ";
      text = range + item.title;
    }
    line.appendChild(document.createTextNode(text));
    return line;
  }

  function renderEpgBar(parts, desc, plain) {
    var bar = $("epg-bar");
    Util.clearNode(bar);
    if (plain) {
      var note = document.createElement("div");
      note.className = "epg-line";
      note.textContent = plain;
      bar.appendChild(note);
      return;
    }
    listEpg = parts;
    bar.appendChild(epgLine("now", parts && parts.now));
    var track = document.createElement("div");
    track.className = "bar";
    var fill = document.createElement("div");
    fill.id = "list-epg-fill";
    fill.style.width = Math.round(Util.progress(parts && parts.now) * 100) + "%";
    track.appendChild(fill);
    bar.appendChild(track);
    bar.appendChild(epgLine("next", parts && parts.next));
  }

  function scheduleListEpg() {
    if (listEpgTimer) clearTimeout(listEpgTimer);
    if (current !== "list" || listKind !== "live") return;
    var row = channelList.current();
    if (!row) {
      renderEpgBar(null, null);
      return;
    }
    var desc = asDescriptor(row);
    var cached = epgCache[desc.id];
    if (cached && Date.now() - cached.at < 60000) {
      renderEpgBar(cached.parts, desc);
      return;
    }
    renderEpgBar(null, desc);
    var requestId = desc.id;
    listEpgTimer = setTimeout(function () {
      Api.shortEpg(desc.id).then(function (data) {
        if (current !== "list") return;
        var currentRow = channelList.current();
        var currentDesc = currentRow ? asDescriptor(currentRow) : null;
        if (!currentDesc || String(currentDesc.id) !== String(requestId)) return;
        var parts = Util.nowNext(Util.parseEpg(data));
        epgCache[desc.id] = { at: Date.now(), parts: parts };
        renderEpgBar(parts, desc);
      }, function () {
        if (current === "list") renderEpgBar(null, desc);
      });
    }, 400);
  }

  function continueSource() {
    return Storage.continueCards().slice();
  }

  function renderCwTabs() {
    var mount = $("cw-tabs");
    var screen = $("screen-list");
    var screenClass = "screen is-on";
    Util.clearNode(mount);
    if (listKind === "live") screenClass += " is-live";
    screen.className = screenClass;
  }

  function selectContinueTab(tabId) {
    if (tabId !== "movies" && tabId !== "series") tabId = "movies";
    continueTab = tabId;
    listItems = continueSource();
    searchQuery = "";
    channelList.index = 0;
    listFocus = "tabs";
    renderList();
  }

  function promptClearContinue() {
    if (!Storage.continueCards().length) {
      toast(I18n.t("continueAlreadyEmpty"));
      return;
    }
    openModal({
      kicker: I18n.t("continueWatching"),
      title: I18n.t("clearTitle"),
      body: I18n.t("clearBody"),
      yes: I18n.t("clearAll"),
      no: I18n.t("cancel"),
      start: "no",
      onYes: function () {
        Storage.clearContinue();
        listItems = [];
        searchQuery = "";
        channelList.index = 0;
        listFocus = "tabs";
        toast(I18n.t("continueCleared"));
        renderList();
      }
    });
  }

  function removeContinueItem(desc) {
    if (!desc || listKind !== "continue") return;
    Storage.dropProgress(desc);
    listItems = continueSource();
    var rows = filteredItems();
    if (channelList.index >= rows.length) channelList.index = rows.length ? rows.length - 1 : 0;
    toast(I18n.t("removedContinue"));
    renderList();
  }

  function openContinue() {
    var section = sectionId();
    var cards;
    var i;
    if (section !== "movies" && section !== "series") {
      cards = Storage.continueCards();
      section = "movies";
      for (i = 0; i < cards.length; i++) {
        if (cards[i].kind === "series") { section = "series"; break; }
        if (cards[i].kind === "movie") { section = "movies"; break; }
      }
    }
    revealShelf(section, "continue");
  }

  function openHistory() {
    var items = Storage.channelHistory();
    openList({
      kind: "live",
      titleId: "history",
      kickerId: "live",
      items: items
    });
    if (!items.length) {
      channelList.emptyText = I18n.t("historyEmptyList");
      channelList.setItems([], 0);
    }
  }

  function activateList(item) {
    if (!item) return;
    var grid = current === "home" && browseList ? browseList : channelList;
    var rows = grid.items;
    var chosen = asDescriptor(rows[grid.index] || item);
    if (!chosen) return;
    if (chosen.kind === "series") {
      promptSeries(chosen);
      return;
    }
    if (chosen.kind === "movie") {
      promptMovie(chosen);
      return;
    }
    var playlist = [];
    var playIndex = 0;
    for (var i = 0; i < rows.length; i++) {
      var desc = asDescriptor(rows[i]);
      if (!desc || desc.kind !== chosen.kind) continue;
      if (i === grid.index) playIndex = playlist.length;
      playlist.push(desc);
    }
    var resume = 0;
    if (chosen.kind === "episode") {
      var rec = Storage.episodeRecord(chosen.id);
      if (rec && rec.p >= 30) resume = rec.p;
    }
    playDescriptor(chosen, playlist, playIndex, false, resume);
  }

  function promptMovie(desc) {
    var rec = Storage.movieRecord(desc.id);
    if (rec && rec.p >= 30 && (!rec.u || rec.p < rec.u - 25)) {
      openModal({
        title: desc.name,
        body: I18n.f("stoppedAt", { at: Util.formatDuration(rec.p), of: rec.u ? I18n.f("stoppedOf", { total: Util.formatDuration(rec.u) }) : "" }),
        yes: I18n.t("continueBtn"),
        no: I18n.t("startOver"),
        onYes: function () { playDescriptor(desc, [desc], 0, false, rec.p); },
        onNo: function () { openMovie(desc); }
      });
      return;
    }
    openMovie(desc);
  }

  function promptSeries(desc) {
    var rec = Storage.seriesRecord(desc.id);
    if (rec && rec.p >= 30 && (!rec.u || rec.p < rec.u - 25)) {
      var who = "S" + (rec.se || "?") + " E" + (rec.en || "?");
      openModal({
        title: desc.name,
        body: I18n.f("resumeWho", { who: who, at: Util.formatDuration(rec.p) }),
        yes: I18n.t("continueBtn"),
        no: I18n.t("browseEpisodes"),
        onYes: function () {
          var episode = Storage.episodeItem(rec);
          playDescriptor(episode, [episode], 0, false, rec.p);
        },
        onNo: function () { openSeries(desc); }
      });
      return;
    }
    openSeries(desc);
  }

  function applySeriesInfo(data) {
    var episodes = (data && data.episodes) || {};
    if (Object.prototype.toString.call(episodes) === "[object Array]") episodes = { "1": episodes };
    var keys = [];
    for (var key in episodes) {
      if (Object.prototype.hasOwnProperty.call(episodes, key)) keys.push(key);
    }
    keys.sort(function (a, b) { return (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0); });
    return { keys: keys, episodes: episodes, info: (data && data.info) || null };
  }

  function openSeries(desc) {
    detailMode = "series";
    detailMovie = null;
    detailTitle = desc.name;
    detailCategory = desc.categoryName || "";
    detailCover = desc.icon || "";
    detailSeriesId = String(desc.id);
    detailInfo = null;
    detailTrailer = "";
    detailCast = [];
    detailSeasons = [];
    detailEpisodes = {};
    detailSeasonIndex = 0;
    detailFocus = "actions";
    detailAction = 0;
    detailCastIndex = 0;
    enter("detail");
    renderDetail();
    episodeList.emptyText = I18n.t("loadingEpisodes");
    episodeList.setItems([], 0);
    Api.seriesInfo(desc.id).then(function (data) {
      if (current !== "detail" || String(detailSeriesId) !== String(desc.id)) return;
      var parsed = applySeriesInfo(data);
      detailSeasons = parsed.keys;
      detailEpisodes = parsed.episodes;
      detailInfo = parsed.info;
      detailTrailer = youtubeIdFrom(detailInfo) || youtubeIdFrom(data);
      if (detailInfo && !detailCover) detailCover = Api.abs(detailInfo.cover || "");
      detailCast = parsePeople(detailInfo && (detailInfo.cast || detailInfo.actors));
      detailSeasonIndex = 0;
      episodeList.index = 0;
      renderDetail();
    }, function (err) {
      if (current === "detail" && String(detailSeriesId) === String(desc.id)) {
        toast(err.message || I18n.t("episodesFailed"));
        goBack();
      }
    });
  }

  function openMovie(desc) {
    detailMode = "movie";
    detailMovie = desc;
    detailTitle = desc.name;
    detailCategory = desc.categoryName || "";
    detailCover = desc.icon || "";
    detailSeriesId = "";
    detailInfo = null;
    detailTrailer = "";
    detailCast = [];
    detailSeasons = [];
    detailEpisodes = {};
    detailFocus = "actions";
    detailAction = 0;
    detailCastIndex = 0;
    enter("detail");
    renderDetail();
    Api.vodInfo(desc.id).then(function (data) {
      if (current !== "detail" || !detailMovie || String(detailMovie.id) !== String(desc.id)) return;
      detailInfo = (data && data.info) || null;
      if (detailInfo) {
        if (!detailCover) detailCover = Api.abs(detailInfo.movie_image || detailInfo.cover_big || "");
        detailCast = parsePeople(detailInfo.cast || detailInfo.actors);
        if (detailInfo.container_extension && !detailMovie.extension) detailMovie.extension = detailInfo.container_extension;
      }
      var movieData = data && data.movie_data;
      if (movieData && movieData.container_extension) detailMovie.extension = movieData.container_extension;
      detailTrailer = youtubeIdFrom(detailInfo) || youtubeIdFrom(movieData) || youtubeIdFrom(data);
      renderDetail();
    }, function () {
      if (current === "detail") renderDetail();
    });
  }

  function currentEpisodes() {
    if (!detailSeasons.length) return [];
    var key = detailSeasons[detailSeasonIndex];
    var rows = detailEpisodes[key];
    if (!rows) return [];
    if (Object.prototype.toString.call(rows) === "[object Array]") return rows;
    var flat = [];
    for (var epKey in rows) {
      if (Object.prototype.hasOwnProperty.call(rows, epKey)) flat.push(rows[epKey]);
    }
    return flat;
  }

  function introEndFrom(info) {
    if (!info) return 0;
    var value = info.skip_intro || info.intro_end || info.intro_duration || info.skip_intro_end;
    if (value && typeof value === "object") value = value.end || value.to || value.duration;
    var num = parseFloat(value);
    if (isFinite(num) && num > 8 && num < 600) return num;
    return 0;
  }

  function markerNumber(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number") return isFinite(value) ? value : 0;
    var text = String(value);
    var colon = text.indexOf(":");
    if (colon !== -1) {
      var bits = text.split(":");
      if (bits.length === 2 || bits.length === 3) {
        var secs = 0;
        var mult = 1;
        var p;
        for (p = bits.length - 1; p >= 0; p--) {
          var part = parseInt(bits[p], 10);
          if (!isFinite(part)) return 0;
          secs += part * mult;
          mult *= 60;
        }
        return secs;
      }
    }
    var num = parseFloat(text);
    if (!isFinite(num)) return 0;
    return num;
  }

  function readCredits(value, asStart) {
    if (value && typeof value === "object") {
      var start = markerNumber(value.start || value.from || value.begin);
      if (start > 30 && start < 21600) return { at: start, tail: 0 };
      var tail = markerNumber(value.duration || value.length);
      if (!tail && value.end != null && value.start != null) {
        var end = markerNumber(value.end);
        var from = markerNumber(value.start);
        if (end > from) tail = end - from;
      }
      if (tail >= 8 && tail <= 600) return { at: 0, tail: tail };
      return null;
    }
    var num = markerNumber(value);
    if (!num) return null;
    if (asStart || num > 600) {
      if (num > 30 && num < 21600) return { at: num, tail: 0 };
      return null;
    }
    if (num >= 8 && num <= 600) return { at: 0, tail: num };
    return null;
  }

  function creditsMarkerFrom(raw) {
    var info = raw && raw.info;
    if (!info || typeof info !== "object") info = {};
    var skip = info.skip;
    var found = null;
    function take(value, asStart) {
      if (found) return;
      found = readCredits(value, asStart);
    }
    if (skip && typeof skip === "object") {
      take(skip.credits_start, true);
      take(skip.outro_start, true);
      take(skip.credits, false);
      take(skip.outro, false);
    }
    take(info.credits_start, true);
    take(info.outro_start, true);
    take(info.skip_credits_start, true);
    take(info.skip_credits, false);
    take(info.credits, false);
    take(info.outro, false);
    take(info.end_credits, false);
    if (raw && raw !== info) {
      take(raw.credits_start, true);
      take(raw.outro_start, true);
      take(raw.skip_credits, false);
    }
    return found || { at: 0, tail: 0 };
  }

  function parsePeople(value) {
    var list = [];
    if (!value) return list;
    if (Object.prototype.toString.call(value) === "[object Array]") {
      for (var i = 0; i < value.length; i++) {
        var item = value[i];
        if (!item) continue;
        if (typeof item === "string") list.push({ name: Util.trim(item), image: "" });
        else list.push({
          name: Util.trim(item.name || item.actor || item.character || ""),
          image: Api.abs(item.profile || item.image || item.photo || item.profile_path || "")
        });
      }
    } else {
      var bits = String(value).split(/[,;]/);
      for (var j = 0; j < bits.length; j++) {
        var name = Util.trim(bits[j]);
        if (!name) continue;
        var image = "";
        var parts = name.split("|");
        if (parts.length > 1) {
          name = Util.trim(parts[0]);
          image = Api.abs(Util.trim(parts[1]));
        }
        list.push({ name: name, image: image });
      }
    }
    var out = [];
    for (var k = 0; k < list.length; k++) {
      if (list[k].name) out.push(list[k]);
    }
    return out.slice(0, 24);
  }

  function youtubeIdValue(value) {
    var text = Util.trim(Util.decodeText(value == null ? "" : String(value)));
    if (!text || text === "0" || text === "n/a" || text === "N/A" || text === "null") return "";
    var query = text.match(/[?&]v=([A-Za-z0-9_-]{11})/);
    if (query) return query[1];
    var path = text.match(/(?:youtu\.be\/|embed\/|\/v\/)([A-Za-z0-9_-]{11})/);
    if (path) return path[1];
    if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
    return "";
  }

  function youtubeIdFrom(source) {
    if (!source || typeof source !== "object") return "";
    var keys = ["youtube_trailer", "youtube", "trailer", "youtube_id", "yt_trailer"];
    var i;
    for (i = 0; i < keys.length; i++) {
      var id = youtubeIdValue(source[keys[i]]);
      if (id) return id;
    }
    return "";
  }

  function trailerOpen() {
    var layer = $("trailer");
    return !!(layer && layer.className.indexOf("is-on") !== -1);
  }

  function closeTrailer() {
    var frame = $("trailer-frame");
    var layer = $("trailer");
    if (frame) frame.src = "about:blank";
    if (layer) layer.className = "trailer";
  }

  function launchYouTube(videoId) {
    var payload = JSON.stringify({
      id: "youtube.leanback.v4",
      params: { contentTarget: "v=" + videoId }
    });
    try {
      if (!window.PalmServiceBridge) {
        toast(I18n.t("youtubeUnavailable"));
        return;
      }
      var bridge = new PalmServiceBridge();
      bridge.onservicecallback = function (msg) {
        var data = {};
        try { data = JSON.parse(msg || "{}"); } catch (err) { data = {}; }
        if (data.returnValue === false || data.errorCode) toast(I18n.t("youtubeFailed"));
      };
      bridge.call("luna://com.webos.applicationManager/launch", payload);
    } catch (err) {
      toast(I18n.t("youtubeFailed"));
    }
  }

  function openTrailer(videoId) {
    if (!videoId) return;
    if (Util.isWebOS()) {
      launchYouTube(videoId);
      return;
    }
    var frame = $("trailer-frame");
    var layer = $("trailer");
    if (!frame || !layer) return;
    frame.src = "https://www.youtube.com/embed/" + videoId + "?autoplay=1&rel=0";
    layer.className = "trailer is-on";
  }

  function infoText(info, key) {
    if (!info || info[key] == null) return "";
    var text = Util.trim(Util.decodeText(String(info[key])));
    if (!text || text === "0" || text === "n/a" || text === "N/A") return "";
    return text;
  }

  function durationSeconds(info) {
    if (!info) return 0;
    var secs = parseInt(info.duration_secs, 10);
    if (secs > 0) return secs;
    var text = String(info.duration || "").split(".")[0];
    if (text.indexOf(":") !== -1) {
      var bits = text.split(":");
      var n = 0;
      var i;
      for (i = 0; i < bits.length; i++) n = n * 60 + (parseInt(bits[i], 10) || 0);
      if (n > 0) return n;
    }
    var run = parseInt(info.episode_run_time, 10);
    if (run > 0) return run * 60;
    return 0;
  }

  function clockDuration(info) {
    var secs = durationSeconds(info);
    if (!secs) return "";
    return Util.formatDuration(secs);
  }

  function prettyDuration(info) {
    var secs = durationSeconds(info);
    if (!secs) return "";
    var hours = Math.floor(secs / 3600);
    var mins = Math.round((secs % 3600) / 60);
    if (mins === 60) {
      hours += 1;
      mins = 0;
    }
    if (hours > 0 && mins) return hours + "h " + mins + "m";
    if (hours > 0) return hours + "h";
    if (mins > 0) return mins + "m";
    return secs + "s";
  }

  function videoLabel(info) {
    if (!info || !info.video) return "";
    var video = info.video;
    if (typeof video === "string") {
      try { video = JSON.parse(video); } catch (err) { return ""; }
    }
    if (!video || typeof video !== "object") return "";
    var height = parseInt(video.height, 10);
    if (!(height > 0)) return "";
    if (height >= 2000) return "4K";
    if (height >= 1000) return "1080p";
    if (height >= 700) return "720p";
    if (height >= 480) return "480p";
    return height + "p";
  }

  function ratingLabel(info) {
    var raw = infoText(info, "rating");
    var n = parseFloat(raw);
    if (!(n > 0)) return "";
    return (Math.round(n * 10) / 10).toFixed(1);
  }

  function metaBits(text) {
    var parts = String(text || "").split(/[,|/]/);
    var out = [];
    var i;
    for (i = 0; i < parts.length; i++) {
      var bit = Util.trim(parts[i]);
      if (bit && bit !== "0" && bit.toLowerCase() !== "n/a") out.push(bit);
    }
    return out;
  }

  function backdropUrl() {
    var path = detailInfo && detailInfo.backdrop_path;
    if (Object.prototype.toString.call(path) === "[object Array]") path = path[0];
    path = Api.abs(path || "");
    if (path && path !== "0") return path;
    return detailCover || "";
  }

  function metaChip(text, kind) {
    var node = document.createElement("span");
    node.className = "hero-chip" + (kind ? " is-" + kind : "");
    node.textContent = text;
    return node;
  }

  function faceColor(name) {
    var colors = ["#150050", "#3F0071", "#610094", "#150050", "#3F0071", "#610094"];
    var sum = 0;
    var text = name || "";
    for (var i = 0; i < text.length; i++) sum += text.charCodeAt(i);
    return colors[sum % colors.length];
  }

  function episodeDescriptor(raw) {
    var season = detailSeasons[detailSeasonIndex] || raw.season || "";
    var title = Util.decodeText(raw.title || "");
    if (!title) title = I18n.f("episodeNum", { n: raw.episode_num || "" });
    var label = "S" + season + " E" + (raw.episode_num || "?") + "   " + title;
    var credits = creditsMarkerFrom(raw);
    return {
      kind: "episode",
      id: String(raw.id),
      seriesId: detailSeriesId,
      seriesName: detailTitle,
      season: String(season),
      episodeNum: String(raw.episode_num || ""),
      name: label,
      icon: Api.abs((raw.info && raw.info.movie_image) || detailCover || ""),
      number: "",
      categoryId: "",
      categoryName: detailTitle,
      extension: raw.container_extension || "mkv",
      direct: raw.direct_source || "",
      introEnd: introEndFrom(raw.info),
      creditsAt: credits.at,
      creditsTail: credits.tail,
      creditsKnown: true
    };
  }

  function episodesFromInfo(data, seed) {
    var parsed = applySeriesInfo(data);
    var oldId = detailSeriesId;
    var oldTitle = detailTitle;
    var oldCover = detailCover;
    var savedSeason = detailSeasons[detailSeasonIndex];
    detailSeriesId = seed.seriesId || seed.id || oldId;
    detailTitle = seed.seriesName || seed.categoryName || seed.name || oldTitle;
    detailCover = seed.icon || oldCover;
    var list = [];
    for (var s = 0; s < parsed.keys.length; s++) {
      detailSeasons[detailSeasonIndex] = parsed.keys[s];
      var rows = parsed.episodes[parsed.keys[s]] || [];
      if (Object.prototype.toString.call(rows) !== "[object Array]") rows = [];
      for (var i = 0; i < rows.length; i++) list.push(episodeDescriptor(rows[i]));
    }
    if (savedSeason == null) detailSeasons.length = detailSeasonIndex;
    else detailSeasons[detailSeasonIndex] = savedSeason;
    detailSeriesId = oldId;
    detailTitle = oldTitle;
    detailCover = oldCover;
    return list;
  }

  function renderEpisodeRow(row, raw) {
    var desc = episodeDescriptor(raw);
    var num = document.createElement("div");
    num.className = "ep-num";
    num.textContent = raw.episode_num != null && raw.episode_num !== "" ? String(raw.episode_num) : "";
    var body = document.createElement("div");
    body.className = "ep-body";
    var title = document.createElement("div");
    title.className = "ep-title ellipsis";
    var name = Util.decodeText(raw.title || "");
    if (!name) name = I18n.f("episodeNum", { n: raw.episode_num || "" });
    title.textContent = name;
    body.appendChild(title);
    var ratio = Storage.ratioFor(desc);
    if (ratio > 0) {
      var track = document.createElement("div");
      track.className = "ep-progress";
      var fill = document.createElement("div");
      track.appendChild(fill);
      body.appendChild(track);
      setTimeout(function () { fill.style.width = Math.round(ratio * 100) + "%"; }, 40);
    }
    var side = document.createElement("div");
    side.className = "ep-side";
    side.textContent = clockDuration(raw.info);
    var fav = document.createElement("div");
    var saved = Storage.isFavorite(desc);
    fav.className = "ep-fav" + (saved ? " is-on" : "");
    paintHeart(fav, saved);
    fav.onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var added = Storage.toggleFavorite(desc);
      toast(added ? I18n.t("savedFavorite") : I18n.t("removedFavorite"));
      if (episodeList) episodeList.refresh();
    };
    row.appendChild(num);
    row.appendChild(body);
    if (side.textContent) row.appendChild(side);
    row.appendChild(fav);
  }

  function buildActions() {
    var actions = [];
    if (detailMode === "movie") {
      actions.push({ id: "play", label: I18n.t("play") });
    } else if (Storage.seriesRecord(detailSeriesId)) {
      actions.push({ id: "resume", label: I18n.t("resume") });
    }
    if (detailTrailer) actions.push({ id: "trailer", label: I18n.t("trailer") });
    var favItem = detailMode === "movie" ? detailMovie : { kind: "series", id: detailSeriesId, name: detailTitle, icon: detailCover };
    actions.push({ id: "fav", label: Storage.isFavorite(favItem) ? I18n.t("favorited") : I18n.t("favorite") });
    if (detailMode === "series") actions.push({ id: "auto", label: Storage.autoplay() ? I18n.t("autoplayOn") : I18n.t("autoplayOff") });
    if (detailMode === "series") {
      var introSecs = Storage.introFor(detailSeriesId);
      if (introSecs == null) introSecs = 85;
      actions.push({ id: "intro", label: introSecs === 0 ? I18n.t("skipIntroOff") : I18n.f("skipIntroSecs", { n: introSecs }) });
    }
    return actions;
  }

  function runAction(id) {
    if (id === "play" && detailMovie) {
      playDescriptor(detailMovie, [detailMovie], 0, false, 0);
      return;
    }
    if (id === "trailer") {
      openTrailer(detailTrailer);
      return;
    }
    if (id === "resume") {
      var rec = Storage.seriesRecord(detailSeriesId);
      if (!rec) return;
      var episode = Storage.episodeItem(rec);
      playDescriptor(episode, [episode], 0, false, rec.p);
      return;
    }
    if (id === "fav") {
      var item = detailMode === "movie" ? detailMovie : { kind: "series", id: detailSeriesId, name: detailTitle, icon: detailCover, categoryName: detailTitle };
      if (!item) return;
      var added = Storage.toggleFavorite(item);
      toast(added ? I18n.t("savedFavorite") : I18n.t("removedFavorite"));
      renderDetail();
      return;
    }
    if (id === "auto") {
      var on = Storage.toggleAutoplay();
      toast(on ? I18n.t("autoplayNext") : I18n.t("autoplayOff"));
      renderDetail();
      return;
    }
    if (id === "intro") {
      var secs = Storage.cycleIntro(detailSeriesId);
      if (secs === 0) toast(I18n.t("skipIntroOffSeries"));
      else toast(I18n.f("skipIntroSet", { n: secs }));
      renderDetail();
    }
  }

  function renderHero() {
    var hero = $("detail-hero");
    if (!hero) return;
    Util.clearNode(hero);
    detailActions = buildActions();
    if (detailAction >= detailActions.length) detailAction = 0;
    if (detailCastIndex >= detailCast.length) detailCastIndex = 0;
    var back = document.createElement("div");
    back.className = "hero-back";
    var art = backdropUrl();
    if (art) {
      var photo = document.createElement("img");
      photo.alt = "";
      photo.src = art;
      photo.onerror = function () {
        if (photo.parentNode) photo.parentNode.removeChild(photo);
      };
      back.appendChild(photo);
    }
    var shade = document.createElement("div");
    shade.className = "hero-shade";
    back.appendChild(shade);
    hero.appendChild(back);
    var row = document.createElement("div");
    row.className = "hero-row";
    var poster = document.createElement("div");
    poster.className = "hero-poster";
    poster.appendChild(logoBox(detailCover, detailTitle, "tile-art"));
    var ratio = detailMode === "movie" && detailMovie ? Storage.ratioFor(detailMovie) : Storage.ratioFor({ kind: "series", id: detailSeriesId });
    if (ratio > 0) {
      var track = document.createElement("div");
      track.className = "hero-track";
      var fill = document.createElement("div");
      track.appendChild(fill);
      poster.appendChild(track);
      setTimeout(function () { fill.style.width = Math.round(ratio * 100) + "%"; }, 40);
    }
    var main = document.createElement("div");
    main.className = "hero-main";
    var kicker = document.createElement("div");
    kicker.className = "hero-kicker";
    kicker.textContent = detailMode === "movie" ? I18n.t("movie") : I18n.t("series");
    main.appendChild(kicker);
    var title = document.createElement("div");
    title.className = "hero-title";
    title.textContent = detailTitle;
    main.appendChild(title);
    var chips = document.createElement("div");
    chips.className = "hero-chips";
    var year = infoText(detailInfo, "releasedate") || infoText(detailInfo, "releaseDate");
    if (year.length > 4) year = year.substring(0, 4);
    var rating = ratingLabel(detailInfo);
    var duration = prettyDuration(detailInfo);
    var resolution = videoLabel(detailInfo);
    var category = detailCategory ? I18n.category(Util.decodeText(detailCategory)) : "";
    if (rating) chips.appendChild(metaChip("★ " + rating, "rating"));
    if (year) chips.appendChild(metaChip(year));
    if (duration) chips.appendChild(metaChip(duration));
    if (resolution) chips.appendChild(metaChip(resolution));
    if (category) chips.appendChild(metaChip(category));
    var genres = metaBits(infoText(detailInfo, "genre"));
    var g;
    for (g = 0; g < genres.length && g < 3; g++) chips.appendChild(metaChip(I18n.category(genres[g])));
    var country = infoText(detailInfo, "country");
    if (country) chips.appendChild(metaChip(I18n.category(country)));
    var age = infoText(detailInfo, "age");
    if (age) chips.appendChild(metaChip(age));
    if (detailMode === "series" && detailSeasons.length) {
      chips.appendChild(metaChip(I18n.f("seasonsCount", { n: detailSeasons.length })));
      var episodeCount = currentEpisodes().length;
      if (episodeCount) chips.appendChild(metaChip(I18n.f("episodesCount", { n: episodeCount })));
    }
    if (chips.childNodes.length) main.appendChild(chips);
    var plot = infoText(detailInfo, "plot") || infoText(detailInfo, "description");
    if (plot) {
      var plotNode = document.createElement("div");
      plotNode.className = "hero-plot";
      plotNode.textContent = plot;
      main.appendChild(plotNode);
    }
    var director = infoText(detailInfo, "director");
    if (director) {
      var fact = document.createElement("div");
      fact.className = "hero-fact";
      var factLabel = document.createElement("span");
      factLabel.className = "hero-fact-label";
      factLabel.textContent = I18n.t("directorLabel");
      var factValue = document.createElement("span");
      factValue.textContent = director;
      fact.appendChild(factLabel);
      fact.appendChild(factValue);
      main.appendChild(fact);
    }
    var actions = document.createElement("div");
    actions.className = "hero-actions";
    for (var a = 0; a < detailActions.length; a++) {
      (function (index) {
        var btn = document.createElement("div");
        var act = detailActions[index];
        var introSet = Storage.introFor(detailSeriesId);
        var favNow = detailMode === "movie" ? detailMovie : { kind: "series", id: detailSeriesId };
        var primary = act.id === "play" || act.id === "resume";
        var on = act.id === "fav" && Storage.isFavorite(favNow) || act.id === "auto" && Storage.autoplay() || (act.id === "intro" && introSet != null && introSet !== 85);
        btn.className = "hero-btn" + (primary ? " is-primary" : "") + (on ? " is-on" : "") + (detailFocus === "actions" && detailAction === index ? " is-focused" : "");
        btn.textContent = act.label;
        btn.onclick = function () {
          detailFocus = "actions";
          detailAction = index;
          runAction(act.id);
        };
        actions.appendChild(btn);
      })(a);
    }
    main.appendChild(actions);
    row.appendChild(poster);
    row.appendChild(main);
    hero.appendChild(row);
    if (detailCast.length) {
      var castBlock = document.createElement("div");
      castBlock.className = "cast-block";
      var castLabel = document.createElement("div");
      castLabel.className = "cast-label";
      castLabel.textContent = I18n.t("castLabel");
      castBlock.appendChild(castLabel);
      var castRow = document.createElement("div");
      castRow.className = "cast-row";
      var step = 122;
      var shift = detailCastIndex > 10 ? (detailCastIndex - 10) * step : 0;
      castRow.style.marginLeft = shift ? ("-" + shift + "px") : "0";
      for (var c = 0; c < detailCast.length; c++) {
        (function (index) {
          var person = detailCast[index];
          var card = document.createElement("div");
          card.className = "cast" + (detailFocus === "cast" && detailCastIndex === index ? " is-focused" : "");
          var face = document.createElement("div");
          face.className = "cast-face";
          face.style.background = faceColor(person.name);
          face.textContent = Util.letter(person.name);
          if (person.image) attachImage(face, person.image);
          var personName = document.createElement("div");
          personName.className = "cast-name";
          personName.textContent = person.name;
          card.appendChild(face);
          card.appendChild(personName);
          card.onclick = function () {
            detailFocus = "cast";
            detailCastIndex = index;
            renderDetail();
          };
          castRow.appendChild(card);
        })(c);
      }
      castBlock.appendChild(castRow);
      hero.appendChild(castBlock);
    }
    placeDetailChrome();
  }

  function placeDetailChrome() {
    var hero = $("detail-hero");
    var bar = $("season-bar");
    var list = $("detail-list");
    if (!hero) return;
    if (detailMode !== "series") {
      hero.style.top = "0px";
      hero.style.height = "1080px";
      return;
    }
    hero.style.top = "0px";
    hero.style.height = "auto";
    var h = hero.offsetHeight;
    if (h < 392) h = 392;
    if (h > 560) h = 560;
    hero.style.height = h + "px";
    if (bar) bar.style.top = h + "px";
    if (list) list.style.top = (h + 76 + 11) + "px";
  }

  function renderDetail() {
    current = "detail";
    showOnly("screen-detail");
    $("screen-detail").className = "screen is-on" + (detailMode === "movie" ? " is-movie" : "");
    $("detail-kicker").textContent = detailMode === "movie" ? I18n.t("movie") : I18n.t("series");
    $("detail-title").textContent = detailTitle;
    renderHero();
    var bar = $("season-bar");
    Util.clearNode(bar);
    if (detailMode === "series") {
      for (var i = 0; i < detailSeasons.length; i++) {
        (function (index) {
          var chip = document.createElement("div");
          chip.className = "season" + (index === detailSeasonIndex ? " is-on" : "") + (detailFocus === "seasons" && index === detailSeasonIndex ? " is-focused" : "");
          chip.textContent = I18n.f("season", { n: detailSeasons[index] });
          chip.onclick = function () {
            detailFocus = "seasons";
            detailSeasonIndex = index;
            episodeList.index = 0;
            renderDetail();
          };
          bar.appendChild(chip);
        })(i);
      }
      if (!detailSeasons.length) {
        var wait = document.createElement("div");
        wait.className = "season";
        wait.textContent = I18n.t("seasons");
        bar.appendChild(wait);
      }
      episodeList.setActive(detailFocus === "episodes");
      episodeList.emptyText = detailSeasons.length ? I18n.t("noEpisodes") : I18n.t("loadingEpisodes");
      episodeList.setItems(currentEpisodes(), episodeList.index || 0);
      episodeList.setActive(detailFocus === "episodes");
    }
    syncLangFocus();
  }

  function activateEpisode(raw) {
    if (!raw) return;
    var rows = currentEpisodes();
    var descriptors = [];
    for (var i = 0; i < rows.length; i++) descriptors.push(episodeDescriptor(rows[i]));
    var chosen = descriptors[episodeList.index];
    if (!chosen) return;
    var rec = Storage.episodeRecord(chosen.id);
    if (rec && rec.p >= 30 && (!rec.u || rec.p < rec.u - 25)) {
      openModal({
        title: chosen.name,
        body: I18n.f("continueFrom", { at: Util.formatDuration(rec.p) }),
        yes: I18n.t("continueBtn"),
        no: I18n.t("startOver"),
        onYes: function () { playDescriptor(chosen, descriptors, episodeList.index, false, rec.p); },
        onNo: function () { playDescriptor(chosen, descriptors, episodeList.index, false, 0); }
      });
      return;
    }
    playDescriptor(chosen, descriptors, episodeList.index, false, 0);
  }

  function pushHls(plan, m3u8, ts) {
    var video = $("video");
    var hlsUrl = Util.mediaUrl(m3u8);
    var tsUrl = ts ? Util.mediaUrl(ts) : "";
    if (Util.preferNativeHls(video)) {
      plan.push({ url: hlsUrl, engine: "native", label: "HLS" });
      if (tsUrl) plan.push({ url: tsUrl, engine: "native", label: "MPEG-TS" });
      if (Util.hlsJsOk()) plan.push({ url: hlsUrl, engine: "hlsjs", label: "HLS.js" });
    } else if (Util.hlsJsOk()) {
      plan.push({ url: hlsUrl, engine: "hlsjs", label: "HLS.js" });
      if (tsUrl) plan.push({ url: tsUrl, engine: "native", label: "MPEG-TS" });
    } else {
      plan.push({ url: hlsUrl, engine: "native", label: "HLS" });
      if (tsUrl) plan.push({ url: tsUrl, engine: "native", label: "MPEG-TS" });
    }
  }

  function buildPlan(item) {
    var plan = [];
    if (item.direct) {
      var direct = String(item.direct);
      if (direct.toLowerCase().indexOf(".m3u8") !== -1) pushHls(plan, direct, "");
      else plan.push({ url: Util.mediaUrl(direct), engine: "native", label: "Direct" });
      return plan;
    }
    if (item.kind === "live") {
      pushHls(plan, Api.liveUrl(item.id, "m3u8"), Api.liveUrl(item.id, "ts"));
      return plan;
    }
    var ext = item.extension || (item.kind === "movie" ? "mp4" : "mkv");
    var url = item.kind === "movie" ? Api.movieUrl(item.id, ext) : Api.seriesUrl(item.id, ext);
    if (String(ext).toLowerCase() === "m3u8") pushHls(plan, url, "");
    else plan.push({ url: Util.mediaUrl(url), engine: "native", label: String(ext).toUpperCase() });
    return plan;
  }

  function openModal(opts) {
    modalOpen = true;
    modalIndex = opts.start === "no" ? 1 : 0;
    modalYes = opts.onYes || null;
    modalNo = opts.onNo || null;
    $("modal-kicker").textContent = opts.kicker || I18n.t("continueWatching");
    $("modal-title").textContent = opts.title || "";
    $("modal-body").textContent = opts.body || "";
    $("modal-yes").textContent = opts.yes || I18n.t("continueBtn");
    $("modal-no").textContent = opts.no || I18n.t("notNow");
    $("modal").className = "modal is-on";
    paintModal();
  }

  function closeModal() {
    modalOpen = false;
    modalYes = null;
    modalNo = null;
    $("modal").className = "modal";
  }

  function paintModal() {
    $("modal-yes").className = "modal-btn" + (modalIndex === 0 ? " is-focused" : "");
    $("modal-no").className = "modal-btn" + (modalIndex === 1 ? " is-focused" : "");
  }

  function handleModal(code) {
    if (code === 37 || code === 39) {
      modalIndex = modalIndex ? 0 : 1;
      paintModal();
      return;
    }
    if (code === 13) {
      var yes = modalIndex === 0;
      var fn = yes ? modalYes : modalNo;
      closeModal();
      if (fn) fn();
      return;
    }
    if (code === 461 || code === 8 || code === 27 || code === 40) {
      var no = modalNo;
      closeModal();
      if (no) no();
    }
  }

  function clearNext() {
    nextCard = null;
    var card = $("next-card");
    if (card) card.className = "next-card";
  }

  function paintNext() {
    if (!nextCard) return;
    $("next-name").textContent = nextCard.item.name || I18n.t("nextEpisode");
    $("next-count").textContent = I18n.f("playingIn", { n: nextCard.left });
    $("next-play").className = "modal-btn" + (nextCard.focus === 0 ? " is-focused" : "");
    $("next-cancel").className = "modal-btn" + (nextCard.focus === 1 ? " is-focused" : "");
    $("next-card").className = "next-card is-on";
  }

  function armNext(item, list, index) {
    nextCard = { item: item, list: list, index: index, left: 8, focus: 0 };
    paintNext();
  }

  function handleNext(code) {
    if (!nextCard) return;
    if (code === 37 || code === 39) {
      nextCard.focus = nextCard.focus ? 0 : 1;
      paintNext();
      return;
    }
    if (code === 13) {
      var card = nextCard;
      var playNow = card.focus === 0;
      clearNext();
      if (playNow) playDescriptor(card.item, card.list, card.index, false, 0);
      return;
    }
    if (code === 461 || code === 8 || code === 27) clearNext();
  }

  function episodeNeighbor(delta) {
    var item = playerList[playerIndex];
    if (!item || item.kind !== "episode") return null;
    var idx = playerIndex + delta;
    if (idx < 0 || idx >= playerList.length) return null;
    var other = playerList[idx];
    if (!other || other.kind !== "episode") return null;
    if (item.seriesId && other.seriesId && String(other.seriesId) !== String(item.seriesId)) return null;
    return { item: other, list: playerList, index: idx };
  }

  function resolveSibling(item, delta, callback) {
    if (!item || item.kind !== "episode") { callback(null); return; }
    var local = episodeNeighbor(delta);
    if (local) { callback(local); return; }
    if (!item.seriesId) { callback(null); return; }
    var seed = item;
    var token = playToken;
    Api.seriesInfo(item.seriesId).then(function (data) {
      if (token !== playToken || current !== "player") return;
      if (!playerList[playerIndex] || String(playerList[playerIndex].id) !== String(seed.id)) return;
      var built = episodesFromInfo(data, seed);
      var idx = -1;
      var i;
      for (i = 0; i < built.length; i++) {
        if (String(built[i].id) === String(seed.id)) idx = i;
      }
      var at = idx + delta;
      if (idx >= 0 && at >= 0 && at < built.length) callback({ item: built[at], list: built, index: at });
      else callback(null);
    }, function () { callback(null, true); });
  }

  function resolveNext(item, callback) {
    resolveSibling(item, 1, callback);
  }

  function offerNext(item) {
    if (!item || item.kind !== "episode" || !Storage.autoplay()) return;
    resolveNext(item, function (next, failed) {
      if (current !== "player" || !playerList[playerIndex] || String(playerList[playerIndex].id) !== String(item.id)) return;
      if (failed || !next) {
        if (!failed) toast(I18n.t("lastEpisode"));
        return;
      }
      armNext(next.item, next.list, next.index);
    });
  }

  function episodePlaying() {
    return !!(playerList[playerIndex] && playerList[playerIndex].kind === "episode");
  }

  function introLimit(item) {
    if (!item || item.kind !== "episode") return 0;
    if (item.introEnd) return item.introEnd;
    var manual = Storage.introFor(item.seriesId);
    if (manual === 0) return 0;
    if (manual > 0) return manual;
    return 85;
  }

  function introVisible() {
    var item = playerList[playerIndex];
    var limit = introLimit(item);
    if (!limit || playPhase !== "playing") return false;
    if (skipDoneId && String(skipDoneId) === String(item.id)) return false;
    var dur = Player.duration();
    if (dur && dur < limit + 40) return false;
    var time = Player.currentTime();
    return time >= 4 && time < limit;
  }

  function creditsPoint(item) {
    if (!item || item.kind !== "episode") return 0;
    var dur = Player.duration();
    var at = item.creditsAt || 0;
    if (!at && item.creditsTail && dur) at = dur - item.creditsTail;
    if (!at || at < 30) return 0;
    if (dur && (at >= dur - 12 || at > dur)) return 0;
    if (!dur && !item.creditsAt) return 0;
    var intro = introLimit(item);
    if (intro && at < intro + 30) return 0;
    return at;
  }

  function creditsVisible() {
    var item = playerList[playerIndex];
    if (!item || playPhase !== "playing" || introVisible()) return false;
    if (creditsDoneId && String(creditsDoneId) === String(item.id)) return false;
    var at = creditsPoint(item);
    if (!at) return false;
    var time = Player.currentTime();
    return time >= at;
  }

  function skipMode() {
    if (introCount > 0) return "intro";
    if (creditsVisible()) return "credits";
    return "";
  }

  function skipVisible() {
    return !!skipMode();
  }

  function attachCredits(item) {
    if (!item || item.kind !== "episode" || item.creditsKnown || !item.seriesId) return;
    item.creditsKnown = true;
    var seed = item;
    var token = playToken;
    Api.seriesInfo(item.seriesId).then(function (data) {
      if (token !== playToken || current !== "player") return;
      if (!playerList[playerIndex] || String(playerList[playerIndex].id) !== String(seed.id)) return;
      var built = episodesFromInfo(data, seed);
      var i;
      for (i = 0; i < built.length; i++) {
        if (String(built[i].id) !== String(seed.id)) continue;
        seed.creditsAt = built[i].creditsAt || 0;
        seed.creditsTail = built[i].creditsTail || 0;
        if (!seed.introEnd && built[i].introEnd) seed.introEnd = built[i].introEnd;
        updateCtlFocus();
        return;
      }
    }, function () {});
  }

  function doSkipCredits() {
    var item = playerList[playerIndex];
    if (!item) return;
    creditsDoneId = String(item.id);
    playerCtl = 2;
    updateCtlFocus();
    resolveNext(item, function (next, failed) {
      if (!playerList[playerIndex] || String(playerList[playerIndex].id) !== String(item.id)) return;
      if (failed || !next) {
        if (failed) creditsDoneId = "";
        updateCtlFocus();
        toast(failed ? I18n.t("nextEpisodeMissing") : I18n.t("lastEpisode"));
        return;
      }
      Storage.dropProgress(item);
      clearNext();
      playDescriptor(next.item, next.list, next.index, false, 0);
    });
  }

  function doSkip() {
    if (skipMode() === "credits") {
      doSkipCredits();
      return;
    }
    var item = playerList[playerIndex];
    if (!item || introCount <= 0) return;
    stopIntroOffer();
    introOfferedId = String(item.id);
    skipDoneId = String(item.id);
    playerCtl = 2;
    var introTries = 0;
    function attemptIntroSeek() {
      if (current !== "player") return;
      if (Player.seekTo(INTRO_SKIP) || Player.seekBy(INTRO_SKIP)) {
        rememberProgress(true);
        updateScrubber();
        return;
      }
      introTries += 1;
      if (introTries < 8) setTimeout(attemptIntroSeek, 400);
    }
    attemptIntroSeek();
    toast(I18n.t("skippedIntro"));
    updateCtlFocus();
    updateScrubber();
    showOverlay();
  }

  function rememberProgress(force) {
    var item = playerList[playerIndex];
    if (!item || (item.kind !== "movie" && item.kind !== "episode")) return;
    var pos = Player.currentTime();
    var dur = Player.duration();
    if (dur && pos >= dur - 25 && pos > 60) {
      Storage.dropProgress(item);
      lastCwAt = Date.now();
      return;
    }
    if (pos < 30) return;
    var now = Date.now();
    if (!force && now - lastCwAt < 180000) return;
    lastCwAt = now;
    Storage.saveProgress(item, pos, dur);
  }

  function applyResume() {
    if (!pendingResume || pendingResume < 15) return;
    var target = pendingResume;
    var tries = 0;
    function attempt() {
      if (String(target) !== String(pendingResume)) return;
      tries += 1;
      if (Player.seekTo(target)) {
        pendingResume = 0;
        updateScrubber();
        return;
      }
      if (tries < 8) setTimeout(attempt, 500);
    }
    attempt();
  }

  function stopIntroOffer() {
    if (introTimer) clearInterval(introTimer);
    introTimer = 0;
    introCount = 0;
  }

  function beginIntroOffer() {
    var item = playerList[playerIndex];
    if (!item || item.kind === "live" || playPhase !== "playing") return;
    var id = String(item.id);
    if (introOfferedId === id) return;
    if (pendingResume >= 15) {
      introOfferedId = id;
      return;
    }
    introOfferedId = id;
    introCount = 5;
    if (introTimer) clearInterval(introTimer);
    introTimer = setInterval(function () {
      if (current !== "player") {
        stopIntroOffer();
        return;
      }
      introCount -= 1;
      if (introCount <= 0) {
        introCount = 0;
        if (introTimer) clearInterval(introTimer);
        introTimer = 0;
        if (playerCtl === "skip") playerCtl = 2;
      }
      updateCtlFocus();
    }, 1000);
    updateCtlFocus();
  }

  function syncPlayerSide(open) {
    var side = $("player-side");
    if (!side) return;
    side.className = open ? "player-side is-on" : "player-side";
  }

  function setChromeHidden(hidden) {
    var root = document.documentElement;
    var name = root.className || "";
    var parts = name.split(" ");
    var next = [];
    var i;
    for (i = 0; i < parts.length; i++) {
      if (parts[i] && parts[i] !== "is-chrome-off") next.push(parts[i]);
    }
    if (hidden) next.push("is-chrome-off");
    root.className = next.join(" ");
  }

  function hidePlayerChrome() {
    $("player-overlay").className = "is-hidden";
    setChromeHidden(true);
    if (overlayTimer) clearTimeout(overlayTimer);
    overlayTimer = setTimeout(function () {
      overlayTimer = 0;
      if ($("player-overlay").className === "is-hidden") syncPlayerSide(false);
    }, 340);
    updateCtlFocus();
  }

  function showOverlay(hideAfter) {
    $("player-overlay").className = "";
    setChromeHidden(false);
    syncPlayerSide(true);
    if (overlayTimer) clearTimeout(overlayTimer);
    overlayTimer = 0;
    if (playPhase === "playing" && !userPaused && !trackOpen) {
      overlayTimer = setTimeout(function () {
        if (userPaused || trackOpen || current !== "player") return;
        hidePlayerChrome();
      }, hideAfter || 6000);
    }
  }

  function onPlayerMouseMove(ev) {
    if (current !== "player") return;
    var x = Math.round(ev.clientX || 0);
    var y = Math.round(ev.clientY || 0);
    if (x === lastMouseX && y === lastMouseY) return;
    lastMouseX = x;
    lastMouseY = y;
    showOverlay(2000);
  }

  function updateCtlFocus() {
    var playingItem = playerList[playerIndex];
    var mode = skipMode();
    if (!trackOpen && playingItem && mode === "intro" && skipHold !== String(playingItem.id)) {
      skipHold = String(playingItem.id);
      playerCtl = "skip";
    } else if (!trackOpen && playingItem && mode === "credits" && creditsHold !== String(playingItem.id)) {
      creditsHold = String(playingItem.id);
      playerCtl = "skip";
    } else if (playerCtl === "skip" && !mode) playerCtl = 2;
    var ids = ["ctl-prev", "ctl-back", "ctl-pause", "ctl-fwd", "ctl-next"];
    var extras = ["", " ctl-step-btn", " ctl-play", " ctl-step-btn", ""];
    var i;
    var pausedNow = userPaused || Player.isPaused();
    for (i = 0; i < ids.length; i++) {
      var node = $(ids[i]);
      if (!node) continue;
      node.className = "ctl ctl-icon" + extras[i] + (playerCtl === i ? " is-focused" : "") + (i === 2 && pausedNow ? " is-paused" : "");
    }
    var langBtn = $("ctl-lang");
    if (langBtn) {
      var subsOn = false;
      var subsNow = Player.subTracks();
      var si;
      for (si = 0; si < subsNow.length; si++) {
        if (subsNow[si].selected && subsNow[si].id !== "off") subsOn = true;
      }
      langBtn.className = "ctl ctl-icon ctl-tool" + (subsOn ? " is-on" : "") + (!trackOpen && playerCtl === 5 ? " is-focused" : "");
    }
    var autoBtn = $("ctl-auto");
    if (autoBtn) {
      var showAuto = episodePlaying();
      autoBtn.style.display = showAuto ? "inline-block" : "none";
      autoBtn.className = "ctl ctl-icon ctl-tool" + (Storage.autoplay() ? " is-on" : "") + (playerCtl === 6 ? " is-focused" : "");
    }
    var bar = $("seek-bar");
    if (bar) bar.className = "seek-bar" + (playerCtl === "bar" ? " is-focused" : "");
    var badge = $("pause-badge");
    var paused = playPhase === "playing" && (userPaused || Player.isPaused());
    if (badge) badge.className = paused ? "is-on" : "";
    if (paused) showPauseStill();
    else hidePauseStill();
    var skip = $("skip-intro");
    if (skip) {
      skip.textContent = mode === "credits" ? I18n.t("skipCredits") : (mode === "intro" ? I18n.f("skipIntroCount", { n: introCount }) : I18n.t("skipIntro"));
      skip.className = "skip-intro" + (mode ? " is-on" : "") + (playerCtl === "skip" ? " is-focused" : "");
    }
  }

  function updateScrubber() {
    var item = playerList[playerIndex];
    var currentNode = $("time-current");
    var totalNode = $("time-total");
    var bar = $("po-bar");
    if (!item || !currentNode || !totalNode || !bar) return;
    if (item.kind === "live") {
      var nowItem = playerEpg && playerEpg.now;
      if (nowItem && nowItem.start && nowItem.end) {
        currentNode.className = "yt-time";
        totalNode.className = "yt-time yt-total";
        currentNode.textContent = Util.formatTime(nowItem.start);
        totalNode.textContent = Util.formatTime(nowItem.end);
        bar.style.width = Math.round(Util.progress(nowItem) * 100) + "%";
      } else {
        currentNode.className = "yt-time is-live";
        totalNode.className = "yt-time yt-total is-live";
        currentNode.textContent = I18n.t("liveBadge");
        totalNode.textContent = I18n.t("liveBadge");
        bar.style.width = "100%";
      }
      return;
    }
    currentNode.className = "yt-time";
    totalNode.className = "yt-time yt-total";
    var now = Player.currentTime();
    var dur = Player.duration();
    currentNode.textContent = Util.formatDuration(now);
    totalNode.textContent = dur ? Util.formatDuration(dur) : "--:--";
    var pct = dur ? (now / dur) * 100 : 0;
    if (pct < 0) pct = 0;
    if (pct > 100) pct = 100;
    bar.style.width = pct + "%";
  }

  function paintPauseCard() {
    var item = playerList[playerIndex];
    var title = $("pause-title");
    var time = $("pause-time");
    if (title) title.textContent = item && item.name ? item.name : "";
    if (!time) return;
    if (!item || item.kind === "live") {
      var nowItem = playerEpg && playerEpg.now;
      if (nowItem && nowItem.start) {
        time.textContent = Util.formatTime(nowItem.start) + (nowItem.end ? " - " + Util.formatTime(nowItem.end) : "");
      } else {
        time.textContent = Util.formatClock(new Date());
      }
      return;
    }
    var now = Player.currentTime();
    var dur = Player.duration();
    time.textContent = Util.formatDuration(now) + (dur ? " / " + Util.formatDuration(dur) : "");
  }

  function stillHasPicture(ctx, w, h) {
    var spots = [[w / 2, h / 2], [w / 5, h / 3], [w * 4 / 5, h * 2 / 3], [w / 2, h / 5], [w / 2, h * 4 / 5]];
    var i;
    try {
      for (i = 0; i < spots.length; i++) {
        var px = ctx.getImageData(Math.floor(spots[i][0]), Math.floor(spots[i][1]), 1, 1).data;
        if (px[3] && (px[0] > 12 || px[1] > 12 || px[2] > 12)) return true;
      }
    } catch (err) {
      return true;
    }
    return false;
  }

  function drawVideoStill(canvas, video) {
    var w = video.videoWidth || 0;
    var h = video.videoHeight || 0;
    if (!w || !h) return false;
    var scale = w > 1280 ? 1280 / w : 1;
    var cw = Math.max(2, Math.round(w * scale));
    var ch = Math.max(2, Math.round(h * scale));
    var ctx;
    try {
      canvas.width = cw;
      canvas.height = ch;
      ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, cw, ch);
    } catch (err) {
      canvas.width = 0;
      canvas.height = 0;
      return false;
    }
    if (!stillHasPicture(ctx, cw, ch)) {
      canvas.width = 0;
      canvas.height = 0;
      return false;
    }
    return true;
  }

  function showPauseStill() {
    paintPauseCard();
    if (pauseStillOn) return;
    var canvas = $("pause-still");
    var video = $("video");
    if (!canvas || !video || !video.videoWidth || !video.videoHeight) return;
    pauseStillOn = true;
    if (drawVideoStill(canvas, video)) canvas.className = "is-on";
  }

  function hidePauseStill() {
    var canvas = $("pause-still");
    if (!pauseStillOn && (!canvas || canvas.className !== "is-on")) return;
    pauseStillOn = false;
    if (!canvas) return;
    canvas.className = "";
    canvas.width = 0;
    canvas.height = 0;
  }

  function seekStep(delta) {
    showOverlay();
    var item = playerList[playerIndex];
    if (!item || item.kind === "live") {
      toast(I18n.t("liveNoSkip"));
      return;
    }
    if (!Player.seekBy(delta)) {
      toast(I18n.t("waitVideo"));
      return;
    }
    updateScrubber();
    rememberProgress(true);
    toast((delta > 0 ? "+" : "") + delta + "s");
  }

  function togglePlayback() {
    if (playPhase !== "playing") {
      showOverlay();
      return;
    }
    if (!Player.isPaused()) showPauseStill();
    userPaused = Player.togglePause();
    if (userPaused) rememberProgress(true);
    showOverlay();
    updateCtlFocus();
    updateScrubber();
  }

  function trackRows() {
    return trackCol === "subs" ? Player.subTracks() : Player.audioTracks();
  }

  function clampTrackIndex() {
    var list = trackRows();
    if (!list.length) trackIndex = 0;
    else if (trackIndex < 0) trackIndex = 0;
    else if (trackIndex >= list.length) trackIndex = list.length - 1;
  }

  function selectedTrackIndex(list) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].selected) return i;
    return 0;
  }

  function fillTrackList(mount, items, active) {
    Util.clearNode(mount);
    var i;
    for (i = 0; i < items.length; i++) {
      var row = document.createElement("div");
      row.className = "track-row" + (items[i].selected ? " is-on" : "") + (active && i === trackIndex ? " is-focused" : "");
      var mark = document.createElement("span");
      mark.className = "track-mark";
      mark.textContent = items[i].selected ? "✓" : "";
      var label = document.createElement("span");
      label.textContent = trackLabelText(items[i]);
      row.appendChild(mark);
      row.appendChild(label);
      row.onclick = (function (col, index) {
        return function () {
          trackCol = col;
          trackIndex = index;
          chooseTrack();
        };
      })(mount.id === "track-subs" ? "subs" : "audio", i);
      mount.appendChild(row);
    }
    if (!active) return;
    var focus = mount.children[trackIndex];
    if (!focus) return;
    var top = focus.offsetTop;
    var bottom = top + focus.offsetHeight;
    if (top < mount.scrollTop) mount.scrollTop = top;
    else if (bottom > mount.scrollTop + mount.clientHeight) mount.scrollTop = bottom - mount.clientHeight;
  }

  function renderTracks() {
    var panel = $("track-panel");
    var audioCol = $("track-audio-col");
    var subCol = $("track-sub-col");
    if (!panel || !audioCol || !subCol) return;
    if (!trackOpen) {
      panel.className = "track-panel";
      return;
    }
    clampTrackIndex();
    panel.className = "track-panel is-on";
    audioCol.className = "track-col" + (trackCol === "audio" ? " is-active" : "");
    subCol.className = "track-col" + (trackCol === "subs" ? " is-active" : "");
    var audio = Player.audioTracks();
    var subs = Player.subTracks();
    fillTrackList($("track-audio"), audio, trackCol === "audio");
    fillTrackList($("track-subs"), subs, trackCol === "subs");
    var audioNote = $("track-audio-note");
    var subNote = $("track-sub-note");
    if (audioNote) audioNote.textContent = audio.length === 1 && audio[0].id === "default" ? I18n.t("noOtherAudio") : "";
    if (subNote) subNote.textContent = subs.length === 1 ? I18n.t("noSubtitles") : "";
  }

  function closeTracks() {
    trackOpen = false;
    renderTracks();
    updateCtlFocus();
  }

  function openTracks() {
    trackOpen = true;
    trackCol = "audio";
    trackIndex = selectedTrackIndex(Player.audioTracks());
    renderTracks();
    showOverlay();
    updateCtlFocus();
  }

  function chooseTrack() {
    var list = trackRows();
    var item = list[trackIndex];
    if (!item) {
      closeTracks();
      return;
    }
    closeTracks();
    if (trackCol === "subs") {
      subPrefApplied = true;
      Player.selectSub(item.id);
      Storage.setSubLang(item.id === "off" ? "off" : (item.lang || item.label));
      toast(item.id === "off" ? I18n.t("subtitlesOff") : I18n.f("subtitlesName", { name: trackLabelText(item) }));
    } else if (item.id !== "default") {
      audioPrefApplied = true;
      Player.selectAudio(item.id);
      Storage.setAudioLang(item.lang || item.label);
      toast(I18n.f("audioName", { name: trackLabelText(item) }));
    } else {
      toast(I18n.t("audioDefault"));
    }
    showOverlay();
    updateCtlFocus();
  }

  function matchTrack(list, pref) {
    var want = String(pref || "").toLowerCase();
    if (!want) return null;
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === "off" || list[i].id === "default") continue;
      var lang = String(list[i].lang || "").toLowerCase();
      var label = String(list[i].label || "").toLowerCase();
      if (lang && lang === want) return list[i];
      if (label && label === want) return list[i];
    }
    return null;
  }

  function applyTrackPrefs() {
    var audioPref = Storage.audioLang();
    var subPref = Storage.subLang();
    if (!audioPrefApplied && audioPref) {
      var audio = Player.audioTracks();
      if (audio.length > 1) {
        var audioMatch = matchTrack(audio, audioPref);
        audioPrefApplied = true;
        if (audioMatch && !audioMatch.selected) Player.selectAudio(audioMatch.id);
      }
    }
    if (!subPrefApplied && subPref) {
      var subs = Player.subTracks();
      if (subPref === "off") {
        subPrefApplied = true;
        var offOn = false;
        var oi;
        for (oi = 0; oi < subs.length; oi++) if (subs[oi].id === "off" && subs[oi].selected) offOn = true;
        if (!offOn) Player.selectSub("off");
      } else if (subs.length > 1) {
        var subMatch = matchTrack(subs, subPref);
        subPrefApplied = true;
        if (subMatch && !subMatch.selected) Player.selectSub(subMatch.id);
      }
    }
    if (trackOpen) renderTracks();
  }

  function activateCtl(which) {
    if (which === "bar") which = 2;
    if (which === 0) zap(-1);
    else if (which === 1) seekStep(-SKIP_STEP);
    else if (which === 2) togglePlayback();
    else if (which === 3) seekStep(SKIP_STEP);
    else if (which === 4) zap(1);
    else if (which === 5) openTracks();
    else if (which === 6) {
      var on = Storage.toggleAutoplay();
      toast(on ? I18n.t("autoplayNext") : I18n.t("autoplayOff"));
      updateCtlFocus();
    } else if (which === "skip") doSkip();
  }

  function seekToRatio(ratio) {
    var item = playerList[playerIndex];
    showOverlay();
    if (!item || item.kind === "live") {
      toast(I18n.t("liveNoSkip"));
      return;
    }
    var dur = Player.duration();
    if (!dur) {
      toast(I18n.t("waitVideo"));
      return;
    }
    if (ratio < 0) ratio = 0;
    if (ratio > 1) ratio = 1;
    var target = dur * ratio;
    if (!Player.seekBy(target - Player.currentTime())) {
      toast(I18n.t("waitVideo"));
      return;
    }
    playerCtl = "bar";
    updateScrubber();
    updateCtlFocus();
  }

  function renderPlayerChrome() {
    var item = playerList[playerIndex];
    if (!item) return;
    fillLogo($("po-logo"), item.icon, item.name);
    $("po-logo").className = "logo po-logo";
    $("po-num").textContent = item.number ? I18n.f("ch", { n: item.number }) : (item.kind === "live" ? I18n.t("liveBadge") : item.kind === "movie" ? I18n.t("movieBadge") : I18n.t("episodeBadge"));
    $("po-name").textContent = item.name || "";
    $("po-cat").textContent = (item.kind === "movie" || item.kind === "series") ? I18n.category(item.categoryName || "") : (item.categoryName || "");
    var fav = $("po-fav");
    var savedFav = Storage.isFavorite(item);
    fav.className = "fav-pill" + (savedFav ? " is-on" : "");
    paintHeart(fav, savedFav);
    if (item.kind === "live") {
      var nowItem = playerEpg && playerEpg.now;
      var nextItem = playerEpg && playerEpg.next;
      if (!playerEpgReady) {
        $("po-now").textContent = I18n.t("guideLoading");
        $("po-next").textContent = "";
      } else if (nowItem) {
        $("po-now").textContent = Util.formatTime(nowItem.start) + " - " + Util.formatTime(nowItem.end) + "   " + nowItem.title;
        $("po-next").textContent = nextItem ? (Util.formatTime(nextItem.start) + " - " + Util.formatTime(nextItem.end) + "   " + nextItem.title) : I18n.t("noNextProgramme");
      } else {
        $("po-now").textContent = I18n.t("noGuide");
        $("po-next").textContent = nextItem ? (Util.formatTime(nextItem.start) + " - " + Util.formatTime(nextItem.end) + "   " + nextItem.title) : "";
      }
    } else {
      $("po-now").textContent = "";
      $("po-next").textContent = "";
    }
    updateScrubber();
    updateCtlFocus();
    var status = $("player-status");
    Util.clearNode(status);
    if (playPhase === "playing") {
      status.className = "";
      return;
    }
    status.className = "is-on";
    if (playPhase === "loading") {
      var spin = document.createElement("div");
      spin.className = "spinner";
      var title = document.createElement("div");
      title.className = "status-title";
      title.textContent = stepText(stepLabel);
      var body = document.createElement("div");
      body.className = "status-body";
      body.textContent = item.name || "";
      status.appendChild(spin);
      status.appendChild(title);
      status.appendChild(body);
    } else {
      var errTitle = document.createElement("div");
      errTitle.className = "status-title";
      errTitle.textContent = I18n.t("playbackFailed");
      var errBody = document.createElement("div");
      errBody.className = "status-body";
      errBody.textContent = shownError(errorText);
      var retry = document.createElement("div");
      retry.className = "retry";
      retry.textContent = I18n.t("okRetry");
      status.appendChild(errTitle);
      status.appendChild(errBody);
      status.appendChild(retry);
    }
  }

  function loadPlayerEpg() {
    var item = playerList[playerIndex];
    playerEpg = null;
    playerEpgReady = false;
    if (!item || item.kind !== "live") {
      playerEpgReady = true;
      renderPlayerChrome();
      return;
    }
    var cached = epgCache[item.id];
    if (cached && Date.now() - cached.at < 60000) {
      playerEpg = cached.parts;
      playerEpgReady = true;
      renderPlayerChrome();
      return;
    }
    var id = item.id;
    Api.shortEpg(id).then(function (data) {
      if (!playerList[playerIndex] || String(playerList[playerIndex].id) !== String(id)) return;
      var parts = Util.nowNext(Util.parseEpg(data));
      epgCache[id] = { at: Date.now(), parts: parts };
      playerEpg = parts;
      playerEpgReady = true;
      renderPlayerChrome();
    }, function () {
      if (!playerList[playerIndex] || String(playerList[playerIndex].id) !== String(id)) return;
      playerEpg = { now: null, next: null };
      playerEpgReady = true;
      renderPlayerChrome();
    });
  }

  function runStep(token, plan, index) {
    if (token !== playToken) return;
    if (playTimer) clearTimeout(playTimer);
    if (!plan.length || index >= plan.length) {
      playPhase = "error";
      errorText = "streamDidNotStart";
      showOverlay();
      renderPlayerChrome();
      return;
    }
    var step = plan[index];
    stepLabel = step.label;
    if (playPhase !== "playing") playPhase = "loading";
    renderPlayerChrome();
    var settled = false;
    function succeed() {
      if (token !== playToken || settled) return;
      settled = true;
      if (playTimer) clearTimeout(playTimer);
      playPhase = "playing";
      reconnects = 0;
      Storage.setLast(playerList[playerIndex]);
      if (playerList[playerIndex] && playerList[playerIndex].kind === "live") Storage.pushChannel(playerList[playerIndex]);
      renderPlayerChrome();
      showOverlay();
      beginIntroOffer();
      applyResume();
    }
    function fail() {
      if (token !== playToken || settled) return;
      settled = true;
      if (playTimer) clearTimeout(playTimer);
      runStep(token, plan, index + 1);
    }
    playTimer = setTimeout(function () {
      if (token !== playToken || settled || playPhase === "playing" || userPaused) return;
      fail();
    }, 14000);
    try {
      Player.play(step.url, step.engine, function (eventName) {
        if (token !== playToken) return;
        if (eventName === "tracks") {
          applyTrackPrefs();
          updateCtlFocus();
          return;
        }
        if (eventName === "playing") succeed();
        else if (eventName === "ended") {
          if (token !== playToken) return;
          playPhase = "ended";
          rememberProgress(true);
          offerNext(playerList[playerIndex]);
          renderPlayerChrome();
        }
        else if (eventName === "error") {
          if (userPaused) return;
          if (playPhase === "playing") {
            if (reconnects < 1) {
              reconnects += 1;
              playPhase = "loading";
              stepLabel = "Reconnect";
              settled = true;
              renderPlayerChrome();
              runStep(token, plan, index);
            } else {
              playPhase = "error";
              errorText = "playbackStopped";
              showOverlay();
              renderPlayerChrome();
            }
          } else {
            fail();
          }
        }
      });
    } catch (err) {
      fail();
    }
  }

  function startPlayback() {
    playToken += 1;
    if (playTimer) clearTimeout(playTimer);
    reconnects = 0;
    userPaused = false;
    hidePauseStill();
    trackOpen = false;
    audioPrefApplied = false;
    subPrefApplied = false;
    renderTracks();
    playerCtl = 2;
    lastCwAt = Date.now();
    skipDoneId = "";
    skipHold = "";
    stopIntroOffer();
    introOfferedId = "";
    creditsDoneId = "";
    creditsHold = "";
    clearNext();
    attachCredits(playerList[playerIndex]);
    playPhase = "loading";
    errorText = "";
    playerEpg = null;
    playerEpgReady = false;
    var item = playerList[playerIndex];
    if (!item) return;
    current = "player";
    if ($("search-input")) $("search-input").blur();
    showOnly("screen-player");
    showOverlay();
    renderPlayerChrome();
    loadPlayerEpg();
    runStep(playToken, buildPlan(item), 0);
  }

  function playDescriptor(item, list, index, expandCategory, resumeAt) {
    if (!item) return;
    if (current === "player") rememberProgress(true);
    var alreadyPlaying = current === "player" && stack.length && stack[stack.length - 1] === "player";
    pendingResume = resumeAt || 0;
    playerList = list && list.length ? list.slice() : [item];
    playerIndex = index || 0;
    if (playerList[playerIndex] && playerList[playerIndex].kind === "series") return;
    if (alreadyPlaying && item.kind === "episode" && item.seriesId) Storage.saveProgress(item, pendingResume || 0, 0);
    if (!alreadyPlaying) enter("player");
    startPlayback();
    if (expandCategory && item.kind === "live" && item.categoryId) {
      var token = playToken;
      var categoryId = item.categoryId;
      Api.liveStreams(categoryId).then(function (data) {
        if (token !== playToken) return;
        var rows = sortByNumber(Util.asArray(data));
        var descriptors = [];
        var found = 0;
        for (var i = 0; i < rows.length; i++) {
          var desc = describeStream(rows[i], "live", item.categoryName, categoryId);
          if (String(desc.id) === String(item.id)) found = descriptors.length;
          descriptors.push(desc);
        }
        if (descriptors.length) {
          playerList = descriptors;
          playerIndex = found;
        }
      }, function () {});
    }
  }

  function zap(delta) {
    var playing = playerList[playerIndex];
    if (playing && playing.kind === "episode") {
      showOverlay();
      if (!episodeNeighbor(delta)) toast(delta < 0 ? I18n.t("findingPrev") : I18n.t("findingNext"));
      resolveSibling(playing, delta, function (next, failed) {
        if (current !== "player" || !playerList[playerIndex] || String(playerList[playerIndex].id) !== String(playing.id)) return;
        if (failed || !next) {
          toast(failed ? I18n.t("episodeMissing") : (delta < 0 ? I18n.t("firstEpisode") : I18n.t("lastEpisode")));
          showOverlay();
          return;
        }
        playDescriptor(next.item, next.list, next.index, false, 0);
      });
      return;
    }
    if (playerList.length < 2) {
      toast(I18n.t("onlyOne"));
      showOverlay();
      return;
    }
    var next = playerIndex + delta;
    var n = playerList.length;
    next = ((next % n) + n) % n;
    playerIndex = next;
    playerEpg = null;
    startPlayback();
  }

  function toggleCurrentFavorite() {
    var item = null;
    if (current === "player") item = playerList[playerIndex];
    else if (current === "home" && homeFocus === "items" && browseList) {
      prepareBrowsePlayback();
      var browsed = browseList.current();
      if (!browsed) return;
      item = asDescriptor(browsed);
    } else if (current === "list") {
      var row = channelList.current();
      if (!row) return;
      item = asDescriptor(row);
    } else if (current === "detail") {
      var ep = episodeList.current();
      if (ep) item = episodeDescriptor(ep);
    }
    if (!item || item.id == null) return;
    var added = Storage.toggleFavorite(item);
    toast(added ? I18n.t("savedFavorite") : I18n.t("removedFavorite"));
    if (current === "player") renderPlayerChrome();
    if (current === "list") channelList.refresh();
    if (current === "home" && homeFocus === "items" && browseList) browseList.refresh();
    if (current === "detail") episodeList.refresh();
  }

  function activeList() {
    if (current === "home") return homeFocus === "items" && browseList ? browseList : homeList;
    if (current === "list") return channelList;
    if (current === "detail") return episodeList;
    return null;
  }

  function showDigits(text) {
    var badge = $("digit-badge");
    badge.textContent = text;
    badge.className = "is-on";
  }

  function hideDigits() {
    $("digit-badge").className = "";
  }

  function pushDigit(d) {
    digitBuffer += d;
    if (digitBuffer.length > 5) digitBuffer = digitBuffer.substring(digitBuffer.length - 5);
    if (digitTimer) clearTimeout(digitTimer);
    showDigits(digitBuffer);
    digitTimer = setTimeout(flushDigit, 900);
  }

  function flushDigit() {
    var n = parseInt(digitBuffer, 10);
    digitBuffer = "";
    hideDigits();
    if (!n) return;
    if (current === "player") {
      var found = -1;
      var i;
      for (i = 0; i < playerList.length; i++) {
        if (String(playerList[i].number) === String(n)) { found = i; break; }
      }
      if (found < 0 && n <= playerList.length) found = n - 1;
      if (found >= 0) {
        playerIndex = found;
        playerEpg = null;
        startPlayback();
      } else toast(I18n.f("noChannel", { n: n }));
      return;
    }
    var list = activeList();
    if (list && list.items.length) list.setIndex(n - 1);
  }

  function typingInSearch(target) {
    return !!(target && (target.id === "search-input" || target.id === "browse-search-input"));
  }

  function onBrowseSearchInput() {
    var input = $("browse-search-input");
    browseQuery = input ? input.value : "";
    if (!isSplitBrowse()) return;
    homeFocus = "browseSearch";
    if (homeList) homeList.setActive(false);
    if (browseList) browseList.setActive(false);
    syncBrowseSearch();
    if (!Util.trim(browseQuery)) {
      cancelBrowseSearchTimer();
      applyBrowseFilter(true);
      return;
    }
    loadBrowseAll(sectionId(), false);
    if (!streamCache[sectionId() + ":all"]) {
      applyBrowseFilter(true);
      return;
    }
    scheduleBrowseSearch();
  }

  function typingInConnect(target) {
    if (!target || !target.id) return false;
    return target.id === "conn-host" || target.id === "conn-user" || target.id === "conn-pass";
  }

  function typingInSettings(target) {
    if (!target || !target.id) return false;
    return target.id === "set-host" || target.id === "set-user" || target.id === "set-pass";
  }

  function settingsChoices() {
    var rows = ["lang"];
    if (!settingsLangOnly) rows.push("host", "user", "pass", "save");
    rows.push("close");
    return rows;
  }

  function paintSettingsFocus() {
    var rows = settingsChoices();
    var row;
    var lang = $("lang-switch");
    var save = $("set-save");
    var closeBtn = $("settings-close");
    var names = ["host", "user", "pass"];
    var ids = ["set-host", "set-user", "set-pass"];
    var i;
    var field;
    if (settingsRow < 0) settingsRow = 0;
    if (settingsRow > rows.length - 1) settingsRow = rows.length - 1;
    row = rows[settingsRow];
    if (lang) lang.className = "lang-switch" + (row === "lang" ? " is-focused" : "");
    for (i = 0; i < names.length; i++) {
      field = $(ids[i]);
      if (!field) continue;
      field.className = "conn-input" + (row === names[i] ? " is-focused" : "");
    }
    if (save) save.className = "settings-save" + (row === "save" ? " is-focused" : "");
    if (closeBtn) closeBtn.className = "settings-close" + (row === "close" ? " is-focused" : "");
  }

  function focusSettingsRow() {
    var rows = settingsChoices();
    var row = rows[settingsRow];
    var id = row === "host" ? "set-host" : row === "user" ? "set-user" : row === "pass" ? "set-pass" : "";
    var field;
    var activeId;
    paintSettingsFocus();
    if (id) {
      field = $(id);
      if (field && document.activeElement !== field && field.focus) field.focus();
      return;
    }
    if (document.activeElement && document.activeElement.blur) {
      activeId = document.activeElement.id;
      if (activeId === "set-host" || activeId === "set-user" || activeId === "set-pass") document.activeElement.blur();
    }
  }

  function markSettingsRow(name) {
    var rows = settingsChoices();
    var i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] === name) settingsRow = i;
    }
    paintSettingsFocus();
  }

  function openSettings() {
    var saved;
    var creds;
    settingsOpen = true;
    settingsRow = 0;
    settingsLangOnly = !Util.isDesktop() || current === "connect";
    $("settings").className = "settings is-on";
    $("settings-conn").style.display = settingsLangOnly ? "none" : "block";
    if (!settingsLangOnly) {
      saved = Storage.connection();
      creds = saved || window.IPTV_CONFIG || {};
      $("set-host").value = creds.server || "";
      $("set-user").value = creds.username || "";
      $("set-pass").value = creds.password || "";
      $("set-error").textContent = "";
    }
    focusSettingsRow();
    syncLangFocus();
  }

  function closeSettings() {
    var activeId;
    settingsOpen = false;
    $("settings").className = "settings";
    if (document.activeElement && document.activeElement.blur) {
      activeId = document.activeElement.id;
      if (activeId === "set-host" || activeId === "set-user" || activeId === "set-pass") document.activeElement.blur();
    }
    syncLangFocus();
  }

  function handleSettingsKey(code) {
    var rows = settingsChoices();
    var row;
    if (code === 27 || code === 8 || code === 461 || code === 10182) {
      closeSettings();
      return;
    }
    if (settingsRow < 0) settingsRow = 0;
    if (settingsRow > rows.length - 1) settingsRow = rows.length - 1;
    row = rows[settingsRow];
    if (code === 38) {
      if (settingsRow > 0) settingsRow -= 1;
      focusSettingsRow();
      return;
    }
    if (code === 40) {
      if (settingsRow < rows.length - 1) settingsRow += 1;
      focusSettingsRow();
      return;
    }
    if (row === "lang" && (code === 37 || code === 39)) {
      I18n.set(code === 37 ? "en" : "ar");
      return;
    }
    if (code === 13) {
      if (row === "lang") I18n.toggle();
      else if (row === "save" || row === "pass") submitSettingsConnect();
      else if (row === "close") closeSettings();
      else if (settingsRow < rows.length - 1) {
        settingsRow += 1;
        focusSettingsRow();
      }
    }
  }

  function onKey(event) {
    if (splashOpen()) {
      event.preventDefault();
      return;
    }
    var code = event.keyCode || event.which;
    if (code === 10009) code = 461;
    if (settingsOpen) {
      if (typingInSettings(event.target) && code !== 38 && code !== 40 && code !== 13 && code !== 27 && code !== 8 && code !== 461 && code !== 10182) return;
      event.preventDefault();
      handleSettingsKey(code);
      return;
    }
    if (code === 10182) {
      event.preventDefault();
      Util.platformBack();
      return;
    }
    if (current === "connect") {
      if (typingInConnect(event.target)) {
        if (code === 13) {
          event.preventDefault();
          submitConnect();
        } else if (code === 27) {
          event.preventDefault();
          cancelConnect();
        }
        return;
      }
      event.preventDefault();
      if (code === 13) submitConnect();
      else if (code === 27 || code === 8 || code === 461) cancelConnect();
      return;
    }
    if (trackOpen && current === "player") {
      event.preventDefault();
      if (code === 461 || code === 8 || code === 27) { goBack(); return; }
      if (code === 37 || code === 39) {
        trackCol = code === 37 ? "audio" : "subs";
        clampTrackIndex();
        renderTracks();
        updateCtlFocus();
        return;
      }
      if (code === 38 || code === 40) {
        trackIndex += code === 38 ? -1 : 1;
        clampTrackIndex();
        renderTracks();
        return;
      }
      if (code === 13) { chooseTrack(); return; }
      return;
    }
    if (trailerOpen()) {
      event.preventDefault();
      if (code === 461 || code === 8 || code === 27 || code === 13) closeTrailer();
      return;
    }
    if ((code === 27 || code === 461) && fullscreenOn()) {
      event.preventDefault();
      toggleFullscreen();
      return;
    }
    if (modalOpen) {
      event.preventDefault();
      handleModal(code);
      return;
    }
    if (nextCard && current === "player") {
      event.preventDefault();
      handleNext(code);
      return;
    }
    var typing = typingInSearch(event.target);
    if (typing && event.target.id === "browse-search-input") {
      if (code === 461 || code === 27) {
        event.preventDefault();
        if (browseQuery) {
          browseQuery = "";
          event.target.value = "";
          cancelBrowseSearchTimer();
          applyBrowseFilter(true);
        } else leaveBrowseSearch("list");
        return;
      }
      if (code === 40) {
        event.preventDefault();
        leaveBrowseSearch(browseList && browseList.items.length ? "items" : "list");
        return;
      }
      if (code === 38) {
        event.preventDefault();
        homeFocus = "settings";
        event.target.blur();
        syncBrowseSearch();
        renderHome();
        return;
      }
      if (code === 37) {
        event.preventDefault();
        leaveBrowseSearch("list");
        return;
      }
      if (code === 39) {
        event.preventDefault();
        if (browseList && browseList.items.length) leaveBrowseSearch("items");
        return;
      }
      if (code === 13) {
        event.preventDefault();
        if (browseSearchTimer) {
          cancelBrowseSearchTimer();
          if (browseSearchActive()) applyBrowseFilter(true);
        }
        if (browseList && browseList.items.length) leaveBrowseSearch("items");
        return;
      }
      return;
    }
    if (typing) {
      if (code === 461 || code === 27) {
        event.preventDefault();
        if (searchQuery) {
          searchQuery = "";
          $("search-input").value = "";
          channelList.index = 0;
          renderList();
        } else {
          $("search-input").blur();
          goBack();
        }
        return;
      }
      if (code === 40) {
        event.preventDefault();
        listFocus = listKind === "continue" ? "tabs" : "list";
        $("search-input").blur();
        renderList();
        return;
      }
      if (code === 38) {
        event.preventDefault();
        listFocus = "settings";
        $("search-input").blur();
        renderList();
        return;
      }
      return;
    }

    if (code === 8 || code === 461 || code === 27 || code === 38 || code === 40 || code === 37 || code === 39 || code === 13 || code === 32 || code === 33 || code === 34 || code === 427 || code === 428) {
      event.preventDefault();
    }

    if (event.repeat && current === "player" && playerCtl !== "bar" && !trackOpen) {
      event.preventDefault();
      return;
    }

    if (code >= 48 && code <= 57) {
      if (!(trackOpen && current === "player")) pushDigit(String(code - 48));
      return;
    }
    if (code >= 96 && code <= 105) {
      if (!(trackOpen && current === "player")) pushDigit(String(code - 96));
      return;
    }

    var favoriteKey = code === 404 || code === 70;
    var searchKey = code === 405;
    var refreshKey = code === 406;
    var pauseKey = code === 32 || code === 19 || code === 415 || code === 10252;
    var channelUp = code === 427 || code === 33 || code === 107;
    var channelDown = code === 428 || code === 34 || code === 109;

    if (current === "message") {
      if (code === 13 && messageRetry) messageRetry();
      else if (code === 461 || code === 8 || code === 27) Util.platformBack();
      return;
    }

    if (current === "player") {
      var overlayHidden = $("player-overlay").className === "is-hidden";
      if (code === 461 || code === 8 || code === 27) { goBack(); return; }
      if (favoriteKey) { toggleCurrentFavorite(); return; }
      if (pauseKey) { togglePlayback(); return; }
      if (channelUp) { seekStep(SKIP_STEP); return; }
      if (channelDown) { seekStep(-SKIP_STEP); return; }
      if (code === 13) {
        if (playPhase === "error") { startPlayback(); return; }
        if (playerCtl === "skip" && skipVisible()) { doSkip(); return; }
        if (overlayHidden) { togglePlayback(); return; }
        activateCtl(playerCtl);
        return;
      }
      if (code === 38) {
        if (playerCtl === "skip") playerCtl = "bar";
        else playerCtl = "bar";
        showOverlay();
        updateCtlFocus();
        return;
      }
      if (code === 40) {
        if (playerCtl === "bar" || playerCtl === "skip") playerCtl = 2;
        showOverlay();
        updateCtlFocus();
        return;
      }
      if (code === 37) {
        if (playerCtl === "skip") {
          playerCtl = 2;
          showOverlay();
          updateCtlFocus();
          return;
        }
        if (overlayHidden || playerCtl === "bar") {
          if (overlayHidden) playerCtl = "bar";
          if (!overlayHidden) seekStep(-10);
          else { showOverlay(); updateCtlFocus(); }
          return;
        }
        if (typeof playerCtl === "number" && playerCtl > 0) playerCtl -= 1;
        showOverlay();
        updateCtlFocus();
        return;
      }
      if (code === 39) {
        if (playerCtl === "skip") {
          showOverlay();
          return;
        }
        if (overlayHidden || playerCtl === "bar") {
          if (overlayHidden && skipVisible()) {
            playerCtl = "skip";
            showOverlay();
            updateCtlFocus();
            return;
          }
          if (overlayHidden) playerCtl = "bar";
          if (!overlayHidden) seekStep(10);
          else { showOverlay(); updateCtlFocus(); }
          return;
        }
        var lastCtl = episodePlaying() ? 6 : 5;
        if (typeof playerCtl === "number" && playerCtl < lastCtl) playerCtl += 1;
        else if (skipVisible()) playerCtl = "skip";
        showOverlay();
        updateCtlFocus();
        return;
      }
      showOverlay();
      return;
    }

    if (favoriteKey) { toggleCurrentFavorite(); return; }

    if (current === "home") {
      if (homeFocus === "settings") {
        if (code === 40) { homeFocus = homeView === "browse" ? "list" : "hub"; renderHome(); }
        else if (code === 13) openSettings();
        return;
      }
      if (code === 461 || code === 8 || code === 27) { backFromHome(); return; }
      if (searchKey && isSplitBrowse()) { focusBrowseSearch(); return; }
      if (refreshKey) {
        if (homeView === "hub") {
          categoryCache.live = null;
          categoryCache.movies = null;
          categoryCache.series = null;
          categoryError.live = "";
          categoryError.movies = "";
          categoryError.series = "";
          loadHubCatalog();
          renderHome();
        } else loadCategories();
        return;
      }
      if (homeView === "hub" || homeFocus === "hub") {
        if (code === 37 || code === 39 || code === 38 || code === 40) moveHub(code);
        else if (channelUp) moveHub(38);
        else if (channelDown) moveHub(40);
        else if (code === 13) {
          if (homeSlot >= 0 && (homeCard === "continue" || homeCard === "favorites")) activateHubSlot();
          else activateHub(homeCard);
        }
        return;
      }
      if (isSplitBrowse() && homeFocus === "items" && browseList) {
        var browseCols = browseList.columns || 1;
        if (code === 37 && (browseList.index % browseCols) === 0) {
          homeFocus = "list";
          browseList.setActive(false);
          homeList.setActive(true);
          return;
        }
        if (code === 38 && browseList.index < browseCols) { focusBrowseSearch(); return; }
        if (code === 38) browseList.move(-browseCols);
        else if (code === 40) browseList.move(browseCols);
        else if (code === 37) browseList.move(-1);
        else if (code === 39) browseList.move(1);
        else if (channelUp) browseList.move(-browseCols * 3);
        else if (channelDown) browseList.move(browseCols * 3);
        else if (code === 13) {
          prepareBrowsePlayback();
          activateList(browseList.current());
        }
        return;
      }
      if (code === 39 && isSplitBrowse()) {
        if (browsePane && (browseLoading || (browseList && browseList.items.length))) {
          homeFocus = "items";
          if (homeList) homeList.setActive(false);
          if (browseList) browseList.setActive(true);
        }
        return;
      }
      if (code === 38 && homeList.index === 0) {
        if (isSplitBrowse()) focusBrowseSearch();
        else { homeFocus = "settings"; renderHome(); }
        return;
      }
      if (code === 38) homeList.move(-1);
      else if (code === 40) homeList.move(1);
      else if (channelUp) homeList.move(-8);
      else if (channelDown) homeList.move(8);
      else if (code === 13) activateHome(homeList.current());
      return;
    }

    if (current === "list") {
      if (listFocus === "settings") {
        if (code === 40) { listFocus = "search"; renderList(); }
        else if (code === 13) openSettings();
        return;
      }
      if (code === 461 || code === 8 || code === 27) { goBack(); return; }
      if (listKind === "continue" && listFocus === "list" && (code === 46 || code === 403)) {
        removeContinueItem(asDescriptor(channelList.current()));
        return;
      }
      if (searchKey) {
        listFocus = "search";
        renderList();
        return;
      }
      if (listFocus === "clear") {
        if (code === 37) { listFocus = "tabs"; renderList(); return; }
        if (code === 38) { listFocus = "search"; renderList(); return; }
        if (code === 40) { listFocus = "list"; renderList(); return; }
        if (code === 13) { promptClearContinue(); return; }
        return;
      }
      if (listFocus === "tabs") {
        if (code === 37) { selectContinueTab("movies"); return; }
        if (code === 39) {
          if (continueTab === "series" && Storage.continueCards().length) {
            listFocus = "clear";
            renderList();
          } else selectContinueTab("series");
          return;
        }
        if (code === 38) { listFocus = "search"; renderList(); return; }
        if (code === 40 || code === 13) { listFocus = "list"; renderList(); return; }
        return;
      }
      if (listFocus === "search") {
        if (code === 38) { listFocus = "settings"; renderList(); }
        return;
      }
      var listCols = channelList.columns || 1;
      if (code === 38 && channelList.index < listCols) {
        listFocus = "search";
        renderList();
        return;
      }
      if (code === 38) channelList.move(-listCols);
      else if (code === 40) channelList.move(listCols);
      else if (code === 37) channelList.move(-1);
      else if (code === 39) channelList.move(1);
      else if (channelUp) channelList.move(-listCols * 3);
      else if (channelDown) channelList.move(listCols * 3);
      else if (code === 13) activateList(channelList.current());
      return;
    }

    if (current === "detail") {
      if (code === 461 || code === 8 || code === 27) { goBack(); return; }
      if (detailFocus === "settings") {
        if (code === 40) { detailFocus = "actions"; renderDetail(); }
        else if (code === 13) openSettings();
        return;
      }
      if (detailFocus === "actions") {
        if (code === 37 && detailAction > 0) { detailAction -= 1; renderDetail(); }
        else if (code === 39 && detailAction < detailActions.length - 1) { detailAction += 1; renderDetail(); }
        else if (code === 40) {
          if (detailCast.length) detailFocus = "cast";
          else if (detailMode === "series") detailFocus = "seasons";
          renderDetail();
        } else if (code === 38) { detailFocus = "settings"; renderDetail(); }
        else if (code === 13 && detailActions[detailAction]) runAction(detailActions[detailAction].id);
        return;
      }
      if (detailFocus === "cast") {
        if (code === 37 && detailCastIndex > 0) detailCastIndex -= 1;
        else if (code === 39 && detailCastIndex < detailCast.length - 1) detailCastIndex += 1;
        else if (code === 38) detailFocus = "actions";
        else if (code === 40 && detailMode === "series") detailFocus = "seasons";
        else return;
        renderDetail();
        return;
      }
      if (detailFocus === "seasons") {
        if (code === 38) {
          detailFocus = detailCast.length ? "cast" : "actions";
          renderDetail();
          return;
        }
        if (code === 37) {
          if (detailSeasonIndex > 0) {
            detailSeasonIndex -= 1;
            episodeList.index = 0;
            renderDetail();
          }
        } else if (code === 39) {
          if (detailSeasonIndex < detailSeasons.length - 1) {
            detailSeasonIndex += 1;
            episodeList.index = 0;
            renderDetail();
          }
        } else if (code === 40 || code === 13) {
          detailFocus = "episodes";
          renderDetail();
        }
        return;
      }
      var epCols = episodeList.columns || 1;
      if (code === 38 && episodeList.index < epCols) {
        detailFocus = detailSeasons.length ? "seasons" : (detailCast.length ? "cast" : "actions");
        renderDetail();
        return;
      }
      if (code === 38) episodeList.move(-epCols);
      else if (code === 40) episodeList.move(epCols);
      else if (code === 37) episodeList.move(-1);
      else if (code === 39) episodeList.move(1);
      else if (code === 13) activateEpisode(episodeList.current());
    }
  }

  function onSearchInput() {
    searchQuery = $("search-input").value || "";
    channelList.index = 0;
    var rows = filteredItems();
    $("list-count").textContent = I18n.count(rows.length, listKind === "live" ? "channels" : "titles");
    channelList.setActive(false);
    channelList.setItems(rows, 0);
    channelList.setActive(false);
  }

  function tick() {
    if (current === "player" && playPhase === "playing") {
      var pausedNow = Player.isPaused();
      if (pausedNow !== userPaused) {
        userPaused = pausedNow;
        updateCtlFocus();
      }
      if (userPaused) {
        if (overlayTimer) clearTimeout(overlayTimer);
        overlayTimer = 0;
        $("player-overlay").className = "";
        setChromeHidden(false);
        syncPlayerSide(true);
      }
      updateScrubber();
      if (!userPaused) rememberProgress(false);
      updateCtlFocus();
    }
    if (nextCard) {
      nextCard.left -= 1;
      if (nextCard.left <= 0) {
        var card = nextCard;
        clearNext();
        playDescriptor(card.item, card.list, card.index, false, 0);
      } else paintNext();
    }
    var fill = $("list-epg-fill");
    if (current === "list" && fill && listEpg && listEpg.now) {
      fill.style.width = Math.round(Util.progress(listEpg.now) * 100) + "%";
    }
  }

  function bootData() {
    stack = ["home"];
    current = "home";
    sectionIndex = 0;
    homeView = "hub";
    homeFocus = "hub";
    homeCard = "movies";
    homeSlot = -1;
    categoryCache = { live: null, movies: null, series: null };
    categoryError = { live: "", movies: "", series: "" };
    renderHome();
    loadHubCatalog();
  }

  function registerTizenKeys() {
    if (!Util.isTizen() || !window.tizen || !tizen.tvinputdevice) return;
    var keys = [
      "ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue",
      "ChannelUp", "ChannelDown",
      "MediaPlay", "MediaPause", "MediaStop", "MediaPlayPause",
      "MediaRewind", "MediaFastForward",
      "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"
    ];
    try {
      if (tizen.tvinputdevice.registerKeyBatch) {
        tizen.tvinputdevice.registerKeyBatch(keys);
        return;
      }
    } catch (err) {}
    var i;
    for (i = 0; i < keys.length; i++) {
      try { tizen.tvinputdevice.registerKey(keys[i]); } catch (err2) {}
    }
  }

  function trackLabelText(item) {
    if (!item) return "";
    if (item.id === "off" || item.label === "Off") return I18n.t("off");
    if (item.id === "default" || item.label === "Default") return I18n.t("defaultAudio");
    return item.label || "";
  }

  function stepText(label) {
    if (!label || label === "HLS" || label === "HLS.js") return I18n.t("loading");
    var name = label;
    if (label === "MPEG-TS") name = I18n.t("mpegts");
    else if (label === "Direct") name = I18n.t("direct");
    else if (label === "Reconnect") name = I18n.t("reconnect");
    return I18n.f("trying", { name: name });
  }

  function shownError(text) {
    if (!text) return I18n.t("pressOkRetry");
    if (I18n.has(text)) return I18n.t(text);
    return text;
  }

  function configText(message) {
    if (!message) return "";
    if (message.indexOf("did not load") !== -1) return I18n.t("configLoad");
    if (message.indexOf("Set server") === 0) return I18n.t("configSet");
    if (message.indexOf("must start with http") !== -1) return I18n.t("configHttp");
    return message;
  }

  function syncLangFocus() {
    var btn = $("settings-btn");
    var on;
    I18n.paint();
    if (settingsOpen) paintSettingsFocus();
    if (!btn) return;
    on = !settingsOpen && ((current === "home" && homeFocus === "settings") || (current === "list" && listFocus === "settings") || (current === "detail" && detailFocus === "settings"));
    btn.className = "settings-btn" + (on ? " is-focused" : "");
  }

  function refreshLanguage() {
    I18n.apply();
    if (current === "home") renderHome();
    else if (current === "list") renderList();
    else if (current === "detail") renderDetail();
    else if (current === "player") {
      renderPlayerChrome();
      renderTracks();
      if (nextCard) paintNext();
    }
    syncLangFocus();
  }

  function boot() {
    I18n.bind(refreshLanguage);
    I18n.apply();
    setTimeout(dismissSplash, 2000);
    if (Util.isDesktop()) {
      document.documentElement.className = "is-desktop";
      $("desk-back").onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (settingsOpen) { closeSettings(); return; }
        if (trailerOpen()) { closeTrailer(); return; }
        if (current === "home" && homeView === "browse") backFromHome();
        else if (current === "home") closeDesktop();
        else goBack();
      };
      $("desk-close").onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (current === "player") goBack();
        else closeDesktop();
      };
      $("desk-full").onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        toggleFullscreen();
      };
      $("conn-save").onclick = function () { submitConnect(); };
      $("set-save").onclick = function () { submitSettingsConnect(); };
      $("conn-cancel").onclick = function () { cancelConnect(); };
      document.addEventListener("webkitfullscreenchange", syncFullButton);
      document.addEventListener("fullscreenchange", syncFullButton);
      syncDeskBack();
      syncFullButton();
    }
    $("player-back").onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      goBack();
    };
    if (!Util.isDesktop()) {
      $("desk-close").onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (current === "player") goBack();
        else Util.platformBack();
      };
    }
    fitStage();
    window.onresize = fitStage;
    Player.init($("video"));
    homeList = new VirtualList($("home-list"), {
      renderRow: renderHomeRow,
      onActivate: activateHome,
      insetTop: 104,
      cover: 80
    });
    homeList.mark = function (index) {
      var item;
      if (!isSplitBrowse()) return "";
      item = homeList.items[index];
      if (!item) return "";
      if (browsePane === "continue" && item.type === "continue") return " is-on";
      if (browsePane === "favorites" && item.type === "favorites") return " is-on";
      if (browsePane === "because" && item.type === "because") return " is-on";
      if (browsePane === "category" && item.type === "category" && browseCategoryId && String(item.category.category_id) === String(browseCategoryId)) return " is-on";
      return "";
    };
    browseList = new VirtualList($("browse-items"), {
      columns: 4,
      rowHeight: 246,
      emptyText: I18n.t("pickCategory"),
      renderRow: function (cell, item) {
        prepareBrowsePlayback();
        renderChannelRow(cell, item);
      },
      onActivate: function (item) {
        homeFocus = "items";
        homeList.setActive(false);
        prepareBrowsePlayback();
        activateList(item);
      }
    });
    channelList = new VirtualList($("list-mount"), {
      columns: 5,
      rowHeight: 328,
      insetTop: 172,
      cover: 144,
      renderRow: renderChannelRow,
      onActivate: function (item) { activateList(item); },
      onChange: function () { scheduleListEpg(); }
    });
    episodeList = new VirtualList($("detail-list"), {
      columns: 1,
      rowHeight: 84,
      renderRow: renderEpisodeRow,
      onActivate: function (item) { activateEpisode(item); }
    });
    var ctlMap = [
      ["ctl-prev", 0],
      ["ctl-back", 1],
      ["ctl-pause", 2],
      ["ctl-fwd", 3],
      ["ctl-next", 4],
      ["ctl-lang", 5],
      ["ctl-auto", 6]
    ];
    var ci;
    for (ci = 0; ci < ctlMap.length; ci++) {
      (function (id, index) {
        $(id).onclick = function () {
          playerCtl = index;
          updateCtlFocus();
          activateCtl(index);
        };
      })(ctlMap[ci][0], ctlMap[ci][1]);
    }
    $("skip-intro").onclick = function () { doSkip(); };
    $("po-fav").onclick = function () { toggleCurrentFavorite(); };
    $("modal-yes").onclick = function () {
      var fn = modalYes;
      closeModal();
      if (fn) fn();
    };
    $("modal-no").onclick = function () {
      var fn = modalNo;
      closeModal();
      if (fn) fn();
    };
    $("next-play").onclick = function () {
      if (!nextCard) return;
      var card = nextCard;
      clearNext();
      playDescriptor(card.item, card.list, card.index, false, 0);
    };
    $("next-cancel").onclick = function () { clearNext(); };
    $("seek-bar").onclick = function (ev) {
      var rect = $("seek-bar").getBoundingClientRect();
      var width = rect.width || 1;
      var ratio = ((ev.clientX || 0) - rect.left) / width;
      seekToRatio(ratio);
    };
    $("search-input").addEventListener("input", onSearchInput);
    $("browse-search-input").addEventListener("input", onBrowseSearchInput);
    $("browse-search-input").addEventListener("focus", function () {
      if (!isSplitBrowse()) return;
      homeFocus = "browseSearch";
      loadBrowseAll(sectionId(), true);
      if (homeList) homeList.setActive(false);
      if (browseList) browseList.setActive(false);
      syncBrowseSearch();
    });
    $("home-hub").onclick = function (ev) {
      var hit = hubTarget(ev);
      var cards;
      var picked;
      if (!hit) return;
      if (hit.see) {
        homeFocus = "hub";
        homeCard = hit.see === "continue" ? "continue" : "favorites";
        homeSlot = 0;
        if (hit.see === "continue") openContinue();
        else openAllFavorites();
        return;
      }
      if (hit.cw != null) {
        cards = Storage.continueCards();
        picked = cards[parseInt(hit.cw, 10)];
        homeFocus = "hub";
        homeCard = "continue";
        homeSlot = parseInt(hit.cw, 10) + 1;
        activateContinueCard(picked);
        return;
      }
      if (hit.fav != null) {
        cards = Storage.favorites();
        picked = cards[parseInt(hit.fav, 10)];
        homeFocus = "hub";
        homeCard = "favorites";
        homeSlot = parseInt(hit.fav, 10) + 1;
        activateFavoriteCard(picked);
        return;
      }
      homeFocus = "hub";
      homeCard = hit.hub;
      homeSlot = -1;
      renderHome();
      activateHub(hit.hub);
    };
    $("settings-btn").onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      openSettings();
    };
    $("settings-close").onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      closeSettings();
    };
    $("settings").onclick = function (ev) {
      var node = ev.target || ev.srcElement;
      if (node && node.id === "settings") closeSettings();
    };
    $("set-host").addEventListener("focus", function () { markSettingsRow("host"); });
    $("set-user").addEventListener("focus", function () { markSettingsRow("user"); });
    $("set-pass").addEventListener("focus", function () { markSettingsRow("pass"); });
    $("lang-switch").onclick = function (ev) {
      var node = ev.target || ev.srcElement;
      var pick = node && node.getAttribute ? node.getAttribute("data-lang") : "";
      settingsRow = 0;
      if (pick === "ar" || pick === "en") I18n.set(pick);
      else I18n.toggle();
      paintSettingsFocus();
    };
    registerTizenKeys();
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousemove", onPlayerMouseMove, true);
    setInterval(tick, 1000);
    applySavedConnection();
    var problem = Util.configProblem();
    if (Util.isDesktop() && problem) {
      var note = problem === "placeholder" || problem.indexOf("Set server") === 0 ? "" : configText(problem);
      showConnect(note, false);
      return;
    }
    if (problem === "placeholder") {
      showPlaceholder();
      return;
    }
    if (problem) {
      showMessage({
        title: I18n.t("checkConfig"),
        paragraphs: [configText(problem)],
        path: "src/config.js",
        fine: I18n.t("configFine")
      });
      return;
    }
    bootData();
  }

  try {
    boot();
  } catch (err) {
    showMessage({
      title: I18n.t("appFailed"),
      paragraphs: [err && err.message ? err.message : I18n.t("unknownError")],
      fine: I18n.t("packageFine")
    });
  }
})();
