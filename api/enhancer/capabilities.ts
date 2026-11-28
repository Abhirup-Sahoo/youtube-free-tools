import type { EnhancerCapabilities, OutputCodec } from '../../src/types/enhancer.js'
import { isAuthConfigured } from '../_lib/auth.js'
import { jsonResponse } from '../_lib/http.js'
import { getMissingS3Config, isS3Configured } from '../_lib/s3.js'
import { getServerLimits } from '../_lib/validation.js'

interface WorkerHealthPayload {
  ok?: boolean
  ffmpegAvailable?: boolean
  aiEnhancementAvailable?: boolean
  aiProvider?: string | null
  supportedCodecs?: OutputCodec[]
}

export async function GET(): Promise<Response> {
  const authConfigured = isAuthConfigured()
  const storageConfigured = isS3Configured()
  const workerUrl = process.env.ENHANCER_WORKER_URL?.trim() || ''
  const workerSecret = process.env.ENHANCER_WORKER_SECRET?.trim() || ''
  const workerConfigured = Boolean(workerUrl && workerSecret)

  const missingConfig: string[] = []
  if (!authConfigured) missingConfig.push('SESSION_SECRET')
  missingConfig.push(...getMissingS3Config())
  if (!workerUrl) missingConfig.push('ENHANCER_WORKER_URL')
  if (!workerSecret) missingConfig.push('ENHANCER_WORKER_SECRET')

  let ffmpegAvailable = false
  let aiEnhancementAvailable = false
  let aiProvider: string | null = null
  let supportedCodecs: OutputCodec[] = []
  let workerReachable = false
  let workerError: string | null = null

  if (workerConfigured) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 2500)
      const res = await fetch(`${workerUrl.replace(/\/+$/, '')}/health`, {
        headers: {
          Authorization: `Bearer ${workerSecret}`,
        },
        signal: controller.signal,
      })
      clearTimeout(timer)

      if (res.ok) {
        workerReachable = true
        const data = (await res.json()) as WorkerHealthPayload
        ffmpegAvailable = Boolean(data.ffmpegAvailable)
        aiEnhancementAvailable = Boolean(data.aiEnhancementAvailable)
        aiProvider = data.aiProvider ?? null
        if (ffmpegAvailable) {
          supportedCodecs =
            Array.isArray(data.supportedCodecs) && data.supportedCodecs.length > 0
              ? data.supportedCodecs
              : ['h264']
        }
      } else {
        workerReachable = false
        workerError =
          res.status === 401 || res.status === 403
            ? 'Worker rejected authentication token (verify ENHANCER_WORKER_SECRET).'
            : `Worker health check returned HTTP ${res.status}.`
      }
    } catch (err: unknown) {
      workerReachable = false
      workerError =
        err instanceof Error && err.name === 'AbortError'
          ? 'Worker health check timed out after 2.5s.'
          : 'Configured processing worker is currently unreachable.'
    }
  }

  const capabilities: EnhancerCapabilities = {
    ready: authConfigured && storageConfigured && workerConfigured && workerReachable && ffmpegAvailable,
    authConfigured,
    storageConfigured,
    workerConfigured,
    workerReachable,
    workerError,
    ffmpegAvailable,
    aiEnhancementAvailable,
    aiProvider,
    supportedCodecs,
    missingConfig,
    limits: getServerLimits(),
  }

  return jsonResponse(capabilities, 200)
}
