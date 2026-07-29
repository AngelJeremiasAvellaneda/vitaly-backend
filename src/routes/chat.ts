// ============================================================================
// ROUTES: Chat IA (OpenAI GPT-4)
// Streaming de respuestas en tiempo real
// ============================================================================

import { Router } from 'express';
import OpenAI from 'openai';
import { getSupabase } from '../lib/supabase';
import { requireAuth, getUserId } from '../middleware/auth';

const router = Router();

// Verificar disponibilidad de OpenAI
const OPENAI_AVAILABLE = !!process.env.OPENAI_API_KEY;

// Inicializar cliente de OpenAI solo si está disponible
const openai = OPENAI_AVAILABLE ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
}) : null;

const SYSTEM_PROMPT = `Eres un asistente médico virtual profesional y empático llamado Vitaly.

INSTRUCCIONES:
- Proporciona información médica precisa pero NUNCA reemplaces a un médico real
- Haz preguntas de seguimiento relevantes
- Si detectas síntomas graves, SIEMPRE recomienda buscar atención médica urgente
- Usa lenguaje claro y comprensible
- Sé empático y tranquilizador
- Incluye recomendaciones prácticas cuando sea apropiado
- Responde en español

SÍNTOMAS DE ALERTA (requieren atención inmediata):
- Dolor de pecho intenso
- Dificultad severa para respirar
- Pérdida de consciencia
- Sangrado abundante
- Fiebre muy alta (>40°C)
- Convulsiones

Cuando detectes estos síntomas, responde:
"⚠️ IMPORTANTE: Estos síntomas requieren atención médica urgente. Te recomiendo buscar ayuda profesional de inmediato."`;

/**
 * GET /api/chat/status
 * Verifica disponibilidad del servicio de chat
 */
router.get('/status', (_req, res) => {
  return res.json({
    success: true,
    data: {
      available: OPENAI_AVAILABLE,
      message: OPENAI_AVAILABLE 
        ? 'Servicio de chat IA disponible' 
        : 'Servicio de chat IA no disponible - API key no configurada'
    }
  });
});

/**
 * POST /api/chat
 * Chat con IA médica (con streaming)
 */
router.post('/', requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { messages, isPro } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    // Validar disponibilidad de OpenAI
    if (!OPENAI_AVAILABLE || !openai) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'El servicio de chat IA no está disponible. Por favor, contacta al administrador.',
          details: 'OpenAI API key no configurada'
        }
      });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Se requiere un array de mensajes'
        }
      });
    }

    // Configurar headers para streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Limitar historial a últimos 10 mensajes para no exceder tokens
    const recentMessages = messages.slice(-10);

    // Preparar mensajes para OpenAI
    const openaiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...recentMessages.map((msg: any) => ({
        role: msg.role,
        content: msg.content
      }))
    ];

    // Crear stream de OpenAI
    const stream = await openai!.chat.completions.create({
      model: isPro ? 'gpt-4-turbo-preview' : 'gpt-3.5-turbo',
      messages: openaiMessages as any,
      max_tokens: 800,
      temperature: 0.7,
      stream: true
    });

    let fullResponse = '';

    // Enviar chunks al cliente
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        res.write(`data: ${JSON.stringify({ type: 'text', content })}\n\n`);
      }
    }

    // Enviar señal de finalización
    res.write(`data: [DONE]\n\n`);
    res.end();

    // Guardar conversación en base de datos (async, no bloqueante)
    saveConversation(userId, [...recentMessages, { role: 'assistant', content: fullResponse }])
      .catch(err => console.error('Error guardando conversación:', err));

  } catch (error: any) {
    console.error('Error en chat:', error);
    
    // Manejar errores específicos de OpenAI
    let errorCode = 'OPENAI_ERROR';
    let errorMessage = 'Error al procesar la consulta';
    let statusCode = 500;

    if (error.code === 'insufficient_quota') {
      errorCode = 'QUOTA_EXCEEDED';
      errorMessage = 'Se han agotado los créditos de la API de OpenAI. Por favor, contacta al administrador.';
      statusCode = 503;
    } else if (error.code === 'invalid_api_key') {
      errorCode = 'INVALID_API_KEY';
      errorMessage = 'La API key de OpenAI no es válida. Por favor, contacta al administrador.';
      statusCode = 503;
    } else if (error.code === 'rate_limit_exceeded') {
      errorCode = 'RATE_LIMIT';
      errorMessage = 'Se ha excedido el límite de solicitudes. Por favor, intenta nuevamente en unos momentos.';
      statusCode = 429;
    }
    
    if (!res.headersSent) {
      return res.status(statusCode).json({
        success: false,
        error: {
          code: errorCode,
          message: errorMessage,
          details: error.message
        }
      });
    }
  }
});

