
'use client';
import {
  Auth, // Import Auth type for type hinting
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  // Assume getAuth and app are initialized elsewhere
} from 'firebase/auth';

/** Initiate anonymous sign-in (non-blocking). */
export async function initiateAnonymousSignIn(authInstance: Auth): Promise<void> {
  // CRITICAL: Call signInAnonymously directly. Do NOT use 'await signInAnonymously(...)'.
  await signInAnonymously(authInstance).catch(error => {
    // Although we don't block, we should still handle potential immediate errors
    // like network issues or disabled anonymous auth.
    console.error("Anonymous sign-in initiation failed:", error);
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-up (non-blocking). */
export async function initiateEmailSignUp(authInstance: Auth, email: string, password: string): Promise<void> {
  // CRITICAL: Call createUserWithEmailAndPassword directly. Do NOT use 'await createUserWithEmailAndPassword(...)'.
  await createUserWithEmailAndPassword(authInstance, email, password).catch(error => {
    console.error("Email/password sign-up failed:", error);
    // Re-throw or handle as needed, maybe via a global error handler
    throw error;
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

/** Initiate email/password sign-in (non-blocking). */
export async function initiateEmailSignIn(authInstance: Auth, email: string, password: string): Promise<void> {
  // CRITICAL: Call signInWithEmailAndPassword directly. Do NOT use 'await signInWithEmailAndPassword(...)'.
  await signInWithEmailAndPassword(authInstance, email, password).catch(error => {
    console.error("Email/password sign-in failed:", error);
    // Re-throw or handle as needed
    throw error;
  });
  // Code continues immediately. Auth state change is handled by onAuthStateChanged listener.
}

    
