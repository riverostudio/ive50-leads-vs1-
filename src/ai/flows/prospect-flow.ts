
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

// --- Schemas for This Flow (moved from old types.ts) ---

const PreliminaryAnalysisSchema = z.object({
  madrid_operativo: z.enum(['true', 'false', 'unknown']),
  parcel_fit: z.enum(['true', 'false', 'unknown']),
  exclusiones_detectadas: z.boolean(),
  international_shipping_signal: z.enum(['true', 'false', 'unknown']),
  contactabilidad: z.boolean(),
  volumen_estimado_tier: z.enum(['bajo', 'medio', 'alto', 'unknown']),
  tipo_cliente: z.enum(['B2C', 'B2B', 'Mixto', 'unknown']),
  why_this_lead: z.string(),
  evidence: z.object({
    snippet: z.string(),
    url: z.string(),
  }).optional(),
  gigante_obvio: z.boolean().optional(),
});
type PreliminaryAnalysis = z.infer<typeof PreliminaryAnalysisSchema>;

const ProspectCandidateSchema = z.object({
    id: z.string(),
    empresa: z.string(),
    web: z.string().nullable(),
    preliminaryScore: z.number(),
    status: z.enum(['Cualificado', 'Dudoso', 'Descartado']),
    analysis: PreliminaryAnalysisSchema,
    address: z.string().nullable(),
    phone: z.string().nullable(),
    mapsUrl: z.string().nullable(),
    types: z.array(z.string()).optional(),
    businessStatus: z.string().nullable(),
    rating: z.number().nullable(),
    userRatingCount: z.number().nullable(),
});
type ProspectCandidate = z.infer<typeof ProspectCandidateSchema>;

const ProspectInputSchema = z.object({
  query: z.string(),
  region: z.string(),
  excludedIds: z.array(z.string()).optional(),
  previousCandidates: z.array(ProspectCandidateSchema).optional(),
});
type ProspectInput = z.infer<typeof ProspectInputSchema>;

const ProspectOutputSchema = z.object({
    candidates: z.array(ProspectCandidateSchema),
    report: z.object({
        candidateCount: z.number(),
        qualifiedCount: z.number(),
        doubtfulCount: z.number(),
        rejectedCount: z.number(),
        rejectedLeads: z.array(z.object({
            companyName: z.string(),
            websiteUrl: z.string().optional(),
            reason: z.string(),
            details: z.string().optional(),
        })),
    }),
    suggestions: z.object({
        reasoning: z.string(),
        queries: z.array(z.string()),
    }).optional(),
});
type ProspectOutput = z.infer<typeof ProspectOutputSchema>;


// --- Helper Functions for Micro-Investigation ---

const findKeyPages = (html: string, baseUrl: string): { contactUrl?: string; shippingUrl?: string } => {
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*?>(.*?)<\/a>/gi;
    let match;
    const links = [];
    while ((match = linkRegex.exec(html)) !== null) {
        links.push({ href: match[2], text: match[3] });
    }

    const contactKeywords = ['contact', 'contacto', 'sobre', 'about', 'empresa', 'company'];
    const shippingKeywords = ['shipping', 'envio', 'return', 'devolucion', 'entrega', 'delivery', 'logistica'];

    let contactUrl: string | undefined;
    let shippingUrl: string | undefined;

    for (const link of links) {
        const lowerLink = (link.href + link.text).toLowerCase();
        if (!contactUrl && contactKeywords.some(kw => lowerLink.includes(kw))) {
            try {
                contactUrl = new URL(link.href, baseUrl).href;
            } catch (e) { /* ignore invalid urls */ }
        }
        if (!shippingUrl && shippingKeywords.some(kw => lowerLink.includes(kw))) {
            try {
                shippingUrl = new URL(link.href, baseUrl).href;
            } catch (e) { /* ignore invalid urls */ }
        }
        if (contactUrl && shippingUrl) break;
    }
    
    return { contactUrl, shippingUrl };
};

const extractEmails = (text: string): string[] => {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return text.match(emailRegex) || [];
}

const extractPhones = (text: string): string[] => {
    // Regex to find phone numbers in various formats
    const phoneRegex = /(?:(?:\+?(\d{1,3}))?[\s.-]?)?(?:(?:\((\d{3})\)|(\d{3}))[\s.-]?)?(\d{3})[\s.-]?(\d{4})/g;
    return text.match(phoneRegex) || [];
}

