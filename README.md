# EstudioPro MIR

Mini web app gratuita para transformar cualquier PDF o apuntes en:
1. **Apuntes de estudio autosuficientes** (sin lagunas, con tablas, bloques de matices/trampas, glosario y checklist).
2. **Examen tipo test interactivo nivel oposición (MIR)** con baremo `+3 / -1` y solucionario comentado opción por opción.
3. Exportación a **Markdown completo (`.md`)** e **impresión / PDF**.

Funciona con un **pipeline en 3 pasos** (`/api/extract` → `/api/notes` → `/api/quiz`) y control de cuota diaria (**20 documentos/día** globales, **3/día** por persona).

---

## Puesta en marcha en local (2 minutos)

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea `.env.local` a partir de `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Pega tu clave gratuita de **Google AI Studio** (`https://aistudio.google.com/apikey`) en `GEMINI_API_KEY`.
   *(En local no necesitas Upstash Redis: usa memoria automáticamente).*
4. Arranca el servidor:
   ```bash
   npm run dev
   ```
   Abre `http://localhost:3000`.

---

## Despliegue 100% gratis en Vercel (con límite de 20 docs/día)

1. Crea una base de datos Redis gratis en [Upstash](https://console.upstash.com/) y copia `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`.
2. Sube esta carpeta a un repositorio en GitHub.
3. Importa el repositorio en [Vercel](https://vercel.com/) (plan Hobby gratuito).
4. En **Settings → Environment Variables**, añade:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `DAILY_GLOBAL_LIMIT=20`
   - `DAILY_IP_LIMIT=3`
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
5. Haz Deploy y comparte tu enlace público.
