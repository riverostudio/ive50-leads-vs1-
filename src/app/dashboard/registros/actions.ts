
'use server';

import type { Coordenadas, Lead } from '@/lib/types';
import { enrichLeadData } from '@/ai/flows/enrich-lead-data';
import { initializeFirebase } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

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

export async function enrichAndSaveLead(input: {
    empresa: string;
    web: string;
    sector?: string;
    zona?: string;
}): Promise<{ data?: Lead; error?: string }> {
    try {
        // Call the AI enrichment flow
        const enrichedData = await enrichLeadData({
            empresa: input.empresa,
            web: input.web,
            sector: input.sector || '',
            zona: input.zona || ''
        });

        // Prepare the final Lead object for Firestore
        const newLead: Lead = {
            ...enrichedData,
            id: uuidv4(), // Generate a new unique ID
            etapa: 'Investigando', // Set initial stage
            historial: [],
        };

        // Save to Firestore non-blockingly
        const { firestore } = initializeFirebase();
        const leadsCollection = collection(firestore, 'leads');
        addDocumentNonBlocking(leadsCollection, newLead);

        return { data: newLead };

    } catch (error) {
        console.error('Error enriching and saving lead:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during AI analysis.';
        return { error: errorMessage };
    }
}

    