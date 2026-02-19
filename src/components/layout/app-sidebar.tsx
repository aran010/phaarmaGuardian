'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Hospital, LayoutDashboard, Stethoscope, Calendar, Star, Clock, User, Bell, Pill, Settings, BrainCircuit, Bot, Route, ShieldAlert, Activity, FilePlus, CalendarClock, TestTube, Cross, Beaker, Users as UsersIcon, ScanSearch, Dumbbell, MessageSquare, ShieldCheck, Database, FlaskConical, ClipboardList } from 'lucide-react';

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"

import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarFooter,
} from '@/components/ui/sidebar';

// Patient navigation removed
// const patientNavGroups = [...]; 


const employeeNavGroups = [
    {
        title: 'Management',
        items: [
            { href: '/care-coordination', icon: <Activity />, label: 'Sample Logistics' },
            { href: '/genomic-records', icon: <Database />, label: 'Genomic Records' },
            { href: '/requests', icon: <ClipboardList />, label: 'Test Requests' },
            { href: '/attendance', icon: <Clock />, label: 'Attendance' },
        ]
    },
    {
        title: 'Diagnostic AI',
        items: [
            { href: '/fraud-detection', icon: <ShieldAlert />, label: 'Fraud Detection' },
            { href: '/predictive-risk-model', icon: <Activity />, label: 'Predictive Risk' },
            { href: '/medical-notes', icon: <FilePlus />, label: 'Diagnostic Notes' },
            { href: '/schedule-assistant', icon: <CalendarClock />, label: 'Collection Schedules' },
            { href: '/decision-support', icon: <FlaskConical />, label: 'Clinical Support' },
            { href: '/pharmacogenomics', icon: <Beaker />, label: 'Pharmacogenomics' },
            { href: '/model-accuracy', icon: <ShieldCheck />, label: 'Model Accuracy' },
        ]
    }
];


export default function AppSidebar() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const role = searchParams.get('role');

    // const isPatient = role !== 'employee';
    const navGroups = employeeNavGroups;

    const isNavItemActive = (href: string) => {
        return pathname === href;
    };

    const createLink = (href: string) => {
        const params = new URLSearchParams(searchParams.toString());
        return `${href}?${params.toString()}`;
    }

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <Link href={createLink("/dashboard")} className="flex items-center gap-2">
                    <Hospital className="h-7 w-7 text-primary" />
                    <span className="font-bold text-lg font-headline">PharmaGuard</span>
                </Link>
            </SidebarHeader>

            <SidebarContent>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <Link href={createLink("/dashboard")} className="w-full">
                            <SidebarMenuButton
                                isActive={isNavItemActive('/dashboard')}
                                icon={<LayoutDashboard />}
                            >
                                Dashboard
                            </SidebarMenuButton>
                        </Link>
                    </SidebarMenuItem>

                    <Accordion type="multiple" className="w-full" defaultValue={['Health Tools', 'Appointments', 'Management', 'AI Tools']}>
                        {navGroups.map((group) => (
                            <AccordionItem value={group.title} key={group.title} className="border-none">
                                <AccordionTrigger className="text-sm font-medium text-muted-foreground hover:no-underline px-2 py-1.5 hover:bg-accent hover:text-accent-foreground rounded-md group-data-[collapsible=icon]:hidden">
                                    {group.title}
                                </AccordionTrigger>
                                <AccordionContent className="pb-0">
                                    <SidebarMenu>
                                        {group.items.map((item) => (
                                            <SidebarMenuItem key={item.href}>
                                                <Link href={createLink(item.href)} className="w-full">
                                                    <SidebarMenuButton
                                                        isActive={isNavItemActive(item.href)}
                                                        icon={item.icon}
                                                    >
                                                        {item.label}
                                                    </SidebarMenuButton>
                                                </Link>
                                            </SidebarMenuItem>
                                        ))}
                                    </SidebarMenu>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>

                    {/* Patient items removed */}


                </SidebarMenu>
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <Link href={createLink("/settings")} className="w-full">
                            <SidebarMenuButton
                                isActive={isNavItemActive('/settings')}
                                icon={<Settings />}
                            >
                                Settings
                            </SidebarMenuButton>
                        </Link>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
