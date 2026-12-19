#!/usr/bin/env node
/**
 * 웹 미리보기 빌드
 *
 * `npx expo export --platform web` 결과를 claude.ai 미리보기 페이지로 올릴 수 있는 형태로 바꿉니다.
 * - JS와 CSS는 HTML 안에 넣고 (미리보기 페이지는 외부 스크립트를 막기 때문)
 * - 작은 이미지(예시 사진 등)도 HTML 안에 data URL로 넣어요. 미리보기 페이지가 어디서 열리든 보이게요.
 * - 나머지 이미지/폰트 경로는 페이지 기준 상대 경로로 바꿉니다.
 *
 * 결과: preview/index.html, preview/assets/**, preview/files.json (Artifact `files` 맵)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = path.join(root, '.preview-build');
const outDir = path.join(root, 'preview');

fs.rmSync(buildDir, { recursive: true, force: true });
fs.rmSync(outDir, { recursive: true, force: true });

execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', buildDir], {
  cwd: root,
  stdio: 'inherit',
  // EXPO_PUBLIC_PREVIEW=1: 미리보기 페이지는 GPS를 못 써서 위치를 흉내 내요 (실제 웹 주소 빌드는 이 값 없이)
  env: { ...process.env, CI: '1', EXPO_PUBLIC_PREVIEW: '1' },
});

const exported = fs.readFileSync(path.join(buildDir, 'index.html'), 'utf8');
const scriptSrcs = [...exported.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const cssHrefs = [...exported.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);

const read = (urlPath) => fs.readFileSync(path.join(buildDir, urlPath.replace(/^\//, '')), 'utf8');

/** 이보다 작은 이미지는 HTML 안에 넣어요 */
const INLINE_IMAGE_MAX = 200 * 1024;
const IMAGE_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
let inlinedImages = 0;

/** "/assets/…/books.<hash>.png" 같은 이미지 주소를 data URL로 바꿔요 */
function inlineImages(code) {
  return code.replace(/(["'])\/assets\/([^"'\s]+\.(png|jpe?g|gif|webp))\1/g, (match, quote, rel, ext) => {
    const file = path.join(buildDir, 'assets', rel);
    if (!fs.existsSync(file) || fs.statSync(file).size > INLINE_IMAGE_MAX) return match;
    inlinedImages += 1;
    return `${quote}data:${IMAGE_TYPES[ext]};base64,${fs.readFileSync(file).toString('base64')}${quote}`;
  });
}

function inlineJs(code) {
  if (/["'`]\/_expo\/static\/js\//.test(code)) {
    throw new Error('Bundle still loads chunks at runtime; keep asyncRoutes disabled in app.json.');
  }
  return inlineImages(code)
    .replaceAll('"/assets/', '"./assets/')
    .replaceAll("'/assets/", "'./assets/")
    .replace(/<\/script/gi, '<\\/script')
    .replace(/<!--/g, '<\\!--');
}

const css = cssHrefs
  .map((href) => read(href).replaceAll('url(/assets/', 'url(./assets/').replace(/<\/style/gi, '<\\/style'))
  .join('\n');
const js = scriptSrcs.map((src) => `<script>\n${inlineJs(read(src))}\n</script>`).join('\n');

const template = fs.readFileSync(path.join(root, 'scripts', 'preview-template.html'), 'utf8');
const html = template.replace('/*__CSS__*/', () => css).replace('<!--__JS__-->', () => js);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html);

const files = {};
const assetsSrc = path.join(buildDir, 'assets');
if (fs.existsSync(assetsSrc)) {
  fs.cpSync(assetsSrc, path.join(outDir, 'assets'), { recursive: true });
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : [p];
    });
  for (const file of walk(path.join(outDir, 'assets'))) {
    const rel = path.relative(outDir, file).split(path.sep).join('/');
    files[rel] = path.relative(root, file).split(path.sep).join('/');
  }
}
fs.writeFileSync(path.join(outDir, 'files.json'), JSON.stringify(files, null, 2) + '\n');

const kb = (n) => `${Math.round(n / 1024)}KB`;
console.log(
  `\npreview/index.html ${kb(Buffer.byteLength(html))}, ${inlinedImages} images inlined, ${Object.keys(files).length} asset files`,
);
