
'use server';

import type { Lead } from '@/lib/types';
import { initializeFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';


// This file is kept for potential future use but AI functionality is currently disabled.

export async function runLeadSummary(lead: Lead): Promise<{ data?: string; error?: string }> {
    return { error: "AI functionality is currently disabled." };
}
