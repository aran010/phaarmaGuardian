'use client';

import { useState } from 'react';
import { Database, Search, User, Calendar, FileText, ChevronRight, Activity, Beaker, ShieldAlert, Info, Pill, Trash2, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';
import { mockGenomicRecords } from '@/lib/mock-data';
import { PatientGenomicRecord, GenomicVCFRecord } from '@/lib/types';

export default function GenomicRecordsPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [records, setRecords] = useState<PatientGenomicRecord[]>(mockGenomicRecords);

    const filteredRecords = records.filter(record =>
        record.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.patientId.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getSeverityBadge = (severity: string) => {
        switch (severity) {
            case 'critical': return <Badge variant="destructive">Critical</Badge>;
            case 'high': return <Badge className="bg-orange-500 hover:bg-orange-600">High Risk</Badge>;
            case 'moderate': return <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20">Moderate</Badge>;
            case 'low': return <Badge variant="outline" className="text-green-500 border-green-500/20 bg-green-500/10">Low Risk</Badge>;
            default: return <Badge variant="outline">Unknown</Badge>;
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto pb-12">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Database className="text-primary h-8 w-8" /> Patient Genomic Records
                    </h1>
                    <p className="text-muted-foreground">
                        Manage and review historical VCF analysis reports for all clinic patients.
                    </p>
                </div>
                <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search patient or ID..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <Card className="border-primary/10 bg-gradient-to-br from-background to-primary/5">
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <UsersIcon className="w-5 h-5 text-primary" /> Active Genomic Patients
                    </CardTitle>
                    <CardDescription>
                        Displaying {filteredRecords.length} patients with genomic history.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Accordion type="multiple" className="space-y-4">
                        {filteredRecords.map((patient) => (
                            <AccordionItem
                                value={patient.id}
                                key={patient.id}
                                className="border rounded-xl bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                            >
                                <AccordionTrigger className="hover:no-underline px-6 py-4">
                                    <div className="flex flex-1 items-center justify-between text-left">
                                        <div className="flex items-center gap-4">
                                            <div className="bg-primary/10 p-2.5 rounded-full">
                                                <User className="w-5 h-5 text-primary" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-lg">{patient.patientName}</p>
                                                <p className="text-xs font-mono text-muted-foreground">{patient.patientId}</p>
                                            </div>
                                        </div>
                                        <div className="hidden md:flex flex-col items-end gap-1 mr-8">
                                            <p className="text-xs uppercase text-muted-foreground font-semibold">Last Updated</p>
                                            <div className="flex items-center gap-2 text-sm">
                                                <Calendar className="w-3 h-3" /> {new Date(patient.lastAnalysisDate).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <div className="hidden sm:block">
                                            <Badge variant="outline" className="px-3">
                                                {patient.records.length} Record(s)
                                            </Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-6 pb-6">
                                    <Separator className="mb-6" />
                                    <div className="space-y-6">
                                        {patient.records.map((record, index) => (
                                            <div key={record.id} className="relative pl-6 border-l-2 border-primary/20 space-y-3">
                                                <div className="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-primary" />

                                                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                                                    <div>
                                                        <h4 className="font-bold text-base flex items-center gap-2">
                                                            Analysis for {record.drug} <Badge variant="outline" className="font-mono text-[10px]">{record.gene}</Badge>
                                                        </h4>
                                                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                                            <FileText className="w-3 h-3" /> {record.fileName} • {new Date(record.date).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {getSeverityBadge(record.riskSeverity)}
                                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                            <ExternalLink className="w-4 h-4" />
                                                        </Button>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-muted/30 p-4 rounded-lg">
                                                    <div>
                                                        <p className="text-[10px] uppercase text-muted-foreground font-bold mb-1">Clinical Risk</p>
                                                        <p className="text-sm font-semibold text-foreground/90">{record.riskLevel}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase text-muted-foreground font-bold mb-1">Phenotype</p>
                                                        <p className="text-sm font-semibold">{record.phenotype}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase text-muted-foreground font-bold mb-1">Star Alleles</p>
                                                        <p className="text-sm font-mono text-primary">{record.diplotype}</p>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap gap-2 pt-1">
                                                    {record.variants.map((v, vIdx) => (
                                                        <Badge key={vIdx} variant="secondary" className="bg-background text-[10px] py-0 px-2 font-mono">
                                                            {v.rsid} ({v.star})
                                                        </Badge>
                                                    ))}
                                                </div>

                                                {index < patient.records.length - 1 && <div className="h-4" />}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-8 flex justify-end">
                                        <Button variant="outline" size="sm" className="gap-2">
                                            <Beaker className="w-4 h-4" /> Start New Analysis
                                        </Button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </CardContent>
            </Card>
        </div>
    );
}

function UsersIcon({ className }: { className?: string }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    )
}
