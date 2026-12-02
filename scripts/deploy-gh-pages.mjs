import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(import.meta.dirname, '..');
const distDir = path.join(projectRoot, 'dist');
const stagingDir = 'D:\\AI_tools\\agy_downloads\\.cache\\keepbills-gh-pages';
const remoteUrl = 'git@github.com:CHVAIS/keepbills.git';

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ directory not found. Run npm run build first.');
}

// Prevent GitHub Pages Jekyll from skipping dotfiles/assets
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf8');

fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });
fs.cpSync(distDir, stagingDir, { recursive: true });

function runGit(args) {
  execFileSync('git', args, { cwd: stagingDir, stdio: 'inherit' });
}

try {
  runGit(['init']);
  runGit(['add', '-A']);
  runGit(['commit', '-m', 'deploy: publish KeepBills static PWA to gh-pages']);
  runGit(['push', '--force', remoteUrl, 'HEAD:refs/heads/gh-pages']);
  console.log('Successfully pushed dist/ to gh-pages branch.');
} finally {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
