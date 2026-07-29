FROM node:18-alpine

WORKDIR /app

# Copiar dependencias primero (cache layer)
COPY package*.json ./

# Instalar todas las dependencias (incluyendo devDeps para build)
RUN npm ci

# Copiar código fuente
COPY . .

# Compilar TypeScript
RUN npm run build

# Eliminar devDependencies para reducir tamaño
RUN npm prune --production

EXPOSE 3000

CMD ["node", "dist/index.js"]
