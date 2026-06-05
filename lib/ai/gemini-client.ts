type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>
    }
  }>
  error?: {
    message?: string
    status?: string
  }
}

export type GeminiContentTurn = {
  role: 'user' | 'model'
  parts: Array<{ text: string }>
}

type GeminiGenerateOptions = {
  contents: GeminiContentTurn[]
  systemInstruction?: string
  temperature?: number
  maxOutputTokens?: number
  responseMimeType?: string
}

const geminiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models'
const defaultModel = 'gemini-2.5-flash'
const retryableStatuses = new Set([408, 429, 500, 502, 503])

export function getGeminiApiKeys() {
  const keys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
  ].filter((value): value is string => Boolean(value?.trim()))

  const uniqueKeys = [...new Set(keys.map((key) => key.trim()))]

  return uniqueKeys.sort((a, b) => scoreGeminiKey(b) - scoreGeminiKey(a))
}

function scoreGeminiKey(key: string) {
  if (key.startsWith('AIza')) {
    return 2
  }

  if (key.startsWith('AQ.')) {
    return 1
  }

  return 0
}

export function getGeminiModel() {
  const provider = process.env.AI_PROVIDER?.toLowerCase()
  const configuredModel =
    process.env.GEMINI_MODEL ||
    process.env.GEMINI_AI_MODEL ||
    (provider === 'gemini' ? process.env.AI_MODEL : undefined)

  return normalizeGeminiModel(configuredModel) || defaultModel
}

function normalizeGeminiModel(model: string | undefined) {
  if (!model) {
    return null
  }

  return model.replace(/^google\//, '')
}

function isRetryableStatus(status: number) {
  return retryableStatuses.has(status)
}

function isInvalidKeyStatus(status: number, detail?: string) {
  if (status === 401 || status === 403) {
    return true
  }

  if (status !== 400) {
    return false
  }

  const normalized = detail?.toLowerCase() ?? ''

  return (
    normalized.includes('api key') ||
    normalized.includes('apikey') ||
    normalized.includes('expired') ||
    normalized.includes('invalid') ||
    normalized.includes('permission')
  )
}

function formatGeminiFailure(status: number, detail?: string) {
  const suffix = detail ? `: ${detail}` : ''

  if (status === 429) {
    return `Gemini rate limit exceeded${suffix}`
  }

  if (isInvalidKeyStatus(status, detail)) {
    return `Gemini API key invalid or expired${suffix}`
  }

  return `Gemini request failed: ${status}${suffix}`
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function summarizeFailures(failures: string[], keyCount: number) {
  const expiredKeys = failures.filter((failure) => failure.includes('invalid or expired'))
  const rateLimitedKeys = failures.filter((failure) => failure.includes('rate limit'))
  const restartHint =
    ' After changing .env.local, restart the dev server (stop and run npm run dev again).'
  const placementHint =
    ' Put your newest working key in GEMINI_API_KEY so it is tried first.'

  if (expiredKeys.length === failures.length) {
    return `All ${keyCount} Gemini API keys are invalid or expired. Renew them in Google AI Studio, update .env.local,${placementHint}${restartHint}`
  }

  if (rateLimitedKeys.length === failures.length) {
    return `All ${keyCount} Gemini API keys are rate limited.${placementHint} Wait 1–2 minutes, then retry.${restartHint} Details: ${failures.join(' | ')}`
  }

  if (expiredKeys.length > 0) {
    return `Some Gemini API keys are invalid or expired (${expiredKeys.join('; ')}).${placementHint}${restartHint}`
  }

  return `${failures.join(' | ')}.${restartHint}`
}

export async function requestGeminiGenerateContent(options: GeminiGenerateOptions): Promise<string> {
  const apiKeys = getGeminiApiKeys()

  if (!apiKeys.length) {
    throw new Error('No Gemini API keys configured')
  }

  const model = getGeminiModel()
  const failures: string[] = []

  for (const [index, apiKey] of apiKeys.entries()) {
    try {
      const response = await fetch(`${geminiEndpoint}/${model}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          ...(options.systemInstruction
            ? {
                systemInstruction: {
                  parts: [{ text: options.systemInstruction }],
                },
              }
            : {}),
          contents: options.contents,
          generationConfig: {
            temperature: options.temperature ?? 0.75,
            ...(options.maxOutputTokens ? { maxOutputTokens: options.maxOutputTokens } : {}),
            ...(options.responseMimeType
              ? { responseMimeType: options.responseMimeType }
              : {}),
          },
        }),
      })

      const data = (await response.json()) as GeminiResponse

      if (!response.ok) {
        const detail = data.error?.message
        const message = formatGeminiFailure(response.status, detail)
        failures.push(`key ${index + 1}: ${message}`)

        if (isRetryableStatus(response.status)) {
          await sleep(1500)
        }

        continue
      }

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text

      if (!text) {
        failures.push(`key ${index + 1}: Gemini returned an empty response`)
        continue
      }

      return text
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      failures.push(`key ${index + 1}: ${message}`)
    }
  }

  throw new Error(
    failures.length
      ? `All Gemini API keys failed (${apiKeys.length} keys tried). ${summarizeFailures(failures, apiKeys.length)}`
      : 'Gemini request failed',
  )
}
