
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { SearchCompaniesInputSchema, SearchCompaniesOutputSchema, GetWebsiteContentInputSchema, GetWebsiteContentOutputSchema } from '@/ai/types';
import { collection, getDocs } from 'firebase/firestore';
import { initializeServerApp } from '@/firebase/server-init';


/**
 * Herramienta para simular una búsqueda web de empresas.
 * Devuelve una lista de candidatos potenciales basados en una consulta, filtrando los duplicados.
 */
export const searchCompaniesTool = ai.defineTool(
    {
        name: 'searchCompaniesTool',
        description: 'Busca empresas en España basadas en una consulta. Filtra duplicados existentes.',
        input: {
            schema: SearchCompaniesInputSchema,
        },
        output: {
            schema: SearchCompaniesOutputSchema,
        },
    },
    async (input) => {
        console.log(`[searchCompaniesTool] Buscando: "${input.queryText}" en ${input.comunidadAutonoma}`);
        
        let existingDomains: string[] = [];
        try {
            const { firestore } = initializeServerApp();
            const leadsRef = collection(firestore, 'leads');
            const existingLeadsSnapshot = await getDocs(leadsRef);
            existingDomains = existingLeadsSnapshot.docs.map(doc => {
                try {
                    const web = doc.data().web;
                    return web ? new URL(web).hostname.replace('www.', '') : null;
                } catch {
                    return null;
                }
            }).filter((d): d is string => d !== null);
        } catch (error) {
             console.warn('[searchCompaniesTool] No se pudo acceder a Firestore para filtrar duplicados. El error fue ignorado.', error);
        }


        // ** SIMULACIÓN DE BÚSQUEDA WEB **
        // En una aplicación real, aquí se llamaría a una API de búsqueda como Google Search.
        // Por ahora, usamos datos de ejemplo para simular los resultados.
        const mockResults = [
            { companyName: "EcoBelleza Pura", websiteUrl: "https://www.ecobellezapura.es", snippet: "Cosmética vegana y natural hecha en Madrid. Exportamos a toda Europa." },
            { companyName: "Moda Sostenible BCN", websiteUrl: "https://www.modabcn.dev", snippet: "Ropa ecológica y de comercio justo desde Barcelona." },
            { companyName: "TechLogistics Sur", websiteUrl: "https://www.techlogistics-sur.es", snippet: "Soluciones de logística para e-commerce en Andalucía." },
            { companyName: "Gourmet del Norte", websiteUrl: "https://www.gourmetdelnorte.com", snippet: "Distribución de productos artesanos de Galicia y Asturias." },
            { companyName: "Juguetes Creativos Valencia", websiteUrl: "https://www.juguetesvalencia.com", snippet: "Fabricante de juguetes educativos de madera." },
        ];

        // Filtramos para no incluir dominios que ya existen en la BD
        const newResults = mockResults.filter(result => {
             try {
                const domain = new URL(result.websiteUrl).hostname.replace('www.', '');
                return !existingDomains.includes(domain);
            } catch {
                return false;
            }
        });

        return newResults.slice(0, input.limit);
    }
);


/**
 * Herramienta para "visitar" una URL y extraer su contenido textual.
 * En una implementación real, esto usaría un scraper o una librería como Cheerio/Puppeteer.
 */
export const getWebsiteContentTool = ai.defineTool(
    {
        name: 'getWebsiteContentTool',
        description: 'Obtiene el contenido textual de una lista de URLs de un sitio web.',
         input: {
            schema: GetWebsiteContentInputSchema,
        },
        output: {
            schema: GetWebsiteContentOutputSchema,
        },
    },
    async (input) => {
        console.log(`[getWebsiteContentTool] Obteniendo contenido de: ${input.websiteUrl}`);
        
        // ** SIMULACIÓN DE SCRAPING **
        // Aquí se haría un fetch de la URL y se limpiaría el HTML para obtener el texto.
        // Devolvemos un texto de ejemplo que la IA pueda analizar.
        const mockContent = `
            Sobre nosotros: EcoBelleza Pura nació en Madrid con la misión de crear cosmética 100% vegana y libre de crueldad. 
            Usamos ingredientes naturales y envases reciclables. Nuestra filosofía es simple: belleza consciente.
            Envíos y Devoluciones: Ofrecemos envíos a toda la península y Baleares en 24/48h. Para envíos internacionales a Francia, Alemania y Portugal, el tiempo es de 3-5 días. 
            Trabajamos con SEUR y Correos Express. Las devoluciones son gratuitas durante los primeros 30 días.
            Contacto: ¿Tienes dudas? Escríbenos a contacto@ecobellezapura.es o llama al 912 345 678. Nuestro almacén está en Getafe.
            Trabaja con nosotros: Buscamos un responsable de logística para unirse a nuestro equipo en expansión.
            Powered by Shopify.
        `;

        return [{
            id: uuidv4(),
            url: input.websiteUrl,
            title: "Página de Inicio - EcoBelleza Pura",
            excerpt: mockContent,
        }];
    }
);