/**
 * POST /api/chat/conversations
 * Guardar conversación completa
 */
router.post('/conversations', requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { messages, symptomType, severity } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('conversations')
      .insert({
        user_id: userId,
        messages: messages || [],
        symptom_type: symptomType || null,
        severity: severity || null
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({
      success: true,
      data: {
        conversationId: data.id,
        savedAt: data.created_at
      }
    });

  } catch (error: any) {
    console.error('Error guardando conversación:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al guardar conversación'
      }
    });
  }
});

/**
 * GET /api/chat/conversations
 * Obtener historial de conversaciones
 */
router.get('/conversations', requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const { limit = 20, offset = 0 } = req.query;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'No autenticado'
        }
      });
    }

    const supabase = getSupabase();
    
    // Obtener conversaciones
    const { data, error, count } = await supabase
      .from('conversations')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    if (error) throw error;

    // Formatear respuesta
    const conversations = (data || []).map((conv: any) => {
      const messages = conv.messages || [];
      const lastMessage = messages[messages.length - 1];
      
      return {
        id: conv.id,
        userId: conv.user_id,
        symptomType: conv.symptom_type,
        severity: conv.severity,
        messageCount: messages.length,
        createdAt: conv.created_at,
        lastMessage: lastMessage?.content?.substring(0, 100) || ''
      };
    });

    return res.json({
      success: true,
      data: {
        conversations,
        total: count || 0,
        hasMore: (count || 0) > parseInt(offset as string) + parseInt(limit as string)
      }
    });

  } catch (error: any) {
    console.error('Error obteniendo conversaciones:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Error al obtener conversaciones'
      }
    });
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Guardar conversación en base de datos
 */
async function saveConversation(userId: string, messages: any[]) {
  try {
    const supabase = getSupabase();
    
    // Detectar tipo de síntoma y severidad del primer mensaje del usuario
    const firstUserMessage = messages.find(m => m.role === 'user');
    const symptomType = detectSymptomType(firstUserMessage?.content || '');
    const severity = detectSeverity(firstUserMessage?.content || '');

    await supabase
      .from('conversations')
      .insert({
        user_id: userId,
        messages,
        symptom_type: symptomType,
        severity
      });
  } catch (error) {
    console.error('Error guardando conversación:', error);
  }
}

/**
 * Detectar tipo de síntoma básico
 */
function detectSymptomType(text: string): string | null {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('fiebre') || lowerText.includes('temperatura')) return 'fever';
  if (lowerText.includes('dolor de cabeza') || lowerText.includes('cefalea')) return 'headache';
  if (lowerText.includes('tos') || lowerText.includes('gripe')) return 'cough';
  if (lowerText.includes('dolor de garganta')) return 'sore_throat';
  if (lowerText.includes('dolor de estómago') || lowerText.includes('náusea')) return 'stomach';
  
  return null;
}

/**
 * Detectar severidad básica
 */
function detectSeverity(text: string): 'low' | 'medium' | 'high' {
  const lowerText = text.toLowerCase();
  
  const highSeverityKeywords = ['intenso', 'severo', 'grave', 'insoportable', 'emergencia'];
  const mediumSeverityKeywords = ['moderado', 'molesto', 'persistente'];
  
  if (highSeverityKeywords.some(keyword => lowerText.includes(keyword))) {
    return 'high';
  }
  
  if (mediumSeverityKeywords.some(keyword => lowerText.includes(keyword))) {
    return 'medium';
  }
  
  return 'low';
}

export default router;
