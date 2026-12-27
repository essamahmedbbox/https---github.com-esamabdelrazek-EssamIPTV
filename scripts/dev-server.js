var http = require("http");
var https = require("https");
var fs = require("fs");
var path = require("path");
var spawn = require("child_process").spawn;
var build = require("./build");
var checkEs5 = require("./check-es5");

var root = path.join(__dirname, "..");
var dist = path.join(root, "dist");
var port = process.env.ESSAM_DESKTOP === "1" ? 8090 : 8088;
var version = String(Date.now());
var building = false;
var queued = false;

var types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function rebuild() {
  if (building) { queued = true; return; }
  building = true;
  build().then(function () {
    checkEs5();
    version = String(Date.now());
    console.log("Rebuilt. Refresh the browser if it does not reload.");
  }).catch(function (err) {
    console.error(err && err.message ? err.message : err);
  }).then(function () {
    building = false;
    if (queued) {
      queued = false;
      rebuild();
    }
  });
}

function contentType(file) {
  return types[path.extname(file).toLowerCase()] || "application/octet-stream";
}

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "text/plain; charset=utf-8",
    "Cache-Control": "no-cache"
  });
  res.end(body);
}

function resolveUrl(base, ref) {
  try { return new URL(ref, base).href; } catch (err) { return ref; }
}

function proxyPath(abs) {
  return "/desktop-media?u=" + encodeURIComponent(abs);
}

function rewritePlaylist(text, base) {
  var lines = String(text).split(/\r?\n/);
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    var trimmed = line.replace(/^\s+|\s+$/g, "");
    if (!trimmed) {
      out.push(line);
      continue;
    }
    if (trimmed.charAt(0) === "#") {
      out.push(line.replace(/URI="([^"]+)"/g, function (all, uri) {
        return 'URI="' + proxyPath(resolveUrl(base, uri)) + '"';
      }));
      continue;
    }
    out.push(proxyPath(resolveUrl(base, trimmed)));
  }
  return out.join("\n");
}

function isPlaylist(url, headers) {
  var type = String((headers && headers["content-type"]) || "").toLowerCase();
  if (type.indexOf("mpegurl") !== -1 || type.indexOf("m3u") !== -1) return true;
  var pathOnly = String(url).split("?")[0].toLowerCase();
  return pathOnly.indexOf(".m3u8") !== -1 || pathOnly.indexOf(".m3u") !== -1;
}

function readQuery(reqUrl, key) {
  var q = String(reqUrl || "").split("?")[1] || "";
  var parts = q.split("&");
  for (var i = 0; i < parts.length; i++) {
    if (parts[i].indexOf(key + "=") === 0) return decodeURIComponent(parts[i].substring(key.length + 1));
  }
  return "";
}

function fetchRemote(target, headers, redirects, done) {
  var lib = target.indexOf("https://") === 0 ? https : http;
  var req = lib.get(target, { headers: headers, agent: false }, function (up) {
    var code = up.statusCode || 0;
    if (code >= 300 && code < 400 && up.headers.location && redirects < 5) {
      var next = resolveUrl(target, up.headers.location);
      up.resume();
      fetchRemote(next, headers, redirects + 1, done);
      return;
    }
    done(null, up, target);
  });
  req.on("error", function (err) { done(err); });
  return req;
}

function proxyMedia(req, res) {
  var target = readQuery(req.url, "u");
  if (target.indexOf("http://") !== 0 && target.indexOf("https://") !== 0) {
    send(res, 400, "Only http and https media can be played on the desktop.");
    return;
  }
  if (/^https?:\/\/(127\.0\.0\.1|localhost)([:\/]|$)/i.test(target)) {
    send(res, 400, "Refusing to proxy the desktop app itself.");
    return;
  }
  var headers = {
    "User-Agent": "Mozilla/5.0 EssamIPTV Desktop",
    "Accept": "*/*"
  };
  if (req.headers.range) headers.Range = req.headers.range;
  var remote = fetchRemote(target, headers, 0, function (err, up, finalUrl) {
    if (err || !up) {
      if (!res.headersSent) send(res, 502, "The stream could not be reached.");
      return;
    }
    var cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges"
    };
    if (isPlaylist(finalUrl, up.headers)) {
      var chunks = [];
      up.on("data", function (chunk) { chunks.push(chunk); });
      up.on("end", function () {
        var body = rewritePlaylist(Buffer.concat(chunks).toString("utf8"), finalUrl);
        cors["Content-Type"] = "application/vnd.apple.mpegurl; charset=utf-8";
        res.writeHead(up.statusCode || 200, cors);
        res.end(body);
      });
      return;
    }
    if (up.headers["content-type"]) cors["Content-Type"] = up.headers["content-type"];
    if (up.headers["content-length"]) cors["Content-Length"] = up.headers["content-length"];
    if (up.headers["content-range"]) cors["Content-Range"] = up.headers["content-range"];
    cors["Accept-Ranges"] = up.headers["accept-ranges"] || "bytes";
    res.writeHead(up.statusCode || 200, cors);
    up.pipe(res);
  });
  req.on("close", function () {
    if (remote && remote.destroy) remote.destroy();
  });
}

