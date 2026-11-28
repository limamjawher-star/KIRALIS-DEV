import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCustomerDirectoryQuery,parseCustomerDirectoryPage,customerDirectoryHref} from './pagination';
test('customer query bounds and encodes server-side filters',()=>{
 const q=parseCustomerDirectoryQuery({page:'2',type:'corporate',sort:'name_asc',q:'A&B'});
 assert.deepEqual(q,{page:2,customerType:'corporate',sortBy:'name_asc',search:'A&B'});
 assert.match(customerDirectoryHref(q),/q=A%26B/);
 assert.equal(parseCustomerDirectoryQuery({page:'1000001'}).page,1);
});
test('customer directory rejects wrong tenant and incomplete results',()=>{
 const raw={agencyId:'a',page:1,count:0,summary:{totalCount:0,individualCount:0,corporateCount:0,withEmailCount:0},customers:[]};
 assert.ok(parseCustomerDirectoryPage(raw,'a'));
 assert.equal(parseCustomerDirectoryPage(raw,'b'),null);
 assert.equal(parseCustomerDirectoryPage({...raw,count:1},'a'),null);
});
