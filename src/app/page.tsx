
'use client';

import { AnimatedLoginForm } from "@/components/auth/animated-login-form";
import { FirebaseClientProvider } from "@/firebase/client-provider";

export default function LoginPage() {
  return (
    <FirebaseClientProvider>
      <AnimatedLoginForm />
    </FirebaseClientProvider>
  );
}
