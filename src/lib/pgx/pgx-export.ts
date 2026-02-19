import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { RiskData } from './risk-engine';
import { PGxAnalysisOutput } from '@/ai/flows/ai-pharmacogenomics-analysis';

interface ExportData {
    patientId: string;
    risk: RiskData;
    explanation: PGxAnalysisOutput;
    variants: any[];
}

const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);
};

export const exportToCSV = (data: ExportData) => {
    if (!data) return;

    const { patientId, risk, explanation, variants } = data;
    const rows = [
        ['PharmaGuard Analysis Report'],
        ['Patient ID', patientId],
        ['Date', new Date().toLocaleDateString()],
        ['Drug', risk.drug || 'Unknown'],
        ['Risk Level', risk.risk_label || 'Unknown'],
        ['Confidence', `${((risk.confidence_score || 0) * 100).toFixed(0)}%`],
        ['Gene', risk.gene || 'Unknown'],
        ['Diplotype', risk.diplotype || 'Unknown'],
        ['Phenotype', risk.phenotype || 'Unknown'],
        [],
        ['Cloud Clinical Insights (AI Generated)'],
        ['Summary', explanation.summary || ''],
        ['Biological Mechanism', explanation.biological_mechanism || ''],
        ['Clinical Significance', explanation.clinical_significance || ''],
        ['CPIC Guideline Reference', explanation.cpic_guideline_reference || ''],
        [],
        ['Clinical Recommendation (CPIC)'],
        ['Action', risk.action || ''],
        ['Dosing Adjustment', risk.dosing_adjustment || ''],
        ['Monitoring', risk.monitoring || ''],
        [],
        ['Detected Variants'],
        ['rsID', 'Gene', 'Star Allele']
    ];

    variants.forEach(v => {
        rows.push([v.rsid || '', v.gene || '', v.star || '']);
    });

    const csvContent = rows.map(e => e.map(cell => `"${(cell || '').toString().replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const sanitizedDrug = (risk.drug || 'drug').toLowerCase().replace(/[^a-z0-9]/g, '_');
    triggerDownload(blob, `report_${patientId}_${sanitizedDrug}.csv`);
};

export const exportToJSON = (data: ExportData) => {
    if (!data) return;
    const { patientId, risk } = data;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const sanitizedDrug = (risk.drug || 'drug').toLowerCase().replace(/[^a-z0-9]/g, '_');
    triggerDownload(blob, `report_${patientId}_${sanitizedDrug}.json`);
};

export const exportToPDF = (data: ExportData) => {
    if (!data) return;

    try {
        const doc = new jsPDF();
        const { patientId, risk, explanation, variants } = data;

        // Set color based on risk
        let riskColor: [number, number, number] = [107, 114, 128]; // Grey
        const label = risk.risk_label || 'Unknown';
        if (label === 'Toxic') riskColor = [239, 68, 68]; // Red
        else if (label === 'Adjust Dosage') riskColor = [234, 179, 8]; // Yellow
        else if (label === 'Safe') riskColor = [34, 197, 94]; // Green
        else if (label === 'Ineffective') riskColor = [249, 115, 22]; // Orange

        // Header
        doc.setFillColor(245, 245, 245);
        doc.rect(0, 0, 210, 40, 'F');
        doc.setFontSize(22);
        doc.setTextColor(30, 30, 30);
        doc.text('PharmaGuard', 15, 20);
        doc.setFontSize(12);
        doc.setTextColor(100, 100, 100);
        doc.text('Pharmacogenomics Analysis Report', 15, 28);

        // Metadata
        doc.setFontSize(10);
        doc.setTextColor(50, 50, 50);
        doc.text(`Patient ID: ${patientId}`, 150, 20, { align: 'right' });
        doc.text(`Date: ${new Date().toLocaleDateString()}`, 150, 26, { align: 'right' });

        let y = 55;

        // Risk Banner
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text(`Genomic Risk Profile for: ${risk.drug || 'Unknown'}`, 15, y);

        y += 8;
        doc.setFillColor(...riskColor);
        doc.rect(15, y, 180, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(12);
        doc.text(`RISK LEVEL: ${label.toUpperCase()}`, 105, y + 8, { align: 'center' });

        y += 20;

        // Profile Table
        autoTable(doc, {
            startY: y,
            head: [['Gene', 'Diplotype', 'Phenotype', 'Confidence']],
            body: [[
                risk.gene || '',
                risk.diplotype || '',
                risk.phenotype || '',
                `${((risk.confidence_score || 0) * 100).toFixed(0)}%`
            ]],
            theme: 'grid',
            headStyles: { fillColor: [50, 50, 50] },
            styles: { fontSize: 10 }
        });

        y = (doc as any).lastAutoTable?.finalY || (y + 30);
        y += 15;

        // AI Insights
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text('AI Clinical Insights', 15, y);
        y += 8;

        doc.setFontSize(10);
        doc.setTextColor(50, 50, 50);
        const summaryLines = doc.splitTextToSize(`Summary: ${explanation.summary || 'N/A'}`, 180);
        doc.text(summaryLines, 15, y);
        y += summaryLines.length * 5 + 5;

        const mechanismLines = doc.splitTextToSize(`Mechanism: ${explanation.biological_mechanism || 'N/A'}`, 180);
        doc.text(mechanismLines, 15, y);
        y += mechanismLines.length * 5 + 8;

        // Clinical Recommendation (CPIC)
        if (y > 220) { doc.addPage(); y = 20; }

        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text('Clinical Recommendation (CPIC Guidelines)', 15, y);
        y += 5;

        autoTable(doc, {
            startY: y,
            body: [
                ['Action', risk.action || 'N/A'],
                ['Dosing Adjustment', risk.dosing_adjustment || 'N/A'],
                ['Monitoring', risk.monitoring || 'N/A']
            ],
            theme: 'plain',
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50 }, 1: { cellWidth: 'auto' } }
        });

        y = (doc as any).lastAutoTable?.finalY || (y + 30);
        y += 15;

        // Detected Variants
        if (variants && variants.length > 0) {
            if (y > 230) { doc.addPage(); y = 20; }
            doc.setFontSize(14);
            doc.text('Detected Genetic Variants', 15, y);
            y += 5;

            const variantRows = variants.map(v => [v.rsid || '', v.gene || '', v.star || '']);
            autoTable(doc, {
                startY: y,
                head: [['rsID', 'Gene', 'Star Allele']],
                body: variantRows,
                theme: 'striped',
                headStyles: { fillColor: [100, 100, 100] }
            });
        }

        // Disclaimer
        const disclaimer = "Disclaimer: This report is generated by PharmaGuard and is for research purposes only. Not a substitute for professional medical advice.";
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(disclaimer, 105, 285, { align: 'center', maxWidth: 180 });

        const sanitizedDrug = (risk.drug || 'drug').toLowerCase().replace(/[^a-z0-9]/g, '_');
        doc.save(`report_${patientId}_${sanitizedDrug}.pdf`);
    } catch (err) {
        console.error('PDF export error:', err);
    }
};
