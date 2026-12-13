import { createServer } from 'node:http';
import { access, realpath, stat } from 'node:fs/promises';
import { constants } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

const root = await realpath(process.env.PSL02_STATIC_ROOT ?? '/srv/tester');
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}

const mime = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.mp4', 'video/mp4'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
]);

function send(res, status, body, contentType = 'text/plain; charset=utf-8') {
  const bytes = Buffer.from(body);
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Length': bytes.length,
    'Content-Type': contentType,
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(bytes);
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    send(res, 405, 'Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    send(res, 400, 'Bad request');
    return;
  }

  if (pathname === '/__health') {
    send(res, 200, '{"ok":true}', 'application/json; charset=utf-8');
    return;
  }

  if (pathname === '/game' || pathname === '/game/') {
    res.writeHead(302, {
      'Cache-Control': 'no-store',
      'Location': '/lab/psl02/',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end();
    return;
  }

  let file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) {
    send(res, 403, 'Forbidden');
    return;
  }

  try {
    const info = await stat(file);
    if (info.isDirectory()) file = resolve(file, 'index.html');
    const actualFile = await realpath(file);
    if (actualFile !== root && !actualFile.startsWith(root + sep)) {
      send(res, 403, 'Forbidden');
      return;
    }
    await access(actualFile, constants.R_OK);
    const actualInfo = await stat(actualFile);
    if (!actualInfo.isFile()) {
      send(res, 404, 'Not found');
      return;
    }
    res.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Length': actualInfo.size,
      'Content-Type': mime.get(extname(actualFile).toLowerCase()) ?? 'application/octet-stream',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') res.end();
    else {
      const { createReadStream } = await import('node:fs');
      createReadStream(actualFile).pipe(res);
    }
  } catch (error) {
    send(res, error?.code === 'EACCES' ? 403 : 404, error?.code === 'EACCES' ? 'Forbidden' : 'Not found');
  }
}).listen(port, '0.0.0.0', () => {
  process.stdout.write(`PSL-02 static QA server listening on 0.0.0.0:${port}; root=${root}\n`);
});
