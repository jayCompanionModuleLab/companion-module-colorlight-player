import type { DeviceConfig } from '../types'

function buildBasicAuthHeader(password: string): string {
  const token = Buffer.from(`admin:${password ?? ''}`).toString('base64')
  return `Basic ${token}`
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

function extractBrightness(payload: unknown): number | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>

  const direct = obj.brightness
  if (typeof direct === 'number' && Number.isFinite(direct)) return direct

  const data = obj.data
  if (data && typeof data === 'object') {
    const nested = (data as Record<string, unknown>).brightness
    if (typeof nested === 'number' && Number.isFinite(nested)) return nested
  }

  const info = obj.info
  if (info && typeof info === 'object') {
    const nested = (info as Record<string, unknown>).brightness
    if (typeof nested === 'number' && Number.isFinite(nested)) return nested
  }

  return null
}

export function mapPercentToDeviceBrightness(value: number): number {
  const percent = Math.max(1, Math.min(100, Math.round(value)))
  return Math.round(((percent - 1) * 254) / 99 + 1)
}

export async function setBrightnessToDevice(config: DeviceConfig, brightnessDevice: number): Promise<void> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/brightness`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  await requestJson(
    endpoint,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(config.password)
      },
      body: JSON.stringify({ brightness: brightnessDevice })
    },
    timeoutMs
  )
}

export async function readBrightnessFromDevice(config: DeviceConfig): Promise<number> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/brightnessandcolortemp.json`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  const payload = await requestJson(
    endpoint,
    {
      method: 'GET',
      headers: {
        Authorization: buildBasicAuthHeader(config.password)
      }
    },
    timeoutMs
  )

  const brightness = extractBrightness(payload)
  if (brightness === null) {
    throw new Error('Unable to parse brightness from response payload')
  }

  return Math.max(0, Math.min(255, Math.round(brightness)))
}
