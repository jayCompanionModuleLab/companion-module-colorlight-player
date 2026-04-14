import type { DeviceConfig } from '../types'

type VolumePayload = {
  musicvolume: number
  maxVolume: number
}

function buildBasicAuthHeader(password: string): string {
  const token = Buffer.from(`admin:${password ?? ''}`).toString('base64')
  return `Basic ${token}`
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

function getFirstNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const value = toFiniteNumber(obj[key])
    if (value !== null) return value
  }
  return null
}

async function requestJson(endpoint: string, init: RequestInit, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(endpoint, {
      ...init,
      signal: controller.signal
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`)
    }

    return response.json()
  } finally {
    clearTimeout(timeout)
  }
}

function extractVolume(payload: unknown): VolumePayload | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>

  const containers: Array<Record<string, unknown>> = [obj]
  if (obj.data && typeof obj.data === 'object') containers.push(obj.data as Record<string, unknown>)
  if (obj.info && typeof obj.info === 'object') containers.push(obj.info as Record<string, unknown>)

  for (const container of containers) {
    const musicvolume = getFirstNumber(container, ['musicvolume', 'musicVolume', 'volume'])
    if (musicvolume === null) continue

    const maxVolume =
      getFirstNumber(container, ['maxVolume', 'max_volume', 'maxvolume', 'max']) ?? 15

    return { musicvolume, maxVolume }
  }

  return null
}

export async function readVolumeFromDevice(config: DeviceConfig): Promise<VolumePayload> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/volume.json?max_volume=100`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  const payload = await requestJson(
    endpoint,
    {
      method: 'GET',
      headers: { Authorization: buildBasicAuthHeader(config.password) }
    },
    timeoutMs
  )

  const volume = extractVolume(payload)
  if (!volume) throw new Error('Unable to parse volume from response payload')

  return {
    musicvolume: Math.max(0, Math.round(volume.musicvolume)),
    maxVolume: Math.max(1, Math.round(volume.maxVolume))
  }
}

export async function setVolumeToDevice(config: DeviceConfig, musicvolume: number): Promise<void> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/volume?max_volume=100`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  await requestJson(
    endpoint,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(config.password)
      },
      body: JSON.stringify({ musicvolume: Math.max(0, Math.round(musicvolume)) })
    },
    timeoutMs
  )
}
