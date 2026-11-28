'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { AuthAlert } from '@/components/auth/auth-alert';
import { SUPPORTED_COUNTRIES } from '@/lib/agency/types';
import {
  DEFAULT_ONBOARDING_VALUES, slugifyAgencyName, validateOnboardingAgencyInput,
  type OnboardingAgencyInput, type OnboardingField,
  type OnboardingFieldErrors,
} from '@/lib/agency/validation';
import { cn } from '@/lib/utils';

export interface AgencyOnboardingFormProps {
  defaultEmail?: string | null;
  isFirstAgency: boolean;
}
type OnboardingApiResponse = {
  ok:boolean;
  agency?:{id:string;name:string;slug:string};
  role?:'owner';redirectTo?:string;error?:string;fieldErrors?:OnboardingFieldErrors;
};

const INPUT='min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const LABEL='mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200';

type FormItem = {
  field:OnboardingField; label:string; placeholder?:string;
  required?:boolean; type?:string; autoComplete?:string;span?:boolean;
};
const FIELDS: readonly FormItem[] = [
  {field:'name',label:'Agency name',required:true,placeholder:'e.g. Atlas Mobility',autoComplete:'organization'},
  {field:'legalName',label:'Legal business name',placeholder:'Optional'},
  {field:'slug',label:'Workspace ID',required:true,placeholder:'atlas-mobility'},
  {field:'taxId',label:'Tax registration number',placeholder:'Optional'},
  {field:'email',label:'Business email',required:true,type:'email',placeholder:'hello@agency.com',autoComplete:'email'},
  {field:'phone',label:'Phone',required:true,type:'tel',placeholder:'+216 71 000 000',autoComplete:'tel'},
  {field:'city',label:'City',required:true,placeholder:'Tunis',autoComplete:'address-level2'},
  {field:'address',label:'Business address',required:true,placeholder:'Street and building',autoComplete:'street-address',span:true},
];

export function AgencyOnboardingForm({defaultEmail=null,isFirstAgency}:AgencyOnboardingFormProps) {
  const router=useRouter();
  const busyRef=React.useRef(false);
  const [values,setValues]=React.useState<OnboardingAgencyInput>(()=>({
    ...DEFAULT_ONBOARDING_VALUES,email:defaultEmail??'',
  }));
  const [slugTouched,setSlugTouched]=React.useState(false);
  const [fieldErrors,setFieldErrors]=React.useState<OnboardingFieldErrors>({});
  const [error,setError]=React.useState('');
  const [saved,setSaved]=React.useState('');
  const [submitting,setSubmitting]=React.useState(false);

  function edit<K extends OnboardingField>(field:K,value:OnboardingAgencyInput[K]) {
    setValues(previous=>{
      const next={...previous,[field]:value};
      if(field==='name'&&!slugTouched)next.slug=slugifyAgencyName(String(value));
      return next;
    });
    if(field==='slug')setSlugTouched(true);
    setFieldErrors(previous=>({...previous,[field]:undefined}));
    setError('');
  }
  async function save(event:React.FormEvent){
    event.preventDefault();
    if(busyRef.current||saved)return;
    const checked=validateOnboardingAgencyInput(values);
    if(!checked.valid){
      setFieldErrors(checked.errors);
      setError('Check the highlighted fields.');
      return;
    }
    busyRef.current=true;setSubmitting(true);setError('');setFieldErrors({});
    try{
      const response=await fetch('/api/onboarding/agency',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(values),
      });
      const data=await response.json().catch(()=>null) as OnboardingApiResponse|null;
      if(!response.ok||!data?.ok){
        setError(data?.error||'Could not create your agency. Try again.');
        if(data?.fieldErrors)setFieldErrors(data.fieldErrors);
        return;
      }
      setSaved(data.agency?.name??values.name.trim());
      router.replace(data.redirectTo??'/');
      router.refresh();
    }catch{setError('Connection failed. Please try again.');}
    finally{busyRef.current=false;setSubmitting(false);}
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4 pb-10">
      {error?<AuthAlert variant="error">{error}</AuthAlert>:null}
      {saved?<AuthAlert variant="success">Workspace created for <strong>{saved}</strong>. Opening your dashboard…</AuthAlert>:null}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Building2 className="h-5 w-5" aria-hidden="true"/>
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">Business details</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">One workspace for your rental agency and staff.</p>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          {FIELDS.map(item=><div key={item.field} className={item.span?'sm:col-span-2':''}>
            <label htmlFor={`agency-${item.field}`} className={LABEL}>
              {item.label}{item.required?' *':''}
            </label>
            <input id={`agency-${item.field}`} name={item.field}
              value={String(values[item.field]??'')}
              required={item.required}
              type={item.type??'text'}
              autoComplete={item.autoComplete}
              disabled={submitting||Boolean(saved)}
              placeholder={item.placeholder}
              onChange={e=>edit(item.field,e.target.value)}
              aria-invalid={Boolean(fieldErrors[item.field])}
              aria-describedby={fieldErrors[item.field]?`agency-${item.field}-error`:undefined}
              className={cn(INPUT,fieldErrors[item.field]&&'border-rose-500 focus:ring-rose-500/30')}/>
            {fieldErrors[item.field]?<p id={`agency-${item.field}-error`} role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors[item.field]}
            </p>:null}
            {item.field==='slug'&&!fieldErrors.slug?
              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">kiralis / {values.slug||'your-agency'}</p>:null}
          </div>)}
          <div>
            <label htmlFor="agency-countryCode" className={LABEL}>Country *</label>
            <select id="agency-countryCode" value={values.countryCode}
              onChange={e=>edit('countryCode',e.target.value)}
              disabled={submitting||Boolean(saved)} className={INPUT}>
              {SUPPORTED_COUNTRIES.map(x=><option key={x.code} value={x.code}>{x.labelEn}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="agency-vatRatePercent" className={LABEL}>VAT rate (%)</label>
            <input id="agency-vatRatePercent" type="text" inputMode="decimal"
              value={values.vatRatePercent??''}
              disabled={submitting||Boolean(saved)}
              onChange={e=>edit('vatRatePercent',e.target.value)}
              className={INPUT} aria-invalid={Boolean(fieldErrors.vatRatePercent)}/>
            {fieldErrors.vatRatePercent?<p role="alert" className="mt-1 text-xs text-rose-600">{fieldErrors.vatRatePercent}</p>:null}
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex min-w-0 max-w-xl items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300"/>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Private agency workspace</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {isFirstAgency?'You will be the Owner of this workspace.':'You will be the Owner of the new workspace.'}
              {' '}Only your authorized staff can access its records. The current booking release uses TND with three decimal places.
            </p>
          </div>
        </div>
        <button type="submit" disabled={submitting||Boolean(saved)}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-40 sm:w-auto">
          {submitting?<Loader2 className="h-4 w-4 animate-spin"/>:<CheckCircle2 className="h-4 w-4"/>}
          {submitting?'Creating…':'Create workspace'}
        </button>
      </div>
    </form>
  );
}
