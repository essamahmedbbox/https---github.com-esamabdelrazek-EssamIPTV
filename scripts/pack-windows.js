var fs = require("fs");
var path = require("path");
var build = require("./build");

var root = path.join(__dirname, "..");
var dist = path.join(root, "dist");
var out = path.join(root, "release", "Essam IPTV");
var launcher = path.join(__dirname, "windows");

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

function copyTree(from, to) {
  var entries = fs.readdirSync(from);
  for (var i = 0; i < entries.length; i++) {
    var src = path.join(from, entries[i]);
    var dest = path.join(to, entries[i]);
    if (fs.statSync(src).isDirectory()) copyTree(src, dest);
    else copyFile(src, dest);
  }
}

function loginValues(text) {
  var found = [];
  var re = /(?:server|username|password)\s*:\s*"([^"]*)"/g;
  var match;
  while ((match = re.exec(text))) {
    if (match[1]) found.push(match[1]);
  }
  return found;
}

function containsSecret(file, secrets) {
  var data = fs.readFileSync(file);
  for (var i = 0; i < secrets.length; i++) {
    if (data.indexOf(Buffer.from(secrets[i])) !== -1) return true;
  }
  return false;
}

function assertClean(dir, secrets) {
  var entries = fs.readdirSync(dir);
  for (var i = 0; i < entries.length; i++) {
    var full = path.join(dir, entries[i]);
    if (fs.statSync(full).isDirectory()) assertClean(full, secrets);
    else if (containsSecret(full, secrets)) {
      throw new Error("Refusing to pack. A login value from src/config.js is still in the Windows folder.");
    }
  }
}

build().then(function () {
  if (fs.existsSync(out)) rm(out);
  fs.mkdirSync(path.join(out, "app"), { recursive: true });
  copyTree(dist, path.join(out, "app"));
  fs.writeFileSync(path.join(out, "app", "js", "config.js"), [
    "var IPTV_CONFIG = {",
    "  server: \"\",",
    "  username: \"\",",
    "  password: \"\"",
    "};",
    ""
  ].join("\n"));
  var names = fs.readdirSync(launcher);
  for (var i = 0; i < names.length; i++) {
    copyFile(path.join(launcher, names[i]), path.join(out, names[i]));
  }
  var secrets = loginValues(fs.readFileSync(path.join(root, "src", "config.js"), "utf8"));
  if (!secrets.length) throw new Error("Could not read the login values to check the Windows folder.");
  assertClean(out, secrets);
  console.log("Windows folder ready:");
  console.log(out);
  console.log("Zip that folder and send it. It asks for a host, username, and password, and it does not contain yours.");
}).catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