function openDesktopWindow(url) {
  var folders = [
    process.env.ProgramFiles,
    process.env["ProgramFiles(x86)"],
    process.env.LOCALAPPDATA
  ];
  var names = [
    "Google\\Chrome\\Application\\chrome.exe",
    "Microsoft\\Edge\\Application\\msedge.exe"
  ];
  var exe = "";
  var f;
  var n;
  for (f = 0; f < folders.length && !exe; f++) {
    if (!folders[f]) continue;
    for (n = 0; n < names.length; n++) {
      var candidate = path.join(folders[f], names[n]);
      if (fs.existsSync(candidate)) { exe = candidate; break; }
    }
  }
  if (!exe) {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
    console.log("Opened " + url + " in your browser.");
    return;
  }
  var profile = path.join(process.env.TEMP || root, "essam-iptv-desktop");
  var child = spawn(exe, [
    "--app=" + url,
    "--start-maximized",
    "--window-size=1600,900",
    "--user-data-dir=" + profile,
    "--no-first-run",
    "--disable-translate"
  ], { detached: true, stdio: "ignore" });
  child.unref();
  console.log("Essam IPTV is open in its own window.");
}

function start() {
  var server = http.createServer(function (req, res) {
    var urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    if (urlPath === "/desktop-media") {
      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "Range",
          "Access-Control-Max-Age": "86400"
        });
        res.end();
        return;
      }
      proxyMedia(req, res);
      return;
    }
    if (urlPath === "/__dev_version") {
      send(res, 200, version, "text/plain; charset=utf-8");
      return;
    }
    if (urlPath === "/") urlPath = "/index.html";
    var file = path.normalize(path.join(dist, urlPath));
    if (file.indexOf(dist) !== 0) {
      send(res, 403, "Forbidden");
      return;
    }
    fs.readFile(file, function (err, data) {
      if (err) {
        send(res, 404, "Not found");
        return;
      }
      if (path.extname(file).toLowerCase() === ".html") {
        var reload = '<script>(function(){var seen="";function tick(){var xhr=new XMLHttpRequest();xhr.open("GET","/__dev_version",true);xhr.onreadystatechange=function(){if(xhr.readyState!==4||xhr.status!==200)return;if(seen&&seen!==xhr.responseText)location.reload();seen=xhr.responseText;};xhr.send(null);}setInterval(tick,800);tick();})();</script>';
        data = Buffer.from(String(data).replace("</body>", reload + "</body>"));
      }
      send(res, 200, data, contentType(file));
    });
  });
  server.on("error", function (err) {
    if (err && err.code === "EADDRINUSE" && process.env.ESSAM_DESKTOP === "1") {
      openDesktopWindow("http://127.0.0.1:" + port);
      return;
    }
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  });
  server.listen(port, "127.0.0.1", function () {
    var page = "http://127.0.0.1:" + port;
    console.log("");
    if (process.env.ESSAM_DESKTOP === "1") {
      console.log("Essam IPTV desktop");
      console.log(page);
      console.log("");
      console.log("Close this window to quit.");
      console.log("Arrow keys move, Enter selects, Esc goes back. F toggles a favorite.");
      openDesktopWindow(page);
    } else {
      console.log("IPTV Player dev server");
      console.log(page);
      console.log("");
      console.log("Arrow keys move, Enter selects, Esc or Backspace goes back.");
      console.log("While playing: OK pauses, Up opens the timeline, Left/Right seek or move the buttons.");
      console.log("F toggles a favorite. The sample config shows the setup screen until you edit src/config.js.");
    }
    console.log("");
  });

  try {
    fs.watch(path.join(root, "src"), { recursive: true }, function () {
      clearTimeout(start._timer);
      start._timer = setTimeout(rebuild, 250);
    });
  } catch (err) {
    console.log("File watch is unavailable. Re-run npm run dev after edits.");
  }
}

build().then(function () {
  checkEs5();
  start();
}).catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
