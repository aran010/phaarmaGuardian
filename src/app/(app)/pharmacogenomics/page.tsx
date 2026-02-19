'use client';

import { useState } from 'react';
import { Bot, Loader2, FileText, Beaker, HelpCircle, AlertTriangle, CheckCircle2, Info, Upload, Activity, Pill, BrainCircuit, ShieldCheck, Dumbbell, Download, Copy, FileCode, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { parseVCFContent, groupVariantsByGene, inferDiplotype } from '@/lib/pgx/vcf-parser';
import { assessRisk, SUPPORTED_DRUGS, RiskData } from '@/lib/pgx/risk-engine';
import { generatePGxExplanation, PGxAnalysisOutput } from '@/ai/flows/ai-pharmacogenomics-analysis';
import { exportToPDF, exportToCSV, exportToJSON } from '@/lib/pgx/pgx-export';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export default function PharmacogenomicsPage() {
    const [file, setFile] = useState<File | null>(null);
    const [selectedDrug, setSelectedDrug] = useState<string>('');
    const [customDrug, setCustomDrug] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const [result, setResult] = useState<{
        patientId: string;
        risk: RiskData;
        explanation: PGxAnalysisOutput;
        variants: any[];
    } | null>(null);
    const [error, setError] = useState<string | null>(null);

    const generatePatientId = () => {
        return 'PGX-' + Math.random().toString(36).substring(2, 11).toUpperCase();
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const uploadedFile = e.target.files?.[0];
        if (uploadedFile) {
            setFile(uploadedFile);
            setError(null);
        }
    };

    const handleAnalyze = async () => {
        const drugToUse = selectedDrug === 'custom' ? customDrug : selectedDrug;

        if (!file || !drugToUse) {
            setError('Please upload a VCF file and select or enter a drug.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResult(null);

        try {
            const content = await file.text();
            const parsed = parseVCFContent(content);

            if (parsed.variants.length === 0) {
                throw new Error('No relevant pharmacogenomic variants found in the uploaded VCF file.');
            }

            const grouped = groupVariantsByGene(parsed.variants);
            const drugGeneMap: Record<string, string> = {
                "CODEINE": "CYP2D6", "TRAMADOL": "CYP2D6", "CLOPIDOGREL": "CYP2C19",
                "WARFARIN": "CYP2C9", "SIMVASTATIN": "SLCO1B1", "AZATHIOPRINE": "TPMT",
                "FLUOROURACIL": "DPYD", "5-FU": "DPYD"
            };

            const targetGene = drugGeneMap[drugToUse.toUpperCase()];
            if (!targetGene || !grouped[targetGene]) {
                throw new Error(`The target gene for ${drugToUse} (${targetGene || 'Unknown'}) was not found in the VCF file. pharmacogenomic guidance is limited for this combination.`);
            }

            const diplotype = inferDiplotype(grouped[targetGene]);
            if (!diplotype) throw new Error(`Could not infer diplotype for ${targetGene}.`);

            const risk = assessRisk(targetGene, diplotype, drugToUse);

            const explanation = await generatePGxExplanation({
                gene: targetGene,
                diplotype,
                phenotype: risk.phenotype || 'Unknown',
                drug: drugToUse,
                riskLabel: risk.risk_label,
                variants: grouped[targetGene].map(v => ({
                    rsid: v.rsid,
                    gene: v.gene,
                    star: v.star
                }))
            });

            setResult({
                patientId: generatePatientId(),
                risk,
                explanation,
                variants: grouped[targetGene]
            });

        } catch (err: any) {
            console.error(err);
            setError(err.message || 'An error occurred during analysis.');
        } finally {
            setIsLoading(false);
        }
    };

    const copyToClipboard = () => {
        if (!result) return;
        navigator.clipboard.writeText(JSON.stringify(result, null, 2));
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'critical': return 'bg-red-500/10 text-red-500 border-red-500/20';
            case 'high': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
            case 'moderate': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
            case 'low': return 'bg-green-500/10 text-green-500 border-green-500/20';
            default: return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-12">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Beaker className="text-primary" /> Pharmacogenomics Analysis
                    </h1>
                    <p className="text-muted-foreground">
                        Upload patient VCF data to assess genetic drug risks and receive clinical guidance.
                    </p>
                </div>
                {result && (
                    <div className="flex flex-wrap gap-2">
                        <Button variant="default" size="sm" onClick={() => exportToPDF(result)} className="bg-primary hover:bg-primary/90">
                            <FileText className="w-4 h-4 mr-2" /> Download PDF
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => exportToJSON(result)}>
                            <FileCode className="w-4 h-4 mr-2" /> Download JSON
                        </Button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-1 border-primary/20 bg-primary/5 h-fit sticky top-6">
                    <CardHeader>
                        <CardTitle className="text-lg">Analysis Settings</CardTitle>
                        <CardDescription>Configure the genomic assessment.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium flex items-center gap-2">
                                <Upload className="w-4 h-4" /> VCF File
                            </label>
                            <div className="relative group cursor-pointer">
                                <input
                                    type="file"
                                    accept=".vcf"
                                    onChange={handleFileUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                <div className={`p-4 border-2 border-dashed rounded-lg text-center transition-colors ${file ? 'border-primary bg-primary/10' : 'border-muted-foreground/30 group-hover:border-primary/50'}`}>
                                    <span className="text-xs truncate block">
                                        {file ? file.name : "Click or drag VCF file"}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium flex items-center gap-2">
                                <Pill className="w-4 h-4" /> Target Drug
                            </label>
                            <Select onValueChange={setSelectedDrug} value={selectedDrug}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a drug..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {SUPPORTED_DRUGS.sort().map(drug => (
                                        <SelectItem key={drug} value={drug}>
                                            {drug}
                                        </SelectItem>
                                    ))}
                                    <SelectItem value="custom">Other (custom)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedDrug === 'custom' && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                                <label className="text-sm font-medium">Custom Drug Name</label>
                                <Input
                                    placeholder="e.g. Tramadol"
                                    value={customDrug}
                                    onChange={(e) => setCustomDrug(e.target.value)}
                                />
                            </div>
                        )}

                        <Button
                            onClick={handleAnalyze}
                            disabled={isLoading || !file || (!selectedDrug || (selectedDrug === 'custom' && !customDrug))}
                            className="w-full mt-2"
                        >
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Activity className="mr-2 h-4 w-4" />}
                            {isLoading ? 'Analyzing DNA...' : 'Run PGx Analysis'}
                        </Button>

                        {result && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full text-muted-foreground"
                                onClick={() => {
                                    setResult(null);
                                    setFile(null);
                                    setSelectedDrug('');
                                    setCustomDrug('');
                                }}
                            >
                                <Activity className="w-4 h-4 mr-2" /> New Analysis
                            </Button>
                        )}
                    </CardContent>
                </Card>

                <div className="md:col-span-2 space-y-6">
                    {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>Analysis Failed</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!result && !error && !isLoading && (
                        <Card className="flex flex-col items-center justify-center p-12 text-center bg-muted/30 border-dashed">
                            <div className="bg-primary/10 p-4 rounded-full mb-4">
                                <Beaker className="w-10 h-10 text-primary" />
                            </div>
                            <h3 className="text-xl font-semibold">Ready for Analysis</h3>
                            <p className="text-muted-foreground mt-2 max-w-sm">
                                Upload a patient's VCF file (supports GRCh37/38) and select a supported medication to begin the simulation.
                            </p>
                        </Card>
                    )}

                    {isLoading && (
                        <Card className="flex flex-col items-center justify-center p-12 text-center bg-muted/30 border-dashed">
                            <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                            <h3 className="text-xl font-semibold">Processing Genomic Data</h3>
                            <p className="text-muted-foreground mt-2">
                                Scanning VCF markers, matching against CPIC guidelines, and generating AI clinical explanations...
                            </p>
                        </Card>
                    )}

                    {result && (
                        <div className="space-y-6 animate-in fade-in duration-500">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <div>
                                        <CardTitle>Genomic Risk Profile</CardTitle>
                                        <CardDescription>Patient ID: <span className="font-mono text-primary font-semibold">{result.patientId}</span> • Drug: {result.risk.drug} • Gene: {result.risk.gene}</CardDescription>
                                    </div>
                                    <Badge variant="outline" className={`px-4 py-1 text-base capitalize ${getSeverityColor(result.risk.severity)}`}>
                                        {result.risk.risk_label}
                                    </Badge>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-md"><Bot className="w-5 h-5 text-primary" /></div>
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase font-semibold">Phenotype</p>
                                                <p className="font-medium">{result.risk.phenotype}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-md"><Dumbbell className="w-5 h-5 text-primary" /></div>
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase font-semibold">Diplotype</p>
                                                <p className="font-medium">{result.risk.diplotype}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-xs text-muted-foreground uppercase font-semibold">Clinical Action</p>
                                        <p className="text-sm font-medium">{result.risk.action}</p>
                                        <p className="text-xs text-muted-foreground uppercase font-semibold mt-2">Dosing Adjustment</p>
                                        <p className="text-sm font-medium">{result.risk.dosing_adjustment}</p>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-primary/30">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <BrainCircuit className="text-primary" /> AI Clinical Insights
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div>
                                        <h4 className="font-semibold text-sm mb-1 flex items-center gap-2"><Info className="w-4 h-4 text-primary" /> Clinical Summary</h4>
                                        <p className="text-sm text-foreground/80 leading-relaxed">{result.explanation.summary}</p>
                                    </div>

                                    <Separator />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <h4 className="font-semibold text-sm mb-1">Biological Mechanism</h4>
                                            <p className="text-xs text-muted-foreground whitespace-pre-wrap">{result.explanation.biological_mechanism}</p>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-sm mb-1">Clinical Significance</h4>
                                            <p className="text-xs text-muted-foreground whitespace-pre-wrap">{result.explanation.clinical_significance}</p>
                                        </div>
                                    </div>

                                    <Separator />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2 text-primary"><ShieldCheck className="w-4 h-4" /> Safer Alternatives</h4>
                                            <ul className="list-disc list-inside text-xs space-y-1">
                                                {result.explanation.alternative_recommendations.map((alt, idx) => (
                                                    <li key={idx}>{alt}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="bg-muted/50 p-3 rounded-lg">
                                            <h4 className="font-semibold text-xs mb-1 uppercase text-muted-foreground">Guideline Reference</h4>
                                            <p className="text-xs font-mono">{result.explanation.cpic_guideline_reference}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Accordion type="single" collapsible className="w-full">
                                <AccordionItem value="raw-json" className="border rounded-lg px-4 bg-muted/20">
                                    <AccordionTrigger className="hover:no-underline py-3">
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <FileCode className="w-4 h-4 text-muted-foreground" />
                                            See Raw JSON Format
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="relative">
                                            <div className="absolute right-2 top-2 flex gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 w-8 p-0"
                                                    onClick={copyToClipboard}
                                                >
                                                    {isCopied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 w-8 p-0 text-primary"
                                                    onClick={() => exportToJSON(result)}
                                                >
                                                    <Download className="w-4 h-4" />
                                                </Button>
                                            </div>
                                            <pre className="p-4 rounded-md bg-black/90 text-green-400 text-[10px] sm:text-xs overflow-x-auto font-mono max-h-[400px]">
                                                {JSON.stringify(result, null, 2)}
                                            </pre>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>

                            <div className="flex flex-wrap gap-3">
                                <Button variant="default" className="flex-1 md:flex-none shadow-lg" onClick={() => exportToPDF(result)}>
                                    <FileText className="w-4 h-4 mr-2" /> Download Report (PDF)
                                </Button>
                                <Button variant="secondary" className="flex-1 md:flex-none" onClick={() => exportToCSV(result)}>
                                    <Download className="w-4 h-4 mr-2" /> Download CSV
                                </Button>
                                <Button variant="outline" className="flex-1 md:flex-none" onClick={() => exportToJSON(result)}>
                                    <FileCode className="w-4 h-4 mr-2" /> Download JSON
                                </Button>
                            </div>

                            <Alert>
                                <CheckCircle2 className="h-4 w-4" />
                                <AlertTitle>Pharmacogenomic Evidence</AlertTitle>
                                <AlertDescription className="text-xs">
                                    Analysis based on {result.variants.length} detected variant(s) in {result.risk.gene}.
                                    Confidence score: {(result.risk.confidence_score * 100).toFixed(0)}% based on CPIC version 4.1 levels 1A/1B.
                                </AlertDescription>
                            </Alert>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
