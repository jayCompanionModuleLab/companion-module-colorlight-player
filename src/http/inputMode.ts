import type { DeviceConfig } from '../types'

function buildBasicAuthHeader(password: string): string {
  const token = Buffer.from(`admin:${password ?? ''}`).toString('base64')
  return `Basic ${token}`
}

function toStringValue(value: unknown): string | null {
  if (typeof value === 'string' && value.trim().length > 0) return value.trim()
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

function extractInputMode(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>

  const containers: Array<Record<string, unknown>> = [obj]
  if (obj.data && typeof obj.data === 'object') containers.push(obj.data as Record<string, unknown>)
  if (obj.info && typeof obj.info === 'object') containers.push(obj.info as Record<string, unknown>)

  for (const container of containers) {
    const inputmode = toStringValue(container.inputmode) ?? toStringValue(container.inputMode)
    if (inputmode) return inputmode.toLowerCase()
  }

  return null
}

export async function readInputModeFromDevice(config: DeviceConfig): Promise<string> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/inputmode.json`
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

  const inputMode = extractInputMode(payload)
  if (!inputMode) {
    throw new Error('Unable to parse input mode from response payload')
  }

  return inputMode
}

export async function setInputModeToDevice(config: DeviceConfig, inputmode: string): Promise<void> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/inputmode`
  const timeoutMs = Math.max(500, config.requestTimeoutMs || 3000)

  await requestJson(
    endpoint,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: buildBasicAuthHeader(config.password)
      },
      body: JSON.stringify({ inputmode })
    },
    timeoutMs
  )
}