const exclusionKeywords = ['ADR', 'mercancía peligrosa', 'químicos', 'cadena de frío', 'refrigerado', 'palets', 'FTL', 'LTL', 'carga completa', 'industrial pesado'];

// --- Advanced Filter Lists (remain the same) ---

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

const rejectionReasonMap: Record<string, string> = {
  "INSTITUCIONAL": "Dominio institucional",
  "INSTITUCIONAL_O_ASOCIACION": "Palabra clave institucional en nombre",
  "SERVICIO_B2B_NO_ENVIOS": "Servicio B2B en nombre",
  "TYPE_INSTITUCIONAL": "Tipo de negocio institucional",
  "TYPE_SERVICIO_B2B": "Tipo de negocio de servicios",
  "TYPE_NO_TARGET": "Tipo de negocio fuera de objetivo",
};


// --- New Prompts ---

const refineSearchQueryPrompt = ai.definePrompt({
    name: 'refineSearchQueryPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: {
        schema: z.object({
            originalQuery: z.string(),
            goodExamples: z.array(z.object({ name: z.string(), types: z.array(z.string()) })),
            badExamples: z.array(z.object({ name: z.string(), types: z.array(z.string()) })),
        })
    },
    output: {
        format: 'json',
        schema: z.object({
            evolvedQuery: z.string().describe("La nueva y mejorada consulta de búsqueda para Google Places, en español."),
            reasoning: z.string().describe("Una breve explicación en español de por qué se ha modificado la consulta.")
        })
    },
    prompt: `Eres un experto en optimizar búsquedas para Google Places API. Tu tarea es refinar una consulta de búsqueda basándote en ejemplos de buenos y malos resultados de la búsqueda anterior.

Consulta Original: "{{originalQuery}}"

Buenos Ejemplos (los que queremos encontrar más):
{{#each goodExamples}}
- Nombre: "{{name}}", Tipos: {{#if types}}{{#each types}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}N/A{{/if}}
{{/each}}

Malos Ejemplos (los que queremos evitar):
{{#each badExamples}}
- Nombre: "{{name}}", Tipos: {{#if types}}{{#each types}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}N/A{{/if}}
{{/each}}

Analiza los patrones. ¿Qué tipos o palabras clave tienen en común los buenos ejemplos? ¿Y los malos?
Genera una 'evolvedQuery' que sea más específica. Usa términos de inclusión y exclusión (con un guion, ej: -consultoría) para mejorar la precisión.
La nueva consulta debe estar en español y ser concisa.
Devuelve solo un objeto JSON con 'evolvedQuery' y 'reasoning'.`
});

const suggestNewQueriesPrompt = ai.definePrompt({
    name: 'suggestNewQueriesPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: { schema: z.object({ originalQuery: z.string() }) },
    output: {
        format: 'json',
        schema: z.object({
            reasoning: z.string().describe("Breve explicación de por qué la búsqueda pudo fallar (ej: demasiado específica, términos ambiguos)."),
            queries: z.array(z.string()).describe("Tres nuevas y diferentes sugerencias de búsqueda en español para ayudar al usuario a encontrar resultados.")
        })
    },
    prompt: `Actúa como un experto en optimización de búsquedas para Google Places API. Un usuario no ha encontrado resultados para la consulta: "{{originalQuery}}".
Tu tarea es analizar por qué la consulta pudo haber fallado y ofrecer ayuda.

1.  **Analiza la Consulta:** ¿Es demasiado específica? ¿Usa jerga? ¿Podría ser ambigua?
2.  **Genera un Razonamiento:** Escribe una breve y útil explicación para el usuario sobre por qué su búsqueda podría no estar dando resultados.
3.  **Crea 3 Sugerencias:** Basado en tu análisis, genera tres consultas de búsqueda alternativas. Estas deben ser más amplias, usar sinónimos o enfocar el problema desde un ángulo diferente. Por ejemplo, si la búsqueda era "tiendas de zapatillas veganas en Getafe", una sugerencia podría ser "tiendas de moda sostenible en Madrid Sur".

Devuelve solo un objeto JSON con las claves 'reasoning' y 'queries'.`
});


