
'use server';
import 'dotenv/config';

import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase7ContactPrompt, buildPhase7CnaePrompt, buildPhase7CompetitivePrompt } from '../lib/prompts';
import type { RawCandidate, WebAnalysis, ICPScore, Phase7Output, ContactInfo, CNAEClassification, CompetitiveIntel } from '../lib/types';

const ContactSchema = z.object({
    suggestedContact: z.object({ name: z.string().nullable(), role: z.string().nullable(), reasoning: z.string() }).nullable(),
    emails: z.array(z.object({ value: z.string(), source: z.enum(['website', 'scraper', 'pattern', 'directory']), confidence: z.enum(['high', 'medium', 'low']), type: z.enum(['generic', 'personal', 'department']) })),
    phones: z.array(z.object({ value: z.string(), source: z.enum(['website', 'scraper', 'directory']), type: z.enum(['main', 'mobile', 'department']) })),
    socialProfiles: z.array(z.object({ platform: z.string(), url: z.string() })),
});

const CnaeSchema = z.object({
    code: z.string(), description: z.string(), sector: z.string(), implications: z.string(),
    confidence: z.enum(['Alta', 'Media', 'Baja']),
});

const CompetitiveSchema = z.object({
    competitors: z.array(z.string()), marketPosition: z.string(), sectorTrends: z.array(z.string()),
    recentNews: z.array(z.object({ title: z.string(), url: z.string(), date: z.string(), relevance: z.string() })),
});

async function enrichContact(candidate: RawCandidate, webContent: string): Promise<ContactInfo | null> {
    if (!candidate.website) return null;
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const prompt = buildPhase7ContactPrompt(candidate.name, candidate.website, webContent);
        const { object } = await generateObject({ model: google('models/gemini-2.5-pro'), schema: ContactSchema, prompt, temperature: 0.1 });
        const validEmails = object.emails.filter(e => e.value.includes('@') && e.value.includes('.'));
        const validPhones = object.phones.filter(p => { const cleaned = p.value.replace(/\D/g, ''); return cleaned.length >= 9; }).map(p => ({ ...p, value: p.value.replace(/\D/g, '').slice(-9) }));
        if (candidate.phone) {
            const cleanedPhone = candidate.phone.replace(/\D/g, '').slice(-9);
            if (!validPhones.some(p => p.value === cleanedPhone)) {
                validPhones.push({ value: cleanedPhone, source: 'directory' as const, type: 'main' as const });
            }
        }
        return { suggestedContact: object.suggestedContact, emails: validEmails, phones: validPhones, socialProfiles: object.socialProfiles.filter(s => s.url && s.url.startsWith('http')) };
    } catch (error) {
        console.error(`[Phase7] Contact enrichment error for ${candidate.name}:`, error);
        return null;
    }
}

async function enrichCnae(candidateName: string, analysis: WebAnalysis): Promise<CNAEClassification | null> {
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const prompt = buildPhase7CnaePrompt(candidateName, analysis.whatTheyDo, analysis.mainProducts);
        const { object } = await generateObject({ model: google('models/gemini-2.5-pro'), schema: CnaeSchema, prompt, temperature: 0.1 });
        return object;
    } catch (error) {
        console.error(`[Phase7] CNAE enrichment error for ${candidateName}:`, error);
        return null;
    }
}

async function enrichCompetitive(candidateName: string, analysis: WebAnalysis, cnae: CNAEClassification | null): Promise<CompetitiveIntel | null> {
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const prompt = buildPhase7CompetitivePrompt(candidateName, analysis.whatTheyDo, cnae?.sector || 'Desconocido');
        const { object } = await generateObject({ model: google('models/gemini-2.5-pro'), schema: CompetitiveSchema, prompt, temperature: 0.3 });
        return object;
    } catch (error) {
        console.error(`[Phase7] Competitive enrichment error for ${candidateName}:`, error);
        return null;
    }
}

async function quickScrape(url: string): Promise<string> {
    const safeUrl = url.startsWith('http') ? url : `https://${url}`;
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const response = await fetch(safeUrl, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Hive50Bot/2.0)' } });
        clearTimeout(timeout);
        if (!response.ok) return '';
        const html = await response.text();
        return html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 3000);
    } catch { return ''; }
}

async function enrichCandidate(candidate: RawCandidate, analysis: WebAnalysis): Promise<Phase7Output['enrichments'][0]> {
    const webContent = candidate.website ? await quickScrape(candidate.website) : '';
    const [contact, cnae] = await Promise.all([enrichContact(candidate, webContent), enrichCnae(candidate.name, analysis)]);
    const competitive = await enrichCompetitive(candidate.name, analysis, cnae);
    return { candidateId: candidate.id, contact, cnae, competitive };
}

export async function executePhase7(
    candidates: RawCandidate[], analyses: WebAnalysis[], scores: ICPScore[],
    onProgress?: (processed: number, total: number) => void
): Promise<Phase7Output> {
    const worthEnriching = scores.filter(s => s.verdict !== 'Descartado').map(s => s.candidateId);
    const candidatesToEnrich = candidates.filter(c => worthEnriching.includes(c.id));
    const enrichments: Phase7Output['enrichments'] = [];
    const CONCURRENCY = 3;
    let processed = 0;
    for (let i = 0; i < candidatesToEnrich.length; i += CONCURRENCY) {
        const batch = candidatesToEnrich.slice(i, i + CONCURRENCY);
        const results = await Promise.allSettled(
            batch.map(candidate => {
                const analysis = analyses.find(a => a.candidateId === candidate.id);
                if (!analysis) return Promise.resolve({ candidateId: candidate.id, contact: null, cnae: null, competitive: null });
                return enrichCandidate(candidate, analysis);
            })
        );
        for (const result of results) {
            if (result.status === 'fulfilled') enrichments.push(result.value);
            processed++;
        }
        onProgress?.(Math.min(processed, candidatesToEnrich.length), candidatesToEnrich.length);
    }
    return { enrichments };
}
