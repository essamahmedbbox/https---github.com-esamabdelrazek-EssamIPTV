var zlib = require("zlib");

function crc32(buf) {
  if (!crc32.table) {
    var table = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    crc32.table = table;
  }
  var crc = 0xffffffff;
  for (var i = 0; i < buf.length; i++) crc = crc32.table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  var len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  var typeBuf = Buffer.from(type, "ascii");
  var body = Buffer.concat([typeBuf, data]);
  var crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, pixel) {
  var stride = width * 4 + 1;
  var raw = Buffer.alloc(stride * height);
  for (var y = 0; y < height; y++) {
    raw[y * stride] = 0;
    for (var x = 0; x < width; x++) {
      var p = pixel(x, y, width, height);
      var o = y * stride + 1 + x * 4;
      raw[o] = p[0];
      raw[o + 1] = p[1];
      raw[o + 2] = p[2];
      raw[o + 3] = p[3];
    }
  }
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  var sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function insideRound(x, y, w, h, r) {
  var px = x + 0.5;
  var py = y + 0.5;
  var dx = 0;
  var dy = 0;
  if (px < r) dx = r - px;
  else if (px > w - r) dx = px - (w - r);
  if (py < r) dy = r - py;
  else if (py > h - r) dy = py - (h - r);
  return dx * dx + dy * dy <= r * r;
}

function pointInTri(px, py, ax, ay, bx, by, cx, cy) {
  var v0x = cx - ax;
  var v0y = cy - ay;
  var v1x = bx - ax;
  var v1y = by - ay;
  var v2x = px - ax;
  var v2y = py - ay;
  var dot00 = v0x * v0x + v0y * v0y;
  var dot01 = v0x * v1x + v0y * v1y;
  var dot02 = v0x * v2x + v0y * v2y;
  var dot11 = v1x * v1x + v1y * v1y;
  var dot12 = v1x * v2x + v1y * v2y;
  var den = dot00 * dot11 - dot01 * dot01;
  if (!den) return false;
  var inv = 1 / den;
  var u = (dot11 * dot02 - dot01 * dot12) * inv;
  var v = (dot00 * dot12 - dot01 * dot02) * inv;
  return u >= 0 && v >= 0 && (u + v) < 1;
}

function iconPixel(x, y, w, h) {
  var radius = Math.round(w * 0.22);
  if (!insideRound(x, y, w, h, radius)) return [0, 0, 0, 0];
  var cx = w * 0.5;
  var cy = h * 0.52;
  var dx = x + 0.5 - cx;
  var dy = y + 0.5 - cy;
  var inCircle = dx * dx + dy * dy <= (w * 0.30) * (w * 0.30);
  var inTri = pointInTri(
    x + 0.5,
    y + 0.5,
    w * 0.42,
    h * 0.36,
    w * 0.42,
    h * 0.68,
    w * 0.70,
    h * 0.52
  );
  if (inTri) return [255, 193, 77, 255];
  if (inCircle) return [36, 92, 196, 255];
  return [18, 23, 32, 255];
}

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function makeIcon(size) {
  return encodePng(size, size, iconPixel);
}

module.exports = {
  makeIcon: makeIcon,
  pngSize: pngSize
};
