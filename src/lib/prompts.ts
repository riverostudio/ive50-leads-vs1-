
// =============================================================================
// HIVE 50 — PROMPTS OPTIMIZADOS POR FASE
// Cada prompt está diseñado para producir JSON CORTO y PRECISO
// =============================================================================

import type { ICPProfile, WebAnalysis, SearchStrategy } from './types';

export function buildPhase1Prompt(userQuery: string): string {
    return `Eres un analista de ventas B2B experto en Hive50, una empresa de logística y paquetería en España.
Tu trabajo: convertir la petición del comercial en un perfil de cliente ideal (ICP) estructurado.

CONTEXTO DE HIVE50:
- Hive50 ofrece servicios de logística y envío de paquetería.
- Opera principalmente en la Comunidad de Madrid.
- Busca empresas que envíen paquetes físicos (ecommerce, retail con envío, D2C brands).
- Tamaño ideal: PYMEs y empresas medianas que envíen entre 10-1000 paquetes/día.
- NO son clientes: instituciones públicas, grandes retailers con logística propia, empresas puramente de servicios sin producto físico.

PETICIÓN DEL COMERCIAL:
"${userQuery}"

Responde SOLO con JSON válido (sin markdown, sin explicaciones):
{
  "icp": {
    "sectors": ["sector1", "sector2"],
    "positiveSignals": ["señal que indica buen candidato"],
    "negativeSignals": ["señal que descarta"],
    "companySizeTarget": "small|medium|any",
    "businessModel": ["B2C", "D2C"],
    "geoRequirements": {
      "mustOperateIn": ["Madrid"],
      "preferredRegions": [],
      "internationalFocus": true/false
    },
    "productTypes": ["tipo de producto físico"],
    "opportunityUrgency": "high|medium|low",
    "summary": "Resumen en 1 frase del perfil ideal"
  },
  "confidence": 0.85,
  "clarifications": []
}`;
}

export function buildPhase2Prompt(icp: ICPProfile): string {
    return `Eres un experto en búsqueda avanzada. Genera queries de búsqueda para encontrar empresas que encajen con este ICP.

ICP:
${JSON.stringify(icp, null, 2)}

REGLAS:
1. Genera 5-8 queries variadas (Google, Google Maps, directorios de empresas).
2. Incluye queries en español e inglés si el ICP es internacional.
3. Usa operadores de búsqueda (site:, intitle:, inurl:) cuando sea útil.
4. Prioriza queries que encuentren EMPRESAS REALES con producto físico.
5. Incluye queries específicas para la región geográfica.
6. Incluye queries para directorios (einforma, axesor, europages).

Responde SOLO con JSON válido:
{
  "strategies": [
    {
      "query": "query optimizada",
      "source": "google|google_maps|directory|linkedin|industry_db",
      "priority": 1,
      "rationale": "por qué esta query"
    }
  ],
  "exclusionKeywords": ["ayuntamiento", "ministerio", "universidad"]
}`;
}

export function buildPhase4Prompt(
    candidates: { id: string; name: string; types: string[]; website: string | null; address: string | null }[],
    icp: ICPProfile,
    exclusionKeywords: string[]
): string {
    return `Eres un pre-filtro rápido para leads de ventas B2B. Tu trabajo es descartar RÁPIDAMENTE los candidatos que claramente NO son clientes potenciales para una empresa de logística.

ICP OBJETIVO:
- Sectores: ${icp.sectors.join(', ')}
- Señales positivas: ${icp.positiveSignals.join(', ')}
- Señales negativas: ${icp.negativeSignals.join(', ')}
- Modelo: ${icp.businessModel.join(', ')}

PALABRAS DE EXCLUSIÓN: ${exclusionKeywords.join(', ')}

REGLAS DE DESCARTE RÁPIDO (si cumple CUALQUIERA, descartarlo):
1. Es una institución pública (ayuntamiento, ministerio, hospital público, universidad pública)
2. Es un servicio puro sin producto físico (abogados, dentistas, consultoras, academias)
3. Su nombre contiene claramente palabras de exclusión
4. Es un negocio que claramente no envía paquetes (restaurante, hotel, peluquería)
5. Es un gigante obvio que ya tiene logística propia (El Corte Inglés, Inditex, Amazon)

CANDIDATOS A EVALUAR:
${JSON.stringify(candidates.map(c => ({ id: c.id, name: c.name, types: c.types, web: c.website })), null, 2)}

Para cada candidato, responde SOLO con JSON:
{
  "results": [
    {
      "id": "candidate_id",
      "passed": true/false,
      "reason": "Motivo corto si descartado, vacío si pasa"
    }
  ]
}`;
}

