import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const root = path.join(project, 'dist');
const origin = 'https://portfolio.local';
const pages = ['index.html', 'cases/designers.html', 'cases/sovcombank.html'];
const checked = new Set();
const missing = [];
let temporaryUrls = false;

function localPath(reference, from) {
  if (!reference || reference.startsWith('#')) return null;
  const url = new URL(reference, `${origin}/${from}`);
  if (url.origin !== origin) return null;
  const relative = decodeURIComponent(url.pathname).replace(/^\//, '');
  return relative.endsWith('/') || !relative ? `${relative}index.html` : relative;
}

function visit(file, from = 'site') {
  if (checked.has(file)) return;
  checked.add(file);
  const absolute = path.resolve(root, file);
  if (!absolute.startsWith(root + path.sep) || !fs.existsSync(absolute) || !fs.statSync(absolute).isFile() || !fs.statSync(absolute).size) {
    missing.push({file, from});
    return;
  }
  if (!/\.(?:html|css)$/i.test(file)) return;

  const content = fs.readFileSync(absolute, 'utf8');
  if (/figma\.com\/api\/mcp\/asset/.test(content)) temporaryUrls = true;
  const pattern = /\.html$/i.test(file)
    ? /\b(?:src|href|poster|data-src)\s*=\s*["']([^"']+)["']/g
    : /url\(\s*["']?([^)'"\s]+)["']?\s*\)/g;
  for (const match of content.matchAll(pattern)) {
    const dependency = localPath(match[1], file);
    if (dependency) visit(dependency, file);
  }
  if (/\.html$/i.test(file)) {
    for (const match of content.matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/g)) {
      for (const candidate of match[1].split(',')) {
        const dependency = localPath(candidate.trim().split(/\s+/)[0], file);
        if (dependency) visit(dependency, file);
      }
    }
  }
}

pages.forEach(page => visit(page));
const html = pages.filter(page => fs.existsSync(path.join(root, page)))
  .map(page => fs.readFileSync(path.join(root, page), 'utf8')).join('\n');
const expectedMotion = JSON.parse(fs.readFileSync(path.join(project, 'reference/motion.json'), 'utf8')).nodes;
const unmappedMotion = expectedMotion.filter(node => !html.includes(`data-node-id="${node.nodeId}"`)).map(node => node.nodeId);
console.log(JSON.stringify({checkedFiles: checked.size, missing, temporaryUrls, animations: expectedMotion.length, unmappedMotion}, null, 2));
if (missing.length || temporaryUrls || unmappedMotion.length) process.exit(1);