const preliminaryAnalysisPrompt = ai.definePrompt({
  name: 'preliminaryAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: {
    schema: z.object({
        companyName: z.string(),
        homepageUrl: z.string(),
        homepageText: z.string(),
        contactPageText: z.string().optional(),
        shippingPageText: z.string().optional(),
        foundEmails: z.array(z.string()),
        foundPhones: z.array(z.string()),
        detectedKeywords: z.array(z.string()),
    }),
  },
  output: {
    format: 'json',
    schema: PreliminaryAnalysisSchema,
  },
  prompt: `You are a business analyst for a logistics company. Your task is to analyze pre-processed information from a company's website and fill out a JSON schema.

**CONTEXT**
- Company Name: {{companyName}}
- Homepage URL: {{homepageUrl}}
- Homepage Text (truncated):
"""
{{homepageText}}
"""
{{#if contactPageText}}
- Contact Page Text (truncated):
"""
{{contactPageText}}
"""
{{/if}}
{{#if shippingPageText}}
- Shipping/Returns Page Text (truncated):
"""
{{shippingPageText}}
"""
{{/if}}

**PRE-EXTRACTED DATA**
- Found Emails: {{#if foundEmails}}{{#each foundEmails}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}None{{/if}}
- Found Phones: {{#if foundPhones}}{{#each foundPhones}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}None{{/if}}
- Detected Exclusion Keywords: {{#if detectedKeywords}}{{#each detectedKeywords}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{else}}None{{/if}}

**YOUR TASK**
Based ONLY on the provided context and data, fill out ALL fields in the JSON schema.
- 'madrid_operativo': Does the text mention Madrid addresses or operations?
- 'parcel_fit': Does the product seem compatible with standard parcel shipping (under 25kg, not industrial)?
- 'exclusiones_detectadas': Should be true if 'Detected Exclusion Keywords' is not empty.
- 'international_shipping_signal': Are there clear signs of international shipping (mentions of other countries, languages, currencies)?
- 'contactabilidad': Should be true if 'Found Emails' or 'Found Phones' is not empty.
- 'volumen_estimado_tier': Based on the text (e.g., "wholesale", "distribution", "e-commerce scale"), estimate the volume tier ('bajo', 'medio', 'alto', 'unknown').
- 'tipo_cliente': Based on the text, determine the customer type ('B2C', 'B2B', 'Mixto', 'unknown').
- 'why_this_lead': A concise justification for the lead's potential.
- 'evidence': Provide a 'snippet' (an exact quote) and its source 'url' that best supports your 'why_this_lead' justification. If no single strong evidence, you can omit this field.
- 'gigante_obvio': Is this a giant, well-known company (e.g., Zara, Coca-Cola)?

Generate a valid JSON response.`,
});

