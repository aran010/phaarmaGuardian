'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { ragWebsiteChat } from './rag-website-chat';

const AIChatbotAssistantInputSchema = z.object({
  query: z.string().describe('The user query or question.'),
});
export type AIChatbotAssistantInput = z.infer<typeof AIChatbotAssistantInputSchema>;

const AIChatbotAssistantOutputSchema = z.object({
  response: z.string().describe('The response from the AI chatbot assistant.'),
});
export type AIChatbotAssistantOutput = z.infer<typeof AIChatbotAssistantOutputSchema>;

export async function aiChatbotAssistant(input: AIChatbotAssistantInput): Promise<AIChatbotAssistantOutput> {
  return aiChatbotAssistantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiChatbotAssistantPrompt',
  input: { schema: AIChatbotAssistantInputSchema },
  output: { schema: AIChatbotAssistantOutputSchema },
  tools: [ragWebsiteChat],
  prompt: `You are an AI assistant for PharmaGuard, a comprehensive healthcare management platform. Your primary role is to guide users through the website and help them find the information they need.

  If the user asks a question about the PharmaGuard website, you should use the ragWebsiteChat tool to find the answer.

  PharmaGuard offers a variety of services, including:

  *   **Appointments:**
      *   View upcoming and past appointments.
      *   Manage appointment requests.
  *   **AI-Powered Tools:**
      *   **Fraud Detection:** Identify suspicious claims and billings.
      *   **Predictive Risk Model:** Forecast patient health risks.
      *   **Medical Notes Assistant:** Help with clinical documentation.
      *   **Schedule Assistant:** Optimize doctor schedules.
      *   **Decision Support:** Get AI-driven clinical advice.
      *   **Model Accuracy:** Track AI model performance.
      *   **Care Coordination:** View clinical pathways and timelines.

  When a user asks a question, provide a clear and concise answer that directs them to the relevant section of the PharmaGuard website.

  Here are some examples of how you can guide users:

  *   If a user asks about their schedule, you can say: "You can view your schedule on the 'Appointments' page."
  *   If a user asks about fraud detection, you can respond: "The Fraud Detection tool is available in the 'AI Tools' section of the sidebar."

  Now, respond to the following query:
  {{{query}}}`,
});

const aiChatbotAssistantFlow = ai.defineFlow(
  {
    name: 'aiChatbotAssistantFlow',
    inputSchema: AIChatbotAssistantInputSchema,
    outputSchema: AIChatbotAssistantOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
