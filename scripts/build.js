var fs = require("fs");
var path = require("path");
var https = require("https");
var root = path.join(__dirname, "..");
var src = path.join(root, "src");
var dist = path.join(root, "dist");
var vendor = path.join(root, "vendor");
var hlsFile = path.join(vendor, "hls.light.min.js");
var hlsUrls = [
  "https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.light.min.js",
  "https://unpkg.com/hls.js@1.5.18/dist/hls.light.min.js"
];

function rm(dir) {
  if (!fs.existsSync(dir)) return;
  var entries = fs.readdirSync(dir);
  for (var i = 0; i < entries.length; i++) {
    var full = path.join(dir, entries[i]);
    if (fs.statSync(full).isDirectory()) rm(full);
    else fs.unlinkSync(full);
  }
  fs.rmdirSync(dir);
}

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function download(url, dest) {
  return new Promise(function (resolve, reject) {
    var file = fs.createWriteStream(dest);
    var req = https.get(url, { agent: false }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        resolve(download(res.headers.location, dest));
        return;
      }
      if (res.statusCode !== 200) {
        file.close();
        fs.unlinkSync(dest);
        reject(new Error("Could not download hls.js (" + res.statusCode + ") from " + url));
        return;
      }
      res.pipe(file);
      file.on("finish", function () { file.close(resolve); });
    });
    req.on("error", function (err) {
      file.close();
      try { fs.unlinkSync(dest); } catch (e) {}
      reject(err);
    });
  });
}

function ensureHls() {
  if (fs.existsSync(hlsFile) && fs.statSync(hlsFile).size > 100000) {
    return Promise.resolve();
  }
  fs.mkdirSync(vendor, { recursive: true });
  console.log("Downloading hls.js 1.5.18 light build…");
  function attempt(index) {
    if (index >= hlsUrls.length) {
      return Promise.reject(new Error("Could not download hls.js. Check the network and run npm run build again."));
    }
    return download(hlsUrls[index], hlsFile).catch(function () {
      return attempt(index + 1);
    });
  }
  return attempt(0);
}

function build() {
  return ensureHls().then(function () {
    if (fs.existsSync(dist)) rm(dist);
    fs.mkdirSync(dist, { recursive: true });
    copyFile(path.join(src, "appinfo.json"), path.join(dist, "appinfo.json"));
    copyFile(path.join(src, "index.html"), path.join(dist, "index.html"));
    copyFile(path.join(src, "css", "app.css"), path.join(dist, "css", "app.css"));
    copyFile(path.join(src, "config.js"), path.join(dist, "js", "config.js"));
    var jsDir = path.join(src, "js");
    var jsFiles = fs.readdirSync(jsDir);
    for (var i = 0; i < jsFiles.length; i++) {
      if (path.extname(jsFiles[i]) !== ".js") continue;
      copyFile(path.join(jsDir, jsFiles[i]), path.join(dist, "js", jsFiles[i]));
    }
    copyFile(hlsFile, path.join(dist, "js", "hls.light.min.js"));
    var imageDir = path.join(src, "images");
    var imageNames = fs.readdirSync(imageDir);
    for (var n = 0; n < imageNames.length; n++) {
      copyFile(path.join(imageDir, imageNames[n]), path.join(dist, "images", imageNames[n]));
    }

    var info = JSON.parse(fs.readFileSync(path.join(dist, "appinfo.json"), "utf8"));
    var required = ["id", "version", "vendor", "type", "main", "title", "icon"];
    for (var r = 0; r < required.length; r++) {
      if (!info[required[r]]) throw new Error("appinfo.json is missing " + required[r]);
    }
    if (info.type !== "web") throw new Error('appinfo.json type must be "web"');
    if (info.main !== "index.html") throw new Error("appinfo.json main must be index.html");
    if (info.resolution !== "1920x1080") throw new Error("appinfo.json resolution must be 1920x1080");
    if (!fs.existsSync(path.join(dist, info.main))) throw new Error("Missing " + info.main);
    if (!fs.existsSync(path.join(dist, info.icon))) throw new Error("Missing " + info.icon);
    if (!fs.existsSync(path.join(dist, info.largeIcon))) throw new Error("Missing " + info.largeIcon);
    if (!info.splashBackground || !fs.existsSync(path.join(dist, info.splashBackground))) {
      throw new Error("Missing splashBackground image");
    }
    function pngSize(file) {
      var buf = fs.readFileSync(file);
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    var iconSize = pngSize(path.join(dist, info.icon));
    var largeSize = pngSize(path.join(dist, info.largeIcon));
    var splashSize = pngSize(path.join(dist, info.splashBackground));
    if (iconSize.width !== 80 || iconSize.height !== 80) throw new Error("icon.png must be 80x80");
    if (largeSize.width !== 130 || largeSize.height !== 130) throw new Error("largeIcon.png must be 130x130");
    if (splashSize.width !== 1920 || splashSize.height !== 1080) throw new Error("splash.png must be 1920x1080");
    console.log("Built " + path.join(dist));
    console.log("App id " + info.id + " " + info.version);
  });
}

if (require.main === module) {
  build().then(function () {
    require("./check-es5")();
    process.exit(0);
  }).catch(function (err) {
    console.error(err && err.stack ? err.stack : err);
    process.exit(1);
  });
}

module.exports = build;
