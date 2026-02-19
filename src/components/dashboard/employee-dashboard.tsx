'use client';

import { getEmployeeAppointments, getAppointmentRequests, getMessages } from '@/lib/mock-data';
import { useMemo, useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import MagicBento, { CardData } from '@/components/MagicBento';


export default function EmployeeDashboard({ name }: { name: string }) {
  const [appointments, setAppointments] = useState(() => getEmployeeAppointments(name));
  const [requests, setRequests] = useState(() => getAppointmentRequests());

  const fetchData = useCallback(() => {
    setAppointments(getEmployeeAppointments(name));
    setRequests(getAppointmentRequests());
  }, [name]);

  useEffect(() => {
    fetchData();

    const handleStorageUpdate = (e: Event) => {
      const event = e as CustomEvent;
      if (['allAppointments', 'appointmentRequests'].includes(event.detail.key)) {
        fetchData();
      }
    };
    window.addEventListener('storage-update', handleStorageUpdate);

    const interval = setInterval(fetchData, 5000);

    return () => {
      window.removeEventListener('storage-update', handleStorageUpdate);
      clearInterval(interval);
    };
  }, [fetchData]);


  const todaysAppointmentsCount = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return appointments.filter(a => a.date === today).length;
  }, [appointments]);

  const pendingRequestsCount = useMemo(() => {
    return requests.filter(req => req.status === 'Pending').length;
  }, [requests]);


  const cardData: CardData[] = [
    {
      label: "Collection Schedule",
      title: `${todaysAppointmentsCount} Pending Collections`,
      description: 'View upcoming sample collections for today.',
      href: '/schedule-assistant?role=employee'
    },
    {
      label: 'Test Requests',
      title: `${pendingRequestsCount} Incoming`,
      description: 'Approve or triage new test analysis requests.',
      href: '/requests?role=employee'
    },
    {
      label: 'Attendance',
      title: 'Verified Check-in',
      description: 'Manage laboratory staff attendance.',
      href: '/attendance?role=employee'
    },
    {
      label: 'Lab Analytics',
      title: 'Throughput Trends',
      description: 'See diagnostic volume and accuracy trends.',
      href: '/model-accuracy'
    },
    {
      label: 'Diagnostic AI',
      title: 'Clinical Support',
      description: 'AI assistance for complex genomic interpretations.',
      href: '/decision-support'
    },
    {
      label: 'Communication',
      title: 'Pathologist Chat',
      description: 'Secure consultation with reporting pathologists.',
      href: '/doctor-chat'
    },
  ];


  return (
    <div className="grid gap-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Welcome, {name}!</h1>
        <p className="text-muted-foreground">Here is your daily brief for today.</p>
      </div>

      <MagicBento cards={cardData} />
    </div>
  );
}
