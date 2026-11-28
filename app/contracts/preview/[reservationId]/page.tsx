import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { RentalAgreementPreview } from '@/components/contracts/rental-agreement-preview';
import { requireActiveAgencyContext } from '@/lib/agency/server';
import { isValidUuid } from '@/lib/agency/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ReservationRow } from '@/lib/supabase/database.types';
import type { VehicleRecord } from '@/lib/vehicles/types';
import type { CustomerRecord } from '@/lib/customers/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Rental preparation sheet — KIRALIS',
};

export default async function RentalPreparationPage({
  params,
}: {params:Promise<{reservationId:string}>}) {
  const {activeAgency}=await requireActiveAgencyContext();
  const {reservationId}=await params;
  if(!isValidUuid(reservationId))notFound();
  const supabase=await createSupabaseServerClient();
  const {data:reservation,error:resError}=await supabase.from('reservations')
     .select('id, reference_code, status, vehicle_id, customer_id, pickup_at, return_at, pickup_location, return_location, currency_code, total_minor, deposit_minor')
    .eq('agency_id',activeAgency.id)
    .eq('id',reservationId)
    .maybeSingle();
  if(resError||!reservation||!['confirmed','active','completed'].includes(reservation.status))notFound();

  const [vehicleResult,customerResult]=await Promise.all([
    supabase.from('vehicles').select('brand, model, plate_number, odometer_km, insurance_expires_on')
      .eq('agency_id',activeAgency.id).eq('id',reservation.vehicle_id).maybeSingle(),
    supabase.from('customers').select('customer_type, company_name, full_name, phone, email, country_code')
      .eq('agency_id',activeAgency.id).eq('id',reservation.customer_id).maybeSingle(),
  ]);
  if(vehicleResult.error||customerResult.error||!vehicleResult.data||!customerResult.data)notFound();
  return (
    <RentalAgreementPreview
      agency={activeAgency}
      booking={reservation as Pick<ReservationRow, 'id' | 'reference_code' | 'status' | 'vehicle_id' | 'customer_id' | 'pickup_at' | 'return_at' | 'pickup_location' | 'return_location' | 'currency_code' | 'total_minor' | 'deposit_minor'>}
      vehicle={vehicleResult.data as Pick<VehicleRecord, 'brand' | 'model' | 'plate_number' | 'odometer_km' | 'insurance_expires_on'>}
      customer={customerResult.data as Pick<CustomerRecord, 'customer_type' | 'company_name' | 'full_name' | 'phone' | 'email' | 'country_code'>}
    />
  );
}
