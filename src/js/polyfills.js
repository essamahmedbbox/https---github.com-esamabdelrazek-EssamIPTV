/* Polyfills for webOS 4 / Chromium 53 and anything older that still parses ES5.
   Chromium 53 already has Promise, fetch, and Object.assign. These fill the
   gaps hls.js still touches (Object.entries, padStart, queueMicrotask,
   AbortController) and install the basics when the engine does not have them. */
(function (window) {
  if (typeof Object.assign !== "function") {
    Object.assign = function (target) {
      if (target == null) throw new TypeError("Cannot convert undefined or null to object");
      var to = Object(target);
      for (var i = 1; i < arguments.length; i++) {
        var next = arguments[i];
        if (next == null) continue;
        for (var key in next) {
          if (Object.prototype.hasOwnProperty.call(next, key)) to[key] = next[key];
        }
      }
      return to;
    };
  }

  if (typeof Object.entries !== "function") {
    Object.entries = function (obj) {
      var out = [];
      if (!obj) return out;
      for (var key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) out.push([key, obj[key]]);
      }
      return out;
    };
  }

  if (typeof Object.values !== "function") {
    Object.values = function (obj) {
      var out = [];
      if (!obj) return out;
      for (var key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(obj[key]);
      }
      return out;
    };
  }

  if (!Array.prototype.forEach) {
    Array.prototype.forEach = function (fn, scope) {
      for (var i = 0; i < this.length; i++) fn.call(scope, this[i], i, this);
    };
  }

  if (!Array.prototype.find) {
    Array.prototype.find = function (fn, scope) {
      for (var i = 0; i < this.length; i++) {
        if (fn.call(scope, this[i], i, this)) return this[i];
      }
      return undefined;
    };
  }

  if (!Array.prototype.findIndex) {
    Array.prototype.findIndex = function (fn, scope) {
      for (var i = 0; i < this.length; i++) {
        if (fn.call(scope, this[i], i, this)) return i;
      }
      return -1;
    };
  }

  if (!Array.prototype.includes) {
    Array.prototype.includes = function (value) {
      for (var i = 0; i < this.length; i++) {
        if (this[i] === value || (typeof value === "number" && typeof this[i] === "number" && isNaN(value) && isNaN(this[i]))) return true;
      }
      return false;
    };
  }

  if (!Array.from) {
    Array.from = function (arrayLike) {
      var out = [];
      var len = arrayLike.length >>> 0;
      for (var i = 0; i < len; i++) out.push(arrayLike[i]);
      return out;
    };
  }

  if (!String.prototype.includes) {
    String.prototype.includes = function (search, start) {
      if (typeof start !== "number") start = 0;
      return this.indexOf(search, start) !== -1;
    };
  }

  if (!String.prototype.startsWith) {
    String.prototype.startsWith = function (search, pos) {
      pos = pos || 0;
      return this.indexOf(search, pos) === pos;
    };
  }

  if (!String.prototype.endsWith) {
    String.prototype.endsWith = function (search, len) {
      if (typeof len !== "number" || len > this.length) len = this.length;
      return this.indexOf(search, len - search.length) !== -1;
    };
  }

  if (!String.prototype.padStart) {
    String.prototype.padStart = function (targetLength, pad) {
      var str = String(this);
      targetLength = targetLength >> 0;
      pad = pad === undefined ? " " : String(pad);
      if (str.length >= targetLength || !pad) return str;
      var missing = targetLength - str.length;
      var filler = "";
      while (filler.length < missing) filler += pad;
      return filler.slice(0, missing) + str;
    };
  }

  if (typeof Number.isFinite !== "function") {
    Number.isFinite = function (value) {
      return typeof value === "number" && isFinite(value);
    };
  }

  if (typeof Number.isNaN !== "function") {
    Number.isNaN = function (value) {
      return typeof value === "number" && isNaN(value);
    };
  }

  if (typeof Number.isInteger !== "function") {
    Number.isInteger = function (value) {
      return typeof value === "number" && isFinite(value) && Math.floor(value) === value;
    };
  }

  if (typeof window.Promise !== "function") {
    function PromisePoly(executor) {
      var self = this;
      self._state = 0;
      self._value = undefined;
      self._done = [];
      function resolve(value) { settle(self, 1, value); }
      function reject(reason) { settle(self, 2, reason); }
      try { executor(resolve, reject); }
      catch (err) { reject(err); }
    }
    function settle(p, state, value) {
      if (p._state !== 0) return;
      if (value && typeof value.then === "function") {
        value.then(function (v) { settle(p, 1, v); }, function (e) { settle(p, 2, e); });
        return;
      }
      p._state = state;
      p._value = value;
      for (var i = 0; i < p._done.length; i++) p._done[i]();
      p._done = [];
    }
    PromisePoly.prototype.then = function (onOk, onErr) {
      var self = this;
      return new PromisePoly(function (resolve, reject) {
        function run() {
          try {
            if (self._state === 1) resolve(onOk ? onOk(self._value) : self._value);
            else reject(onErr ? onErr(self._value) : self._value);
          } catch (err) {
            reject(err);
          }
        }
        if (self._state === 0) self._done.push(run);
        else run();
      });
    };
    PromisePoly.prototype["catch"] = function (onErr) {
      return this.then(null, onErr);
    };
    PromisePoly.resolve = function (value) {
      return new PromisePoly(function (resolve) { resolve(value); });
    };
    PromisePoly.reject = function (reason) {
      return new PromisePoly(function (resolve, reject) { reject(reason); });
    };
    PromisePoly.all = function (list) {
      return new PromisePoly(function (resolve, reject) {
        var out = [];
        var left = list.length;
        if (!left) { resolve(out); return; }
        for (var i = 0; i < list.length; i++) {
          (function (index) {
            PromisePoly.resolve(list[index]).then(function (value) {
              out[index] = value;
              left -= 1;
              if (left === 0) resolve(out);
            }, reject);
          })(i);
        }
      });
    };
    PromisePoly.race = function (list) {
      return new PromisePoly(function (resolve, reject) {
        for (var i = 0; i < list.length; i++) PromisePoly.resolve(list[i]).then(resolve, reject);
      });
    };
    window.Promise = PromisePoly;
  }

  if (typeof window.Promise.prototype["finally"] !== "function") {
    window.Promise.prototype["finally"] = function (fn) {
      var P = this.constructor || window.Promise;
      return this.then(function (value) {
        return P.resolve(fn()).then(function () { return value; });
      }, function (reason) {
        return P.resolve(fn()).then(function () { throw reason; });
      });
    };
  }

  if (typeof window.fetch !== "function") {
    window.fetch = function (url, options) {
      return new window.Promise(function (resolve, reject) {
        try {
          var xhr = new XMLHttpRequest();
          var method = (options && options.method) || "GET";
          xhr.open(method, url, true);
          xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            var body = xhr.responseText || "";
            resolve({
              ok: xhr.status >= 200 && xhr.status < 300,
              status: xhr.status,
              text: function () { return window.Promise.resolve(body); },
              json: function () { return window.Promise.resolve(JSON.parse(body)); }
            });
          };
          xhr.onerror = function () { reject(new Error("Network error")); };
          xhr.send(null);
        } catch (err) {
          reject(err);
        }
      });
    };
  }

  if (typeof window.AbortController !== "function") {
    function AbortSignalPoly() {
      this.aborted = false;
      this.reason = undefined;
      this._fns = [];
    }
    AbortSignalPoly.prototype.addEventListener = function (type, fn) {
      if (type === "abort" && typeof fn === "function") this._fns.push(fn);
    };
    AbortSignalPoly.prototype.removeEventListener = function (type, fn) {
      if (type !== "abort") return;
      var next = [];
      for (var i = 0; i < this._fns.length; i++) if (this._fns[i] !== fn) next.push(this._fns[i]);
      this._fns = next;
    };
    function AbortControllerPoly() {
      this.signal = new AbortSignalPoly();
    }
    AbortControllerPoly.prototype.abort = function (reason) {
      var signal = this.signal;
      if (signal.aborted) return;
      signal.aborted = true;
      signal.reason = reason;
      var fns = signal._fns.slice();
      for (var i = 0; i < fns.length; i++) {
        try { fns[i](); } catch (err) {}
      }
    };
    window.AbortController = AbortControllerPoly;
    window.AbortSignal = AbortSignalPoly;
  }

  if (typeof window.queueMicrotask !== "function") {
    window.queueMicrotask = function (fn) {
      window.Promise.resolve().then(fn);
    };
  }

  window.onerror = function (message, source, line) {
    var card = document.getElementById("setup-card");
    var screen = document.getElementById("screen-setup");
    if (screen) {
      screen.className = "screen is-on";
    }
    if (!card) return false;
    while (card.firstChild) card.removeChild(card.firstChild);
    var h = document.createElement("h1");
    h.textContent = "Script error";
    var p = document.createElement("p");
    p.textContent = String(message || "Unknown error") + (line ? " (line " + line + ")" : "");
    var fine = document.createElement("p");
    fine.className = "fine";
    fine.textContent = "If you just edited src/config.js, check the quotes and restart the app.";
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(fine);
    return false;
  };
})(window);
