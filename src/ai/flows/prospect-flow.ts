
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { PreliminaryAnalysisSchema, type PreliminaryAnalysis, ProspectCandidateSchema, type ProspectCandidate, ProspectOutputSchema, type ProspectOutput } from '@/lib/types';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

const ProspectInputSchema = z.object({
  query: z.string().describe("La descripción en lenguaje natural del perfil de cliente ideal a buscar."),
  region: z.string().describe("La región geográfica para la búsqueda, ej: 'Madrid', 'Toda España'."),
  excludedIds: z.array(z.string()).optional().describe('Una lista de IDs de Google Places para excluir de los resultados.'),
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;


// --- Advanced Filter Lists ---

const institutionalWebsiteHosts = [
  '.gob.es', '.madrid', 'comunidad.madrid', 'madrid.es', 'boe.es', 
  'seg-social.es', 'agencia-tributaria.es', 'red.es', 'camara.es', 
  'mineco.gob.es', 'sepe.es'
];

const institutionalNameKeywords = [
  'confederación', 'asociación', 'federación', 'fundación', 
  'cámara de comercio', 'ayuntamiento', 'comunidad de madrid', 'ministerio',
  'programa', 'ayudas', 'subvenciones', 'kit digital', 'acelerapyme', 
  'cepyme', 'emprende', 'emprendimiento', 'oficina', 'organismo'
];

const b2bServiceNameKeywords = [
  'marketing', 'agencia', 'publicidad', 'consultoría', 'consultores',
  'asesoría', 'gestoría', 'abogado', 'legal', 'informática', 'software',
  'desarrollo web', 'formación', 'academia', 'recursos humanos', 'rrhh',
  'coworking', 'inmobiliaria'
];

const typeBlacklist = {
  institutional: [
    'government_office', 'local_government_office', 'city_hall', 'embassy',
    'police', 'courthouse', 'post_office', 'nonprofit_organization',
    'association', 'organization', 'political_party'
  ],
  b2b: [
    'advertising_agency', 'marketing_agency', 'consultant', 'accounting',
    'law_firm', 'insurance_agency', 'real_estate_agency', 'employment_agency',
    'travel_agency', 'financial_institution', 'bank',
    'freight_forwarding_agency', 'moving_company', 'trucking_company', 'shipping_and_mailing_service'
  ],
  noTarget: [
    'school', 'university', 'hospital', 'doctor', 'pharmacy', 'gym',
    'restaurant', 'bar', 'cafe', 'night_club', 'tourist_attraction'
  ]
};

const typeWhitelist = [
  'warehouse', 'wholesaler', 'manufacturer', 'distribution_service', 'storage', 'ecommerce_service'
];


const preliminaryAnalysisPrompt = ai.definePrompt({
  name: 'preliminaryAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: {
    schema: z.object({
        companyName: z.string(),
        websiteContent: z.string(),
    }),
  },
  output: {
    format: 'json',
    schema: PreliminaryAnalysisSchema.pick({
        parcel_fit: true,
        exclusiones_detectadas: true,
        volumen_proxy_tier: true,
        international_shipping_signal: true,
        gigante_obvio: true,
        why_this_lead: true,
        top_signals: true,
        giant_reason: true
    }),
  },
  prompt: `Eres un analista de negocio para una empresa de logística. Tu tarea es analizar el contenido de la web de una empresa y rellenar un esquema JSON. Sé muy estricto y preciso.

Empresa Candidata: {{companyName}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON.

- parcel_fit: ¿El producto que venden parece compatible con paquetería estándar (menos de 25kg, no industrial, no palets)? Responde 'true', 'false', o 'unknown'.
- exclusiones_detectadas: Basado en el CONTENIDO de la web, ¿detectas ALGUNA de estas palabras o señales?: ADR, mercancía peligrosa, químicos, cadena de frío, refrigerado, palets, FTL, LTL, carga completa, industrial pesado. Responde solo con el valor booleano JSON \`true\` o \`false\` (sin comillas).
- volumen_proxy_tier: Basado en señales indirectas (tamaño de la empresa, ofertas de empleo de almacén, "somos fabricantes", etc.), estima el volumen de envíos. Responde 'high' (parece +50/día), 'medium' (parece 10-50/día), 'low' (parece <10/día), o 'unknown'.
- international_shipping_signal: ¿Hay señales claras de envíos internacionales (múltiples idiomas, políticas de envío a otros países, selector de país/moneda)? Responde 'true', 'false', o 'unknown'.
- gigante_obvio: ¿Es esta empresa un gigante minorista ultra-conocido (ej. Amazon, El Corte Inglés, Zalando, Ikea, Decathlon, Media Markt) que probablemente ya está saturado? Responde solo con el valor booleano JSON \`true\` o \`false\`.
- why_this_lead: En una sola frase concisa en español, justifica por qué este es un buen lead para una empresa de paquetería (ej. "Mayorista de moda con posible venta online.").
- top_signals: Devuelve un array de MÁXIMO 3 strings, con las señales clave más importantes que respaldan tu análisis (ej. ["Venta de moda online", "Tienen página de 'Envíos y Devoluciones'", "Mencionan exportación a Europa."]).
- giant_reason: Si 'gigante_obvio' es true, explica brevemente por qué. Si no, deja este campo vacío.

Genera una respuesta JSON válida.`,
});

function calculatePreliminaryScore(analysis: PreliminaryAnalysis): number {
    if (analysis.exclusiones_detectadas) {
        return 0;
    }
    if (analysis.madrid_operativo === 'false') {
        return 0; // KO si no opera en Madrid
    }

    let score = 0;

    // Madrid Operativo: +10 si es true, +5 si es unknown
    score += analysis.madrid_operativo === 'true' ? 10 : 5;

    // Señal Internacional: +30
    if (analysis.international_shipping_signal === 'true') {
        score += 30;
    } else if (analysis.international_shipping_signal === 'unknown') {
        score += 10;
    }

    // Tier de Volumen: +35
    switch (analysis.volumen_proxy_tier) {
        case 'high': score += 35; break;
        case 'medium': score += 20; break;
        case 'low': score += 5; break;
        case 'unknown': score += 10; break;
    }
    
    // Parcel Fit: +20
    if (analysis.parcel_fit === 'true') {
        score += 20;
    } else if (analysis.parcel_fit === 'unknown') {
        score += 10;
    }

    // Penalización por Gigante Obvio: -30
    if (analysis.gigante_obvio) {
        score -= 30;
    }

    return Math.max(0, Math.min(score, 100)); // Cap score entre 0 y 100
}


function getCandidateStatus(score: number, ko: boolean): 'Cualificado' | 'Dudoso' | 'Descartado' {
    if (ko) return 'Descartado';
    if (score >= 65) return 'Cualificado';
    if (score >= 40) return 'Dudoso';
    return 'Descartado';
}


const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input) => {
    // Stage 1: Discovery - Use clean query
    const initialCandidates = await findCompaniesTool({
        query: input.query,
        region: input.region,
        excludedIds: input.excludedIds,
    });

    let candidates: ProspectCandidate[] = [];
    let rejectedLeads: z.infer<typeof ProspectOutputSchema.shape.report.shape.rejectedLeads.element>[] = [];

    // Stage 2: Filtering and Preliminary Analysis
    for (const candidate of initialCandidates) {
        try {
            let rejectionReason: string | null = null;
            let rejectionDetails: string | null = null;

            // Filter A (Website Domain)
            if (candidate.website) {
                try {
                    const url = new URL(candidate.website);
                    if (institutionalWebsiteHosts.some(host => url.hostname.includes(host))) {
                        rejectionReason = "INSTITUCIONAL";
                        rejectionDetails = `Dominio institucional detectado: ${'\'\'\''}${url.hostname}${'\'\'\''}`;
                    }
                } catch(e) {
                    // ignore invalid url, handled by the tool
                }
            }
            
            // Filter B (Name) - Spanish context
            if (!rejectionReason) {
                const lowerCaseName = candidate.name.toLowerCase();
                if (institutionalNameKeywords.some(keyword => lowerCaseName.includes(keyword))) {
                    rejectionReason = "INSTITUCIONAL_O_ASOCIACION";
                    rejectionDetails = `Palabra clave institucional en el nombre: "${candidate.name}"`;
                } else if (b2bServiceNameKeywords.some(keyword => lowerCaseName.includes(keyword))) {
                    rejectionReason = "SERVICIO_B2B_NO_ENVIOS";
                    rejectionDetails = `Palabra clave de servicio B2B en el nombre: "${candidate.name}"`;
                }
            }

            // Filter C (Types)
            if (!rejectionReason) {
                const isWhitelisted = candidate.types.some(type => typeWhitelist.includes(type));
                if (!isWhitelisted) {
                    if (candidate.types.some(type => typeBlacklist.institutional.includes(type))) {
                        rejectionReason = "TYPE_INSTITUCIONAL";
                        rejectionDetails = `Tipo de negocio institucional: ${candidate.types.join(', ')}`;
                    } else if (candidate.types.some(type => typeBlacklist.b2b.includes(type))) {
                        rejectionReason = "TYPE_SERVICIO_B2B";
                        rejectionDetails = `Tipo de negocio de servicio: ${candidate.types.join(', ')}`;
                    } else if (candidate.types.some(type => typeBlacklist.noTarget.includes(type))) {
                        rejectionReason = "TYPE_NO_TARGET";
                        rejectionDetails = `Tipo de negocio fuera de objetivo: ${candidate.types.join(', ')}`;
                    }
                }
            }

            if (rejectionReason) {
                rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website || undefined,
                    reason: rejectionReason,
                    details: `Name: ${candidate.name} | Website: ${candidate.website || 'N/A'} | Types: ${candidate.types.join(', ')} | Details: ${rejectionDetails}`,
                });
                continue; // Skip to next candidate
            }

            // If candidate survives filters, proceed with analysis
            const madrid_operativo: 'true' | 'false' | 'unknown' = candidate.address ? (candidate.address.toLowerCase().includes('madrid') ? 'true' : 'false') : 'unknown';
            
            let analysis: PreliminaryAnalysis;

            if (candidate.website) {
                const websiteContent = await getCompanyWebsiteContentTool({ url: candidate.website });

                if (websiteContent.length < 150 || websiteContent.startsWith('Error:')) {
                     analysis = {
                        madrid_operativo,
                        parcel_fit: 'unknown',
                        exclusiones_detectadas: false,
                        volumen_proxy_tier: "unknown",
                        international_shipping_signal: 'unknown',
                        gigante_obvio: false,
                        why_this_lead: "No se pudo analizar la web.",
                        top_signals: [],
                     };
                } else {
                    const aiAnalysisResult = await preliminaryAnalysisPrompt({
                        companyName: candidate.name,
                        websiteContent: websiteContent,
                    });

                    const aiOutput = aiAnalysisResult.output;
                    if (!aiOutput) {
                        throw new Error('El modelo de IA no devolvió un análisis válido.');
                    }
                    
                    analysis = {
                        madrid_operativo,
                        ...aiOutput
                    };
                }
            } else {
                 analysis = {
                    madrid_operativo,
                    parcel_fit: 'unknown',
                    exclusiones_detectadas: false,
                    volumen_proxy_tier: "unknown",
                    international_shipping_signal: 'unknown',
                    gigante_obvio: false,
                    why_this_lead: "Sin web para analizar.",
                    top_signals: [],
                 };
            }
            
            const preliminaryScore = calculatePreliminaryScore(analysis);
            const status = getCandidateStatus(preliminaryScore, analysis.exclusiones_detectadas);

            const prospectCandidate: ProspectCandidate = {
              id: candidate.id,
              empresa: candidate.name,
              web: candidate.website,
              preliminaryScore,
              status,
              analysis,
              address: candidate.address,
              phone: candidate.phone,
              mapsUrl: candidate.mapsUrl,
              types: candidate.types,
              businessStatus: candidate.businessStatus,
              rating: candidate.rating,
              userRatingCount: candidate.userRatingCount,
            }

            if (status === 'Descartado') {
                 rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website || undefined,
                    reason: analysis.exclusiones_detectadas ? 'Criterio de Exclusión (IA)' : `Score bajo (${preliminaryScore})`,
                    details: `Score: ${preliminaryScore}. Madrid: ${analysis.madrid_operativo}, Parcel Fit: ${analysis.parcel_fit}, Internacional: ${analysis.international_shipping_signal}, Volumen: ${analysis.volumen_proxy_tier}`,
                });
            } else {
              candidates.push(prospectCandidate);
            }
            
        } catch (error: any) {
            console.error(`[prospectLeadsFlow] Error processing candidate ${candidate.name}:`, error);
            rejectedLeads.push({
                companyName: candidate.name,
                websiteUrl: candidate.website || undefined,
                reason: 'Error durante el análisis del agente',
                details: error.message || String(error),
            });
        }
    }

    const qualifiedCount = candidates.filter(c => c.status === 'Cualificado').length;
    const doubtfulCount = candidates.filter(c => c.status === 'Dudoso').length;
    
    return {
        candidates: candidates.sort((a, b) => b.preliminaryScore - a.preliminaryScore),
        report: {
            candidateCount: initialCandidates.length,
            qualifiedCount: qualifiedCount,
            doubtfulCount: doubtfulCount,
            rejectedCount: rejectedLeads.length,
            rejectedLeads: rejectedLeads,
        },
    };
  }
);

// Wrapper function to be exported
export async function prospectLeads(input: ProspectInput): Promise<ProspectOutput> {
    return await prospectLeadsFlow(input);
}
