import test from 'node:test';import assert from 'node:assert/strict';import {searchWorkspace} from './navigation-search';import {NAV_ITEMS} from './navigation';
const labels=Object.fromEntries(NAV_ITEMS.map(i=>[i.key,i.key]));
test('page finder only returns real workspace routes',()=>{assert.equal(searchWorkspace('',labels).length,12);assert.equal(searchWorkspace('fleet',labels)[0]?.href,'/vehicles');assert.equal(searchWorkspace('deposit refund',labels)[0]?.href,'/payments');assert.equal(searchWorkspace('nonsense',labels).length,0);});
