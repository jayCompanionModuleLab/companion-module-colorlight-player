import type { DeviceConfig } from '../types'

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

function extractColorLaunchMode(payload: unknown): number | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>

  const containers: Array<Record<string, unknown>> = [obj]
  if (obj.data && typeof obj.data === 'object') containers.push(obj.data as Record<string, unknown>)
  if (obj.info && typeof obj.info === 'object') containers.push(obj.info as Record<string, unknown>)

  for (const container of containers) {
    const mode = toFiniteNumber(container.colorLaunchMode)
    if (mode !== null) return Math.round(mode)
  }

  return null
}

export async function readColorLaunchModeFromDevice(config: DeviceConfig): Promise<number> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/color_launch_mode.json`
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

  const mode = extractColorLaunchMode(payload)
  if (mode === null) {
    throw new Error('Unable to parse color launch mode from response payload')
  }

  return mode
}

export async function setColorLaunchModeToDevice(config: DeviceConfig, colorLaunchMode: number): Promise<void> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/color_launch_mode`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  await requestJson(
    endpoint,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(config.password)
      },
      body: JSON.stringify({ colorLaunchMode: Math.max(0, Math.min(2, Math.round(colorLaunchMode))) })
    },
    timeoutMs
  )
}

