// Gera dist/Visio-ISQAPAVE.html: a aplicação inteira num único ficheiro (funciona offline, duplo clique).
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const b64 = f => fs.readFileSync(path.join(root, f)).toString('base64');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, f) => `<style>\n${fs.readFileSync(path.join(root, f), 'utf8')}\n</style>`);
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => `<script>\n${fs.readFileSync(path.join(root, f), 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
html = html.replace(/<link rel="manifest"[^>]*>\n?/, '');
html = html.replace(/"assets\/logo-isqapave\.jpg"/g, `"data:image/jpeg;base64,${b64('assets/logo-isqapave.jpg')}"`);
html = html.replace(/"assets\/icon-(\d+)\.png"/g, (m, n) => `"data:image/png;base64,${b64(`assets/icon-${n}.png`)}"`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'Visio-ISQAPAVE.html'), html);
console.log('dist/Visio-ISQAPAVE.html', (html.length / 1024).toFixed(0) + ' KB');
