$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $here "app"
if (-not (Test-Path (Join-Path $app "index.html"))) {
  Write-Host "The app folder is missing. Unzip the whole folder and try again."
  exit 1
}

$source = @'
using System;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;

public class EssamDesktop {
  static string Root;

  public static int Run(string root) {
    Root = Path.GetFullPath(root);
    if (!Root.EndsWith(Path.DirectorySeparatorChar.ToString())) Root += Path.DirectorySeparatorChar;
    ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | (SecurityProtocolType)768 | (SecurityProtocolType)192;
    ServicePointManager.ServerCertificateValidationCallback = delegate { return true; };
    ServicePointManager.Expect100Continue = false;
    int port = 0;
    HttpListener listener = new HttpListener();
    for (int candidate = 8090; candidate <= 8095; candidate++) {
      try {
        listener.Prefixes.Add("http://127.0.0.1:" + candidate + "/");
        listener.Start();
        port = candidate;
        break;
      } catch {
        listener.Close();
        listener = new HttpListener();
      }
    }
    if (port == 0) {
      Console.WriteLine("Could not open a local port from 8090 to 8095.");
      return 1;
    }
    string page = "http://127.0.0.1:" + port + "/";
    Console.WriteLine("");
    Console.WriteLine("Essam IPTV");
    Console.WriteLine(page);
    Console.WriteLine("");
    Console.WriteLine("Close this window to quit.");
    Console.WriteLine("");
    OpenWindow(page);
    while (listener.IsListening) {
      HttpListenerContext ctx;
      try { ctx = listener.GetContext(); }
      catch { break; }
      ThreadPool.QueueUserWorkItem(Handle, ctx);
    }
    return 0;
  }

  static void OpenWindow(string page) {
    string[] folders = new string[] {
      Environment.GetEnvironmentVariable("ProgramFiles"),
      Environment.GetEnvironmentVariable("ProgramFiles(x86)"),
      Environment.GetEnvironmentVariable("LOCALAPPDATA")
    };
    string[] names = new string[] {
      "Google\\Chrome\\Application\\chrome.exe",
      "Microsoft\\Edge\\Application\\msedge.exe"
    };
    string exe = "";
    for (int f = 0; f < folders.Length && exe.Length == 0; f++) {
      if (string.IsNullOrEmpty(folders[f])) continue;
      for (int n = 0; n < names.Length; n++) {
        string candidate = Path.Combine(folders[f], names[n]);
        if (File.Exists(candidate)) { exe = candidate; break; }
      }
    }
    if (exe.Length == 0) {
      System.Diagnostics.Process.Start(page);
      return;
    }
    string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Essam IPTV", "window");
    Directory.CreateDirectory(profile);
    var psi = new System.Diagnostics.ProcessStartInfo();
    psi.FileName = exe;
    psi.Arguments = "--app=\"" + page + "\" --start-maximized --window-size=1600,900 --user-data-dir=\"" + profile + "\" --no-first-run --disable-translate";
    psi.UseShellExecute = true;
    System.Diagnostics.Process.Start(psi);
  }

  static void Handle(object state) {
    HttpListenerContext ctx = (HttpListenerContext)state;
    try { Serve(ctx); }
    catch {
      try { ctx.Response.Abort(); } catch {}
    }
  }

