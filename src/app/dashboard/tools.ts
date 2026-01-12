
'use server';

import type {Coordenadas} from '@/lib/types';

type DistanceMatrixResult = {
  distance: string;
  duration: string;
};

export async function getDistanceMatrix(
  origin: Coordenadas,
  destination: Coordenadas
): Promise<{data?: DistanceMatrixResult; error?: string}> {
  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return {error: 'Google Maps API Key is not configured.'};
  }
  if (!origin) {
    return {error: 'Origin is not set.'};
  }

  const originStr = `${origin.lat},${origin.lng}`;
  const destStr = `${destination.lat},${destination.lng}`;
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originStr}&destinations=${destStr}&key=${apiKey}&units=metric&language=es`;

  try {
    const response = await fetch(url, {cache: 'force-cache'});
    const data = await response.json();

    if (data.status !== 'OK' || !data.rows[0].elements[0]) {
      throw new Error(data.error_message || 'Failed to retrieve distance data.');
    }

    const element = data.rows[0].elements[0];
    if (element.status !== 'OK') {
      return {error: 'Could not calculate a route to the destination.'};
    }

    const result: DistanceMatrixResult = {
      distance: element.distance.text,
      duration: element.duration.text,
    };

    return {data: result};
  } catch (error) {
    console.error('Distance Matrix API error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An unknown error occurred.';
    return {error: errorMessage};
  }
}

export async function geocodeAddress(
  address: string
): Promise<{data?: Coordenadas & { placeId?: string }; error?: string}> {
  if (!process.env.GOOGLE_MAPS_API_KEY) {
    return {error: 'Google Maps API Key is not configured.'};
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
    address
  )}&key=${apiKey}&region=ES`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' || data.results.length === 0) {
      throw new Error(
        data.error_message || `No results found for address: ${address}`
      );
    }

    const result = data.results[0];
    const location = result.geometry.location;
    return {data: {lat: location.lat, lng: location.lng, placeId: result.place_id}};
  } catch (error) {
    console.error('Geocoding API error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'An unknown error occurred.';
    return {error: errorMessage};
  }
}

export async function getPlaceDetails(coords: Coordenadas & { placeId?: string }): Promise<{data?: { types: string[] }; error?: string}> {
    if (!process.env.GOOGLE_MAPS_API_KEY) {
        return {error: 'Google Maps API Key is not configured.'};
    }

    let placeId = coords.placeId;

    // If placeId is not provided, try to find it using coordinates
    if (!placeId) {
        const reverseGeocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coords.lat},${coords.lng}&key=${process.env.GOOGLE_MAPS_API_KEY}`;
        try {
            const geoResponse = await fetch(reverseGeocodeUrl);
            const geoData = await geoResponse.json();
            if (geoData.status === 'OK' && geoData.results[0]) {
                placeId = geoData.results[0].place_id;
            } else {
                 return { error: 'Could not determine Place ID from coordinates.' };
            }
        } catch (error) {
             return { error: 'Failed to reverse geocode to find Place ID.' };
        }
    }
    
    if (!placeId) {
        return { error: 'Place ID is required and could not be determined.' };
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=types&key=${apiKey}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.status !== 'OK') {
            throw new Error(data.error_message || `Failed to get details for placeId: ${placeId}`);
        }

        return { data: { types: data.result.types } };
    } catch (error) {
        console.error('Place Details API error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { error: errorMessage };
    }
}

export async function getPageSpeedInsights(siteUrl: string): Promise<{data?: any, error?: string}> {
    if (!process.env.GEMINI_API_KEY) {
        return { error: 'API Key is not configured.' };
    }
    
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(siteUrl)}&key=${apiKey}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (response.status !== 200) {
            throw new Error(data.error?.message || 'Failed to retrieve PageSpeed Insights data.');
        }

        return { data };
    } catch (error) {
        console.error('PageSpeed Insights API error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { error: errorMessage };
    }
}

    