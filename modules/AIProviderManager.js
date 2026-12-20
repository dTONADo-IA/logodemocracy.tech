'use strict';

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'config', 'ai-providers.json');
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

class AIProviderError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'AIProviderError';
    this.provider = details.provider || null;
    this.status = details.status || null;
    this.code = details.code || 'AI_PROVIDER_ERROR';
    this.retryAfterMs = Number.isFinite(details.retryAfterMs)
      ? details.retryAfterMs
      : null;
    this.recoverable = details.recoverable !== false;
  }
}

const cooldowns = new Map();

function env(name) {
  return String(process.env[name] || '').trim();
}

function retryAfterFromResponse(response) {
  const raw = response && response.headers && response.headers.get
    ? response.headers.get('retry-after')
    : null;

  if (!raw) return null;

  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.max(1000, seconds * 1000);
  }

  const date = Date.parse(raw);
  if (Number.isFinite(date)) return Math.max(1000, date - Date.now());

  return null;
}

function setCooldown(provider, durationMs) {
  const duration = Math.max(1000, Number(durationMs) || 60000);
  cooldowns.set(provider, Date.now() + duration);
}

function isCoolingDown(provider) {
  const until = cooldowns.get(provider) || 0;
  if (until <= Date.now()) {
    cooldowns.delete(provider);
    return false;
  }
  return true;
}

function providerKey(provider) {
  if (provider === 'groq') return env(config.providers.groq.apiKeyEnv);
  if (provider === 'gemini') return env(config.providers.gemini.apiKeyEnv);
  if (provider === 'cloudflare') return env(config.providers.cloudflare.apiKeyEnv);
  return '';
}

function providerReady(provider) {
  if (provider === 'cloudflare') {
    return !!(providerKey(provider) && env(config.providers.cloudflare.accountIdEnv));
  }
  return !!providerKey(provider);
}

function modelFor(provider, requestedModel, policy) {
  if (requestedModel) return requestedModel;

  if (policy === 'public-claims') return 'gemini-2.5-flash';

  const p = config.providers[provider];
  if (provider === 'cloudflare') return p.model;

  if (provider === 'gemini') return p.models.fast;
  return p.models.fast;
}

function endpoint(provider) {
  if (provider === 'groq') {
    return config.providers.groq.baseURL + '/chat/completions';
  }
  if (provider === 'gemini') {
    return config.providers.gemini.openAIBaseURL + '/chat/completions';
  }
  if (provider === 'cloudflare') {
    const p = config.providers.cloudflare;
    return `${p.baseURL}/${env(p.accountIdEnv)}/ai/run/${p.model}`;
  }
  throw new AIProviderError('Proveedor desconocido', { provider, recoverable: false });
}

function timeoutSignal(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

function extractText(data, provider) {
  if (provider === 'cloudflare') {
    const text = data && data.result && (data.result.response || data.result.output);
    return typeof text === 'string' ? text.trim() : '';
  }

  const value = data &&
    data.choices &&
    data.choices[0] &&
    data.choices[0].message &&
    data.choices[0].message.content;

  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) {
    return value.map(x => x && x.text || '').join('').trim();
  }
  return '';
}

function classifyHTTP(response, provider) {
  const retryAfterMs = retryAfterFromResponse(response);
  const status = response.status;

  return new AIProviderError(
    `${provider} respondió HTTP ${status}`,
    {
      provider,
      status,
      retryAfterMs,
      code: status === 429 ? 'RATE_LIMIT' : 'HTTP_ERROR',
      recoverable: true
    }
  );
}

async function requestOpenAI(provider, messages, options = {}) {
  const p = config.providers[provider];
  const key = providerKey(provider);
  if (!key) throw new AIProviderError(`Falta la clave de ${provider}`, {
    provider, code: 'MISSING_API_KEY'
  });

  const timeout = timeoutSignal(options.timeoutMs || p.timeoutMs || 30000);

  try {
    const headers = { 'Content-Type': 'application/json' };
    let body;

    if (provider === 'cloudflare') {
      headers.Authorization = `Bearer ${key}`;
      body = {
        messages,
        max_tokens: options.maxTokens || 1800,
        temperature: options.temperature ?? 0.2
      };
    } else {
      headers.Authorization = `Bearer ${key}`;
      body = {
        model: options.model || modelFor(provider, null, options.policy),
        messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens || 1800
      };
      if (options.json) body.response_format = { type: 'json_object' };
    }

    const response = await fetch(endpoint(provider), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: timeout.signal
    });

    if (!response.ok) throw classifyHTTP(response, provider);

    const data = await response.json();
    const text = extractText(data, provider);

    if (!text) {
      throw new AIProviderError(`${provider} devolvió una respuesta vacía`, {
        provider,
        code: 'EMPTY_RESPONSE',
        recoverable: true
      });
    }

    return { text, provider, model: body.model || p.model || null, raw: data };
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    throw new AIProviderError(`${provider}: ${error.message || 'fallo de red'}`, {
      provider,
      code: error.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR',
      recoverable: true
    });
  } finally {
    timeout.clear();
  }
}

