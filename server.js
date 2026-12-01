const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = process.env.PORT || 3001;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.heic': 'image/heic',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

// Solo comprimir texto: PNG/JPG/MP4 ya están comprimidos y gzip solo
// consumiría CPU sin ganar bytes.
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt']);

function cacheControl(ext) {
  // El HTML debe poder cambiarse sin esperar a que caduque la caché.
  if (ext === '.html') return 'no-cache';
  if (ext === '.css' || ext === '.js') return 'public, max-age=3600';
  return 'public, max-age=86400';
}

function parseRange(header, size) {
  const value = String(header).split(',')[0].trim();
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return null;

  let start;
  let end;
  if (!match[1]) {
    const suffix = parseInt(match[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = parseInt(match[1], 10);
    end = match[2] ? parseInt(match[2], 10) : size - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) return null;
    end = Math.min(end, size - 1);
  }
  return { start, end };
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch (err) {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  const filePath = path.resolve(ROOT, '.' + (urlPath === '/' ? '/index.html' : urlPath));
  if (filePath !== path.join(ROOT, 'index.html') && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (statErr, stat) => {
    if (statErr || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const etag = '"' + stat.size.toString(36) + '-' + Math.floor(stat.mtimeMs).toString(36) + '"';
    const baseHeaders = {
      'Content-Type': contentType,
      'Cache-Control': cacheControl(ext),
      'Accept-Ranges': 'bytes',
      ETag: etag,
    };

    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { 'Cache-Control': baseHeaders['Cache-Control'], ETag: etag });
      res.end();
      return;
    }

    // Rangos se resuelven antes de leer el archivo: el vídeo de 4,7 MB
    // ya no se carga completo en memoria para servir un fragmento.
    if (req.headers.range) {
      const range = parseRange(req.headers.range, stat.size);
      if (!range) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + stat.size, 'Accept-Ranges': 'bytes' });
        res.end();
        return;
      }
      const chunksize = range.end - range.start + 1;
      res.writeHead(206, Object.assign({}, baseHeaders, {
        'Content-Range': 'bytes ' + range.start + '-' + range.end + '/' + stat.size,
        'Content-Length': chunksize,
      }));
      // HEAD no debe enviar cuerpo.
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
      return;
    }

    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Internal server error');
        return;
      }

      const gzip = COMPRESSIBLE.has(ext) &&
        data.length > 1024 &&
        /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      const body = gzip ? zlib.gzipSync(data) : data;
      const headers = Object.assign({}, baseHeaders, { 'Content-Length': body.length });
      if (gzip) headers['Content-Encoding'] = 'gzip';

      res.writeHead(200, headers);
      if (req.method === 'HEAD') {
        res.end();
      } else {
        res.end(body);
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
