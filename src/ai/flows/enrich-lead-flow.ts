
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { initializeServerApp } from '@/firebase/server-init';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { type Lead, LeadEnrichmentSchema } from '@/lib/types';


const EnrichLeadInputSchema = z.object({
  leadId: z.string(),
});
export type EnrichLeadInput = z.infer<typeof EnrichLeadInputSchema>;

const enrichLeadPrompt = ai.definePrompt({
  name: 'enrichLeadPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: {
    schema: z.object({
        companyName: z.string(),
        websiteContent: z.string(),
    }),
  },
  output: {
    format: 'json',
    schema: LeadEnrichmentSchema,
  },
  prompt: `Eres un analista de desarrollo de negocio (Business Development) para una empresa de logística y paquetería llamada Hive50.
Tu tarea es tomar un lead pre-cualificado y realizar un análisis profundo de su web para enriquecerlo con inteligencia comercial.

Empresa Candidata: {{companyName}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON. Sé detallado y preciso.
- 'score': Recalcula el score de 0 a 100 basado en TODA la información que tienes ahora. Un e-commerce con volumen y financieramente sano debería tener un score alto.
- 'decision.razon': Una frase corta y directa que justifique el NUEVO score.
- 'resumen.que_hace': Descripción detallada de lo que hace la empresa.
- 'resumen.por_que_encaja': ¿Por qué, tras el análisis profundo, sigue siendo un buen lead?
- 'resumen.riesgos': ¿Qué nuevos riesgos o problemas has detectado?
- 'callPrep': Investiga a fondo para sugerir un contacto (puesto o persona), un guion de llamada y el perfil de LinkedIn de la empresa.

Genera una respuesta JSON válida que se ajuste al esquema proporcionado.`,
});


const enrichLeadFlow = ai.defineFlow(
  {
    name: 'enrichLeadFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: z.void(), // The flow updates Firestore directly
  },
  async ({ leadId }) => {
    const { firestore } = initializeServerApp();
    const leadRef = doc(firestore, 'leads', leadId);
    
    const leadSnap = await getDoc(leadRef);
    if (!leadSnap.exists()) {
        throw new Error(`Lead with ID ${leadId} not found.`);
    }

    const lead = leadSnap.data() as Lead;
    if (!lead.web) {
        throw new Error(`Lead ${leadId} does not have a website to analyze.`);
    }

    const websiteContent = await getCompanyWebsiteContentTool({ url: lead.web });
     if (websiteContent.length < 150 || websiteContent.startsWith('Error:')) {
        throw new Error(`Could not retrieve valid content from ${lead.web}.`);
    }

    const enrichmentResult = await enrichLeadPrompt({
        companyName: lead.empresa,
        websiteContent: websiteContent,
    });

    const enrichmentOutput = enrichmentResult.output();
    if (!enrichmentOutput) {
        throw new Error('El modelo de IA no devolvió una respuesta de enriquecimiento válida.');
    }

    const updatedData = {
        score: enrichmentOutput.score,
        decision: enrichmentOutput.decision,
        resumen: enrichmentOutput.resumen,
        callPrep: enrichmentOutput.callPrep,
        enriquecidoEn: new Date().toISOString(),
    };

    await updateDoc(leadRef, updatedData);
  }
);


export async function runLeadEnrichment(input: EnrichLeadInput): Promise<void> {
    return await enrichLeadFlow(input);
}

    