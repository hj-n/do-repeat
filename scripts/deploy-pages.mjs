#!/usr/bin/env node
/**
 * 웹 버전을 GitHub Pages에 올려요: https://hyeonword.com/do-repeat/ (hj-n.github.io/do-repeat 도 여기로 와요)
 *
 * 1. EXPO_BASE_URL=/do-repeat 로 웹 빌드 (주소 끝 /do-repeat에 맞게, app.config.js)
 * 2. 404.html = index.html (새로고침하거나 /do-repeat/home 같은 주소로 바로 들어와도 앱이 열리게)
 *    .nojekyll (Expo가 만드는 _expo 폴더를 GitHub Pages가 숨기지 않게)
 * 3. 빌드 파일만 담은 커밋을 gh-pages 브랜치에 올려요 (소스 브랜치는 그대로)
 *
 * 저장소 Settings → Pages → Source: Deploy from a branch, Branch: gh-pages / (root) 로 한 번 켜 두면
 * 이후엔 이 스크립트만 다시 실행하면 같은 주소가 새 버전으로 바뀌어요.
 *
 * 사용: node scripts/deploy-pages.mjs              빌드하고 올리기
 *       node scripts/deploy-pages.mjs --build-only 빌드만 (.pages-build/)
 *       node scripts/deploy-pages.mjs -- "커밋 메시지에 덧붙일 줄" ...
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = '/do-repeat';
const BRANCH = 'gh-pages';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, '.pages-build');
const args = process.argv.slice(2);
const buildOnly = args.includes('--build-only');
const extraLines = args.includes('--') ? args.slice(args.indexOf('--') + 1) : [];

const git = (gitArgs, env = {}) =>
  execFileSync('git', gitArgs, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } }).trim();

// 1. 빌드
fs.rmSync(outDir, { recursive: true, force: true });
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', outDir], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_BASE_URL: BASE_URL },
});

// 2. 바로 들어오는 주소도 열리게, _expo 폴더가 숨지 않게
fs.copyFileSync(path.join(outDir, 'index.html'), path.join(outDir, '404.html'));
fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
console.log(`\n빌드: ${path.relative(root, outDir)}/`);
if (buildOnly) process.exit(0);

// 3. 빌드 파일만으로 커밋을 만들어 gh-pages에 올려요 (작업 중인 파일과 브랜치는 건드리지 않아요)
const source = git(['rev-parse', '--short', 'HEAD']);
try {
  git(['fetch', '--quiet', 'origin', BRANCH]);
} catch {
  // 처음 올릴 땐 gh-pages가 없어요
}
let parent = '';
try {
  parent = git(['rev-parse', '--verify', '--quiet', 'FETCH_HEAD']);
  // FETCH_HEAD가 gh-pages 것인지 확인 (fetch 실패 시 예전 값일 수 있어요)
  if (!git(['ls-remote', 'origin', `refs/heads/${BRANCH}`]).startsWith(parent)) parent = '';
} catch {
  parent = '';
}

const index = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pages-')), 'index');
const gitDir = git(['rev-parse', '--absolute-git-dir']);
// 빌드 폴더를 작업 폴더로 삼은 임시 색인에 담아요
execFileSync('git', ['add', '--all', '--force', '.'], {
  cwd: outDir,
  env: { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: outDir, GIT_INDEX_FILE: index },
});
const tree = git(['write-tree'], { GIT_INDEX_FILE: index });
const message = [`웹 배포: ${source}`, ...(extraLines.length ? ['', ...extraLines] : [])].join('\n');
const commit = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', message]);
git(['push', 'origin', `${commit}:refs/heads/${BRANCH}`]);
console.log(`\n${BRANCH} ← ${commit.slice(0, 7)} (소스 ${source})`);
console.log('주소: https://hyeonword.com/do-repeat/');
