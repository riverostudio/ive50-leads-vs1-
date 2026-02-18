
// =============================================================================
// HIVE 50 — MOTOR DE SCORING MULTIDIMENSIONAL
// Calcula scores basados en reglas deterministas + IA
// =============================================================================

import type { WebAnalysis, ICPProfile, ICPScore, RawCandidate, SignalValue } from './types';

function signalToMultiplier(signal: SignalValue): number {
    switch (signal) {
        case 'confirmed': return 1.0;
        case 'likely': return 0.7;
        case 'unlikely': return 0.2;
        case 'not_found': return 0.0;
    }
}

export function calculatePreliminaryScore(candidate: RawCandidate, icp: ICPProfile): number {
    let score = 50;
    if (candidate.website) score += 10;
    if (candidate.rating && candidate.rating >= 4.0) score += 5;
    if (candidate.reviewCount && candidate.reviewCount >= 50) score += 5;
    const relevantTypes = candidate.types.filter(t =>
        icp.sectors.some(s => t.toLowerCase().includes(s.toLowerCase()))
    );
    score += Math.min(relevantTypes.length * 5, 15);
    if (candidate.address) {
        const addressLower = candidate.address.toLowerCase();
        if (icp.geoRequirements.mustOperateIn.some(r => addressLower.includes(r.toLowerCase()))) {
            score += 10;
        }
    }
    const nameLower = candidate.name.toLowerCase();
    const negativeKeywords = ['ayuntamiento', 'ministerio', 'hospital', 'universidad', 'colegio'];
    if (negativeKeywords.some(kw => nameLower.includes(kw))) {
        score -= 30;
    }
    return Math.max(0, Math.min(100, score));
}

export function calculateDeterministicScore(
    analysis: WebAnalysis,
    icp: ICPProfile
): Omit<ICPScore, 'candidateId' | 'justification' | 'risks' | 'opportunities'> {
    let sectorFit = 0;
    const hasEcommerce = signalToMultiplier(analysis.signals.hasEcommerce);
    const hasCatalog = signalToMultiplier(analysis.signals.hasProductCatalog);
    sectorFit += hasEcommerce * 10;
    sectorFit += hasCatalog * 5;
    const productMatchCount = analysis.mainProducts.filter(p =>
        icp.productTypes.some(pt => p.toLowerCase().includes(pt.toLowerCase()))
    ).length;
    sectorFit += Math.min(productMatchCount * 2, 5);
    const sectorFitScore = Math.min(Math.round(sectorFit), 20);

    let volumeScore = 0;
    const sizeMultiplier = {
        'micro': 0.3, 'small': 0.6, 'medium': 0.85, 'large': 1.0,
    }[analysis.sizeEstimation.tier] || 0.5;
    volumeScore += sizeMultiplier * 12;
    volumeScore += hasEcommerce * 5;
    if (analysis.signals.hasPhysicalStore === 'confirmed') volumeScore += 3;
    const volumeScoreRounded = Math.min(Math.round(volumeScore), 20);

    let digitalScore = 0;
    digitalScore += hasEcommerce * 5;
    digitalScore += signalToMultiplier(analysis.signals.acceptsOnlinePayments) * 3;
    digitalScore += signalToMultiplier(analysis.signals.hasNewsOrBlog) * 2;
    const modernTech = ['Shopify', 'WooCommerce', 'Magento', 'PrestaShop', 'BigCommerce'];
    if (analysis.techStack.some(t => modernTech.includes(t))) digitalScore += 3;
    const socialCount = Object.values(analysis.signals.hasSocialMedia).filter(v => v !== null).length;
    digitalScore += Math.min(socialCount, 2);
    const digitalScoreRounded = Math.min(Math.round(digitalScore), 15);

    let intlScore = 0;
    const intlShipping = signalToMultiplier(analysis.signals.hasInternationalShipping);
    if (icp.geoRequirements.internationalFocus) {
        intlScore += intlShipping * 12;
        if (analysis.growthIndicators.expandingMarkets) intlScore += 3;
    } else {
        intlScore += 5;
        intlScore += intlShipping * 5;
    }
    const intlScoreRounded = Math.min(Math.round(intlScore), 15);

    let accessScore = 0;
    accessScore += 5;
    if (analysis.evidence.length > 0) accessScore += 3;
    accessScore += Math.min(socialCount * 2, 4);
    if (analysis.signals.hasRecruitmentSection === 'confirmed') accessScore += 3;
    const accessScoreRounded = Math.min(Math.round(accessScore), 15);

    let growthScore = 0;
    const { growthIndicators } = analysis;
    if (growthIndicators.recentNews) growthScore += 4;
    if (growthIndicators.hiringSignals) growthScore += 4;
    if (growthIndicators.newProducts) growthScore += 4;
    if (growthIndicators.expandingMarkets) growthScore += 3;
    const growthScoreRounded = Math.min(Math.round(growthScore), 15);

    const totalScore = sectorFitScore + volumeScoreRounded + digitalScoreRounded +
        intlScoreRounded + accessScoreRounded + growthScoreRounded;

    let verdict: 'Cualificado' | 'Dudoso' | 'Descartado';
    if (totalScore >= 65) verdict = 'Cualificado';
    else if (totalScore >= 40) verdict = 'Dudoso';
    else verdict = 'Descartado';

    return {
        totalScore, verdict,
        dimensions: {
            sectorFit: { score: sectorFitScore, reason: '' },
            volumePotential: { score: volumeScoreRounded, reason: '' },
            digitalMaturity: { score: digitalScoreRounded, reason: '' },
            internationalFit: { score: intlScoreRounded, reason: '' },
            accessibility: { score: accessScoreRounded, reason: '' },
            growthPotential: { score: growthScoreRounded, reason: '' },
        },
    };
}

