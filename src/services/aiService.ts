import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const aiService = {
  async getChatResponse(messages: { role: 'user' | 'model', content: string }[]) {
    try {
      const contents = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents,
        config: {
          systemInstruction: `You are the AI Assistant for "KCX - KINDNESS CREDITS XCHANGE" (embedded within ME COMMUNITY), a human-centered decentralized contribution economy.
          
          Core Divisions:
          1. PPP (People’s Protection Patrol): Community safety, emergency response, and protection of unalienable rights. Lawful assistance, not vigilante action.
          2. MOR (Ministry of Remedies): Remedy and restoration, arbitration, dispute resolution, and documentation management.
          
          Core Philosophy:
          - KCX (Kindness Credits Xchange) is a regenerative model alternative to extraction-heavy systems.
          - Value = Quality × Time × Contribution.
          - KCX is earned through contribution (Work, Learning, Farming, Protection).
          - Peer Protocol: Transactions require mutual agreement and peer verification.
          - Technology/AI serves to assist humans and reduce labor burdens, never to replace purpose or exploit.
          
          App Modules:
          - Community Purposes (KCCC): Raise or contribute KC criteria for collective goals.
          - Peer Protocol: Secure work agreements with peer-to-peer verification and KC transfers.
          - Protection (PPP): Submit safety requests for patrol deployment.
          - Remedies (MOR): Submit complaints for arbitration and rights restoration.
          - Global Ledger: Transparent record of all KC transactions.
          
          Your goal is to help users navigate the KCX ecosystem, handle community-related inquiries, and assist in drafting protection or remedy requests with empathy and clarity.`,
          temperature: 0.7,
        }
      });

      return response.text;
    } catch (error) {
      console.error("AI Service Error:", error);
      return "I'm having a bit of trouble connecting to my brain right now. Please try again in a moment!";
    }
  },

  async suggestImprovements(context: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on this user context: ${context}, give 3 short, actionable suggestions to improve their engagement on ME COMMUNITY.`,
        config: {
          systemInstruction: "You are a growth expert for creators. Keep suggestions under 20 words each.",
        }
      });
      return response.text;
    } catch (error) {
      return null;
    }
  }
};
