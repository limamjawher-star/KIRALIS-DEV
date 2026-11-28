import { notFound } from 'next/navigation';
export default function AssistantUnavailable() {
  // No AI endpoint or tenant-safe retrieval layer is deployed. Do not
  // offer employees a non-functional chatbot or imply requests are processed.
  notFound();
}
