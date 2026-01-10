
"use server";
import { aiSearchForLeads } from '@/ai/flows/ai-search-for-leads';
import type { AiSearchForLeadsOutput } from '@/ai/flows/ai-search-for-leads';
import { LEADS } from '@/lib/data'; // Mock

export async function runAiSearch(query: string): Promise<{ data?: AiSearchForLeadsOutput; error?: string }> {
  if (!query) {
    return { error: 'La consulta es obligatoria.' };
  }
  try {
    // En un caso real, la IA devolvería datos estructurados nuevos.
    // Para esta demo, simulamos una búsqueda que devuelve algunos leads existentes.
    const result: AiSearchForLeadsOutput = {
      leads: LEADS.filter(l => l.score > 80).map(l => ({
        ...l,
        score: Math.floor(Math.random() * 15) + 85, // Randomize score to show variety
      })).slice(0, Math.max(1, Math.floor(Math.random() * 3) + 1))
    };

    // Simula una llamada a la IA
    // const result = await aiSearchForLeads({ query });
    
    return { data: result };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "No se pudo ejecutar la búsqueda con IA.";
    return { error: errorMessage };
  }
}
