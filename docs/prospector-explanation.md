
# El Proceso Completo del Explorador Inteligente

Cuando introduces una descripción en el Explorador Inteligente, como **"Fabricantes de calzado de piel en Madrid"**, se desencadena un sofisticado proceso automatizado que imita y mejora el trabajo de un analista de ventas. El ciclo completo puede durar entre **2 y 4 minutos** y se divide en tres fases clave.

---

### Fase 1: Descubrimiento (Duración: 2-5 segundos)

El objetivo de esta fase es generar una lista inicial de candidatos en bruto.

- **Tecnología Usada:** API de Google Places.
- **Proceso Técnico:**
    1.  **Optimización de Búsqueda:** El sistema no busca tu frase literalmente. La enriquece para que sea más efectiva para la API de Google. Tu búsqueda se convierte en algo como: `"Fabricantes de calzado de piel en Madrid (tienda, marca, e-commerce, fabricante, mayorista) -consultoría -agencia"`. Esto aumenta la probabilidad de encontrar empresas relevantes y descarta las de servicios.
    2.  **Llamada a la API:** Se realiza una petición a Google Places, solicitando un máximo de 15 empresas que coincidan con la búsqueda optimizada dentro de la Comunidad de Madrid.
    3.  **Filtrado Básico:** De los resultados de Google, se descartan automáticamente aquellos cuya web es un perfil de red social (Instagram, Facebook, etc.), ya que no son útiles para el análisis posterior.
- **Resultado de la Fase:** Una lista de hasta 15 empresas candidatas. Para nuestro ejemplo, imaginemos que encuentra una llamada **"Zapatería Veloz"**.

---

### Fase 2: Filtrado y Micro-Análisis (Duración: 2-4 minutos)

Esta es la fase más larga y donde ocurre la verdadera inteligencia. El sistema analiza **cada uno de los 15 candidatos, uno por uno**.

- **Tecnología Usada:** Web scraping personalizado (`getCompanyWebsiteContentTool`) y un modelo de IA específico (`preliminaryAnalysisPrompt` con Gemini 2.5 Pro).
- **Proceso Técnico (para "Zapatería Veloz"):**
    1.  **Filtros de Descarte Rápido:** Antes de gastar recursos de IA, se aplican reglas lógicas para eliminar "ruido":
        -   ¿El nombre contiene palabras prohibidas como "consultoría" o "ayuntamiento"? **No. Pasa.**
        -   ¿La categoría de Google es un tipo de negocio descartado (ej: "restaurante")? **No, es "shoe_store". Pasa.**
    2.  **Análisis Web (Scraping):** El sistema visita `zapateriaveloz.com`. Descarga el texto de la página principal y, si las encuentra, también de las páginas de "Envíos" y "Contacto".
    3.  **Análisis con IA:** Se envía toda la información recopilada a Gemini con una orden muy concreta: "Actúa como un analista de logística y rellena este formulario JSON sobre 'Zapatería Veloz'". El modelo debe determinar:
        -   `international_shipping_signal`: ¿El texto menciona envíos a Francia o venta en dólares? Si es así, **`"true"`**.
        -   `parcel_fit`: ¿Venden zapatos? Sí. Es un producto perfecto para paquetería estándar. **`"true"`**.
        -   `volumen_estimado_tier`: La web dice "distribuimos a más de 50 tiendas". La IA lo interpreta como un volumen de envíos **`"alto"`**.
        -   `why_this_lead`: La IA resume: **"Fabricante de calzado con distribución, indicativo de operaciones logísticas B2B."**
    4.  **Cálculo de Score Preliminar:** Un algoritmo interno asigna puntos basados en las respuestas de la IA: +30 por señal internacional, +20 por ser `parcel_fit`, +15 por volumen alto, etc. "Zapatería Veloz" obtiene un **score de 85**.
    5.  **Veredicto Final:** Como 85 es mayor que 65, "Zapatería Veloz" se clasifica como **"Cualificado"**. Si otro candidato falla en el análisis (ej: su web está caída), se mueve a "Descartados" con el motivo "Web inaccesible", y el proceso continúa sin detenerse.
- **Resultado de la Fase:** Una lista de candidatos clasificados, cada uno con su score, la justificación de la IA y un veredicto.

---

### Fase 3: Búsqueda Evolutiva (Solo al pulsar "Prospectar Más")

Esta fase convierte un simple botón en un ciclo de aprendizaje, refinando la búsqueda en cada iteración.

- **Tecnología Usada:** Un modelo de IA de refinamiento (`refineSearchQueryPrompt`).
- **Proceso Técnico:**
    1.  **Análisis de Resultados:** El sistema ve que "Zapatería Veloz" fue un buen resultado, pero quizás otro candidato llamado "Reparación de Calzado Manolo" fue descartado.
    2.  **Llamada de Refinamiento a la IA:** Le pide al modelo: "Mi búsqueda fue 'Fabricantes de calzado...'. 'Zapatería Veloz' es un buen ejemplo y 'Reparación Manolo' es uno malo. Dame una nueva búsqueda para Google más precisa."
    3.  **Nueva Búsqueda Inteligente:** La IA podría devolver: `"fabricantes de calzado" OR "mayorista de zapatos" en Madrid -reparación -arreglo"`.
    4.  **Reinicio del Ciclo:** El sistema vuelve a la Fase 1, pero esta vez con esta consulta mucho más inteligente y precisa.

Este proceso asegura que cada vez que buscas o pides más resultados, la calidad de los candidatos aumenta exponencialmente.
