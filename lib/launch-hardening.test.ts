import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizeNextRedirectPath,knownQueryMessage,queryString} from './auth/validation';
test('Repeated or inherited auth query parameters cannot crash a public page',()=>{
 assert.equal(sanitizeNextRedirectPath(['/vehicles','/customers']),'/');
 assert.equal(sanitizeNextRedirectPath({trim:()=>'/vehicles'}),'/');
 assert.equal(queryString(['first','second']),null);
 const messages={signed_out:'Signed out'};
 for(const value of ['constructor','__proto__','toString',['signed_out'],null])assert.equal(knownQueryMessage(messages,value),null);
 assert.equal(knownQueryMessage(messages,'signed_out'),'Signed out');
});
