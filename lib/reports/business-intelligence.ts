
import {agencyDateForInstant} from '@/lib/reservations/domain';
import {escapeFleetCsvCell} from '@/lib/vehicles/fleet-export';
import type {Kind} from '@/lib/finance/domain';
import type {ReportBookingRow,ReportVehicle} from './analytics';
export type ReportEntry={id:string;reservation_id:string|null;kind:Kind;amount_minor:number;currency_code:string;created_at:string};
export type CostLink={vehicle_id:string;expense_id:string};
export type FinancialReportData={entries:ReportEntry[];links:CostLink[];ledgerReady:boolean;linksReady:boolean};
const committed=new Set(['confirmed','active','completed']);
const day=(iso:string)=>Date.parse(iso+'T00:00:00Z')/86400000;
export function scheduledCoverage(bookings:readonly ReportBookingRow[],vehicles:readonly ReportVehicle[],start:string,end:string,tz:string){
 const a=day(start),z=day(end);
 const intervals=new Map<string,Array<[number,number]>>();
 for(const b of bookings){
 if(!committed.has(b.status))continue;
 const pickup=agencyDateForInstant(b.pickup_at,tz),drop=agencyDateForInstant(b.return_at,tz);
 if(!pickup||!drop||Date.parse(b.return_at)<=Date.parse(b.pickup_at))continue;
 const from=Math.max(a,day(pickup)),to=Math.min(z,Math.max(day(drop),day(pickup)+1));
 if(to<=from)continue;
 const list=intervals.get(b.vehicle_id)??[];list.push([from,to]);intervals.set(b.vehicle_id,list);
 }
 return vehicles.map(v=>{
 let days=0,last=-Infinity;
 for(const [from,to] of (intervals.get(v.id)??[]).sort((x,y)=>x[0]-y[0]||x[1]-y[1])){
 days+=Math.max(0,to-Math.max(last,from));last=Math.max(last,to);
 }
 return {vehicle:v,days,coverage:v.status==='retired'||z<=a?null:days/(z-a)*100};
 });
}
export function financeReport(data:FinancialReportData,bookings:readonly ReportBookingRow[],start:string,end:string,tz:string){
 const byBooking=new Map(bookings.map(b=>[b.id,b]));
 const byExpense=new Map(data.links.map(l=>[l.expense_id,l.vehicle_id]));
 const balances=new Map<string,number>();
 const vehicle=new Map<string,{rental:number;maintenance:number}>();
 const monthly=new Map<string,{month:string;rental:number;expenses:number}>();
 let rental=0,deposits=0,expenses=0,linkedMaintenance=0,unattributedRental=0,depositHeld=0;
 const record=(id:string)=>{let v=vehicle.get(id);if(!v){v={rental:0,maintenance:0};vehicle.set(id,v);}return v;};
 for(const e of data.entries){
 if(!Number.isSafeInteger(e.amount_minor)||e.amount_minor<=0||e.currency_code!=='TND')throw Error('Invalid finance entry');
 const n=e.amount_minor,net=e.kind==='rental_payment'?n:e.kind==='rental_refund'?-n:0;
 if(e.reservation_id&&net)balances.set(e.reservation_id,(balances.get(e.reservation_id)??0)+net);
 const deposit=e.kind==='deposit_received'?n:e.kind==='deposit_refunded'?-n:0;
 depositHeld+=deposit;
 const date=agencyDateForInstant(e.created_at,tz);
 if(!date||date<start||date>=end)continue;
 rental+=net;deposits+=deposit;
 const month=date.slice(0,7),m=monthly.get(month)??{month,rental:0,expenses:0};
 m.rental+=net;
 if(net){
 const id=e.reservation_id?byBooking.get(e.reservation_id)?.vehicle_id:null;
 if(id)record(id).rental+=net;else unattributedRental+=net;
 }
 if(e.kind==='expense'){
 expenses+=n;m.expenses+=n;
 const id=byExpense.get(e.id);
 if(id&&data.linksReady){linkedMaintenance+=n;record(id).maintenance+=n;}
 }
 monthly.set(month,m);
 }
 let outstanding=0;
 for(const b of bookings){if(committed.has(b.status)&&b.currency_code==='TND')outstanding+=Math.max(0,b.total_minor-(balances.get(b.id)??0));}
 const trend=[];
 for(let m=start.slice(0,7);m<end.slice(0,7);){
 trend.push(monthly.get(m)??{month:m,rental:0,expenses:0});
 const [y,n]=m.split('-').map(Number);m=n===12?String(y+1)+'-01':String(y)+'-'+String(n+1).padStart(2,'0');
 }
 return {rental,deposits,expenses,linkedMaintenance,unattributedRental,depositHeld,outstanding,netCash:rental+deposits-expenses,vehicle,trend};
}
export function vehicleReportCsv(rows:ReturnType<typeof scheduledCoverage>,finance:ReturnType<typeof financeReport>|null,linksReady:boolean,start:string,end:string){
 const amount=(n:number)=>(n/1000).toFixed(3);
 const header=['Period start','Period end (exclusive)','Vehicle','Registration','Scheduled days','Scheduled coverage (%)'];
 if(finance)header.push('Net rental payments (TND)',...(linksReady?['Linked maintenance expense (TND)','Rental payments less linked maintenance (TND)']:[]));
 const cells=rows.map(({vehicle:v,days,coverage})=>{
 const a:(string|number)[]=[start,end,v.brand+' '+v.model,v.plate_number,days,coverage===null?'':coverage.toFixed(1)];
 if(finance){const x=finance.vehicle.get(v.id)??{rental:0,maintenance:0};a.push(amount(x.rental));if(linksReady)a.push(amount(x.maintenance),amount(x.rental-x.maintenance));}
 return a;
 });
 return '\uFEFF'+[header,...cells].map(row=>row.map(escapeFleetCsvCell).join(',')).join('\r\n')+'\r\n';
}
