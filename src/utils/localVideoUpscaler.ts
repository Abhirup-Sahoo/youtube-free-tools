import { Muxer, ArrayBufferTarget } from 'mp4-muxer'
import type {
  AiStrength,
  DenoiseLevel,
  EncodingPreset,
  EnhancementMode,
  OutputCodec,
  OutputResolution,
  QualityTier,
} from '../types/enhancer'
import { calculateTargetDimensions } from './enhancerMath'

export interface DeviceUpscaleCapabilities {
  storageReady: boolean
  storageQuotaMb: number | null
  gpuReady: boolean
  gpuLabel: string
  webCodecsReady: boolean
  hardwareEncodingLikely: boolean
  h265Supported: boolean
}

export interface LocalUpscaleOptions {
  file: File
  resolution: OutputResolution
  mode: EnhancementMode
  codec: OutputCodec
  preset: EncodingPreset
  quality: QualityTier
  aiStrength: AiStrength
  denoise: DenoiseLevel
  preserveAudio: boolean
  signal: AbortSignal
  onProgress: (pct: number, stage: string) => void
}

export interface LocalUpscaleResult {
  blob: Blob
  filename: string
  mimeType: string
  width: number
  height: number
  codecUsed: OutputCodec | 'vp9' | 'webm'
  engineLabel: string
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_texel;
uniform float u_sharpen;
uniform float u_denoise;
in vec2 v_uv;
out vec4 outColor;

vec4 catmullRom(sampler2D tex, vec2 uv, vec2 texel) {
  vec2 texSize = 1.0 / texel;
  vec2 samplePos = uv * texSize;
  vec2 texPos1 = floor(samplePos - 0.5) + 0.5;
  vec2 f = samplePos - texPos1;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;

  vec2 w0 = f2 - 0.5 * (f3 + f);
  vec2 w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
  vec2 w3 = 0.5 * (f3 - f2);
  vec2 w2 = 1.0 - w0 - w1 - w3;

  vec2 s0 = w0 + w1;
  vec2 s1 = w2 + w3;
  vec2 f0 = w1 / max(s0, vec2(1e-5));
  vec2 f1 = w3 / max(s1, vec2(1e-5));

  vec2 t0 = (texPos1 - 1.0 + f0) * texel;
  vec2 t1 = (texPos1 + 1.0 + f1) * texel;

  return
    (texture(tex, vec2(t0.x, t0.y)) * s0.x + texture(tex, vec2(t1.x, t0.y)) * s1.x) * s0.y +
    (texture(tex, vec2(t0.x, t1.y)) * s0.x + texture(tex, vec2(t1.x, t1.y)) * s1.x) * s1.y;
}

void main() {
  vec4 center = catmullRom(u_tex, v_uv, u_texel);

  if (u_denoise > 0.001 || u_sharpen > 0.001) {
    vec3 n = catmullRom(u_tex, v_uv + vec2(0.0, -u_texel.y), u_texel).rgb;
    vec3 s = catmullRom(u_tex, v_uv + vec2(0.0, u_texel.y), u_texel).rgb;
    vec3 e = catmullRom(u_tex, v_uv + vec2(u_texel.x, 0.0), u_texel).rgb;
    vec3 w = catmullRom(u_tex, v_uv + vec2(-u_texel.x, 0.0), u_texel).rgb;
    vec3 avg = (n + s + e + w) * 0.25;

    vec3 base = center.rgb;
    if (u_denoise > 0.001) {
      float diff = length(base - avg);
      float weight = smoothstep(0.0, 0.14, diff);
      base = mix(mix(base, avg, u_denoise), base, weight);
    }
    if (u_sharpen > 0.001) {
      vec3 detail = base - avg;
      base = clamp(base + detail * u_sharpen, 0.0, 1.0);
    }
    outColor = vec4(base, 1.0);
  } else {
    outColor = vec4(center.rgb, 1.0);
  }
}`

interface GpuRenderer {
  canvas: HTMLCanvasElement
  modeLabel: string
  renderFrame: (video: HTMLVideoElement) => void
  destroy: () => void
}

function createShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not allocate WebGL2 shader.')
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Shader compile error'
    gl.deleteShader(shader)
    throw new Error(info)
  }
  return shader
}

function createGpuUpscalerRenderer(
  targetWidth: number,
  targetHeight: number,
  mode: EnhancementMode,
  aiStrength: AiStrength,
  denoise: DenoiseLevel
): GpuRenderer {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    desynchronized: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })

  if (!gl) {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Could not initialize 2D or WebGL2 canvas on this device.')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    return {
      canvas,
      modeLabel: 'CPU/Canvas 2D High-Quality Scaling',
      renderFrame: (video) => {
        ctx.drawImage(video, 0, 0, targetWidth, targetHeight)
      },
      destroy: () => {},
    }
  }

  const vs = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC)
  const fs = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC)
  const program = gl.createProgram()
  if (!program) throw new Error('Could not create WebGL2 program.')
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'WebGL2 program link error')
  }

  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  )

  const posLoc = gl.getAttribLocation(program, 'a_pos')
  gl.enableVertexAttribArray(posLoc)
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  const texelLoc = gl.getUniformLocation(program, 'u_texel')
  const sharpenLoc = gl.getUniformLocation(program, 'u_sharpen')
  const denoiseLoc = gl.getUniformLocation(program, 'u_denoise')

  const sharpenAmount =
    mode === 'ai'
      ? aiStrength === 'strong'
        ? 0.65
        : aiStrength === 'balanced'
          ? 0.42
          : 0.22
      : 0.12

  const denoiseAmount =
    mode === 'ai'
      ? denoise === 'medium'
        ? 0.45
        : denoise === 'low'
          ? 0.24
          : 0.0
      : 0.0

  gl.viewport(0, 0, targetWidth, targetHeight)

  return {
    canvas,
    modeLabel: mode === 'ai' ? 'WebGL2 GPU Bicubic + Detail/Denoise Shader' : 'WebGL2 GPU Catmull-Rom Upscaler',
    renderFrame: (video) => {
      const srcW = Math.max(1, video.videoWidth || targetWidth)
      const srcH = Math.max(1, video.videoHeight || targetHeight)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
      gl.uniform2f(texelLoc, 1 / srcW, 1 / srcH)
      gl.uniform1f(sharpenLoc, sharpenAmount)
      gl.uniform1f(denoiseLoc, denoiseAmount)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    },
    destroy: () => {
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}

export async function detectDeviceUpscaleCapabilities(): Promise<DeviceUpscaleCapabilities> {
  let storageQuotaMb: number | null = null
  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate()
      if (typeof est.quota === 'number' && est.quota > 0) {
        storageQuotaMb = Math.round(est.quota / (1024 * 1024))
      }
    }
  } catch {
    // Ignore storage API restrictions
  }

  let gpuReady = false
  let gpuLabel = 'Canvas 2D CPU'
  try {
    const probeCanvas = document.createElement('canvas')
    const gl = probeCanvas.getContext('webgl2')
    if (gl) {
      gpuReady = true
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      if (dbg) {
        const raw = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        gpuLabel = raw ? raw.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 48) : 'WebGL2 GPU Shader'
      } else {
        gpuLabel = 'WebGL2 GPU Shader'
      }
    }
  } catch {
    gpuReady = false
  }

  const webCodecsReady = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'
  let hardwareEncodingLikely = false
  let h265Supported = false

  if (webCodecsReady) {
    try {
      const h264Probe = await VideoEncoder.isConfigSupported({
        codec: 'avc1.640033',
        width: 3840,
        height: 2160,
        bitrate: 24_000_000,
        framerate: 30,
        hardwareAcceleration: 'prefer-hardware',
      })
      hardwareEncodingLikely = Boolean(h264Probe.supported)
    } catch {
      hardwareEncodingLikely = false
    }

    try {
      const hevcProbe = await VideoEncoder.isConfigSupported({
        codec: 'hvc1.1.6.L153.B0',
        width: 1920,
        height: 1080,
        bitrate: 10_000_000,
        framerate: 30,
      })
      h265Supported = Boolean(hevcProbe.supported)
    } catch {
      h265Supported = false
    }
  }

  return {
    storageReady: typeof Blob !== 'undefined' && typeof URL.createObjectURL === 'function',
    storageQuotaMb,
    gpuReady,
    gpuLabel,
    webCodecsReady,
    hardwareEncodingLikely,
    h265Supported,
  }
}

function getTargetBitrate(width: number, height: number, quality: QualityTier, codec: OutputCodec): number {
  const scaleFactor = Math.max(0.25, (width * height) / (1920 * 1080))
  const baseMbps = quality === 'ultra' ? 18 : quality === 'high' ? 11 : 6.5
  const codecFactor = codec === 'h265' ? 0.68 : 1.0
  return Math.round(baseMbps * Math.pow(scaleFactor, 0.85) * codecFactor * 1_000_000)
}

async function resolveVideoEncoderConfig(
  codec: OutputCodec,
  width: number,
  height: number,
  bitrate: number,
  fps: number,
  preset: EncodingPreset
): Promise<{ webCodecsCodec: string; muxerCodec: 'avc' | 'hevc'; hardwareAcceleration: HardwareAcceleration } | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null

  const candidates =
    codec === 'h265'
      ? [
          { webCodecsCodec: 'hvc1.1.6.L153.B0', muxerCodec: 'hevc' as const },
          { webCodecsCodec: 'hev1.1.6.L153.B0', muxerCodec: 'hevc' as const },
          { webCodecsCodec: 'avc1.640033', muxerCodec: 'avc' as const },
          { webCodecsCodec: 'avc1.4d002a', muxerCodec: 'avc' as const },
        ]
      : [
          { webCodecsCodec: 'avc1.640033', muxerCodec: 'avc' as const },
          { webCodecsCodec: 'avc1.4d002a', muxerCodec: 'avc' as const },
          { webCodecsCodec: 'avc1.42001f', muxerCodec: 'avc' as const },
        ]

  const accelModes: HardwareAcceleration[] =
    preset === 'slow' ? ['no-preference', 'prefer-hardware'] : ['prefer-hardware', 'no-preference']

  for (const acc of accelModes) {
    for (const c of candidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec: c.webCodecsCodec,
          width,
          height,
          bitrate,
          framerate: fps,
          hardwareAcceleration: acc,
        })
        if (res.supported) {
          return { ...c, hardwareAcceleration: acc }
        }
      } catch {
        // Try next codec string
      }
    }
  }
  return null
}

async function seekVideo(video: HTMLVideoElement, timeSeconds: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) throw new Error('Processing cancelled by user.')
  if (Math.abs(video.currentTime - timeSeconds) < 0.001) return
  await new Promise<void>((resolve, reject) => {
    const onSeeked = () => {
      cleanup()
      resolve()
    }
    const onError = () => {
      cleanup()
      reject(new Error('Failed to seek video frame on device.'))
    }
    const onAbort = () => {
      cleanup()
      reject(new Error('Processing cancelled by user.'))
    }
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('error', onError)
      signal.removeEventListener('abort', onAbort)
    }
    video.addEventListener('seeked', onSeeked, { once: true })
    video.addEventListener('error', onError, { once: true })
    signal.addEventListener('abort', onAbort, { once: true })
    video.currentTime = timeSeconds
  })
}

async function runWebCodecsUpscale(
  opts: LocalUpscaleOptions,
  video: HTMLVideoElement,
  renderer: GpuRenderer,
  targetW: number,
  targetH: number,
  fps: number,
  bitrate: number,
  encoderCfg: { webCodecsCodec: string; muxerCodec: 'avc' | 'hevc'; hardwareAcceleration: HardwareAcceleration }
): Promise<LocalUpscaleResult> {
  const duration = Math.max(0.1, video.duration || 1)
  const totalFrames = Math.max(1, Math.ceil(duration * fps))

  // Decode optional audio track if requested and AudioEncoder is available
  let decodedAudio: AudioBuffer | null = null
  let audioSupported = false
  if (opts.preserveAudio && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    opts.onProgress(5, 'Reading local audio track...')
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const audioCtx = new AudioCtx()
    try {
      const arrayBuffer = await opts.file.arrayBuffer()
      decodedAudio = await audioCtx.decodeAudioData(arrayBuffer)
      if (decodedAudio.numberOfChannels > 0 && decodedAudio.length > 0) {
        const audioProbe = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          numberOfChannels: decodedAudio.numberOfChannels,
          sampleRate: decodedAudio.sampleRate,
          bitrate: 192_000,
        })
        audioSupported = Boolean(audioProbe.supported)
      }
    } catch {
      decodedAudio = null
      audioSupported = false
    } finally {
      await audioCtx.close().catch(() => {})
    }
  }

  const target = new ArrayBufferTarget()
  const muxer = new Muxer({
    target,
    video: {
      codec: encoderCfg.muxerCodec,
      width: targetW,
      height: targetH,
      frameRate: fps,
    },
    ...(audioSupported && decodedAudio
      ? {
          audio: {
            codec: 'aac' as const,
            numberOfChannels: decodedAudio.numberOfChannels,
            sampleRate: decodedAudio.sampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
  })

  let encoderError: Error | null = null
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err))
    },
  })

  videoEncoder.configure({
    codec: encoderCfg.webCodecsCodec,
    width: targetW,
    height: targetH,
    bitrate,
    framerate: fps,
    hardwareAcceleration: encoderCfg.hardwareAcceleration,
  })

  let audioEncoder: AudioEncoder | null = null
  if (audioSupported && decodedAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err))
      },
    })
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: decodedAudio.numberOfChannels,
      sampleRate: decodedAudio.sampleRate,
      bitrate: 192_000,
    })
  }

  try {
    const frameDurationUs = Math.round(1_000_000 / fps)

    for (let i = 0; i < totalFrames; i++) {
      if (opts.signal.aborted) throw new Error('Processing cancelled by user.')
      if (encoderError) throw encoderError

      const timeSec = Math.min(duration - 0.001, i / fps)
      await seekVideo(video, Math.max(0, timeSec), opts.signal)
      renderer.renderFrame(video)

      const frame = new VideoFrame(renderer.canvas, {
        timestamp: i * frameDurationUs,
        duration: frameDurationUs,
      })

      try {
        while (videoEncoder.encodeQueueSize > 6) {
          if (opts.signal.aborted) throw new Error('Processing cancelled by user.')
          await new Promise((r) => setTimeout(r, 12))
        }
        videoEncoder.encode(frame, { keyFrame: i % (fps * 2) === 0 })
      } finally {
        frame.close()
      }

      const pct = 8 + Math.round(((i + 1) / totalFrames) * 80)
      opts.onProgress(pct, `Upscaling frames on device GPU (${i + 1}/${totalFrames})...`)
    }

    if (audioEncoder && decodedAudio) {
      opts.onProgress(90, 'Encoding synchronized AAC audio track...')
      const channels = decodedAudio.numberOfChannels
      const sampleRate = decodedAudio.sampleRate
      const totalSamples = decodedAudio.length
      const chunkSamples = Math.min(sampleRate, 4096)

      for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
        if (opts.signal.aborted) throw new Error('Processing cancelled by user.')
        const framesInChunk = Math.min(chunkSamples, totalSamples - offset)
        const planar = new Float32Array(framesInChunk * channels)
        for (let ch = 0; ch < channels; ch++) {
          const chData = decodedAudio.getChannelData(ch).subarray(offset, offset + framesInChunk)
          planar.set(chData, ch * framesInChunk)
        }
        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: framesInChunk,
          numberOfChannels: channels,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        })
        try {
          audioEncoder.encode(audioData)
        } finally {
          audioData.close()
        }
      }
      await audioEncoder.flush()
    }

    opts.onProgress(96, 'Finalizing MP4 container in device memory...')
    await videoEncoder.flush()
    if (encoderError) throw encoderError
    muxer.finalize()

    const blob = new Blob([target.buffer], { type: 'video/mp4' })
    const baseName = opts.file.name.replace(/\.[^/.]+$/, '') || 'video'
    return {
      blob,
      filename: `${baseName}-${opts.resolution}.mp4`,
      mimeType: 'video/mp4',
      width: targetW,
      height: targetH,
      codecUsed: encoderCfg.muxerCodec === 'hevc' ? 'h265' : 'h264',
      engineLabel: `${renderer.modeLabel} + WebCodecs MP4`,
    }
  } finally {
    if (videoEncoder.state !== 'closed') videoEncoder.close()
    if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close()
  }
}

async function runMediaRecorderFallback(
  opts: LocalUpscaleOptions,
  video: HTMLVideoElement,
  renderer: GpuRenderer,
  targetW: number,
  targetH: number,
  bitrate: number
): Promise<LocalUpscaleResult> {
  const duration = Math.max(0.1, video.duration || 1)
  let audioCtx: AudioContext | null = null
  const streamTracks: MediaStreamTrack[] = [...renderer.canvas.captureStream(30).getVideoTracks()]

  if (opts.preserveAudio) {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audioCtx = new AudioCtx()
      const sourceNode = audioCtx.createMediaElementSource(video)
      const destNode = audioCtx.createMediaStreamDestination()
      sourceNode.connect(destNode)
      sourceNode.connect(audioCtx.destination)
      streamTracks.push(...destNode.stream.getAudioTracks())
    } catch {
      // Proceed video-only if audio graph cannot attach
    }
  }

  const stream = new MediaStream(streamTracks)
  const mimeType = MediaRecorder.isTypeSupported('video/mp4')
    ? 'video/mp4'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm'

  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }

  const completion = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      if (opts.signal.aborted) reject(new Error('Processing cancelled by user.'))
      else resolve(new Blob(chunks, { type: mimeType }))
    }
    recorder.onerror = () => reject(new Error('Device MediaRecorder failed during upscaling.'))
  })

  const onAbort = () => {
    video.pause()
    if (recorder.state !== 'inactive') recorder.stop()
  }
  opts.signal.addEventListener('abort', onAbort, { once: true })

  try {
    await seekVideo(video, 0, opts.signal)
    recorder.start(250)
    await video.play()

    await new Promise<void>((resolve) => {
      const tick = () => {
        if (opts.signal.aborted || video.ended || video.currentTime >= duration - 0.05) {
          resolve()
          return
        }
        renderer.renderFrame(video)
        const pct = Math.min(95, 10 + Math.round((video.currentTime / duration) * 85))
        opts.onProgress(pct, 'Upscaling on device GPU/CPU...')
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })

    video.pause()
    if (recorder.state !== 'inactive') recorder.stop()
    const blob = await completion
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm'
    const baseName = opts.file.name.replace(/\.[^/.]+$/, '') || 'video'
    return {
      blob,
      filename: `${baseName}-${opts.resolution}.${ext}`,
      mimeType,
      width: targetW,
      height: targetH,
      codecUsed: ext === 'mp4' ? 'h264' : mimeType.includes('vp9') ? 'vp9' : 'webm',
      engineLabel: `${renderer.modeLabel} + MediaRecorder`,
    }
  } finally {
    opts.signal.removeEventListener('abort', onAbort)
    streamTracks.forEach((t) => t.stop())
    if (audioCtx) await audioCtx.close().catch(() => {})
  }
}

export async function upscaleVideoOnDevice(opts: LocalUpscaleOptions): Promise<LocalUpscaleResult> {
  opts.onProgress(2, 'Loading video into local device memory...')
  const sourceUrl = URL.createObjectURL(opts.file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = sourceUrl

  let renderer: GpuRenderer | null = null

  try {
    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        cleanup()
        resolve()
      }
      const onError = () => {
        cleanup()
        reject(new Error('Could not decode local video file in this browser.'))
      }
      const onAbort = () => {
        cleanup()
        reject(new Error('Processing cancelled by user.'))
      }
      const cleanup = () => {
        video.removeEventListener('loadedmetadata', onLoaded)
        video.removeEventListener('error', onError)
        opts.signal.removeEventListener('abort', onAbort)
      }
      video.addEventListener('loadedmetadata', onLoaded, { once: true })
      video.addEventListener('error', onError, { once: true })
      opts.signal.addEventListener('abort', onAbort, { once: true })
    })

    const srcW = video.videoWidth || 1920
    const srcH = video.videoHeight || 1080
    const { width: targetW, height: targetH } = calculateTargetDimensions(srcW, srcH, opts.resolution)
    const fps = 30
    const bitrate = getTargetBitrate(targetW, targetH, opts.quality, opts.codec)

    opts.onProgress(5, 'Initializing WebGL2 GPU shader pipeline...')
    renderer = createGpuUpscalerRenderer(targetW, targetH, opts.mode, opts.aiStrength, opts.denoise)

    const webCodecsCfg = await resolveVideoEncoderConfig(
      opts.codec,
      targetW,
      targetH,
      bitrate,
      fps,
      opts.preset
    )

    if (webCodecsCfg) {
      return await runWebCodecsUpscale(opts, video, renderer, targetW, targetH, fps, bitrate, webCodecsCfg)
    }

    return await runMediaRecorderFallback(opts, video, renderer, targetW, targetH, bitrate)
  } finally {
    renderer?.destroy()
    video.pause()
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(sourceUrl)
  }
}
