# Variables de entorno para Railway

Configura estas variables en Railway → tu proyecto → Variables:

```
NODE_ENV=production
PORT=3000

OPENAI_API_KEY=<tu_openai_api_key>

SUPABASE_URL=<tu_supabase_url>
SUPABASE_ANON_KEY=<tu_supabase_anon_key>
SUPABASE_SERVICE_ROLE_KEY=<tu_supabase_service_role_key>

ALLOWED_ORIGINS=*
```

Railway asigna automáticamente el PORT.

> No subas los valores reales a GitHub. Usa las variables de entorno de Railway directamente.