  static void Serve(HttpListenerContext ctx) {
    string path = ctx.Request.Url.AbsolutePath;
    if (path == "/desktop-media") {
      if (ctx.Request.HttpMethod == "OPTIONS") {
        ctx.Response.StatusCode = 204;
        ctx.Response.Headers["Access-Control-Allow-Origin"] = "*";
        ctx.Response.Headers["Access-Control-Allow-Methods"] = "GET, HEAD, OPTIONS";
        ctx.Response.Headers["Access-Control-Allow-Headers"] = "Range";
        ctx.Response.Close();
        return;
      }
      Proxy(ctx);
      return;
    }
    if (path == "/") path = "/index.html";
    string rel = Uri.UnescapeDataString(path).Replace('/', Path.DirectorySeparatorChar).TrimStart(Path.DirectorySeparatorChar);
    string full = Path.GetFullPath(Path.Combine(Root, rel));
    if (!full.StartsWith(Root, StringComparison.OrdinalIgnoreCase) || !File.Exists(full)) {
      byte[] missing = Encoding.UTF8.GetBytes("Not found");
      ctx.Response.StatusCode = 404;
      ctx.Response.ContentType = "text/plain; charset=utf-8";
      ctx.Response.ContentLength64 = missing.Length;
      ctx.Response.OutputStream.Write(missing, 0, missing.Length);
      ctx.Response.Close();
      return;
    }
    byte[] data = File.ReadAllBytes(full);
    ctx.Response.StatusCode = 200;
    ctx.Response.ContentType = ContentType(full);
    ctx.Response.Headers["Cache-Control"] = "no-cache";
    ctx.Response.ContentLength64 = data.Length;
    ctx.Response.OutputStream.Write(data, 0, data.Length);
    ctx.Response.Close();
  }

  static string ContentType(string file) {
    string ext = Path.GetExtension(file).ToLowerInvariant();
    if (ext == ".html") return "text/html; charset=utf-8";
    if (ext == ".js") return "text/javascript; charset=utf-8";
    if (ext == ".css") return "text/css; charset=utf-8";
    if (ext == ".json") return "application/json; charset=utf-8";
    if (ext == ".png") return "image/png";
    if (ext == ".svg") return "image/svg+xml";
    if (ext == ".ico") return "image/x-icon";
    return "application/octet-stream";
  }

  static string Query(Uri url, string key) {
    string q = url.Query;
    if (q.StartsWith("?")) q = q.Substring(1);
    string[] parts = q.Split('&');
    for (int i = 0; i < parts.Length; i++) {
      int eq = parts[i].IndexOf('=');
      if (eq < 0) continue;
      if (Uri.UnescapeDataString(parts[i].Substring(0, eq)) == key) {
        return Uri.UnescapeDataString(parts[i].Substring(eq + 1));
      }
    }
    return "";
  }

  static bool LocalTarget(string target) {
    Uri uri;
    if (!Uri.TryCreate(target, UriKind.Absolute, out uri)) return true;
    string host = uri.Host.ToLowerInvariant();
    return host == "127.0.0.1" || host == "localhost" || host == "::1";
  }

  static void ApplyRange(HttpWebRequest req, string range) {
    if (string.IsNullOrEmpty(range) || !range.StartsWith("bytes=")) return;
    string spec = range.Substring(6).Split(',')[0];
    int dash = spec.IndexOf('-');
    if (dash < 0) return;
    string a = spec.Substring(0, dash);
    string b = spec.Substring(dash + 1);
    long start;
    long end;
    if (a.Length > 0 && b.Length > 0 && long.TryParse(a, out start) && long.TryParse(b, out end)) req.AddRange(start, end);
    else if (a.Length > 0 && long.TryParse(a, out start)) req.AddRange(start);
    else if (b.Length > 0 && long.TryParse(b, out end)) req.AddRange(-end);
  }

  static bool IsPlaylist(string url, string type) {
    type = (type ?? "").ToLowerInvariant();
    if (type.IndexOf("mpegurl") >= 0 || type.IndexOf("m3u") >= 0) return true;
    string path = url.Split('?')[0].ToLowerInvariant();
    return path.EndsWith(".m3u8") || path.EndsWith(".m3u");
  }

  static string Rewrite(string text, string baseUrl) {
    string[] lines = text.Replace("\r\n", "\n").Replace('\r', '\n').Split('\n');
    var sb = new StringBuilder();
    for (int i = 0; i < lines.Length; i++) {
      if (i > 0) sb.Append('\n');
      string line = lines[i];
      string trimmed = line.Trim();
      if (trimmed.Length == 0) { sb.Append(line); continue; }
      if (trimmed[0] == '#') {
        sb.Append(System.Text.RegularExpressions.Regex.Replace(line, "URI=\"([^\"]+)\"", delegate(System.Text.RegularExpressions.Match m) {
          return "URI=\"" + ProxyPath(Resolve(baseUrl, m.Groups[1].Value)) + "\"";
        }));
        continue;
      }
      sb.Append(ProxyPath(Resolve(baseUrl, trimmed)));
    }
    return sb.ToString();
  }

