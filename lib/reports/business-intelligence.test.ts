
import test from 'node:test';
import assert from 'node:assert/strict';
import {scheduledCoverage,financeReport,vehicleReportCsv,type ReportEntry} from './business-intelligence';
import type {ReportBookingRow,ReportVehicle} from './analytics';
const v={id:'v',brand:'=HYPERLINK("x")',model:'Clio',plate_number:'123',status:'available'} as ReportVehicle;
const b={id:'b',reference_code:'KRL-1',vehicle_id:'v',status:'confirmed',pickup_at:'2026-10-30T09:00:00Z',return_at:'2026-11-03T09:00:00Z',total_minor:100000,currency_code:'TND'} as ReportBookingRow;
test('Coverage clips cross-month bookings and merges overlapping days without exceeding 100%',()=>{
 const rows=scheduledCoverage([b,{...b,id:'b2',pickup_at:'2026-11-02T09:00:00Z',return_at:'2026-11-05T09:00:00Z'},{...b,status:'cancelled'}],[v],'2026-11-01','2026-12-01','Africa/Tunis');
 assert.equal(rows[0].days,4);assert.ok(Math.abs(rows[0].coverage!-4/30*100)<0.001);
});
test('Finance uses local recording dates, not booking pickup dates; separates deposits and linked expenses',()=>{
 const row=(kind:ReportEntry['kind'],amount_minor:number,id:string,created_at='2026-11-10T09:00:00Z'):ReportEntry=>({id,reservation_id:kind==='expense'?null:'b',kind,amount_minor,currency_code:'TND',created_at});
 const entries=[row('rental_payment',40000,'p','2026-10-31T23:30:00Z'),row('rental_payment',10000,'old','2026-10-01T09:00:00Z'),row('rental_refund',5000,'r'),row('deposit_received',30000,'d'),row('expense',7000,'e')];
 const x=financeReport({entries,links:[{vehicle_id:'v',expense_id:'e'}],ledgerReady:true,linksReady:true},[b],'2026-11-01','2026-12-01','Africa/Tunis');
 assert.equal(x.rental,35000);assert.equal(x.outstanding,55000);assert.equal(x.depositHeld,30000);assert.equal(x.netCash,58000);assert.equal(x.linkedMaintenance,7000);assert.deepEqual(x.vehicle.get('v'),{rental:35000,maintenance:7000});
 assert.equal(x.trend.length,1);
});
test('CSV neutralizes formula-like vehicle names and omits financial columns for operational access',()=>{
 const csv=vehicleReportCsv(scheduledCoverage([b],[v],'2026-11-01','2026-12-01','Africa/Tunis'),null,false,'2026-11-01','2026-12-01');
 assert.ok(csv.includes("'=HYPERLINK"));assert.doesNotMatch(csv,/Net rental payments/);
});
