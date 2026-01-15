
'use server';

import type { Lead } from '@/lib/types';
import { enrichLeadData } from '@/ai/flows/enrich-lead-flow';
import { summarizeLeadData } from '@/ai/flows/summarize-lead-data';
import { initializeFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';


export async function enrichLead(lead: Lead): Promise<{ data?: any; error?: string }> {
    try {
        const enrichedData = await enrichLeadData(lead);
        // Clean the data to remove any 'undefined' values before saving to Firestore.
        const cleanedData = JSON.parse(JSON.stringify(enrichedData));

        const { firestore } = initializeFirebase();
        const leadRef = doc(firestore, 'leads', lead.id);

        const updatePayload = {
            ...cleanedData,
            enriquecidoEn: new Date().toISOString(),
        };

        // Non-blocking update
        updateDoc(leadRef, updatePayload).catch(err => {
            console.error("Failed to save enriched data to Firestore:", err);
        });

        return { data: updatePayload };
    } catch (error) {
        console.error('Error enriching lead:', error);
        
        let errorMessage = 'An unknown error occurred during AI analysis.';
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        
        return { error: errorMessage };
    }
}

export async function runLeadSummary(lead: Lead): Promise<{ data?: string; error?: string }> {
    try {
        const result = await summarizeLeadData(lead);
        const report = result.report;

        // Non-blocking update to save the report to the lead
        if (report) {
            const { firestore } = initializeFirebase();
            const leadRef = doc(firestore, 'leads', lead.id);
            updateDoc(leadRef, { reporteIA: report }).catch(err => {
                // Log error if saving the report fails, but don't block the user
                console.error("Failed to save AI report to Firestore:", err);
            });
        }
        
        return { data: report };
    } catch (error) {
        console.error('Error summarizing lead:', error);
        
        let errorMessage = 'An unknown error occurred during AI summary generation.';
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        
        return { error: errorMessage };
    }
}
