var fs = require("fs");
var path = require("path");
var acorn = require("acorn");

var root = path.join(__dirname, "..", "dist");

function walk(dir, acc) {
  if (!fs.existsSync(dir)) return acc;
  var entries = fs.readdirSync(dir);
  for (var i = 0; i < entries.length; i++) {
    var full = path.join(dir, entries[i]);
    var stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function stripLiterals(code) {
  var out = "";
  var i = 0;
  while (i < code.length) {
    var c = code.charAt(i);
    var n = code.charAt(i + 1);
    if (c === "/" && n === "/") {
      while (i < code.length && code.charAt(i) !== "\n") i++;
      out += " ";
      continue;
    }
    if (c === "/" && n === "*") {
      i += 2;
      while (i < code.length && !(code.charAt(i) === "*" && code.charAt(i + 1) === "/")) i++;
      i += 2;
      out += " ";
      continue;
    }
    if (c === '"' || c === "'") {
      var q = c;
      i++;
      while (i < code.length) {
        if (code.charAt(i) === "\\") { i += 2; continue; }
        if (code.charAt(i) === q) { i++; break; }
        i++;
      }
      out += '""';
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

function scanSyntax(code, file) {
  var stripped = stripLiterals(code);
  var rules = [
    { name: "arrow function", re: /=>/ },
    { name: "template literal", re: /`/ },
    { name: "let", re: /(^|[^\w$.])let(?:\s|\[)/ },
    { name: "const", re: /(^|[^\w$.])const\s/ },
    { name: "class", re: /(^|[^\w$.])class(?:\s|\{)/ },
    { name: "async", re: /(^|[^\w$.])async(?:\s+function|\s*\()/ },
    { name: "await", re: /(^|[^\w$.])await(?:\s|[^\w$])/ },
    { name: "generator", re: /function\s*\*/ }
  ];
  var problems = [];
  for (var i = 0; i < rules.length; i++) {
    if (rules[i].re.test(stripped)) problems.push(rules[i].name);
  }
  try {
    acorn.parse('"use strict";\n' + code, { ecmaVersion: 5, sourceType: "script" });
  } catch (err) {
    problems.push("not strict ES5 (" + err.message.split("\n")[0] + ")");
  }
  if (problems.length) {
    return file + ": " + problems.join(", ");
  }
  return "";
}

function inlineScripts(html) {
  var found = [];
  var re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  var match;
  while ((match = re.exec(html))) {
    var attrs = match[1] || "";
    if (/\ssrc\s*=/i.test(attrs)) continue;
    if (match[2] && match[2].replace(/\s/g, "")) found.push(match[2]);
  }
  return found;
}

function main() {
  if (!fs.existsSync(root)) {
    console.error("dist/ is missing. Run npm run build first.");
    process.exit(1);
  }
  var files = walk(root, []);
  var errors = [];
  var checked = 0;
  for (var i = 0; i < files.length; i++) {
    var ext = path.extname(files[i]).toLowerCase();
    if (ext === ".js") {
      checked++;
      var problem = scanSyntax(fs.readFileSync(files[i], "utf8"), path.relative(root, files[i]));
      if (problem) errors.push(problem);
    } else if (ext === ".html") {
      var blocks = inlineScripts(fs.readFileSync(files[i], "utf8"));
      for (var b = 0; b < blocks.length; b++) {
        checked++;
        var inlineProblem = scanSyntax(blocks[b], path.relative(root, files[i]) + " inline script " + (b + 1));
        if (inlineProblem) errors.push(inlineProblem);
      }
    }
  }
  if (!checked) {
    console.error("No JavaScript files were found in dist/.");
    process.exit(1);
  }
  if (errors.length) {
    console.error("ES5 check failed:");
    for (var e = 0; e < errors.length; e++) console.error("  " + errors[e]);
    process.exit(1);
  }
  console.log("ES5 OK: " + checked + " script(s) in dist/ have no arrow functions, let, const, class, async, or await.");
}

module.exports = main;
if (require.main === module) main();
