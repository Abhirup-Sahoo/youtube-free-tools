import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Upload,
  Wand2,
  Sliders,
  Download,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  StopCircle,
  Cpu,
  HardDrive,
  Lock,
  Server,
  Info,
  Film,
  Volume2,
} from 'lucide-react'
import type {
  AiStrength,
  DenoiseLevel,
  EncodingPreset,
  EnhancementJob,
  EnhancementMode,
  EnhancerCapabilities,
  OutputCodec,
  OutputResolution,
  QualityTier,
} from '../../types/enhancer'
import {
  RESOLUTION_SPECS,
  calculateTargetDimensions,
  estimateOutputSizeBytes,
  formatBytes,
  formatDuration,
} from '../../utils/enhancerMath'
import {
  detectDeviceUpscaleCapabilities,
  upscaleVideoOnDevice,
  type DeviceUpscaleCapabilities,
  type LocalUpscaleResult,
} from '../../utils/localVideoUpscaler'

const ACCEPTED_EXTENSIONS = /\.(mp4|mov|mkv|webm)$/i
const ACCEPTED_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-matroska',
  'video/matroska',
  'video/webm',
]

function uploadWithProgress(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void,
  signal: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl, true)
    xhr.setRequestHeader('Content-Type', contentType)

    const onAbort = () => {
      xhr.abort()
      reject(new Error('Upload cancelled by user.'))
    }
    signal.addEventListener('abort', onAbort, { once: true })

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)))
      }
    }

    xhr.onload = () => {
      signal.removeEventListener('abort', onAbort)
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100)
        resolve()
      } else {
        reject(new Error(`Object storage upload failed with HTTP ${xhr.status}.`))
      }
    }

    xhr.onerror = () => {
      signal.removeEventListener('abort', onAbort)
      reject(new Error('Network error while uploading video to object storage. Check bucket CORS settings.'))
    }

    xhr.send(file)
  })
}

