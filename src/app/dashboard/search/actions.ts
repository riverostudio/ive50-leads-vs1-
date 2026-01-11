
'use server';

import { aiSearchForLeads, type AiSearchForLeadsOutput, type Lead as AiLead } from '@/ai/flows/ai-search-for-leads';
import { initializeFirebase } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection } from 'firebase/firestore';
import type { Lead } from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';


export async function runAiSearch(query: string): Promise<{ data?: AiSearchForLeadsOutput; error?: string }> {
  // Temporarily disabled as requested. Return an empty array.
  if (true) {
    return { data: { leads: [] } };
  }

  try {
    const result = await aiSearchForLeads({ query });
    
    // Asynchronously save leads to Firestore without blocking the UI response
    if (result.leads && result.leads.length > 0) {
        const { firestore } = initializeFirebase();
        const leadsCollection = collection(firestore, 'leads');

        result.leads.forEach(lead => {
            const newLead: Omit<Lead, 'id'> & { id?: string } = {
                ...(lead as AiLead),
                etapa: 'Nuevo',
                // Default values for fields not provided by AI search
                direccion: lead.zona,
                coordenadas: { lat: 40.416775, lng: -3.703790 }, // Default to Madrid center, can be geocoded later
                decision: {
                    razon: lead.analisisIA,
                    confianza: 'Media'
                },
                resumen: {
                    que_hace: 'Análisis pendiente.',
                    por_que_encaja: lead.analisisIA,
                    riesgos: 'Análisis pendiente.'
                },
                icpFit: {
                    madrid_operativo: 'unknown',
                    internacional: 'unknown',
                    parcel_fit: 'unknown',
                    volumen_estimado: 'unknown',
                    exclusiones_detectadas: false,
                    gigante_obvio: false,
                },
                evidencias: {},
                logistica: {
                    volumen_estimado_tier: 'unknown',
                    tipo_cliente: 'B2C',
                    destino_probable: 'Análisis pendiente.',
                    producto_probable: 'Análisis pendiente.',
                },
                callPrep: {
                    contacto_sugerido: 'Análisis pendiente.',
                    guion: 'Análisis pendiente.'
                },
                id: uuidv4()
            };
            // We don't await this so the UI can update quickly
            addDocumentNonBlocking(leadsCollection, newLead);
        });
    }

    return { data: result };
  } catch (error) {
    console.error('AI search error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during the AI search.';
    return { error: errorMessage };
  }
}
