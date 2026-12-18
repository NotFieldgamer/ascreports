import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve('dist');
const mobilePreview = process.argv.includes('--android-preview');
const port = mobilePreview ? 4174 : 4173;
const types = {'.wasm':'application/wasm','.zip':'application/zip','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.png':'image/png','.txt':'text/plain'};
const server = http.createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (mobilePreview && pathname === '/android-preview') {
      const data=await readFile(resolve('android/preview.html'));
      res.writeHead(200, {'Content-Type':types['.html'],'Cache-Control':'no-cache'});
      res.end(data);
      return;
    }
    let path = resolve(root, '.' + pathname);
    if (path !== root && !path.startsWith(root + sep)) {res.writeHead(403).end(); return;}
    if ((await stat(path)).isDirectory()) path = resolve(path, 'index.html');
    const data = await readFile(path);
    res.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(data);
  } catch {res.writeHead(404).end('Not found');}
});
server.listen(port,'127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}${mobilePreview?'/android-preview':''}`));
