'use client';

import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <section className="bg-background font-sans min-h-screen flex items-center justify-center text-center">
      <div className="container mx-auto px-4">
        <div className="flex justify-center">
          <div className="w-full sm:w-10/12 md:w-8/12">
            <div
              className="bg-[url(https://cdn.dribbble.com/users/285475/screenshots/2083086/dribbble_1.gif)] h-[250px] sm:h-[350px] md:h-[400px] bg-center bg-no-repeat bg-contain"
              aria-hidden="true"
            >
              <h1 className="text-center text-foreground text-6xl sm:text-7xl md:text-8xl pt-6 sm:pt-8 font-bold">
                404
              </h1>
            </div>

            <div className="mt-[-50px] md:mt-[-30px]">
              <h3 className="text-2xl text-foreground sm:text-3xl font-bold mb-4">
                Parece que te has perdido
              </h3>
              <p className="mb-6 text-muted-foreground sm:mb-5">
                ¡La página que buscas no está disponible!
              </p>

              <Button
                variant="default"
                onClick={() => router.push('/dashboard')}
                className="my-5"
              >
                Volver al Centro de Mando
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
