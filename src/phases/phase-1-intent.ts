'use server';

import { generateObject, APICallError } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase1Prompt } from '../lib/prompts';
import type { Phase1Output, ICPProfile } from '../lib/types';

const ICPSchema = z.object({
  icp: z.object({
    sectors: z.array(z.string()),
    positiveSignals: z.array(z.string()),
    negativeSignals: z.array(z.string()),
    companySizeTarget: z.enum(['micro', 'small', 'medium', 'large', 'any']),
    businessModel: z.array(z.enum(['B2B', 'B2C', 'D2C', 'marketplace'])),
    geoRequirements: z.object({
      mustOperateIn: z.array(z.string()),
      preferredRegions: z.array(z.string()),
      internationalFocus: z.boolean(),
    }),
    productTypes: z.array(z.string()),
    opportunityUrgency: z.enum(['high', 'medium', 'low']),
    summary: z.string(),
  }),
  confidence: z.number(),
  clarifications: z.array(z.string()).optional(),
});

// Provider explícito (evita que un baseURL/proxy raro te mande a otra ruta y dé 404)
const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta',
});

export async function executePhase1(userQuery: string): Promise<Phase1Output> {
  const prompt = buildPhase1Prompt(userQuery);

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error(
      'Falta la variable GOOGLE_GENERATIVE_AI_API_KEY en el entorno (Secrets/ENV).'
    );
  }

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-pro'),
      schema: ICPSchema,
      prompt,
      temperature: 0.3,
    });

    return {
      icp: object.icp as ICPProfile,
      confidence: object.confidence,
      clarifications: object.clarifications,
    };
  } catch (err) {
    // Log útil para ver exactamente a qué URL está llamando el SDK y por qué falla
    if (APICallError.isInstance(err)) {
      console.error('[AI_APICallError]');
      console.error('statusCode:', err.statusCode);
      console.error('url:', err.url);
      console.error('responseBody:', err.responseBody);
      console.error('requestBodyValues:', err.requestBodyValues);
    }

    throw err;
  }
}
