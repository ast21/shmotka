// CSS (Tailwind + daisyUI + Shmotka), the client script, the fonts — all into public/.
// BUILD is a hash of what was built: it names the static cache, so a new build replaces the old one.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const run = (script, ...args) => execFileSync(process.execPath, [script, ...args], { stdio: 'inherit' });

run('node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'src/app.css', '-o', 'public/app.css', '--minify');
run('node_modules/vite/bin/vite.js', 'build');
execFileSync('npm', ['exec', '--', 'shmotka-fonts', 'public/fonts'], { stdio: 'inherit' });

const hash = createHash('sha256');
for (const file of ['public/app.css', 'public/assets/client.js']) hash.update(readFileSync(file));
writeFileSync('src/build.ts', `// Written by scripts/build.mjs.\nexport const BUILD = '${hash.digest('hex').slice(0, 10)}';\n`);