function calculatePreliminaryScore(analysis: PreliminaryAnalysis): number {
    if (analysis.exclusiones_detectadas) {
        return 0;
    }
    if (analysis.madrid_operativo === 'false') {
        return 0; // KO si no opera en Madrid
    }

    let score = 0;

    // --- Core Signals ---
    // International signal is the most important factor.
    if (analysis.international_shipping_signal === 'true') {
        score += 35; // Increased from 30
    }
    
    // Parcel fit is crucial.
    if (analysis.parcel_fit === 'true') {
        score += 20;
    }

    // --- Supporting Signals ---
    // High volume is a strong indicator of a valuable lead.
    if (analysis.volumen_estimado_tier === 'alto') {
        score += 15;
    } else if (analysis.volumen_estimado_tier === 'medio') {
        score += 5;
    }

    // Operating in Madrid is a baseline requirement, but being confirmed is a plus.
    if (analysis.madrid_operativo === 'true') {
        score += 10;
    }

    // Contactability increases the lead's actionability.
    if (analysis.contactabilidad) {
        score += 5; // Reduced slightly to prioritize business model fit
    }

    // --- Final Scaling ---
    // We adjust the multiplier to ensure the score spreads well across the 0-100 range
    // with the new, stricter criteria (no points for 'unknown').
    return Math.max(0, Math.min(Math.floor(score * 1.15), 100));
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
    let effectiveQuery = input.query;

    // Stage 0: Evolve Query if previous candidates are provided
    if (input.previousCandidates && input.previousCandidates.length > 0) {
        const goodExamples = input.previousCandidates.filter(c => c.status === 'Cualificado' || c.status === 'Dudoso').map(c => ({ name: c.empresa, types: c.types || [] }));
        const badExamples = input.previousCandidates.filter(c => c.status === 'Descartado').map(c => ({ name: c.empresa, types: c.types || [] }));

        if (goodExamples.length > 0) {
            try {
                const refinementResult = await refineSearchQueryPrompt({
                    originalQuery: input.query,
                    goodExamples,
                    badExamples
                });
                if (refinementResult.output) {
                    effectiveQuery = refinementResult.output.evolvedQuery;
                    console.log(`[prospectLeadsFlow] Evolved Query: ${effectiveQuery}. Reason: ${refinementResult.output.reasoning}`);
                }
            } catch(e) {
                console.error('[prospectLeadsFlow] Error refining search query, falling back to original.', e);
                // fallback to original query if refinement fails
            }
        }
    }

    // Stage 1: Discovery. Let the wrapper function handle catastrophic errors.
    const initialCandidates = await findCompaniesTool({
        query: effectiveQuery,
        region: input.region,
        excludedIds: input.excludedIds,
    });


    // Handle case where no new candidates are found
    if (initialCandidates.length === 0) {
        const suggestionResult = await suggestNewQueriesPrompt({ originalQuery: effectiveQuery });
        return {
            candidates: [],
            report: {
                candidateCount: 0,
                qualifiedCount: 0,
                doubtfulCount: 0,
                rejectedCount: 0,
                rejectedLeads: [],
            },
            suggestions: suggestionResult.output ? {
                reasoning: suggestionResult.output.reasoning,
                queries: suggestionResult.output.queries,
            } : undefined,
        };
    }


    let candidates: ProspectCandidate[] = [];
    let rejectedLeads: z.infer<typeof ProspectOutputSchema.shape.report.shape.rejectedLeads.element>[] = [];

    // Stage 2: Filtering and Micro-Investigation
    for (const candidate of initialCandidates) {
        try {
            let rejectionReason: string | null = null;
            let rejectionDetails: string | null = null;

            // Pre-analysis filters (remain the same)
            if (candidate.website) {
                try {
                    const url = new URL(candidate.website);
                    if (institutionalWebsiteHosts.some(host => url.hostname.includes(host))) {
                        rejectionReason = "INSTITUCIONAL";
                        rejectionDetails = `Dominio institucional detectado: "${url.hostname}"`;
                    }
                } catch(e) { /* ignore */ }
            }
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
            if (!rejectionReason) {
                const isWhitelisted = candidate.types.some(type => typeWhitelist.includes(type));
                if (!isWhitelisted) {
                    if (candidate.types.some(type => typeBlacklist.institutional.includes(type))) {
                        rejectionReason = "TYPE_INSTITUCIONAL";
                    } else if (candidate.types.some(type => typeBlacklist.b2b.includes(type))) {
                        rejectionReason = "TYPE_SERVICIO_B2B";
                    } else if (candidate.types.some(type => typeBlacklist.noTarget.includes(type))) {
                        rejectionReason = "TYPE_NO_TARGET";
                    }
                     if (rejectionReason) {
                        rejectionDetails = `Tipo de negocio: ${candidate.types.join(', ')}`;
                     }
                }
            }

            if (rejectionReason) {
                rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website || undefined,
                    reason: rejectionReasonMap[rejectionReason] || rejectionReason,
                    details: rejectionDetails,
                });
                continue;
            }

            // --- Micro-Investigation Stage ---
            let analysis: PreliminaryAnalysis;
            const madrid_operativo: 'true' | 'false' | 'unknown' = candidate.address ? (candidate.address.toLowerCase().includes('madrid') ? 'true' : 'false') : 'unknown';

            if (candidate.website) {
                let consolidatedText = '';
                let consolidatedHtml = '';
                let contactPageText: string | undefined;
                let shippingPageText: string | undefined;

                // 1. Scrape Homepage
                const homepageResult = await getCompanyWebsiteContentTool({ url: candidate.website });
                
                if (homepageResult.textContent.startsWith('Error:')) {
                     throw new Error(`Error scraping homepage: ${homepageResult.textContent}`);
                }

                consolidatedText += homepageResult.textContent + ' ';
                consolidatedHtml += homepageResult.rawHtml + ' ';
                
                // 2. Find and scrape key pages
                const { contactUrl, shippingUrl } = findKeyPages(homepageResult.rawHtml, candidate.website);
                
                if (contactUrl) {
                    const contactPageResult = await getCompanyWebsiteContentTool({url: contactUrl});
                    if (!contactPageResult.textContent.startsWith('Error:')) {
                        contactPageText = contactPageResult.textContent;
                        consolidatedText += contactPageResult.textContent + ' ';
                        consolidatedHtml += contactPageResult.rawHtml + ' ';
                    }
                }
                if (shippingUrl) {
                     const shippingPageResult = await getCompanyWebsiteContentTool({url: shippingUrl});
                    if (!shippingPageResult.textContent.startsWith('Error:')) {
                        shippingPageText = shippingPageResult.textContent;
                        consolidatedText += shippingPageResult.textContent + ' ';
                        consolidatedHtml += shippingPageResult.rawHtml + ' ';
                    }
                }

                // 3. Pre-process data for AI
                const truncatedContent = consolidatedText.substring(0, 6000);
                const foundEmails = [...new Set(extractEmails(consolidatedHtml))];
                const foundPhones = [...new Set(extractPhones(consolidatedHtml))];
                const detectedExclusionKeywords = exclusionKeywords.filter(kw => truncatedContent.toLowerCase().includes(kw));

                // 4. Call new smarter AI prompt
                const aiAnalysisResult = await preliminaryAnalysisPrompt({
                    companyName: candidate.name,
                    homepageUrl: candidate.website,
                    homepageText: homepageResult.textContent.substring(0, 4000), // Give more weight to homepage
                    contactPageText: contactPageText?.substring(0, 2000),
                    shippingPageText: shippingPageText?.substring(0, 2000),
                    foundEmails,
                    foundPhones,
                    detectedKeywords: detectedExclusionKeywords,
                });

                const aiOutput = aiAnalysisResult.output;
                if (!aiOutput) {
                    throw new Error('El modelo de IA no devolvió un análisis válido.');
                }
                
                analysis = aiOutput;
                analysis.madrid_operativo = madrid_operativo; // Override with address-based check

                const langMatch = homepageResult.rawHtml.match(/<html[^>]+lang=["']([^"']+)["']/i);
                const htmlLang = langMatch ? langMatch[1].toLowerCase().slice(0, 2) : null;

                if (htmlLang === 'en' && analysis.international_shipping_signal !== 'true') {
                    analysis.international_shipping_signal = 'true';
                    analysis.why_this_lead += " (Fuerte señal internacional por web en inglés)";
                }

            } else {
                 analysis = {
                    madrid_operativo,
                    parcel_fit: 'unknown',
                    exclusiones_detectadas: false,
                    international_shipping_signal: 'unknown',
                    contactabilidad: false,
                    volumen_estimado_tier: 'unknown',
                    tipo_cliente: 'unknown',
                    why_this_lead: "Sin web para analizar.",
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
                    reason: analysis.exclusiones_detectadas ? 'Criterio de Exclusión (IA)' : `Puntuación baja (${preliminaryScore})`,
                    details: `Score: ${preliminaryScore}. Madrid: ${analysis.madrid_operativo}, Parcel Fit: ${analysis.parcel_fit}, Internacional: ${analysis.international_shipping_signal}`,
                });
            } else {
              candidates.push(prospectCandidate);
            }
            
        } catch (error: any) {
            console.error(`[prospectLeadsFlow] Error processing candidate ${candidate.name}:`, error);
            
            let reason = 'Error en análisis';
            if (error.message.includes('Schema validation failed') || error.message.includes('invalid url')) {
                reason = 'URL no válida';
            } else if (error.message.includes('Failed to fetch') || error.message.includes('Error scraping')) {
                reason = 'Web inaccesible';
            } else if (error.message.includes('El modelo de IA no devolvió un análisis válido')) {
                reason = 'Fallo de la IA';
            }

            rejectedLeads.push({
                companyName: candidate.name,
                websiteUrl: candidate.website || undefined,
                reason: reason,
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
export async function prospectLeads(input: ProspectInput): Promise<ProspectOutput | { error: string }> {
    try {
        return await prospectLeadsFlow(input);
    } catch(e: any) {
        console.error('[prospectLeads] Catastrophic unhandled error in flow execution:', e);
        // This makes sure that even if the flow crashes unexpectedly, we return a structured error
        // that the client-side task manager can handle.
        return { error: e.message || "An unexpected error occurred in the prospecting flow." };
    }
}

    