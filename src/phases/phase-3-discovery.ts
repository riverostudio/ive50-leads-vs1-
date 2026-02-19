
'use server';

import { v4 as uuidv4 } from 'uuid';
import type { SearchStrategy, Phase3Output, RawCandidate } from '../lib/types';

async function searchGoogleMaps(query: string, region: string): Promise<RawCandidate[]> {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
        console.warn('[Phase3] NEXT_PUBLIC_GOOGLE_MAPS_API_KEY not configured');
        return [];
    }
    try {
        const response = await fetch(
            'https://places.googleapis.com/v1/places:searchText',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': apiKey,
                    'X-Goog-FieldMask': 'places.id,places.displayName,places.websiteUri,places.formattedAddress,places.nationalPhoneNumber,places.types,places.rating,places.userRatingCount',
                },
                body: JSON.stringify({
                    textQuery: `${query} in ${region}`,
                    languageCode: 'es',
                    maxResultCount: 20,
                }),
            }
        );
        if (!response.ok) {
            console.error(`[Phase3] Google Maps API error: ${response.status}`);
            return [];
        }
        const data = await response.json();
        const places = data.places || [];
        return places.map((place: any) => ({
            id: place.id || uuidv4(), // Prioritize Google Place ID
            name: place.displayName?.text || 'Desconocido',
            website: place.websiteUri || null,
            address: place.formattedAddress || null,
            phone: place.nationalPhoneNumber || null,
            types: place.types || [],
            rating: place.rating || null,
            reviewCount: place.userRatingCount || null,
            discoverySource: 'google_maps',
            sourceQuery: query,
        }));
    } catch (error) {
        console.error('[Phase3] Google Maps search error:', error);
        return [];
    }
}

async function searchGoogle(query: string): Promise<RawCandidate[]> {
    const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
    const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;
    if (!apiKey || !searchEngineId) {
        console.warn('[Phase3] Google Search API not configured');
        return [];
    }
    try {
        const url = new URL('https://www.googleapis.com/customsearch/v1');
        url.searchParams.set('key', apiKey);
        url.searchParams.set('cx', searchEngineId);
        url.searchParams.set('q', query);
        url.searchParams.set('num', '10');
        url.searchParams.set('gl', 'es');
        url.searchParams.set('lr', 'lang_es');
        const response = await fetch(url.toString());
        if (!response.ok) return [];
        const data = await response.json();
        const items = data.items || [];
        return items
            .filter((item: any) => item.link && !item.link.includes('youtube.com'))
            .map((item: any) => ({
                id: uuidv4(),
                name: extractCompanyName(item.title),
                website: new URL(item.link).origin,
                address: null,
                phone: null,
                types: [],
                rating: null,
                reviewCount: null,
                discoverySource: 'google_search',
                sourceQuery: query,
            }));
    } catch (error) {
        console.error('[Phase3] Google Search error:', error);
        return [];
    }
}

function extractCompanyName(title: string): string {
    const separators = [' - ', ' | ', ' :: ', ' — ', ' – '];
    let name = title;
    for (const sep of separators) {
        if (name.includes(sep)) {
            name = name.split(sep)[0];
            break;
        }
    }
    return name.trim();
}

function deduplicateCandidates(candidates: RawCandidate[]): RawCandidate[] {
    const seen = new Map<string, RawCandidate>();
    for (const candidate of candidates) {
        let key: string;
        // Prioritize stable Google Place ID if available
        if (candidate.discoverySource === 'google_maps' && candidate.id.length < 30) {
             key = candidate.id;
        } else if (candidate.website) {
            try {
                const domain = new URL(
                    candidate.website.startsWith('http') ? candidate.website : `https://${candidate.website}`
                ).hostname.replace('www.', '');
                key = domain;
            } catch {
                key = candidate.name.toLowerCase().replace(/\s+/g, '').slice(0, 20);
            }
        } else {
            key = candidate.name.toLowerCase().replace(/\s+/g, '').slice(0, 20);
        }
        if (!seen.has(key)) {
            seen.set(key, candidate);
        } else {
            const existing = seen.get(key)!;
            if (!existing.website && candidate.website) {
                seen.set(key, candidate);
            } else if (!existing.address && candidate.address) {
                seen.set(key, { ...existing, address: candidate.address });
            }
        }
    }
    return Array.from(seen.values());
}

export async function executePhase3(
    strategies: SearchStrategy[],
    region: string = 'Madrid',
    excludedIds: string[] = []
): Promise<Phase3Output> {
    const allResults: RawCandidate[] = [];
    const sourcesQueried: Phase3Output['sourcesQueried'] = [];
    const searchPromises = strategies.map(async (strategy) => {
        let results: RawCandidate[] = [];
        let status: 'success' | 'error' | 'timeout' = 'success';
        try {
            switch (strategy.source) {
                case 'google_maps':
                    results = await searchGoogleMaps(strategy.query, region);
                    break;
                case 'google':
                case 'directory':
                case 'industry_db':
                    results = await searchGoogle(strategy.query);
                    break;
                case 'linkedin':
                    status = 'skipped' as any;
                    break;
                default:
                    results = await searchGoogle(strategy.query);
            }
        } catch (error) {
            status = 'error';
            console.error(`[Phase3] Error in strategy "${strategy.query}":`, error);
        }
        sourcesQueried.push({
            source: strategy.source,
            query: strategy.query,
            resultCount: results.length,
            status,
        });
        return results;
    });
    const results = await Promise.allSettled(searchPromises);
    for (const result of results) {
        if (result.status === 'fulfilled') {
            allResults.push(...result.value);
        }
    }
    const totalBeforeDedup = allResults.length;
    
    // Filter out already processed candidates
    const filteredResults = allResults.filter(c => !excludedIds.includes(c.id));

    const deduped = deduplicateCandidates(filteredResults);
    return { candidates: deduped, totalBeforeDedup, sourcesQueried };
}
