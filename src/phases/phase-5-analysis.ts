
'use server';
import 'dotenv/config';

import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase5Prompt } from '../lib/prompts';
import type { ICPProfile, RawCandidate, Phase5Output, WebAnalysis } from '../lib/types';

const SignalValueEnum = z.enum(['confirmed', 'likely', 'unlikely', 'not_found']);

const WebAnalysisSchema = z.object({
    whatTheyDo: z.string(),
    signals: z.object({
        hasEcommerce: SignalValueEnum,
        hasInternationalShipping: SignalValueEnum,
        hasPhysicalStore: SignalValueEnum,
        acceptsOnlinePayments: SignalValueEnum,
        hasB2BSection: SignalValueEnum,
        hasProductCatalog: SignalValueEnum,
        hasNewsOrBlog: SignalValueEnum,
        hasRecruitmentSection: SignalValueEnum,
        hasSocialMedia: z.object({
            instagram: z.string().nullable(),
            linkedin: z.string().nullable(),
            facebook: z.string().nullable(),
            twitter: z.string().nullable(),
        }),
    }),
    sizeEstimation: z.object({
        tier: z.enum(['micro', 'small', 'medium', 'large']),
        confidence: z.number(),
        evidence: z.string(),
    }),
    techStack: z.array(z.string()),
    mainProducts: z.array(z.string()),
    evidence: z.array(z.object({
        snippet: z.string(),
        url: z.string(),
        relevance: z.enum(['high', 'medium', 'low']),
    })),
    growthIndicators: z.object({
        recentNews: z.boolean(),
        hiringSignals: z.boolean(),
        newProducts: z.boolean(),
        expandingMarkets: z.boolean(),
    }),
});

async function scrapeWebsite(url: string): Promise<string> {
    const safeUrl = url.startsWith('http') ? url : `https://${url}`;
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10000);
        const response = await fetch(safeUrl, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; Hive50Bot/2.0; +https://hive50.com)',
                'Accept': 'text/html',
            },
        });
        clearTimeout(timeout);
        if (!response.ok) throw new Error(`HTTP \${response.status}`);
        const html = await response.text();
        return extractTextFromHTML(html);
    } catch (error: any) {
        console.warn(`[Phase5] Scrape failed for ${url}: \${error.message}`);
        return '';
    }
}

function extractTextFromHTML(html: string): string {
    let text = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '');
    text = text
        .replace(/<(h[1-6]|p|div|li|td|br|hr)[^>]*>/gi, '\n')
        .replace(/<a[^>]*href="([^"]*)"[^>]*>/gi, ' [LINK:$1] ')
        .replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, ' [IMG:$1] ');
    text = text.replace(/<[^>]+>/g, '');
    text = text
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .replace(/\n\s*\n/g, '\n')
        .trim();
    return text.slice(0, 5000);
}

async function scrapeKeyPages(baseUrl: string): Promise<string> {
    const safeUrl = baseUrl.startsWith('http') ? baseUrl : `https://${baseUrl}`;
    const keyPaths = ['', '/about', '/sobre-nosotros', '/productos', '/products', '/contacto', '/contact', '/envios', '/shipping'];
    const pathsToTry = keyPaths.slice(0, 4);
    const results = await Promise.allSettled(
        pathsToTry.map(path => {
            try {
                const url = new URL(path, safeUrl).toString();
                return scrapeWebsite(url);
            } catch {
                return Promise.resolve('');
            }
        })
    );
    const allContent = results
        .filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled')
        .map(r => r.value)
        .filter(content => content.length > 50)
        .join('\n\n--- NUEVA PÁGINA ---\n\n');
    return allContent || '';
}

async function analyzeCandidate(candidate: RawCandidate, icp: ICPProfile): Promise<WebAnalysis | null> {
    if (!candidate.website) return null;
    const webContent = await scrapeKeyPages(candidate.website);
    if (webContent.length < 100) return null;
    const prompt = buildPhase5Prompt(candidate.name, candidate.website, webContent, icp);
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const { object } = await generateObject({
            model: google('models/gemini-2.5-pro'),
            schema: WebAnalysisSchema,
            prompt,
            temperature: 0.2,
        });
        return { candidateId: candidate.id, ...object } as WebAnalysis;
    } catch (error) {
        console.error(`[Phase5] Analysis error for ${candidate.name}:`, error);
        return null;
    }
}

export async function executePhase5(
    candidates: RawCandidate[],
    icp: ICPProfile,
    onProgress?: (processed: number, total: number) => void
): Promise<Phase5Output> {
    const analyses: WebAnalysis[] = [];
    const errors: { candidateId: string; error: string }[] = [];
    const CONCURRENCY = 4;
    let processed = 0;
    for (let i = 0; i < candidates.length; i += CONCURRENCY) {
        const batch = candidates.slice(i, i + CONCURRENCY);
        const results = await Promise.allSettled(batch.map(c => analyzeCandidate(c, icp)));
        for (let j = 0; j < results.length; j++) {
            const result = results[j];
            const candidate = batch[j];
            processed++;
            if (result.status === 'fulfilled' && result.value) {
                analyses.push(result.value);
            } else {
                const errorMsg = result.status === 'rejected'
                    ? result.reason?.message || 'Error desconocido'
                    : 'Web inaccesible o sin contenido';
                errors.push({ candidateId: candidate.id, error: errorMsg });
            }
            onProgress?.(processed, candidates.length);
        }
    }
    return { analyses, errors };
}