export function buildPhase5Prompt(
    candidateName: string,
    candidateWebsite: string,
    webContent: string,
    icp: ICPProfile
): string {
    return `Eres un analista de inteligencia comercial experto. Analiza el contenido web de esta empresa para determinar si es un cliente potencial para Hive50 (logística de paquetería).

EMPRESA: ${candidateName}
WEB: ${candidateWebsite}

ICP OBJETIVO:
- Sectores buscados: ${icp.sectors.join(', ')}
- Señales positivas: ${icp.positiveSignals.join(', ')}

CONTENIDO WEB (extracto):
"""
${webContent.slice(0, 4000)}
"""

Analiza y responde SOLO con JSON:
{
  "whatTheyDo": "Qué hace esta empresa en 2-3 frases",
  "signals": {
    "hasEcommerce": "confirmed|likely|unlikely|not_found",
    "hasInternationalShipping": "confirmed|likely|unlikely|not_found",
    "hasPhysicalStore": "confirmed|likely|unlikely|not_found",
    "acceptsOnlinePayments": "confirmed|likely|unlikely|not_found",
    "hasB2BSection": "confirmed|likely|unlikely|not_found",
    "hasProductCatalog": "confirmed|likely|unlikely|not_found",
    "hasNewsOrBlog": "confirmed|likely|unlikely|not_found",
    "hasRecruitmentSection": "confirmed|likely|unlikely|not_found",
    "hasSocialMedia": {
      "instagram": "url o null",
      "linkedin": "url o null",
      "facebook": "url o null",
      "twitter": "url o null"
    }
  },
  "sizeEstimation": {
    "tier": "micro|small|medium|large",
    "confidence": 0.7,
    "evidence": "Por qué se estima este tamaño"
  },
  "techStack": ["Shopify", "WooCommerce"],
  "mainProducts": ["producto1", "producto2"],
  "evidence": [
    {
      "snippet": "Texto exacto de la web que demuestra relevancia",
      "url": "URL de la página",
      "relevance": "high|medium|low"
    }
  ],
  "growthIndicators": {
    "recentNews": false,
    "hiringSignals": false,
    "newProducts": false,
    "expandingMarkets": false
  }
}`;
}

export function buildPhase6Prompt(
    candidateName: string,
    webAnalysis: WebAnalysis,
    icp: ICPProfile
): string {
    return `Eres el juez final de scoring para leads de Hive50 (logística). Evalúa este candidato en 6 dimensiones.

EMPRESA: ${candidateName}
ANÁLISIS WEB: ${JSON.stringify({
        whatTheyDo: webAnalysis.whatTheyDo,
        signals: webAnalysis.signals,
        size: webAnalysis.sizeEstimation,
        growth: webAnalysis.growthIndicators,
        products: webAnalysis.mainProducts,
        tech: webAnalysis.techStack,
    })}

ICP: ${icp.summary}

DIMENSIONES DE SCORING:
1. sectorFit (0-20): ¿El sector encaja con lo que busca Hive50?
2. volumePotential (0-20): ¿Cuántos paquetes podría enviar al día?
3. digitalMaturity (0-15): ¿Tiene ecommerce, presencia digital activa?
4. internationalFit (0-15): ¿Envía o quiere enviar internacionalmente?
5. accessibility (0-15): ¿Es fácil contactar? ¿Tiene web, email, teléfono?
6. growthPotential (0-15): ¿Está creciendo? ¿Señales de expansión?

TOTAL MÁXIMO: 100 puntos.
- >= 65: "Cualificado"
- 40-64: "Dudoso"
- < 40: "Descartado"

Responde SOLO con JSON:
{
  "totalScore": 78,
  "verdict": "Cualificado",
  "dimensions": {
    "sectorFit": { "score": 18, "reason": "razón corta" },
    "volumePotential": { "score": 14, "reason": "razón corta" },
    "digitalMaturity": { "score": 12, "reason": "razón corta" },
    "internationalFit": { "score": 13, "reason": "razón corta" },
    "accessibility": { "score": 11, "reason": "razón corta" },
    "growthPotential": { "score": 10, "reason": "razón corta" }
  },
  "justification": "Por qué este lead es bueno/malo para Hive50 en 2 frases",
  "risks": ["riesgo1"],
  "opportunities": ["oportunidad1"]
}`;
}

export function buildPhase7ContactPrompt(
    candidateName: string,
    candidateWebsite: string,
    webContent: string
): string {
    return `Extrae información de contacto de esta empresa para iniciar una relación comercial de logística.

EMPRESA: ${candidateName}
WEB: ${candidateWebsite}

CONTENIDO:
"""
${webContent.slice(0, 3000)}
"""

BUSCA:
1. Persona de contacto ideal (director de operaciones, logística, ecommerce, compras, gerente).
2. Emails (especialmente de departamentos relevantes, no info@ si hay algo mejor).
3. Teléfonos.
4. Perfiles de LinkedIn u otras RRSS corporativas.

Responde SOLO con JSON:
{
  "suggestedContact": {
    "name": "nombre o null",
    "role": "cargo o null",
    "reasoning": "por qué esta persona es el contacto ideal"
  },
  "emails": [
    { "value": "email", "source": "website", "confidence": "high|medium|low", "type": "generic|personal|department" }
  ],
  "phones": [
    { "value": "teléfono", "source": "website", "type": "main|mobile|department" }
  ],
  "socialProfiles": [
    { "platform": "linkedin", "url": "url" }
  ]
}`;
}

