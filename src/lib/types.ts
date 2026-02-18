
// =============================================================================
// HIVE 50 — TIPOS DEL MOTOR DE PROSPECCIÓN v2.0
// =============================================================================

// ─── FASE 1: Comprensión de Intención ───────────────────────────────────────

export interface ICPProfile {
    sectors: string[];
    positiveSignals: string[];
    negativeSignals: string[];
    companySizeTarget: 'micro' | 'small' | 'medium' | 'large' | 'any';
    businessModel: ('B2B' | 'B2C' | 'D2C' | 'marketplace')[];
    geoRequirements: {
        mustOperateIn: string[];
        preferredRegions: string[];
        internationalFocus: boolean;
    };
    productTypes: string[];
    opportunityUrgency: 'high' | 'medium' | 'low';
    summary: string;
}

export interface Phase1Output {
    icp: ICPProfile;
    confidence: number;
    clarifications?: string[];
}

// ─── FASE 2: Generación de Queries ──────────────────────────────────────────

export interface SearchStrategy {
    query: string;
    source: 'google' | 'google_maps' | 'directory' | 'linkedin' | 'industry_db';
    priority: number;
    rationale: string;
}

export interface Phase2Output {
    strategies: SearchStrategy[];
    exclusionKeywords: string[];
}

// ─── FASE 3: Descubrimiento ─────────────────────────────────────────────────

export interface RawCandidate {
    id: string;
    name: string;
    website: string | null;
    address: string | null;
    phone: string | null;
    types: string[];
    rating: number | null;
    reviewCount: number | null;
    discoverySource: string;
    sourceQuery: string;
    rawData?: Record<string, unknown>;
}

export interface Phase3Output {
    candidates: RawCandidate[];
    totalBeforeDedup: number;
    sourcesQueried: {
        source: string;
        query: string;
        resultCount: number;
        status: 'success' | 'error' | 'timeout';
    }[];
}

// ─── FASE 4: Pre-Filtrado Rápido ────────────────────────────────────────────

export interface PreFilterResult {
    candidateId: string;
    candidateName: string;
    passed: boolean;
    checks: {
        websiteAlive: boolean | null;
        notInstitutional: boolean;
        notIrrelevantService: boolean;
        sectorMatch: boolean;
        notBlacklisted: boolean;
        hasMinimumSignals: boolean;
    };
    rejectReason?: string;
    rejectDetails?: string;
}

export interface Phase4Output {
    passed: RawCandidate[];
    rejected: PreFilterResult[];
    stats: {
        total: number;
        passed: number;
        rejected: number;
        byReason: Record<string, number>;
    };
}

// ─── FASE 5: Análisis Web Profundo ──────────────────────────────────────────

export interface WebAnalysis {
    candidateId: string;
    whatTheyDo: string;
    signals: {
        hasEcommerce: SignalValue;
        hasInternationalShipping: SignalValue;
        hasPhysicalStore: SignalValue;
        acceptsOnlinePayments: SignalValue;
        hasB2BSection: SignalValue;
        hasProductCatalog: SignalValue;
        hasNewsOrBlog: SignalValue;
        hasRecruitmentSection: SignalValue;
        hasSocialMedia: {
            instagram: string | null;
            linkedin: string | null;
            facebook: string | null;
            twitter: string | null;
        };
    };
    sizeEstimation: {
        tier: 'micro' | 'small' | 'medium' | 'large';
        confidence: number;
        evidence: string;
    };
    techStack: string[];
    mainProducts: string[];
    evidence: {
        snippet: string;
        url: string;
        relevance: 'high' | 'medium' | 'low';
    }[];
    growthIndicators: {
        recentNews: boolean;
        hiringSignals: boolean;
        newProducts: boolean;
        expandingMarkets: boolean;
    };
}

export type SignalValue = 'confirmed' | 'likely' | 'unlikely' | 'not_found';

export interface Phase5Output {
    analyses: WebAnalysis[];
    errors: { candidateId: string; error: string }[];
}

// ─── FASE 6: Scoring Multidimensional ───────────────────────────────────────

export interface ICPScore {
    candidateId: string;
    totalScore: number;
    verdict: 'Cualificado' | 'Dudoso' | 'Descartado';
    dimensions: {
        sectorFit: { score: number; reason: string };
        volumePotential: { score: number; reason: string };
        digitalMaturity: { score: number; reason: string };
        internationalFit: { score: number; reason: string };
        accessibility: { score: number; reason: string };
        growthPotential: { score: number; reason: string };
    };
    justification: string;
    risks: string[];
    opportunities: string[];
}

export interface Phase6Output {
    scores: ICPScore[];
    ranking: string[];
}

// ─── FASE 7: Enriquecimiento Automático ─────────────────────────────────────

