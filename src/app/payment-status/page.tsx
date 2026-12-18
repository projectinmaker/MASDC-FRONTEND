'use client';

import dynamic from 'next/dynamic';

const PaymentStatus = dynamic(() => import('@/components/mas/payment-status'), { ssr: false });

export default function PaymentStatusPage() {
  return <PaymentStatus />;
}
