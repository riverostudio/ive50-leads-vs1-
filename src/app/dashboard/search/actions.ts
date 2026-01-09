"use server";
import { aiSearchForLeads } from '@/ai/flows/ai-search-for-leads';

export async function runAiSearch(query: string) {
  if (!query) {
    return { error: 'Query is required.' };
  }
  try {
    const result = await aiSearchForLeads({ query });
    return { data: result };
  } catch (error) {
    console.error(error);
    return { error: 'Failed to run AI search.' };
  }
}
