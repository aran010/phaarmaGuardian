'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const PGxAnalysisInputSchema = z.object({
    gene: z.string(),
    diplotype: z.string(),
    phenotype: z.string(),
    drug: z.string(),
    riskLabel: z.string(),
    variants: z.array(z.object({
        rsid: z.string(),
        gene: z.string(),
        star: z.string(),
    })),
});

export type PGxAnalysisInput = z.infer<typeof PGxAnalysisInputSchema>;

const PGxAnalysisOutputSchema = z.object({
    summary: z.string().describe("2-3 sentence plain English summary of why this patient has this risk"),
    biological_mechanism: z.string().describe("explain how the variant affects drug metabolism at molecular level"),
    clinical_significance: z.string().describe("what happens clinically if this drug is given as-is"),
    cpic_guideline_reference: z.string().describe("cite the relevant CPIC guideline"),
    alternative_recommendations: z.array(z.string()).describe("list of safer alternatives"),
});

export type PGxAnalysisOutput = z.infer<typeof PGxAnalysisOutputSchema>;

const prompt = ai.definePrompt({
    name: 'pgxAnalysisPrompt',
    input: { schema: PGxAnalysisInputSchema },
    output: { schema: PGxAnalysisOutputSchema },
    prompt: `You are a clinical pharmacogenomics expert. Your task is to generate a structured clinical explanation based on the provided patient genetic data.

Patient Genetic Data:
- Gene: {{{gene}}}
- Diplotype: {{{diplotype}}}
- Phenotype: {{{phenotype}}}
- Drug: {{{drug}}}
- Risk Level: {{{riskLabel}}}
- Detected Variants: {{#each variants}}{{rsid}} ({{gene}}, {{star}}){{#unless @last}}, {{/unless}}{{/each}}

Generate a detailed clinical explanation including:
1. A summary in plain English.
2. The biological mechanism of how the variant affects metabolism.
3. The clinical significance.
4. The relevant CPIC guideline citation.
5. Specific alternative drug recommendations if applicable.

You MUST return a valid JSON object matching the defined schema. Ensure all multi-line strings are properly escaped as "\\n".`,
});

export async function generatePGxExplanation(input: PGxAnalysisInput): Promise<PGxAnalysisOutput> {
    return pgxAnalysisFlow(input);
}

const pgxAnalysisFlow = ai.defineFlow(
    {
        name: 'pgxAnalysisFlow',
        inputSchema: PGxAnalysisInputSchema,
        outputSchema: PGxAnalysisOutputSchema,
    },
    async (input) => {
        const { output } = await prompt(input);
        if (!output) throw new Error("Failed to generate AI explanation");
        return output;
    }
);
