// Este archivo es para el desarrollo local y pruebas de los flujos de Genkit.
// No se incluye en el build de producción.
import 'dotenv/config'; // Carga las variables de entorno desde .env

// Importa la instancia 'ai' ya configurada desde el archivo central.
import { ai } from "./genkit";

// Importa tus flujos y herramientas
import { prospectLeadsFlow } from "./flows/prospect-flow";
import * as tools from './tools/prospecting-tools';

// Exporta una configuración para el runner de desarrollo local de Genkit.
// Ya no define plugins aquí, ya que se heredan de la instancia 'ai' importada.
export default {
    ...ai.config,
    flows: [prospectLeadsFlow],
    tools: Object.values(tools),
    logLevel: "debug",
    enableTracingAndMetrics: true,
};