export const VideoQualityEnhancer: React.FC = () => {
  // Execution target: default to On-Device (Storage + CPU + GPU); Cloud Worker optional if configured
  const [executionTarget, setExecutionTarget] = useState<'device' | 'cloud'>('device')
  const [deviceCaps, setDeviceCaps] = useState<DeviceUpscaleCapabilities | null>(null)

  // Backend / Infrastructure capabilities (optional cloud worker)
  const [capabilities, setCapabilities] = useState<EnhancerCapabilities | null>(null)
  const [loadingCaps, setLoadingCaps] = useState<boolean>(true)
  const [capsError, setCapsError] = useState<string | null>(null)

  // Local selected video & metadata
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [videoSrc, setVideoSrc] = useState<string | null>(null)
  const [sourceWidth, setSourceWidth] = useState<number>(0)
  const [sourceHeight, setSourceHeight] = useState<number>(0)
  const [durationSeconds, setDurationSeconds] = useState<number>(0)
  const [validationError, setValidationError] = useState<string | null>(null)

  // Enhancement configuration
  const [resolution, setResolution] = useState<OutputResolution>('4k')
  const [mode, setMode] = useState<EnhancementMode>('standard')
  const [codec, setCodec] = useState<OutputCodec>('h264')
  const [preset, setPreset] = useState<EncodingPreset>('medium')
  const [quality, setQuality] = useState<QualityTier>('high')
  const [aiStrength, setAiStrength] = useState<AiStrength>('balanced')
  const [denoise, setDenoise] = useState<DenoiseLevel>('low')
  const [temporalConsistency, setTemporalConsistency] = useState<boolean>(true)
  const [preserveAudio, setPreserveAudio] = useState<boolean>(true)

  // Upload & background / local job state
  const [phase, setPhase] = useState<'idle' | 'authenticating' | 'uploading' | 'queued' | 'processing' | 'done' | 'error'>('idle')
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [localProgress, setLocalProgress] = useState<number>(0)
  const [localResult, setLocalResult] = useState<LocalUpscaleResult | null>(null)
  const [localDownloadUrl, setLocalDownloadUrl] = useState<string | null>(null)
  const [job, setJob] = useState<EnhancementJob | null>(null)
  const [statusMessage, setStatusMessage] = useState<string>('')
  const [processError, setProcessError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const pollTimerRef = useRef<number | null>(null)

  const maxFileSizeBytes = capabilities?.limits.maxFileSizeBytes ?? 500 * 1024 * 1024
  const maxDurationSeconds = capabilities?.limits.maxDurationSeconds ?? 600

  const fetchCapabilities = useCallback(async (withSpinner = true) => {
    if (withSpinner) {
      setLoadingCaps(true)
      setCapsError(null)
    }
    try {
      const res = await fetch('/api/enhancer/capabilities')
      const contentType = res.headers.get('content-type') || ''
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Enhancer API endpoints are not active in this runtime. Deploy on Vercel with worker & S3 environment variables configured.')
      }
      const data = (await res.json()) as EnhancerCapabilities
      setCapabilities(data)
    } catch (err: unknown) {
      setCapabilities(null)
      setCapsError(
        err instanceof Error
          ? err.message
          : 'Could not query video enhancer backend capabilities.'
      )
    } finally {
      setLoadingCaps(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void detectDeviceUpscaleCapabilities().then((caps) => {
      if (active) setDeviceCaps(caps)
    })
    ;(async () => {
      try {
        const res = await fetch('/api/enhancer/capabilities')
        const contentType = res.headers.get('content-type') || ''
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Enhancer API endpoints are not active in this runtime. Deploy on Vercel with worker & S3 environment variables configured.')
        }
        const data = (await res.json()) as EnhancerCapabilities
        if (active) {
          setCapabilities(data)
          setCapsError(null)
        }
      } catch (err: unknown) {
        if (active) {
          setCapabilities(null)
          setCapsError(
            err instanceof Error
              ? err.message
              : 'Could not query video enhancer backend capabilities.'
          )
        }
      } finally {
        if (active) setLoadingCaps(false)
      }
    })()

    return () => {
      active = false
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current)
      }
      abortControllerRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (videoSrc) URL.revokeObjectURL(videoSrc)
    }
  }, [videoSrc])

  useEffect(() => {
    return () => {
      if (localDownloadUrl) URL.revokeObjectURL(localDownloadUrl)
    }
  }, [localDownloadUrl])

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }

  const handleFile = (file: File) => {
    setValidationError(null)
    setProcessError(null)
    setJob(null)
    if (localDownloadUrl) URL.revokeObjectURL(localDownloadUrl)
    setLocalDownloadUrl(null)
    setLocalResult(null)
    setLocalProgress(0)
    setPhase('idle')
    setUploadProgress(0)
    stopPolling()

    const mime = file.type.split(';')[0]?.trim().toLowerCase() || ''
    const validExt = ACCEPTED_EXTENSIONS.test(file.name)
    const validMime = mime === '' || ACCEPTED_MIME_TYPES.includes(mime)

    if (!validExt || !validMime) {
      setValidationError('Unsupported video format. Please upload MP4, MOV, MKV, or WebM.')
      return
    }

    if (file.size <= 0) {
      setValidationError('The selected file appears to be empty.')
      return
    }

    if (file.size > maxFileSizeBytes) {
      setValidationError(
        `File size (${formatBytes(file.size)}) exceeds the configured limit of ${formatBytes(maxFileSizeBytes)}.`
      )
      return
    }

    if (videoSrc) URL.revokeObjectURL(videoSrc)
    const url = URL.createObjectURL(file)
    setSelectedFile(file)
    setVideoSrc(url)
    setSourceWidth(0)
    setSourceHeight(0)
    setDurationSeconds(0)
  }

  const handleLoadedMetadata = () => {
    const v = videoRef.current
    if (!v) return
    const w = v.videoWidth || 0
    const h = v.videoHeight || 0
    const dur = v.duration || 0

    setSourceWidth(w)
    setSourceHeight(h)
    setDurationSeconds(dur)

    if (w === 0 || h === 0) {
      setValidationError('Could not detect a valid video stream in this file.')
      return
    }
    if (dur > maxDurationSeconds) {
      setValidationError(
        `Video duration (${formatDuration(dur)}) exceeds the configured limit of ${formatDuration(maxDurationSeconds)}.`
      )
    }
  }

  const handleClear = () => {
    stopPolling()
    abortControllerRef.current?.abort()
    if (videoSrc) URL.revokeObjectURL(videoSrc)
    if (localDownloadUrl) URL.revokeObjectURL(localDownloadUrl)
    setSelectedFile(null)
    setVideoSrc(null)
    setLocalDownloadUrl(null)
    setLocalResult(null)
    setLocalProgress(0)
    setSourceWidth(0)
    setSourceHeight(0)
    setDurationSeconds(0)
    setValidationError(null)
    setProcessError(null)
    setJob(null)
    setPhase('idle')
    setUploadProgress(0)
    setStatusMessage('')
  }

  const hevcSupported =
    executionTarget === 'device'
      ? Boolean(deviceCaps?.h265Supported)
      : !capabilities?.ffmpegAvailable || capabilities.supportedCodecs.includes('h265')
  const effectiveCodec: OutputCodec = codec === 'h265' && !hevcSupported ? 'h264' : codec
  const targetDims = calculateTargetDimensions(sourceWidth || 1920, sourceHeight || 1080, resolution)
  const estimatedSize = estimateOutputSizeBytes({
    targetWidth: targetDims.width,
    targetHeight: targetDims.height,
    durationSeconds: durationSeconds || 10,
    codec: effectiveCodec,
    quality,
    preserveAudio,
  })

  const aspectLabel =
    sourceWidth > 0 && sourceHeight > 0
      ? (() => {
          const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
          const d = gcd(sourceWidth, sourceHeight)
          return `${Math.round(sourceWidth / d)}:${Math.round(sourceHeight / d)}`
        })()
      : '—'

  const pollJobStatus = useCallback((jobId: string) => {
    const check = async () => {
      try {
        const res = await fetch(`/api/enhancer/jobs/${encodeURIComponent(jobId)}`)
        const data = (await res.json()) as EnhancementJob & { error?: string }

        if (!res.ok) {
          setPhase('error')
          setProcessError(data.error || `Status check failed (HTTP ${res.status}).`)
          return
        }

        setJob(data)
        setStatusMessage(data.stage)

        if (data.status === 'completed') {
          setPhase('done')
          return
        }
        if (data.status === 'failed' || data.status === 'cancelled') {
          setPhase('error')
          setProcessError(data.error || (data.status === 'cancelled' ? 'Job was cancelled.' : 'Enhancement failed.'))
          return
        }

        setPhase('processing')
        pollTimerRef.current = window.setTimeout(check, 1500)
      } catch (err: unknown) {
        setPhase('error')
        setProcessError(err instanceof Error ? err.message : 'Lost connection while polling job status.')
      }
    }

    pollTimerRef.current = window.setTimeout(check, 1200)
  }, [])

  const handleStartEnhancement = async () => {
    if (!selectedFile || validationError) return

    setProcessError(null)
    setJob(null)
    if (localDownloadUrl) URL.revokeObjectURL(localDownloadUrl)
    setLocalDownloadUrl(null)
    setLocalResult(null)
    setLocalProgress(0)
    stopPolling()

    const controller = new AbortController()
    abortControllerRef.current = controller

    if (executionTarget === 'device') {
      try {
        setPhase('processing')
        setStatusMessage('Initializing on-device WebGL2 GPU & CPU encoder...')
        const result = await upscaleVideoOnDevice({
          file: selectedFile,
          resolution,
          mode,
          codec: effectiveCodec,
          preset,
          quality,
          aiStrength,
          denoise,
          preserveAudio,
          signal: controller.signal,
          onProgress: (pct, stage) => {
            setLocalProgress(pct)
            setStatusMessage(stage)
          },
        })
        const outUrl = URL.createObjectURL(result.blob)
        setLocalResult(result)
        setLocalDownloadUrl(outUrl)
        setLocalProgress(100)
        setPhase('done')
      } catch (err: unknown) {
        if (controller.signal.aborted) {
          setPhase('idle')
          setStatusMessage('')
          return
        }
        setPhase('error')
        setProcessError(err instanceof Error ? err.message : 'On-device upscaling could not complete.')
      }
      return
    }

    if (!capabilities?.ready) return
    if (mode === 'ai' && !capabilities.aiEnhancementAvailable) return

    try {
      // Step 1: Ensure signed session cookie
      setPhase('authenticating')
      setStatusMessage('Initializing authenticated session...')
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        signal: controller.signal,
      })
      const sessionData = (await sessionRes.json().catch(() => ({}))) as { error?: string; missingConfig?: string[] }
      if (!sessionRes.ok) {
        throw new Error(sessionData.error || 'Could not establish authenticated session.')
      }

      // Step 2: Request signed S3 upload URL
      setStatusMessage('Requesting signed object storage upload URL...')
      const contentType = selectedFile.type.split(';')[0]?.trim() || 'video/mp4'
      const uploadUrlRes = await fetch('/api/enhancer/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          filename: selectedFile.name,
          mimeType: contentType,
          fileSizeBytes: selectedFile.size,
          durationSeconds: durationSeconds || 1,
        }),
      })
      const uploadUrlData = (await uploadUrlRes.json().catch(() => ({}))) as {
        uploadUrl?: string
        objectKey?: string
        contentType?: string
        error?: string
      }
      if (!uploadUrlRes.ok || !uploadUrlData.uploadUrl || !uploadUrlData.objectKey) {
        throw new Error(uploadUrlData.error || 'Failed to obtain signed upload URL.')
      }

      // Step 3: Direct upload to S3-compatible storage
      setPhase('uploading')
      setUploadProgress(0)
      setStatusMessage('Uploading video directly to secure object storage...')
      await uploadWithProgress(
        uploadUrlData.uploadUrl,
        selectedFile,
        uploadUrlData.contentType || contentType,
        setUploadProgress,
        controller.signal
      )

      // Step 4: Create background processing job
      setPhase('queued')
      setStatusMessage('Dispatching job to video processing worker...')
      const jobRes = await fetch('/api/enhancer/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          objectKey: uploadUrlData.objectKey,
          filename: selectedFile.name,
          sourceWidth: sourceWidth || 1920,
          sourceHeight: sourceHeight || 1080,
          durationSeconds: durationSeconds || 1,
          fileSizeBytes: selectedFile.size,
          resolution,
          mode,
          codec: effectiveCodec,
          preset,
          quality,
          aiStrength,
          denoise,
          temporalConsistency,
          preserveAudio,
        }),
      })
      const jobData = (await jobRes.json().catch(() => ({}))) as EnhancementJob & { error?: string }
      if (!jobRes.ok || !jobData.id) {
        throw new Error(jobData.error || 'Failed to create enhancement job.')
      }

      setJob(jobData)
      setPhase('processing')
      setStatusMessage(jobData.stage)
      pollJobStatus(jobData.id)
    } catch (err: unknown) {
      setPhase('error')
      setProcessError(err instanceof Error ? err.message : 'Video enhancement could not be started.')
    }
  }

  const handleCancelJob = async () => {
    abortControllerRef.current?.abort()
    stopPolling()

    if (job?.id) {
      try {
        const res = await fetch(`/api/enhancer/jobs/${encodeURIComponent(job.id)}`, {
          method: 'DELETE',
        })
        const data = (await res.json().catch(() => null)) as EnhancementJob | null
        if (data) setJob(data)
      } catch {
        // Ignore network error during cancel
      }
    }
    setPhase('idle')
    setStatusMessage('')
  }

  const handleRetryJob = async () => {
    if (!job?.id) {
      void handleStartEnhancement()
      return
    }
    setProcessError(null)
    setPhase('queued')
    setStatusMessage('Re-queueing job...')
    try {
      const res = await fetch(`/api/enhancer/jobs/${encodeURIComponent(job.id)}`, {
        method: 'POST',
      })
      const data = (await res.json().catch(() => ({}))) as EnhancementJob & { error?: string }
      if (!res.ok || !data.id) {
        throw new Error(data.error || 'Retry failed.')
      }
      setJob(data)
      setPhase('processing')
      pollJobStatus(data.id)
    } catch (err: unknown) {
      setPhase('error')
      setProcessError(err instanceof Error ? err.message : 'Retry failed.')
    }
  }

  const isBusy = phase === 'authenticating' || phase === 'uploading' || phase === 'queued' || phase === 'processing'
  const progressValue =
    executionTarget === 'device'
      ? localProgress
      : phase === 'uploading'
        ? uploadProgress
        : job
          ? job.progress
          : phase === 'queued'
            ? 5
            : 0
  const isAiModeBlocked = executionTarget === 'cloud' && mode === 'ai' && !capabilities?.aiEnhancementAvailable
  const hasMissingConfig = Boolean(capabilities?.missingConfig?.length)
  const canStartEnhancement =
    executionTarget === 'device'
      ? Boolean(selectedFile) && !validationError && !isBusy
      : Boolean(selectedFile) &&
        !validationError &&
        !loadingCaps &&
        Boolean(capabilities?.ready) &&
        !isAiModeBlocked &&
        !isBusy

  const backendStatusItems =
    executionTarget === 'device'
      ? [
          {
            key: 'storage',
            label: 'Device Storage',
            ok: Boolean(deviceCaps?.storageReady ?? true),
            detail: deviceCaps?.storageQuotaMb
              ? `Local (${Math.round(deviceCaps.storageQuotaMb / 1024)} GB avail)`
              : 'Local Blob Ready',
            icon: HardDrive,
          },
          {
            key: 'gpu',
            label: 'Device GPU',
            ok: Boolean(deviceCaps?.gpuReady),
            detail: deviceCaps ? (deviceCaps.gpuReady ? deviceCaps.gpuLabel : 'Canvas 2D Fallback') : 'Probing...',
            icon: Sparkles,
          },
          {
            key: 'cpu',
            label: 'Device CPU / Codec',
            ok: true,
            detail: deviceCaps
              ? deviceCaps.webCodecsReady
                ? deviceCaps.hardwareEncodingLikely
                  ? 'WebCodecs Hardware'
                  : 'WebCodecs CPU'
                : 'MediaRecorder'
              : 'Probing...',
            icon: Cpu,
          },
          {
            key: 'target',
            label: '4K Output Target',
            ok: true,
            detail: 'Up to 3840 × 2160',
            icon: Film,
          },
          {
            key: 'cloud',
            label: 'Cloud Worker',
            ok: Boolean(capabilities?.ready),
            detail: capabilities?.ready ? 'Connected (Optional)' : 'Optional (Using Device)',
            icon: Server,
          },
        ]
      : [
    {
      key: 'auth',
      label: 'Authentication',
      ok: Boolean(capabilities?.authConfigured),
      detail: !capabilities
        ? loadingCaps
          ? 'Checking...'
          : 'Unavailable'
        : capabilities.authConfigured
          ? 'Session Ready'
          : 'Not Configured',
      icon: Lock,
    },
    {
      key: 'storage',
      label: 'Object Storage',
      ok: Boolean(capabilities?.storageConfigured),
      detail: !capabilities
        ? loadingCaps
          ? 'Checking...'
          : 'Unavailable'
        : capabilities.storageConfigured
          ? 'S3 Configured'
          : 'Not Configured',
      icon: HardDrive,
    },
    {
      key: 'worker',
      label: 'Worker Connectivity',
      ok: Boolean(capabilities?.workerConfigured && capabilities?.workerReachable),
      detail: !capabilities
        ? loadingCaps
          ? 'Checking...'
          : 'Unavailable'
        : !capabilities.workerConfigured
          ? 'Not Configured'
          : capabilities.workerReachable
            ? 'Connected'
            : 'Unreachable',
      icon: Server,
    },
    {
      key: 'ffmpeg',
      label: 'FFmpeg Availability',
      ok: Boolean(capabilities?.ffmpegAvailable),
      detail: !capabilities
        ? loadingCaps
          ? 'Checking...'
          : 'Unavailable'
        : capabilities.ffmpegAvailable
          ? `Ready (${capabilities.supportedCodecs.map((c) => c.toUpperCase()).join('/') || 'H264'})`
          : capabilities.workerReachable
            ? 'Binary Missing'
            : 'Pending Worker',
      icon: Cpu,
    },
    {
      key: 'ai',
      label: 'AI Enhancement',
      ok: Boolean(capabilities?.aiEnhancementAvailable),
      detail: !capabilities
        ? loadingCaps
          ? 'Checking...'
          : 'Unavailable'
        : capabilities.aiEnhancementAvailable
          ? capabilities.aiProvider || 'GPU Ready'
          : capabilities.workerReachable
            ? 'GPU Not Configured'
            : 'Optional / Pending',
      icon: Sparkles,
    },
  ]

  const backendHeadline =
    executionTarget === 'device'
      ? 'On-Device Storage, CPU & GPU 4K Upscaling Ready'
      : loadingCaps && !capabilities
        ? 'Checking Processing Backend Status...'
        : capabilities?.ready
          ? 'External FFmpeg Worker & S3 Object Storage Connected'
          : !capabilities && capsError
            ? 'Backend Capabilities Endpoint Unavailable'
            : hasMissingConfig
              ? 'Backend Configuration Required'
              : 'External Processing Worker Unavailable'

  const backendDescription =
    executionTarget === 'device'
      ? 'Processes videos directly on your device using WebGL2 GPU shaders, local device memory/storage, and hardware/CPU WebCodecs MP4 encoding — zero cloud upload required.'
      : capabilities?.ready
        ? `FFmpeg worker connected (${capabilities.supportedCodecs.map((c) => c.toUpperCase()).join(' / ')}). Max file: ${formatBytes(maxFileSizeBytes)}, max duration: ${formatDuration(maxDurationSeconds)}.`
        : !capabilities && capsError
          ? capsError
          : hasMissingConfig
            ? `Cloud transcoding is paused because required server environment variables are not configured: ${capabilities!.missingConfig.join(', ')}. Switch to On-Device mode above or configure /worker.`
            : capabilities?.workerError ||
              'All server environment variables are set, but the external /worker service is unreachable or FFmpeg is unavailable on the host.'

  return (
    <div className="w-full max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Tool Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-200/70 dark:border-white/[0.08]">
        <div>
          <div className="glass-pill inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold text-red-600 dark:text-red-400 mb-2">
            <Wand2 className="w-3.5 h-3.5" />
            <span>Up to 4K UHD Upscaling & AI Enhancement</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Video Quality Enhancer
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1 max-w-3xl">
            Enhance your video up to 4K UHD with FFmpeg Lanczos scaling or configured Real-ESRGAN AI super-resolution while preserving original aspect ratio and audio synchronization.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => void fetchCapabilities()}
            disabled={loadingCaps || isBusy}
            className="glass-pill glass-interactive inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingCaps ? 'animate-spin' : ''}`} />
            <span>Refresh Backend Status</span>
          </button>

          {videoSrc && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleClear}
              className="glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Video</span>
            </button>
          )}
        </div>
      </div>

      {/* Infrastructure Capability / Backend Configuration Panel */}
      <div className="glass-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl border flex-shrink-0 ${
                executionTarget === 'device' || capabilities?.ready
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400'
              }`}
            >
              {executionTarget === 'device' || capabilities?.ready ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <Server className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1 text-xs sm:text-sm">
              <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>{backendHeadline}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                    executionTarget === 'device' || capabilities?.ready
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {executionTarget === 'device'
                    ? 'On-Device Active'
                    : loadingCaps && !capabilities
                      ? 'Probing'
                      : capabilities?.ready
                        ? 'Cloud Ready'
                        : hasMissingConfig || !capabilities
                          ? 'Configuration Required'
                          : 'Worker Offline'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {backendDescription}
              </p>
            </div>
          </div>

          {capabilities?.ready && (
            <div className="glass-inset p-1 rounded-xl inline-flex items-center gap-1 self-start lg:self-center flex-shrink-0">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setExecutionTarget('device')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  executionTarget === 'device'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                On-Device (CPU/GPU)
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setExecutionTarget('cloud')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  executionTarget === 'cloud'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Cloud Worker
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {backendStatusItems.map(({ key, label, ok, detail, icon: StatusIcon }) => (
            <div
              key={key}
              className="glass-inset px-3 py-2.5 rounded-xl flex items-center gap-2.5 min-w-0"
            >
              <StatusIcon
                className={`w-4 h-4 flex-shrink-0 ${
                  ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block truncate">
                  {label}
                </span>
                <span
                  className={`text-xs font-bold block truncate ${
                    ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {detail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Validation Error */}
      {validationError && (
        <div
          role="alert"
          className="glass-surface p-4 rounded-2xl border-rose-500/30 bg-rose-500/10 flex items-center gap-3 text-rose-700 dark:text-rose-300 text-sm"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Upload Dropzone OR Workspace */}
      {!videoSrc ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0])
          }}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Upload video file for enhancement"
          className="glass-surface glass-interactive rounded-3xl border-2 border-dashed border-slate-300/90 dark:border-white/[0.15] hover:border-red-500/60 p-10 sm:p-20 text-center flex flex-col items-center justify-center cursor-pointer group"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4,.mov,.mkv,.webm,video/mp4,video/quicktime,video/x-matroska,video/webm"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />

          <div className="glass-inset w-20 h-20 rounded-3xl text-red-600 dark:text-red-400 flex items-center justify-center mb-6 group-hover:scale-105 transition-transform">
            <Upload className="w-9 h-9" />
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Drop Your Video Here or Browse Files
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mb-6 leading-relaxed">
            Supports MP4, MOV, MKV, and WebM up to {formatBytes(maxFileSizeBytes)} ({formatDuration(maxDurationSeconds)} max). Preserves original aspect ratio and audio synchronization.
          </p>

          <span className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white bg-red-600 hover:bg-red-500 shadow-md shadow-red-600/20 transition-colors">
            <Film className="w-4 h-4" />
            <span>Browse Video Files</span>
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Video Preview + Original Metadata + Progress */}
          <div className="lg:col-span-7 space-y-5">
            <div className="glass-surface rounded-3xl p-3 sm:p-4 overflow-hidden">
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  src={videoSrc}
                  controls
                  playsInline
                  onLoadedMetadata={handleLoadedMetadata}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            {/* Original Video Metadata Card */}
            <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Film className="w-4 h-4 text-red-500" />
                  <span>Original Video Metadata</span>
                </h2>
                <span className="glass-pill px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300">
                  {selectedFile?.type || 'video'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Filename</span>
                  <strong className="font-mono text-slate-900 dark:text-white truncate block" title={selectedFile?.name}>
                    {selectedFile?.name}
                  </strong>
                </div>

                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Source Resolution</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {sourceWidth > 0 ? `${sourceWidth} × ${sourceHeight}` : 'Reading...'}
                  </strong>
                </div>

                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Aspect Ratio</span>
                  <strong className="font-mono text-slate-900 dark:text-white">{aspectLabel}</strong>
                </div>

                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Duration</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {durationSeconds > 0 ? formatDuration(durationSeconds) : 'Reading...'}
                  </strong>
                </div>

                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Input Size</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {selectedFile ? formatBytes(selectedFile.size) : '—'}
                  </strong>
                </div>

                <div className="glass-inset p-3.5 rounded-xl">
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Target Output</span>
                  <strong className="font-mono text-red-600 dark:text-red-400">
                    {targetDims.width} × {targetDims.height}
                  </strong>
                </div>
              </div>
            </div>

            {/* Active Processing Progress / Download / Error Feedback */}
            {(isBusy || phase === 'done' || phase === 'error') && (
              <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    {phase === 'done' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : phase === 'error' ? (
                      <AlertCircle className="w-5 h-5 text-rose-500" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                    )}
                    <span>
                      {phase === 'done'
                        ? 'Enhanced Video Ready'
                        : phase === 'error'
                          ? 'Enhancement Could Not Complete'
                          : statusMessage || 'Processing...'}
                    </span>
                  </div>
                  {isBusy && (
                    <span className="font-mono text-xs font-bold text-red-600 dark:text-red-400">
                      {progressValue}%
                    </span>
                  )}
                </div>

                {isBusy && (
                  <div className="space-y-2">
                    <progress
                      aria-label="Video enhancement progress"
                      max={100}
                      value={progressValue}
                      className="glass-progress w-full h-2.5 block"
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {executionTarget === 'device'
                          ? 'Engine: On-Device Storage, CPU & GPU'
                          : `Job ID: ${job?.id || 'initializing'}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCancelJob()}
                        className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                      >
                        <StopCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                )}

                {phase === 'error' && processError && (
                  <div className="space-y-3">
                    <div className="glass-inset p-3.5 rounded-xl text-xs sm:text-sm text-rose-700 dark:text-rose-300 border-rose-500/25">
                      {processError}
                    </div>
                    {(executionTarget === 'device' || capabilities?.ready) && (
                      <button
                        type="button"
                        onClick={() => void handleRetryJob()}
                        className="glass-pill glass-interactive inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-800 dark:text-white cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-red-500" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                {phase === 'done' && localDownloadUrl && localResult && (
                  <div className="space-y-4">
                    <div className="glass-inset p-3.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Output: <strong className="font-mono text-slate-900 dark:text-white">{localResult.width} × {localResult.height}</strong> ({localResult.codecUsed.toUpperCase()})
                      </span>
                      <span>
                        Size: <strong className="font-mono text-slate-900 dark:text-white">{formatBytes(localResult.blob.size)}</strong>
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Processed locally via <strong className="text-slate-700 dark:text-slate-200">{localResult.engineLabel}</strong>.
                    </p>

                    <a
                      href={localDownloadUrl}
                      download={localResult.filename}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-base font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md transition-all"
                    >
                      <Download className="w-5 h-5" />
                      <span>Download Enhanced Video ({localResult.filename.endsWith('.webm') ? 'WebM' : 'MP4'})</span>
                    </a>
                  </div>
                )}

                {phase === 'done' && job?.downloadUrl && (
                  <div className="space-y-4">
                    <div className="glass-inset p-3.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Output: <strong className="font-mono text-slate-900 dark:text-white">{job.targetWidth} × {job.targetHeight}</strong> ({job.codec.toUpperCase()})
                      </span>
                      {job.outputSizeBytes && (
                        <span>
                          Size: <strong className="font-mono text-slate-900 dark:text-white">{formatBytes(job.outputSizeBytes)}</strong>
                        </span>
                      )}
                    </div>

                    <a
                      href={job.downloadUrl}
                      download
                      className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-base font-bold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md transition-all"
                    >
                      <Download className="w-5 h-5" />
                      <span>Download Enhanced Video (MP4)</span>
                    </a>

                    {job.expiresAt && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                        Signed link expires automatically per retention policy ({new Date(job.expiresAt).toLocaleTimeString()}).
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Resolution, Mode, Quality Settings & Start */}
          <div className="lg:col-span-5 space-y-5">
            <div className="glass-surface rounded-3xl p-5 sm:p-7 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-red-500" />
                  <span>Enhancement Settings</span>
                </h2>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Aspect Ratio Locked
                </span>
              </div>

              {/* Resolution Selector */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-2.5">
                  Target Output Resolution
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {RESOLUTION_SPECS.map((spec) => {
                    const dims = calculateTargetDimensions(sourceWidth || 1920, sourceHeight || 1080, spec.id)
                    const active = resolution === spec.id
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => setResolution(spec.id)}
                        className={`p-3 rounded-xl text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-red-600 text-white shadow-sm'
                            : 'glass-inset text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-white/20'
                        } ${spec.id === '4k' ? 'sm:col-span-2' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{spec.label}</span>
                          <span className={`text-[11px] font-mono ${active ? 'text-red-100' : 'text-slate-500 dark:text-slate-400'}`}>
                            {dims.width} × {dims.height}
                          </span>
                        </div>
                        <span className={`text-[10px] block mt-0.5 ${active ? 'text-red-100/90' : 'text-slate-500 dark:text-slate-400'}`}>
                          {spec.id === 'original' ? 'Preserve source resolution' : `Max bounding ${spec.dimensionsLabel} (AR preserved)`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Enhancement Mode Selector */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-2.5">
                  Enhancement Mode
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setMode('standard')}
                    className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      mode === 'standard'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'glass-inset text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">
                        {executionTarget === 'device'
                          ? 'Mode 1: Standard Upscaling (GPU Bicubic)'
                          : 'Mode 1: Standard Upscaling (FFmpeg Lanczos)'}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${mode === 'standard' ? 'bg-white/20 text-white' : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'}`}>
                        {executionTarget === 'device' ? 'WebGL2 GPU' : 'FFmpeg'}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1 leading-relaxed ${mode === 'standard' ? 'text-red-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {executionTarget === 'device'
                        ? 'Catmull-Rom GPU resampling, bitrate/quality optimization, and on-device H.264/MP4 encoding.'
                        : 'High-precision Lanczos resampling, bitrate/CRF optimization, and H.264/H.265 encoding.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setMode('ai')}
                    className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      mode === 'ai'
                        ? 'bg-red-600 text-white shadow-sm'
                        : 'glass-inset text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {executionTarget === 'device'
                            ? 'Mode 2: GPU Adaptive Detail & Denoise'
                            : 'Mode 2: AI Video Enhancement (Real-ESRGAN)'}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          mode === 'ai'
                            ? 'bg-white/20 text-white'
                            : executionTarget === 'device' || capabilities?.aiEnhancementAvailable
                              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {executionTarget === 'device'
                          ? deviceCaps?.gpuReady
                            ? 'GPU Shader'
                            : 'CPU Shader'
                          : capabilities?.aiEnhancementAvailable
                            ? 'GPU Ready'
                            : 'Requires GPU'}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1 leading-relaxed ${mode === 'ai' ? 'text-red-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {executionTarget === 'device'
                        ? 'On-device WebGL2 adaptive sharpening and edge-preserving noise reduction shader.'
                        : 'Genuine frame-by-frame super-resolution, noise reduction, and temporal smoothing on GPU worker.'}
                    </p>
                  </button>
                </div>
              </div>

              {/* AI-Specific Options */}
              {mode === 'ai' && (
                <div className="glass-inset p-4 rounded-2xl space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ai-strength" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        AI Strength
                      </label>
                      <select
                        id="ai-strength"
                        disabled={isBusy}
                        value={aiStrength}
                        onChange={(e) => setAiStrength(e.target.value as AiStrength)}
                        className="glass-surface w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                      >
                        <option value="subtle">Subtle (Natural)</option>
                        <option value="balanced">Balanced</option>
                        <option value="strong">Strong Detail</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ai-denoise" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Denoise Level
                      </label>
                      <select
                        id="ai-denoise"
                        disabled={isBusy}
                        value={denoise}
                        onChange={(e) => setDenoise(e.target.value as DenoiseLevel)}
                        className="glass-surface w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                      >
                        <option value="none">None</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isBusy}
                      checked={temporalConsistency}
                      onChange={(e) => setTemporalConsistency(e.target.checked)}
                      className="rounded accent-red-600"
                    />
                    <span>Enable temporal frame consistency</span>
                  </label>
                </div>
              )}

              {/* Codec, Quality & Preset */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="output-codec" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Codec
                  </label>
                  <select
                    id="output-codec"
                    disabled={isBusy}
                    value={effectiveCodec}
                    onChange={(e) => setCodec(e.target.value as OutputCodec)}
                    className="glass-inset w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="h264">MP4 (H.264)</option>
                    <option value="h265" disabled={!hevcSupported}>
                      MP4 (H.265){!hevcSupported ? ' (Unavailable)' : ''}
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="quality-tier" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Quality
                  </label>
                  <select
                    id="quality-tier"
                    disabled={isBusy}
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as QualityTier)}
                    className="glass-inset w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="balanced">Balanced</option>
                    <option value="high">High</option>
                    <option value="ultra">Ultra</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="encoding-preset" className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                    Preset
                  </label>
                  <select
                    id="encoding-preset"
                    disabled={isBusy}
                    value={preset}
                    onChange={(e) => setPreset(e.target.value as EncodingPreset)}
                    className="glass-inset w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="fast">Fast</option>
                    <option value="medium">Medium</option>
                    <option value="slow">Slow</option>
                  </select>
                </div>
              </div>

              {/* Audio sync toggle */}
              <label className="glass-inset p-3 rounded-xl flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span className="flex items-center gap-2 font-medium">
                  <Volume2 className="w-4 h-4 text-red-500" />
                  <span>Preserve synchronized audio track (AAC 192 kbps)</span>
                </span>
                <input
                  type="checkbox"
                  disabled={isBusy}
                  checked={preserveAudio}
                  onChange={(e) => setPreserveAudio(e.target.checked)}
                  className="rounded accent-red-600"
                />
              </label>

              {/* Estimated output file size */}
              <div className="glass-inset p-3.5 rounded-2xl text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Estimated Output Size:</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    ~{formatBytes(estimatedSize)}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Output Container:</span>
                  <strong className="font-mono text-slate-900 dark:text-white">
                    MP4 ({effectiveCodec.toUpperCase()})
                  </strong>
                </div>
              </div>

              {/* Configuration / AI Worker Requirement Notice (Cloud mode only) */}
              {executionTarget === 'cloud' && !loadingCaps && (!capabilities?.ready || isAiModeBlocked) && (
                <div
                  role="status"
                  className="glass-inset p-3.5 rounded-xl border-amber-500/30 bg-amber-500/8 text-xs text-amber-800 dark:text-amber-300 space-y-1 leading-relaxed"
                >
                  <p className="font-bold text-slate-900 dark:text-white">
                    {!capabilities?.ready
                      ? 'Cloud Processing Requires Backend Configuration'
                      : 'AI GPU Worker Not Configured'}
                  </p>
                  <p>
                    {!capabilities?.ready
                      ? capabilities?.missingConfig?.length
                        ? `Configure ${capabilities.missingConfig.join(', ')} on the server or switch to On-Device (CPU/GPU) mode.`
                        : capsError || capabilities?.workerError || 'External FFmpeg worker is unreachable or unavailable.'
                      : 'Mode 2 (Real-ESRGAN AI Enhancement) requires a GPU worker configured with AI_ENHANCER_API_URL or REALESRGAN_BIN_PATH.'}
                  </p>
                </div>
              )}

              {/* Primary Enhance Button */}
              <button
                type="button"
                disabled={!canStartEnhancement}
                onClick={() => void handleStartEnhancement()}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-base font-bold text-white bg-red-600 hover:bg-red-500 shadow-lg shadow-red-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Wand2 className="w-5 h-5" />
                <span>
                  {isBusy
                    ? 'Processing Video...'
                    : executionTarget === 'cloud' && loadingCaps
                      ? 'Checking Backend Status...'
                      : executionTarget === 'cloud' && !capabilities?.ready
                        ? 'Backend Configuration Required'
                        : isAiModeBlocked
                          ? 'AI GPU Worker Not Configured'
                          : `Enhance to ${RESOLUTION_SPECS.find((s) => s.id === resolution)?.shortLabel || '4K'}`}
                </span>
              </button>

              {/* Honest Notice & Compliance Disclaimer */}
              <div className="glass-inset p-3.5 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                <Info className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p>
                    Upscaling increases resolution and encoding clarity, but cannot guarantee recovery of fine detail absent from the original footage.
                  </p>
                  <p className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Only process videos you own or are authorized to use.</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
