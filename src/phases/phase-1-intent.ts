
'use server';
import 'dotenv/config';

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

export async function executePhase1(userQuery: string): Promise<Phase1Output> {
  const prompt = buildPhase1Prompt(userQuery);

  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  console.log(`[Phase1] KEY? ${Boolean(apiKey)} LEN ${apiKey?.length || 0}`);

  if (!apiKey) {
    throw new Error(
      'Falta la variable GOOGLE_GENERATIVE_AI_API_KEY en el entorno (Secrets/ENV).'
    );
  }

  // Dejar que el SDK construya la URL por defecto, ya que es más fiable.
  const google = createGoogleGenerativeAI({
    apiKey: apiKey,
  });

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
    // Log de diagnóstico avanzado para APICallError.
    if (APICallError.isInstance(err)) {
      console.error('--- DIAGNÓSTICO DE ERROR DE API ---');
      console.error('Status Code:', err.statusCode);
      console.error('URL Invocada:', err.url);
      console.error('Cuerpo de la Respuesta:', err.responseBody);
      console.error('------------------------------------');
    }

    // Re-lanzar el error para que el pipeline principal lo capture y lo muestre en la UI.
    throw err;
  }
}
