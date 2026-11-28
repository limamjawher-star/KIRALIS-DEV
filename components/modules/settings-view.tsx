'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Building2, LockKeyhole, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import type { AgencyRecord, AgencyRole } from '@/lib/agency/types';
import { formatAgencyRoleLabel, formatCountryLabel } from '@/lib/agency/types';
import { validateAgencyProfile } from '@/lib/agency/settings';
import { useAppPreferences } from '@/components/providers/app-preferences-provider';
import { AlertBanner } from '@/components/ui/alert-banner';
import { PageHeader } from '@/components/ui/page-header';

export interface SettingsViewProps {
  agency: AgencyRecord;
  role: AgencyRole;
}

type ProfileFields = {
  name:string;legalName:string;email:string;phone:string;city:string;address:string;
};
const INPUT = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:disabled:bg-slate-950/60';
const PANEL = 'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_12px_-7px_rgba(15,23,42,.12)] dark:border-slate-800 dark:bg-[#111827]';
const value=(v:string|null)=>v??'';
function initial(agency:AgencyRecord):ProfileFields{
  return {
    name:agency.name,legalName:value(agency.legal_name),
    email:value(agency.email),phone:value(agency.phone),
    city:value(agency.city),address:value(agency.address),
  };
}

export function SettingsView({agency,role}:SettingsViewProps) {
  const router=useRouter();
  const {theme,toggleTheme}=useAppPreferences();
  const [form,setForm]=React.useState<ProfileFields>(()=>initial(agency));
  const [baseline,setBaseline]=React.useState<ProfileFields>(()=>initial(agency));
  const [version,setVersion]=React.useState(agency.updated_at);
  const [saving,setSaving]=React.useState(false);
  const busy=React.useRef(false);
  const [error,setError]=React.useState('');
  const [success,setSuccess]=React.useState('');
  const canEdit=role==='owner';
  const dirty=Object.entries(baseline).some(([key,original])=>
    form[key as keyof ProfileFields]!==original);

  const fields: Array<{
    key:keyof ProfileFields;label:string;placeholder?:string;type?:string;
    span?:boolean;autoComplete?:string;
  }> = [
    {key:'name',label:'Agency name',autoComplete:'organization'},
    {key:'legalName',label:'Legal business name'},
    {key:'email',label:'Business email',type:'email',autoComplete:'email'},
    {key:'phone',label:'Phone number',type:'tel',autoComplete:'tel'},
    {key:'city',label:'City',autoComplete:'address-level2'},
    {key:'address',label:'Business address',span:true,autoComplete:'street-address'},
  ];

  async function save(event:React.FormEvent) {
    event.preventDefault();
    if(!canEdit||busy.current||!dirty)return;
    const checked=validateAgencyProfile(form);
    if(!checked.ok){setError(checked.error);return;}
    busy.current=true;setSaving(true);setError('');setSuccess('');
    try {
      const response=await fetch('/api/settings',{
        method:'PATCH',
        headers:{'Content-Type':'application/json','x-profile-version':version,'x-expected-agency-id':agency.id},
        body:JSON.stringify(form),
      });
      const result=await response.json().catch(()=>null) as {
        ok?:boolean;error?:string;agencyId?:string;agency?:Pick<AgencyRecord,'id'|'name'|'legal_name'|'email'|'phone'|'city'|'address'|'updated_at'>;
      }|null;
      if(!response.ok||!result?.ok||result.agencyId!==agency.id||result.agency?.id!==agency.id||!result.agency.updated_at){
        setError(result?.error||'Could not save changes.');
      }else{
        const saved=result.agency;
        const next={name:saved.name,legalName:value(saved.legal_name),email:value(saved.email),phone:value(saved.phone),city:value(saved.city),address:value(saved.address)};
        setForm(next);setBaseline(next);setVersion(saved.updated_at);
        setSuccess('Agency details saved.');
        router.refresh();
      }
    }catch{setError('Connection lost. Try again.');}
    finally{busy.current=false;setSaving(false);}
  }
  const roleText=formatAgencyRoleLabel(role,'en');

  return (
    <div className="min-w-0 space-y-5 pb-8">
      <PageHeader title="Agency settings"
        description="Manage your workspace and business contact details."
        meta={`${agency.name} · ${roleText}`}/>
      {error?<AlertBanner variant="error">{error}</AlertBanner>:null}
      {success?<AlertBanner variant="success">{success}</AlertBanner>:null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <section className={PANEL}>
          <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              <Building2 className="h-4 w-4"/>
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Business profile</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {canEdit?'These details are visible to your agency staff.':'Only the agency owner can edit these details.'}
              </p>
            </div>
          </div>
          <form onSubmit={save} className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map(field=><div key={field.key} className={field.span?'sm:col-span-2':''}>
                <label htmlFor={`agency-${field.key}`} className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {field.label}
                </label>
                <input id={`agency-${field.key}`}
                  type={field.type||'text'}
                  autoComplete={field.autoComplete}
                  required={field.key==='name'}
                  maxLength={{name:120,legalName:160,email:254,phone:40,city:100,address:260}[field.key]}
                  value={form[field.key]}
                  disabled={!canEdit||saving}
                  onChange={e=>{setForm(prev=>({...prev,[field.key]:e.target.value}));setSuccess('');}}
                  className={INPUT}/>
              </div>)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <LockKeyhole className="h-3.5 w-3.5"/> Owner-only edits
              </p>
              {canEdit?<div className="flex gap-2"><button type="button" disabled={!dirty||saving} onClick={()=>{setForm(baseline);setError('');setSuccess('');}} className="rounded-md border px-4 text-xs disabled:opacity-40">Reset</button><button type="submit" disabled={!dirty||saving}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-40">
                <Save className="h-4 w-4"/>{saving?'Saving…':'Save changes'}
              </button></div>:null}
            </div>
          </form>
        </section>
        <div className="min-w-0 space-y-4">
          <section className={PANEL}>
            <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Workspace</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Account and regional defaults</p>
            </div>
            <dl className="divide-y divide-slate-100 px-5 dark:divide-slate-800">
              {[
                ['Workspace',agency.slug],
                ['Region',formatCountryLabel(agency.country_code,'en')],
                ['Currency',agency.currency_code],
                ['Time zone',agency.timezone],
                ['Language','English'],
                ['Your access',roleText],
              ].map(([label,val])=><div key={label} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                <dd dir="ltr" className="max-w-[65%] break-all text-end font-semibold text-slate-900 dark:text-white">{val}</dd>
              </div>)}
            </dl>
          </section>
          <section className={PANEL}>
            <div className="px-5 py-4">
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">Appearance</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Choose a comfortable workspace theme.</p>
              <button type="button" onClick={toggleTheme}
                aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800">
                {theme==='dark'?<Sun className="h-4 w-4"/>:<Moon className="h-4 w-4"/>}
                {theme==='dark'?'Use light theme':'Use dark theme'}
              </button>
            </div>
          </section>
          <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50 px-4 py-3 text-xs text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/>
            <p>Only signed-in agency staff can access this workspace. Changes are restricted by staff role.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