export function combineScores(deterministicScore: number, aiScore: number): number {
    const combined = Math.round(deterministicScore * 0.4 + aiScore * 0.6);
    return Math.max(0, Math.min(100, combined));
}

export function applyDeterministicPreFilter(
    candidate: RawCandidate,
    exclusionKeywords: string[]
): { passed: boolean; reason?: string } {
    const nameLower = candidate.name.toLowerCase();
    const institutionalKeywords = [
        'ayuntamiento', 'ministerio', 'gobierno', 'universidad pública',
        'hospital', 'colegio público', 'centro de salud', 'junta',
        'delegación', 'consejería', 'diputación',
    ];
    const matchedInstitutional = institutionalKeywords.find(kw => nameLower.includes(kw));
    if (matchedInstitutional) {
        return { passed: false, reason: `Institución pública: "${matchedInstitutional}"` };
    }
    if (candidate.website) {
        const domainLower = candidate.website.toLowerCase();
        const govDomains = ['.gob.es', '.gov.es', '.madrid.org', '.jcyl.es'];
        const matchedDomain = govDomains.find(d => domainLower.includes(d));
        if (matchedDomain) {
            return { passed: false, reason: `Dominio institucional: "${matchedDomain}"` };
        }
    }
    const matchedExclusion = exclusionKeywords.find(kw => nameLower.includes(kw.toLowerCase()));
    if (matchedExclusion) {
        return { passed: false, reason: `Coincide con exclusión: "${matchedExclusion}"` };
    }
    if (candidate.types.length > 0) {
        const serviceTypes = [
            'dentist', 'doctor', 'lawyer', 'attorney', 'accounting',
            'hair_salon', 'beauty_salon', 'gym', 'restaurant', 'cafe',
            'bar', 'hotel', 'lodging', 'real_estate', 'insurance',
            'bank', 'atm', 'gas_station', 'car_wash', 'car_repair',
            'parking', 'cemetery',
        ];
        const matchedService = candidate.types.find(t =>
            serviceTypes.some(st => t.toLowerCase().includes(st))
        );
        if (matchedService) {
            return { passed: false, reason: `Tipo de negocio sin envíos: "${matchedService}"` };
        }
    }
    return { passed: true };
}

export function prioritizeCandidatesForAnalysis(
    candidates: RawCandidate[],
    icp: ICPProfile
): RawCandidate[] {
    return candidates
        .map(c => ({ candidate: c, prelimScore: calculatePreliminaryScore(c, icp) }))
        .sort((a, b) => b.prelimScore - a.prelimScore)
        .map(item => item.candidate);
}
