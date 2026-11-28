import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDashboardQuery,dashboardHref,parseDashboardPage} from './pagination';
import {analyzeCommandCenter} from './analytics';
test('dashboard URL filters are bounded and validated',()=>{
 const q=parseDashboardQuery({range:'12m',sort:'rentalDays',page:'2',vehicle:'bad'});
 assert.deepEqual(q,{range:'12m',sort:'rentalDays',page:2,focused:null});
 assert.equal(dashboardHref(q),'/?range=12m&sort=rentalDays&page=2');
 assert.equal(parseDashboardQuery({page:'1000001'}).page,1);
});
test('dashboard response fails closed on wrong tenant, truncated chart or unsafe totals',()=>{
 const q=parseDashboardQuery({});
 const analysis=analyzeCommandCenter({bookings:[],vehicles:[],today:'2026-11-28',timeZone:'Africa/Tunis',range:q.range});
 const raw={agencyId:'a',range:q.range,focused:null,page:1,fleetCount:0,moneyReady:true,demo:false,stats:{vehicleCount:0,customerCount:0,reservationCount:0,activeRentalCount:0},focusVehicle:null,upcomingVehicles:[],analysis};
 assert.ok(parseDashboardPage(raw,'a',q));
 assert.equal(parseDashboardPage(raw,'b',q),null);
 assert.equal(parseDashboardPage({...raw,analysis:{...analysis,heatmap:[]}},'a',q),null);
 assert.equal(parseDashboardPage({...raw,analysis:{...analysis,totals:{...analysis.totals,bookedValue:Number.MAX_SAFE_INTEGER+1}}},'a',q),null);
});
