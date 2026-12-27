var fs = require("fs");
var path = require("path");
var child = require("child_process");
var build = require("./build");

var root = path.join(__dirname, "..");
var out = path.join(root, "samsung", "Essam IPTV");

function rm(dir) {
  if (!fs.existsSync(dir)) return;
  var entries = fs.readdirSync(dir);
  var i;
  for (i = 0; i < entries.length; i++) {
    var full = path.join(dir, entries[i]);
    if (fs.statSync(full).isDirectory()) rm(full);
    else fs.unlinkSync(full);
  }
  fs.rmdirSync(dir);
}

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  var entries = fs.readdirSync(from);
  var i;
  for (i = 0; i < entries.length; i++) {
    var src = path.join(from, entries[i]);
    var dest = path.join(to, entries[i]);
    if (fs.statSync(src).isDirectory()) copyTree(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

function writeIcon(from, dest) {
  var ps = [
    "Add-Type -AssemblyName System.Drawing",
    "$src = [System.Drawing.Image]::FromFile('" + from.replace(/'/g, "''") + "')",
    "$bmp = New-Object System.Drawing.Bitmap 512, 512",
    "$g = [System.Drawing.Graphics]::FromImage($bmp)",
    "$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic",
    "$g.Clear([System.Drawing.Color]::FromArgb(255, 21, 0, 80))",
    "$g.DrawImage($src, 0, 0, 512, 512)",
    "$bmp.Save('" + dest.replace(/'/g, "''") + "', [System.Drawing.Imaging.ImageFormat]::Png)",
    "$g.Dispose(); $bmp.Dispose(); $src.Dispose()"
  ].join("; ");
  child.execFileSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "inherit" });
}

function injectTizen(htmlPath) {
  var html = fs.readFileSync(htmlPath, "utf8");
  var tag = '<script src="$WEBAPIS/webapis/webapis.js"></script>';
  if (html.indexOf(tag) !== -1) return;
  html = html.replace("<head>", "<head>\n  " + tag);
  fs.writeFileSync(htmlPath, html);
}

build().then(function () {
  require("./check-es5")();
  if (fs.existsSync(out)) rm(out);
  copyTree(path.join(root, "dist"), out);
  fs.copyFileSync(path.join(__dirname, "samsung", "config.xml"), path.join(out, "config.xml"));
  injectTizen(path.join(out, "index.html"));
  var iconDest = path.join(out, "icon.png");
  try {
    writeIcon(path.join(out, "images", "largeIcon.png"), iconDest);
  } catch (err) {
    fs.copyFileSync(path.join(out, "images", "largeIcon.png"), iconDest);
    console.log("Could not resize the icon to 512x512. Copied largeIcon.png instead.");
  }
  console.log("Samsung app folder: " + out);
  console.log("Next: sign it with Tizen Studio and install it on the UA43N5300. See SAMSUNG.md.");
}).catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
