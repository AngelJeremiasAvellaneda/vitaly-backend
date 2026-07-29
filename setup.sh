#!/bin/bash

# ============================================================================
# VITALY BACKEND - Setup Script
# Script para configurar el proyecto desde cero
# ============================================================================

echo "🏥 Vitaly Backend - Setup"
echo "=========================="
echo ""

# Verificar Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js no está instalado. Por favor instala Node.js 18+ primero."
    exit 1
fi

echo "✅ Node.js $(node --version) detectado"

# Verificar npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm no está instalado."
    exit 1
fi

echo "✅ npm $(npm --version) detectado"
echo ""

# Instalar dependencias
echo "📦 Instalando dependencias..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Error instalando dependencias"
    exit 1
fi

echo "✅ Dependencias instaladas"
echo ""

# Verificar archivo .env
if [ ! -f .env ]; then
    echo "⚠️  Archivo .env no encontrado"
    echo "Por favor copia .env.example a .env y configura tus credenciales:"
    echo "  cp .env.example .env"
    echo "  nano .env"
    exit 1
fi

echo "✅ Archivo .env encontrado"
echo ""

# Verificar variables de entorno críticas
echo "🔍 Verificando variables de entorno..."

required_vars=("OPENAI_API_KEY" "SUPABASE_URL" "SUPABASE_ANON_KEY" "CLERK_SECRET_KEY")
missing_vars=()

for var in "${required_vars[@]}"; do
    if ! grep -q "^${var}=" .env || grep -q "^${var}=$" .env || grep -q "^${var}=your_" .env; then
        missing_vars+=("$var")
    fi
done

if [ ${#missing_vars[@]} -ne 0 ]; then
    echo "⚠️  Las siguientes variables de entorno necesitan ser configuradas:"
    for var in "${missing_vars[@]}"; do
        echo "  - $var"
    done
    echo ""
    echo "Por favor edita el archivo .env y configura estas variables."
    exit 1
fi

echo "✅ Variables de entorno configuradas"
echo ""

# Compilar TypeScript
echo "🔨 Compilando TypeScript..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Error compilando TypeScript"
    exit 1
fi

echo "✅ Compilación exitosa"
echo ""

# Instrucciones finales
echo "✨ Setup completado!"
echo ""
echo "📋 Próximos pasos:"
echo ""
echo "1. Configura la base de datos en Supabase:"
echo "   - Ejecuta database/schema.sql"
echo "   - Ejecuta database/triggers.sql"
echo "   - Ejecuta database/rls.sql"
echo "   - (Opcional) Ejecuta database/seed.sql"
echo ""
echo "2. Inicia el servidor de desarrollo:"
echo "   npm run dev"
echo ""
echo "3. El servidor estará disponible en:"
echo "   http://localhost:3000"
echo ""
echo "📚 Documentación: README.md"
echo "🐛 Troubleshooting: README.md#troubleshooting"
echo ""
