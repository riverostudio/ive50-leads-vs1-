
"use server";

type DistanceMatrixResult = {
    distance: string;
    duration: string;
}

// Fixed origin point for distance calculation (e.g., office in Madrid center)
const ORIGIN_COORDS = { lat: 40.416775, lng: -3.703790 };

export async function getDistanceMatrix(destination: { lat: number, lng: number }): Promise<{ data?: DistanceMatrixResult; error?: string }> {
    if (!process.env.GOOGLE_MAPS_API_KEY) {
        return { error: 'Google Maps API Key is not configured.' };
    }

    const origin = `${ORIGIN_COORDS.lat},${ORIGIN_COORDS.lng}`;
    const dest = `${destination.lat},${destination.lng}`;
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origin}&destinations=${dest}&key=${apiKey}&units=metric&language=es`;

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
            duration: element.duration.text
        };

        return { data: result };

    } catch (error) {
        console.error("Distance Matrix API error:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        return { error: errorMessage };
    }
}

    