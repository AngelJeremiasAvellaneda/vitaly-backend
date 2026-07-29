#!/bin/bash

# ============================================================================
# Quick Fix Script - RLS Policies
# ============================================================================
# Este script automatiza la actualización de RLS policies en Supabase
# Requiere: supabase-cli instalado y autenticado
# ============================================================================

echo "🔐 Vitaly RLS Policies Fix"
echo "=========================="
echo ""

# Verificar que estamos en el directorio correcto
if [ ! -f "FIX-RLS-POLICIES.sql" ]; then
    echo "❌ Error: FIX-RLS-POLICIES.sql no encontrado"
    echo "   Debes estar en el directorio: vitaly-backend/"
    exit 1
fi

echo "✅ Encontrado: FIX-RLS-POLICIES.sql"
echo ""
echo "Próximos pasos:"
echo "1. Abre: https://app.supabase.com"
echo "2. Selecciona tu proyecto"
echo "3. SQL Editor → New Query"
echo "4. Copia el contenido de FIX-RLS-POLICIES.sql"
echo "5. Ejecuta (Ctrl+Enter)"
echo ""
echo "Alternativamente (si tienes supabase-cli):"
echo ""
echo "  supabase db execute --file FIX-RLS-POLICIES.sql"
echo ""
echo "Luego:"
echo "  npm run dev"
echo ""

# Si quieres, mostrar el contenido del archivo
read -p "¿Mostrar contenido de FIX-RLS-POLICIES.sql? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "=========================="
    cat FIX-RLS-POLICIES.sql
    echo "=========================="
fi

echo ""
echo "✨ Para más detalles, lee: RLS-FIX-GUIDE.md"
