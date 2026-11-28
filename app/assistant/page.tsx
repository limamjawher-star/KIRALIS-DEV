import { notFound } from 'next/navigation';
import { requireActiveAgencyContext } from '@/lib/agency/server';

export const dynamic = 'force-dynamic';

export default async function AssistantUnavailable() {
  await requireActiveAgencyContext();
  // This module has no verified backend workflow yet; no fake records or UI.
  notFound();
}
