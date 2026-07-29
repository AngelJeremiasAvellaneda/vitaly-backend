# 🚀 Vitaly Backend - Guía de Deployment

## 📋 Opciones de Deployment

### 1. 🔷 Vercel (Recomendado para Serverless)

#### Ventajas
- Deploy automático desde GitHub
- SSL gratis
- CDN global
- Fácil configuración

#### Pasos

1. **Instalar Vercel CLI**
```bash
npm i -g vercel
```

2. **Crear vercel.json**
```json
{
  "version": 2,
  "builds": [
    {
      "src": "dist/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "dist/index.js"
    }
  ]
}
```

3. **Deploy**
```bash
npm run build
vercel --prod
```

4. **Configurar Variables de Entorno**
- Ve a tu proyecto en Vercel Dashboard
- Settings > Environment Variables
- Agrega todas las variables del .env

---

### 2. 🚂 Railway (Recomendado para Node.js)

#### Ventajas
- Deploy desde GitHub automático
- Base de datos PostgreSQL incluida
- Logs en tiempo real
- $5/mes de crédito gratis

#### Pasos

1. **Conectar Repositorio**
- Ve a [railway.app](https://railway.app)
- New Project > Deploy from GitHub
- Selecciona tu repositorio

2. **Configurar Variables**
- Settings > Variables
- Pega todas las variables del .env

3. **Deploy Automático**
- Railway detecta automáticamente Node.js
- Ejecuta `npm run build` y `npm start`

---

### 3. 🎨 Render

#### Ventajas
- Plan gratuito disponible
- SSL automático
- Deploy desde GitHub
- PostgreSQL incluido

#### Pasos

1. **Crear Web Service**
- Ve a [render.com](https://render.com)
- New > Web Service
- Conecta tu repositorio

2. **Configuración**
```
Build Command: npm install && npm run build
Start Command: npm start
```

3. **Variables de Entorno**
- Environment > Add Environment Variable
- Agrega todas las variables

---

### 4. 🐳 Docker (Cualquier Plataforma)

#### Ventajas
- Portabilidad total
- Mismo entorno en dev y prod
- Fácil escalabilidad

#### Pasos

1. **Build Imagen**
```bash
docker build -t vitaly-backend .
```

2. **Run Container**
```bash
docker run -d \
  -p 3000:3000 \
  --env-file .env \
  --name vitaly-backend \
  vitaly-backend
```

3. **Docker Compose**
```bash
docker-compose up -d
```

#### Deploy en AWS ECS / Google Cloud Run / Azure Container Instances

```bash
# AWS ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
docker tag vitaly-backend:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/vitaly-backend:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/vitaly-backend:latest
```

---

### 5. ☁️ AWS Elastic Beanstalk

#### Ventajas
- Escalado automático
- Load balancing incluido
- Integración con RDS

#### Pasos

1. **Instalar EB CLI**
```bash
pip install awsebcli
```

2. **Inicializar**
```bash
eb init -p node.js-18 vitaly-backend
```

3. **Crear Entorno**
```bash
eb create vitaly-production
```

4. **Deploy**
```bash
eb deploy
```

---

### 6. 🌊 DigitalOcean App Platform

#### Ventajas
- $5/mes plan básico
- Fácil configuración
- Escalado simple

#### Pasos

1. **Crear App**
- Ve a [digitalocean.com/products/app-platform](https://www.digitalocean.com/products/app-platform)
- Create App > GitHub

2. **Configurar**
```
Build Command: npm run build
Run Command: npm start
```

3. **Variables de Entorno**
- Settings > App-Level Environment Variables

---

## 🔧 Configuración Post-Deployment

### 1. Verificar Health Check

```bash
curl https://tu-dominio.com/health
```

Respuesta esperada:
```json
{
  "status": "healthy",
  "timestamp": "2024-02-12T..."
}
```

### 2. Configurar Dominio Personalizado

#### Vercel
```bash
vercel domains add vitaly-api.tudominio.com
```

#### Railway / Render
- Settings > Custom Domain
- Agregar CNAME en tu DNS

### 3. Configurar SSL

Todas las plataformas mencionadas incluyen SSL automático con Let's Encrypt.

### 4. Configurar CORS

Actualiza `.env` en producción:
```env
ALLOWED_ORIGINS=https://tu-app.com,https://www.tu-app.com
```

---

## 📊 Monitoring y Logs

### 1. Sentry (Errores)

```bash
npm install @sentry/node
```

```typescript
// src/index.ts
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});
```

### 2. LogTail / Papertrail (Logs)

```bash
npm install winston winston-logtail
```

### 3. DataDog / New Relic (APM)

Para monitoreo de performance y métricas.

---

## 🔐 Seguridad en Producción

### 1. Rate Limiting

```bash
npm install express-rate-limit
```

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100 // límite de requests
});

app.use('/api/', limiter);
```

### 2. Helmet (Security Headers)

```bash
npm install helmet
```

```typescript
import helmet from 'helmet';
app.use(helmet());
```

### 3. Variables de Entorno

⚠️ **NUNCA** commitear el archivo `.env` a Git

Usar servicios de secrets management:
- AWS Secrets Manager
- Google Cloud Secret Manager
- HashiCorp Vault

---

## 🚀 CI/CD con GitHub Actions

Crear `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm test
      
      - name: Build
        run: npm run build
      
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 📈 Escalabilidad

### Horizontal Scaling

1. **Load Balancer**
   - AWS ALB
   - NGINX
   - Cloudflare Load Balancing

2. **Multiple Instances**
   ```bash
   # PM2 para múltiples procesos
   npm install -g pm2
   pm2 start dist/index.js -i max
   ```

### Vertical Scaling

Aumentar recursos del servidor:
- CPU: 2 cores → 4 cores
- RAM: 2GB → 4GB
- Disco: SSD NVMe

### Database Scaling

1. **Connection Pooling**
   ```typescript
   // Supabase ya incluye pooling
   const supabase = createClient(url, key, {
     db: { schema: 'public' },
     global: { 
       headers: { 'x-vitaly-backend': '1' }
     }
   });
   ```

2. **Read Replicas**
   - Configurar en Supabase Dashboard
   - Separar lecturas de escrituras

3. **Caching con Redis**
   ```bash
   npm install redis
   ```

---

## 🔄 Rollback Strategy

### Vercel
```bash
vercel rollback
```

### Railway
- Dashboard > Deployments > Rollback

### Docker
```bash
docker pull vitaly-backend:previous-tag
docker-compose up -d
```

---

## ✅ Checklist Pre-Deployment

- [ ] Todas las variables de entorno configuradas
- [ ] Base de datos migrada y con RLS activo
- [ ] SSL configurado
- [ ] CORS configurado correctamente
- [ ] Rate limiting habilitado
- [ ] Monitoring configurado (Sentry)
- [ ] Logs centralizados
- [ ] Health checks funcionando
- [ ] Backup de base de datos configurado
- [ ] Dominio personalizado configurado
- [ ] CI/CD pipeline funcionando

---

## 🆘 Troubleshooting en Producción

### Error: Cannot connect to database
```bash
# Verificar variables de entorno
echo $SUPABASE_URL
echo $SUPABASE_ANON_KEY

# Verificar conectividad
curl $SUPABASE_URL/rest/v1/
```

### Error: OpenAI timeout
```typescript
// Aumentar timeout
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 60000 // 60 segundos
});
```

### Error: Memory limit exceeded
```bash
# Aumentar límite de memoria en Node.js
node --max-old-space-size=4096 dist/index.js
```

---

## 📞 Soporte

- Documentación: [README.md](README.md)
- Issues: GitHub Issues
- Email: dev@vitaly.app

---

✅ **Backend listo para producción con múltiples opciones de deployment**
