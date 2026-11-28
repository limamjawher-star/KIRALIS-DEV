// Temporary reconciliation output: public dependency metadata only.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bytes=readFileSync('bun.lock');
const lines=bytes.toString('utf8').split('\n');
console.log('KIRALIS_LOCK_META '+JSON.stringify({length:bytes.length,lines:lines.length,sha256:createHash('sha256').update(bytes).digest('hex')}));
for(const [index,line] of lines.entries())console.log('KIRALIS_LOCK_LINE '+JSON.stringify([index,line]));
console.log('KIRALIS_LOCK_END');
