import { createHash, randomBytes } from 'node:crypto';

/** Cryptographically secure 256-bit bearer token, only shown to the inviter once. */
export function createInvitationToken():string {
  return randomBytes(32).toString('base64url');
}

/** Returns null for malformed tokens; database stores only SHA-256 digests. */
export function hashInvitationToken(value:unknown):string|null {
  if(typeof value!=='string'|| !/^[A-Za-z0-9_-]{43}$/.test(value)) return null;
  return createHash('sha256').update(value,'utf8').digest('hex');
}

