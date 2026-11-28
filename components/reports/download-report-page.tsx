'use client';
import {Button} from '@/components/ui/button';
export function DownloadReportPage({csv,name}:{csv:string;name:string}){return <Button variant="secondary" onClick={()=>{const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export current page CSV</Button>;}