async function requestPublicClaims(messages, options = {}) {
  const p = config.providers.gemini;
  const key = providerKey('gemini');
  if (!key) throw new AIProviderError('Falta GEMINI_API_KEY', {
    provider: 'gemini', code: 'MISSING_API_KEY'
  });

  const model = options.model || 'gemini-2.5-flash';
  const url = `${p.nativeBaseURL}/models/${model}:generateContent`;
  const timeout = timeoutSignal(options.timeoutMs || p.timeoutMs || 45000);

  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }]
    }));

  const system = messages
    .filter(m => m.role === 'system')
    .map(m => String(m.content || ''))
    .join('\n\n');

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key
      },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents,
        tools: [{ google_search: {} }],
        generationConfig: {
          temperature: options.temperature ?? 0.1,
          maxOutputTokens: options.maxTokens || 1800,
        }
      }),
      signal: timeout.signal
    });

    if (!response.ok) throw classifyHTTP(response, 'gemini');

    const data = await response.json();
    const candidate = data.candidates && data.candidates[0];
    const text = candidate && candidate.content && candidate.content.parts
      ? candidate.content.parts.map(p => p.text || '').join('').trim()
      : '';

    const chunks = candidate &&
      candidate.groundingMetadata &&
      candidate.groundingMetadata.groundingChunks;

    const sources = Array.isArray(chunks)
      ? chunks.map(item => {
          const web = item && item.web;
          return web && web.uri
            ? { uri: web.uri, title: web.title || web.uri }
            : null;
        }).filter(Boolean)
      : [];

    return {
      text,
      provider: 'gemini',
      model,
      sources,
      status: sources.length ? 'verificado_con_fuentes' : 'verificacion_no_disponible',
      raw: data
    };
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    throw new AIProviderError(`Gemini public-claims: ${error.message || 'fallo de red'}`, {
      provider: 'gemini',
      code: error.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR'
    });
  } finally {
    timeout.clear();
  }
}

function policyFor(moduleOrPolicy) {
  if (config.policies[moduleOrPolicy]) return moduleOrPolicy;
  return config.modules[String(moduleOrPolicy || '').toUpperCase()] || 'standard';
}

async function complete(options = {}) {
  const messages = Array.isArray(options.messages) ? options.messages : [];
  if (!messages.length) {
    throw new AIProviderError('Se requiere messages', {
      code: 'INVALID_ARGUMENT',
      recoverable: false
    });
  }

  const policy = policyFor(options.policy || options.module);
  const definition = config.policies[policy];
  if (!definition) {
    throw new AIProviderError(`Política desconocida: ${policy}`, {
      code: 'INVALID_POLICY',
      recoverable: false
    });
  }

  if (policy === 'public-claims') {
    try {
      const result = await requestPublicClaims(messages, options);
      if (!result.text) {
        throw new AIProviderError('Gemini devolvió una respuesta vacía', {
          provider: 'gemini',
          code: 'EMPTY_RESPONSE'
        });
      }
      return result;
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      throw new AIProviderError(error.message, { provider: 'gemini' });
    }
  }

  const providers = definition.providers.slice();
  const attempts = [];
  let personalKey = null;

  if (definition.allowPersonalGroq && typeof options.personalGroqKey === 'string' && options.personalGroqKey.trim().startsWith('gsk_')) {
    personalKey = String(options.personalGroqKey).trim();
  }

  for (const provider of providers) {
    if (!providerReady(provider)) {
      attempts.push({ provider, reason: 'not_configured' });
      continue;
    }

    if (isCoolingDown(provider)) {
      attempts.push({ provider, reason: 'cooldown' });
      continue;
    }

    try {
      const result = await requestOpenAI(provider, messages, {
        ...options,
        policy,
        model: options.model || modelFor(provider, null, policy)
      });
      return { ...result, policy, attempts };
    } catch (error) {
      const e = error instanceof AIProviderError
        ? error
        : new AIProviderError(error.message, { provider });

      attempts.push({
        provider,
        status: e.status,
        code: e.code,
        reason: e.message
      });

      if (e.status === 429) {
        setCooldown(provider, e.retryAfterMs || 60000);
      }
      // Cualquier AIProviderError del proveedor permite continuar al siguiente.
      continue;
    }
  }

  // La clave personal se prueba después de las claves institucionales.
  // Su 429 nunca activa el cooldown global del proveedor Groq.
  if (personalKey && definition.allowPersonalGroq) {
    try {
      const p = config.providers.groq;
      const timeout = timeoutSignal(options.timeoutMs || p.timeoutMs || 30000);
      try {
        const response = await fetch(p.baseURL + '/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${personalKey}`
          },
          body: JSON.stringify({
            model: options.model || p.models.fast,
            messages,
            temperature: options.temperature ?? 0.2,
            max_tokens: options.maxTokens || 1800,
            ...(options.json ? { response_format: { type: 'json_object' } } : {})
          }),
          signal: timeout.signal
        });

        if (!response.ok) throw classifyHTTP(response, 'personal-groq');

        const data = await response.json();
        const text = extractText(data, 'groq');
        if (!text) throw new AIProviderError('La clave personal Groq devolvió una respuesta vacía', {
          provider: 'personal-groq',
          code: 'EMPTY_RESPONSE'
        });

        return {
          text,
          provider: 'personal-groq',
          model: options.model || p.models.fast,
          policy,
          attempts
        };
      } finally {
        timeout.clear();
      }
    } catch (error) {
      attempts.push({
        provider: 'personal-groq',
        status: error.status || null,
        code: error.code || 'PERSONAL_KEY_ERROR',
        reason: error.message
      });
    }
  }

  const error = new AIProviderError('No hay proveedores disponibles para completar la solicitud', {
    code: 'CAPACITY_EXHAUSTED'
  });
  error.policy = policy;
  error.attempts = attempts;
  error.canUsePersonalKey = !!definition.allowPersonalGroq && !personalKey;
  throw error;
}

async function chat(moduleOrPolicy, messages, options = {}) {
  return complete({ ...options, module: moduleOrPolicy, messages });
}

function getStatus() {
  const result = {};
  for (const name of Object.keys(config.providers)) {
    result[name] = {
      configured: providerReady(name),
      coolingDown: isCoolingDown(name)
    };
  }
  return result;
}

module.exports = {
  complete,
  chat,
  getStatus,
  AIProviderError,
  _config: config,
  _retryAfterFromResponse: retryAfterFromResponse
};
