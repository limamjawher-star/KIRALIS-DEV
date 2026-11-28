import { notFound } from 'next/navigation';
export default function PaymentsUnavailable() {
  // No verified payment ledger or collection integration exists yet.
  // Never display invented collected revenue or placeholder zero balances.
  notFound();
}