  static string Resolve(string baseUrl, string rel) {
    Uri abs;
    if (Uri.TryCreate(new Uri(baseUrl), rel, out abs)) return abs.AbsoluteUri;
    return rel;
  }

  static string ProxyPath(string abs) {
    return "/desktop-media?u=" + Uri.EscapeDataString(abs);
  }

  static void Proxy(HttpListenerContext ctx) {
    string target = Query(ctx.Request.Url, "u");
    if (!target.StartsWith("http://") && !target.StartsWith("https://") || LocalTarget(target)) {
      byte[] denied = Encoding.UTF8.GetBytes("That address cannot be played.");
      ctx.Response.StatusCode = 400;
      ctx.Response.ContentType = "text/plain; charset=utf-8";
      ctx.Response.ContentLength64 = denied.Length;
      ctx.Response.OutputStream.Write(denied, 0, denied.Length);
      ctx.Response.Close();
      return;
    }
    var req = (HttpWebRequest)WebRequest.Create(target);
    req.Method = "GET";
    req.UserAgent = "Mozilla/5.0 EssamIPTV Desktop";
    req.Accept = "*/*";
    req.AllowAutoRedirect = true;
    req.AutomaticDecompression = DecompressionMethods.None;
    req.Timeout = 20000;
    req.ReadWriteTimeout = 300000;
    ApplyRange(req, ctx.Request.Headers["Range"]);
    HttpWebResponse up;
    try { up = (HttpWebResponse)req.GetResponse(); }
    catch (WebException ex) {
      up = ex.Response as HttpWebResponse;
      if (up == null) {
        byte[] fail = Encoding.UTF8.GetBytes("The stream could not be reached.");
        ctx.Response.StatusCode = 502;
        ctx.Response.ContentType = "text/plain; charset=utf-8";
        ctx.Response.ContentLength64 = fail.Length;
        ctx.Response.OutputStream.Write(fail, 0, fail.Length);
        ctx.Response.Close();
        return;
      }
    }
    using (up) {
      ctx.Response.StatusCode = (int)up.StatusCode;
      ctx.Response.Headers["Access-Control-Allow-Origin"] = "*";
      ctx.Response.Headers["Access-Control-Expose-Headers"] = "Content-Length, Content-Range, Accept-Ranges";
      string type = up.ContentType ?? "";
      string finalUrl = up.ResponseUri != null ? up.ResponseUri.AbsoluteUri : target;
      if (IsPlaylist(finalUrl, type)) {
        string body;
        using (var reader = new StreamReader(up.GetResponseStream(), Encoding.UTF8)) body = reader.ReadToEnd();
        byte[] rewritten = Encoding.UTF8.GetBytes(Rewrite(body, finalUrl));
        ctx.Response.ContentType = "application/vnd.apple.mpegurl; charset=utf-8";
        ctx.Response.ContentLength64 = rewritten.Length;
        ctx.Response.OutputStream.Write(rewritten, 0, rewritten.Length);
        ctx.Response.Close();
        return;
      }
      if (type.Length > 0) ctx.Response.ContentType = type;
      if (up.ContentLength >= 0) ctx.Response.ContentLength64 = up.ContentLength;
      string range = up.Headers["Content-Range"];
      if (!string.IsNullOrEmpty(range)) ctx.Response.Headers["Content-Range"] = range;
      ctx.Response.Headers["Accept-Ranges"] = string.IsNullOrEmpty(up.Headers["Accept-Ranges"]) ? "bytes" : up.Headers["Accept-Ranges"];
      using (Stream input = up.GetResponseStream()) {
        byte[] buf = new byte[65536];
        int n;
        while ((n = input.Read(buf, 0, buf.Length)) > 0) ctx.Response.OutputStream.Write(buf, 0, n);
      }
      ctx.Response.Close();
    }
  }
}
'@

Add-Type -TypeDefinition $source -Language CSharp
$code = [EssamDesktop]::Run($app)
exit $code