export function buildPhase7CnaePrompt(
    candidateName: string,
    whatTheyDo: string,
    mainProducts: string[]
): string {
    return `Clasifica esta empresa en su código CNAE más probable y analiza las implicaciones para una empresa de logística.

EMPRESA: ${candidateName}
ACTIVIDAD: ${whatTheyDo}
PRODUCTOS: ${mainProducts.join(', ')}

Responde SOLO con JSON:
{
  "code": "4791",
  "description": "Comercio al por menor por correspondencia o por Internet",
  "sector": "Retail / Ecommerce",
  "implications": "Empresa de ecommerce que necesita envíos diarios. Alto potencial de volumen. Puede beneficiarse de tarifas por volumen.",
  "confidence": "Alta|Media|Baja"
}`;
}

export function buildPhase7CompetitivePrompt(
    candidateName: string,
    whatTheyDo: string,
    sector: string
): string {
    return `Analiza brevemente el contexto competitivo de esta empresa para preparar un acercamiento comercial inteligente.

EMPRESA: ${candidateName}
ACTIVIDAD: ${whatTheyDo}
SECTOR: ${sector}

Responde SOLO con JSON:
{
  "competitors": ["competidor1", "competidor2"],
  "marketPosition": "Descripción de su posición en 1 frase",
  "sectorTrends": ["tendencia relevante para logística"],
  "recentNews": []
}`;
}

export function buildPhase8Prompt(
    candidateName: string,
    webAnalysis: WebAnalysis,
    score: { totalScore: number; verdict: string; justification: string; opportunities: string[] },
    contact: { suggestedContact: { name: string | null; role: string | null } | null } | null,
    cnae: { sector: string } | null
): string {
    return `Eres un coach de ventas B2B experto. Prepara un brief de acción para que el comercial de Hive50 contacte a este lead.

EMPRESA: ${candidateName}
QUÉ HACE: ${webAnalysis.whatTheyDo}
SECTOR: ${cnae?.sector || 'Desconocido'}
SCORE ICP: ${score.totalScore}/100 (${score.verdict})
JUSTIFICACIÓN: ${score.justification}
OPORTUNIDADES: ${score.opportunities.join(', ')}
CONTACTO: ${contact?.suggestedContact ? `${contact.suggestedContact.name || 'Desconocido'} (${contact.suggestedContact.role || 'Rol desconocido'})` : 'Sin contacto identificado'}
PRODUCTOS PRINCIPALES: ${webAnalysis.mainProducts.join(', ')}
TIENE ECOMMERCE: ${webAnalysis.signals.hasEcommerce}
ENVÍO INTERNACIONAL: ${webAnalysis.signals.hasInternationalShipping}

CONTEXTO HIVE50:
- Ofrece servicios de logística y paquetería
- Ventaja competitiva: tecnología, flexibilidad, precios competitivos para PYMEs
- Targets: empresas que envían 10-1000 paquetes/día

Genera un brief de primer contacto. Responde SOLO con JSON:
{
  "actionPriority": 1,
  "recommendedChannel": "email|phone|linkedin|visit",
  "suggestedEmailSubject": "Asunto atractivo y personalizado",
  "personalizedHook": "Gancho de 2 frases que demuestre que conoces su negocio",
  "painPoints": ["dolor que Hive50 puede resolver"],
  "valueProposition": "Propuesta de valor en 1-2 frases adaptada a ESTA empresa",
  "bestTimeToContact": "Mejor momento para llamar/escribir",
  "internalNotes": "Notas para el comercial antes de la llamada"
}`;
}

export function buildSuggestionsPrompt(
    originalQuery: string,
    icp: ICPProfile,
    totalFound: number,
    totalQualified: number
): string {
    return `La búsqueda de prospectos dio pocos resultados (${totalQualified} cualificados de ${totalFound} encontrados).

Query original: "${originalQuery}"
ICP: ${icp.summary}

Sugiere 3 búsquedas alternativas que podrían dar mejores resultados. Piensa lateralmente: otros sectores relacionados, nichos adyacentes, reformulaciones.

Responde SOLO con JSON:
{
  "reasoning": "Por qué la búsqueda original dio pocos resultados en 1 frase",
  "queries": ["query alternativa 1", "query alternativa 2", "query alternativa 3"]
}`;
}
