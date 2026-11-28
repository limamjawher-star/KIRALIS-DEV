import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const retired=["@google/genai","@hookform/resolvers","class-variance-authority","@tailwindcss/typography","tw-animate-css"];
const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(p=>/\.(?:ts|tsx|js|jsx|mjs|cjs|css|json)$/.test(p)&&!p.startsWith('scripts/')&&p!=='package.json'&&!p.endsWith('.test.ts'));
const matches=[];
for(const p of files){const source=readFileSync(p,'utf8');for(const name of retired)if(source.includes(name))matches.push(p+': '+name);}
if(matches.length){console.error('Retired dependency references remain:\n'+matches.join('\n'));process.exitCode=1;}else console.log('No source references to retired direct dependencies in '+files.length+' tracked files.');
