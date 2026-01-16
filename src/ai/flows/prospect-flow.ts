
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { PreliminaryAnalysisSchema, type PreliminaryAnalysis, ProspectCandidateSchema, type ProspectCandidate, ProspectOutputSchema, type ProspectOutput } from '@/lib/types';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

const ProspectInputSchema = z.object({
  query: z.string().describe("La descripción en lenguaje natural del perfil de cliente ideal a buscar."),
  region: z.string().describe("La región geográfica para la búsqueda, ej: 'Madrid', 'Toda España'."),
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
  tools: [],
  input: {
    schema: z.object({
        companyName: z.string(),
        websiteContent: z.string(),
        companyTypes: z.string(), // FIX: Changed to string to fix jsonStringify error
    }),
  },
  output: {
    format: 'json',
    schema: z.object({
        parcel_fit: PreliminaryAnalysisSchema.shape.parcel_fit,
        internacional: PreliminaryAnalysisSchema.shape.internacional,
        exclusiones_detectadas: PreliminaryAnalysisSchema.shape.exclusiones_detectadas,
    })
  },
  prompt: `Eres un analista de negocio para una empresa de logística. Tu única tarea es realizar un análisis preliminar y rápido del contenido de la web de una empresa y sus tipos de negocio para responder a 3 preguntas clave.

Empresa Candidata: {{companyName}}
Tipos de Negocio: {{companyTypes}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON. Sé estricto y preciso.
- parcel_fit: ¿El producto que venden parece compatible con paquetería estándar (menos de 25kg, no industrial, no palets)? ('true', 'false', 'unknown').
- internacional: ¿Hay alguna evidencia (idiomas, envíos a otros países) de actividad internacional? ('true', 'false', 'unknown').
- exclusiones_detectadas: Basado en el CONTENIDO de la web, ¿detectas ALGUNA de estas palabras o señales?: ADR, mercancía peligrosa, químicos, cadena de frío, refrigerado, palets, FTL, LTL, carga completa, industrial pesado. Responde solo con el valor booleano JSON \`true\` o \`false\` (sin comillas).
Genera una respuesta JSON válida.`,
});

function calculatePreliminaryScore(analysis: PreliminaryAnalysis): number {
    if (analysis.exclusiones_detectadas) {
        return 0;
    }

    let score = 0;

    // Madrid (0–40)
    if (analysis.madrid_operativo === 'true') {
        score += 40;
    } else if (analysis.madrid_operativo === 'unknown') {
        score += 15;
    }

    // Compatible paquetería estándar (0–45)
    if (analysis.parcel_fit === 'true') {
        score += 45;
    } else if (analysis.parcel_fit === 'unknown') {
        score += 20;
    }

    // Internacional (0–15)
    if (analysis.internacional === 'true') {
        score += 15;
    }

    return Math.min(score, 100); // Cap at 100
}

function getCandidateStatus(score: number, ko: boolean): 'Cualificado' | 'Dudoso' | 'Descartado' {
    if (ko) return 'Descartado';
    if (score >= 65) return 'Cualificado';
    if (score >= 50) return 'Dudoso';
    return 'Descartado';
}


const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input) => {
    // Stage 1: Discovery - Use clean query, no "pymes" prefix
    const initialCandidates = await findCompaniesTool({
        query: input.query,
        region: input.region,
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
                        rejectionDetails = `Dominio institucional detectado: ${url.hostname}`;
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
            let madrid_operativo: 'true' | 'false' | 'unknown' = 'unknown';
            if (candidate.address) {
                madrid_operativo = candidate.address.toLowerCase().includes('madrid') ? 'true' : 'false';
            }
            
            let analysis: PreliminaryAnalysis;

            if (candidate.website) {
                const websiteContent = await getCompanyWebsiteContentTool({ url: candidate.website });

                if (websiteContent.length < 150 || websiteContent.startsWith('Error:')) {
                     analysis = {
                        madrid_operativo,
                        parcel_fit: 'unknown',
                        internacional: 'unknown',
                        exclusiones_detectadas: false,
                     };
                } else {
                    const aiAnalysisResult = await preliminaryAnalysisPrompt({
                        companyName: candidate.name,
                        websiteContent: websiteContent,
                        companyTypes: JSON.stringify(candidate.types) // FIX: Pass stringified JSON
                    });

                    const aiOutput = aiAnalysisResult.output;
                    if (!aiOutput) {
                        throw new Error('El modelo de IA no devolvió un análisis válido.');
                    }

                    analysis = {
                        madrid_operativo,
                        parcel_fit: aiOutput.parcel_fit,
                        internacional: aiOutput.internacional,
                        exclusiones_detectadas: aiOutput.exclusiones_detectadas,
                    };
                }
            } else {
                 analysis = {
                    madrid_operativo,
                    parcel_fit: 'unknown',
                    internacional: 'unknown',
                    exclusiones_detectadas: false,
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
                    details: `Score: ${preliminaryScore}. Madrid: ${analysis.madrid_operativo}, Parcel Fit: ${analysis.parcel_fit}, Internacional: ${analysis.internacional}, Exclusiones: ${analysis.exclusiones_detectadas}`,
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
