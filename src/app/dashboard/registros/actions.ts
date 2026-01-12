
'use server';

import type { Coordenadas, Lead } from '@/lib/types';
import { enrichLeadData, type EnrichLeadOutput } from '@/ai/flows/enrich-lead-data';

type DistanceMatrixResult = {
  distance: string;
  duration: string;
};

export async function getDistanceMatrix(
  origin: Coordenadas,
  destination: Coordenadas
): Promise<{ data?: DistanceMatrixResult; error?: string }> {
  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return { error: 'Google Maps API Key is not configured.' };
  }
  if (!origin) {
    return { error: 'Origin is not set.' };
  }

  const originStr = `${origin.lat},${origin.lng}`;
  const destStr = `${destination.lat},${destination.lng}`;
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originStr}&destinations=${destStr}&key=${apiKey}&units=metric&language=es`;

  try {
    const response = await fetch(url, { cache: 'force-cache' });
    const data = await response.json();

    if (data.status !== 'OK' || !data.rows[0].elements[0]) {
      throw new Error(data.error_message || 'Failed to retrieve distance data.');
    }

    const element = data.rows[0].elements[0];
    if (element.status !== 'OK') {
      return { error: 'Could not calculate a route to the destination.' };
    }

    const result: DistanceMatrixResult = {
      distance: element.distance.text,
      duration: element.duration.text,
    };

    return { data: result };
  } catch (error) {
    console.error('Distance Matrix API error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: errorMessage };
  }
}

export async function enrichLead(input: {
    empresa: string;
    web: string;
    sector?: string;
    zona?: string;
}): Promise<{ data?: EnrichLeadOutput; error?: string }> {
    try {
        const enrichedData = await enrichLeadData({
            empresa: input.empresa,
            web: input.web,
            sector: input.sector || '',
            zona: input.zona || ''
        });
        return { data: enrichedData };

    } catch (error) {
        console.error('Error enriching lead:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during AI analysis.';
        return { error: errorMessage };
    }
}