export interface ContactInfo {
    suggestedContact: {
        name: string | null;
        role: string | null;
        reasoning: string;
    } | null;
    emails: {
        value: string;
        source: 'website' | 'scraper' | 'pattern' | 'directory';
        confidence: 'high' | 'medium' | 'low';
        type: 'generic' | 'personal' | 'department';
    }[];
    phones: {
        value: string;
        source: 'website' | 'scraper' | 'directory';
        type: 'main' | 'mobile' | 'department';
    }[];
    socialProfiles: {
        platform: string;
        url: string;
        followers?: number;
    }[];
}

export interface CNAEClassification {
    code: string;
    description: string;
    sector: string;
    implications: string;
    confidence: 'Alta' | 'Media' | 'Baja';
}

export interface CompetitiveIntel {
    recentNews: {
        title: string;
        url: string;
        date: string;
        relevance: string;
    }[];
    competitors: string[];
    marketPosition: string;
    sectorTrends: string[];
}

export interface Phase7Output {
    enrichments: {
        candidateId: string;
        contact: ContactInfo | null;
        cnae: CNAEClassification | null;
        competitive: CompetitiveIntel | null;
    }[];
}

// ─── FASE 8: Compilación y Estrategia de Outreach ───────────────────────────

export interface OutreachBrief {
    candidateId: string;
    actionPriority: number;
    recommendedChannel: 'email' | 'phone' | 'linkedin' | 'visit';
    suggestedEmailSubject: string;
    personalizedHook: string;
    painPoints: string[];
    valueProposition: string;
    bestTimeToContact: string;
    internalNotes: string;
}

export interface Phase8Output {
    briefs: OutreachBrief[];
    executiveSummary: string;
    nextSteps: string[];
}

// ─── TIPOS DEL ENGINE COMPLETO ──────────────────────────────────────────────

export type PhaseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface PhaseStatus {
    phase: PhaseNumber;
    name: string;
    status: 'pending' | 'running' | 'completed' | 'error' | 'skipped';
    startedAt?: number;
    completedAt?: number;
    error?: string;
    progress?: number;
    itemsProcessed?: number;
    itemsTotal?: number;
}

export interface ProspectPipelineState {
    runId: string;
    originalQuery: string;
    status: 'idle' | 'running' | 'completed' | 'error' | 'cancelled';
    phases: PhaseStatus[];
    currentPhase: PhaseNumber | null;
    data: {
        phase1?: Phase1Output;
        phase2?: Phase2Output;
        phase3?: Phase3Output;
        phase4?: Phase4Output;
        phase5?: Phase5Output;
        phase6?: Phase6Output;
        phase7?: Phase7Output;
        phase8?: Phase8Output;
    };
    finalCandidates: EnrichedCandidate[];
    report: ProspectReport | null;
    startedAt: number;
    completedAt?: number;
}

export interface EnrichedCandidate {
    id: string;
    name: string;
    website: string | null;
    address: string | null;
    phone: string | null;
    types: string[];
    discoverySource: string;
    webAnalysis: WebAnalysis;
    icpScore: ICPScore;
    contact: ContactInfo | null;
    cnae: CNAEClassification | null;
    competitiveIntel: CompetitiveIntel | null;
    outreachBrief: OutreachBrief | null;
}

export interface ProspectReport {
    totalDiscovered: number;
    totalAfterPreFilter: number;
    totalAnalyzed: number;
    totalQualified: number;
    totalDoubtful: number;
    totalRejected: number;
    rejectedDetails: PreFilterResult[];
    executionTimeMs: number;
    estimatedTokens: number;
    suggestions?: {
        reasoning: string;
        queries: string[];
    };
}

export interface Lead {
    id: string;
    empresa: string;
    web: string | null;
    sector: string;
    direccion: string | null;
    coordenadas: { lat: number; lng: number } | null;
    etapa: 'Nuevo' | 'Contactado' | 'En Conversación' | 'Propuesta' | 'Cerrado' | 'Perdido';
    score: number;
    scoreBreakdown: ICPScore['dimensions'] | null;
    fuentes: { id: string; nombre: string; url: string }[];
    enrichmentStatus: 'idle' | 'enriching' | 'enriched' | 'error';
    icpFit: {
        sectorFit: number;
        volumePotential: number;
        digitalMaturity: number;
        internationalFit: number;
        accessibility: number;
        growthPotential: number;
    } | null;
    contactInfo: ContactInfo | null;
    cnae: CNAEClassification | null;
    competitiveIntel: CompetitiveIntel | null;
    outreachBrief: OutreachBrief | null;
    aiSummary: {
        whatTheyDo: string;
        whyTheyFit: string;
        risks: string[];
        opportunities: string[];
    };
    createdAt: string;
    updatedAt: string;
    prospectRunId: string;
}
