// controllers/rfController.js
//
// Endpoint del tutor Rey Filósofo.
// Los logs NO incluyen el contenido de la persona ni del documento:
// solo identificadores técnicos para rastrear errores.

const RFKernel = require('../services/rf/RFKernel');
const { sesionInvitado } = require('../middlewares/entradaSegura');

const rfController = {

  async process(req, res, next) {

    const requestId = Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 8);

    try {
      const sessionId = sesionInvitado(req.body.sessionId);
      const identitySessionId = sesionInvitado(req.body.identitySessionId);
      const {
        provider_module,
        content,
        message,
        user_response,
        metadata,
        activeAsset
      } = req.body;

      if (!sessionId) {
        return res.status(400).json({
          error: "El campo 'sessionId' es mandatorio para el rastreo de estados del Rey Filósofo."
        });
      }

      const inputContent =
        (typeof content === 'string' && content.trim())
          ? content.trim()
          : (typeof message === 'string' && message.trim())
            ? message.trim()
            : null;

      if (!inputContent) {
        return res.status(400).json({
          error: "El campo 'content' (o 'message') es obligatorio y no puede estar vacío."
        });
      }

      if (inputContent.length > 8000) {
        return res.status(400).json({ error: 'Tu mensaje es demasiado largo. El máximo es de 8.000 caracteres.' });
      }

      const userId = req.user ? req.user._id : null;

      const result = await RFKernel.process({
        req,
        userId,
        sessionId,
        identitySessionId: identitySessionId || null,
        provider_module: provider_module || 'AcademiaContextProvider',
        content: inputContent,
        user_response,
        metadata,
        externalContext: activeAsset
      });

      if (!result) {
        console.error('[RF ERROR] RFKernel devolvió vacío', requestId);
        return res.status(500).json({
          error: 'El motor Rey Filósofo no devolvió respuesta.'
        });
      }

      return res.status(200).json(result);

    } catch (error) {
      console.error('[RF CONTROLLER ERROR]', requestId, error.message);

      if (error?.code === 'AI_DAILY_LIMIT_REACHED') {
        return res.status(429).json({
          ok: false,
          code: 'AI_DAILY_LIMIT_REACHED',
          resetAt: error.resetAt
        });
      }

      if (error?.code === 'AI_PERSON_LIMIT_REACHED') return res.status(429).json({ ok: false, code: error.code, error: error.message });
      if (error?.motivo === 'cuota') return res.status(503).json({ ok: false, motivo: 'cuota', error: 'La IA está muy ocupada en este momento. Intenta de nuevo en un minuto.' });

      return res.status(500).json({
        error: 'Error interno en el procesamiento del Rey Filósofo.',
        requestId,
        detail:
          process.env.NODE_ENV === 'development'
            ? error.message
            : undefined
      });
    }
  }
};

module.exports = rfController;
