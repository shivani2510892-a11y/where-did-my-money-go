import { supabase } from './supabase';

// Calls the money-advisor Edge Function. The user's JWT is attached
// automatically by supabase.functions.invoke. Resolves to the advice text.
export async function askAdvisor(question = '') {
  const { data, error } = await supabase.functions.invoke('money-advisor', {
    body: { question: question.trim() },
  });

  if (error) {
    // For non-2xx responses the function's JSON error body is on error.context
    let message = error.message;
    try {
      const body = await error.context?.json?.();
      if (body?.error) message = body.error;
    } catch {
      // keep the generic message
    }
    throw new Error(message || 'Could not reach the advisor.');
  }
  if (!data?.advice) throw new Error('The advisor returned an empty reply.');
  return data.advice;
}
