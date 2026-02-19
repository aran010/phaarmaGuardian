'use client';

import { useSearchParams } from 'next/navigation';
import EmployeeDashboard from '@/components/dashboard/employee-dashboard';
import { Suspense } from 'react';

function DashboardContent() {
  return <EmployeeDashboard name="Doctor" />;
}


export default function DashboardPage() {
  return (
    <Suspense fallback={<div>Loading Dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
