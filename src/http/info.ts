import type { DeviceConfig } from '../types'
import type { ParsedDeviceInfo } from '../deviceInfo'

function buildBasicAuthHeader(password: string): string {
  const token = Buffer.from(`admin:${password ?? ''}`).toString('base64')
  return `Basic ${token}`
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function toStringValue(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function normalizePlayingName(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return '无'

  // Strip trailing .vsn extension for display.
  const withoutVsn = trimmed.replace(/\.vsn$/i, '').trim()
  return withoutVsn || '无'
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

function extractDeviceInfo(payload: unknown): ParsedDeviceInfo | null {
  if (!payload || typeof payload !== 'object') return null
  const obj = payload as Record<string, unknown>
  const info = obj.info
  if (!info || typeof info !== 'object') return null
  const infoObj = info as Record<string, unknown>

  const memObj = (infoObj.mem && typeof infoObj.mem === 'object' ? infoObj.mem : {}) as Record<string, unknown>
  const storageObj = (infoObj.storage && typeof infoObj.storage === 'object'
    ? infoObj.storage
    : {}) as Record<string, unknown>
  const playingObj = (infoObj.playing && typeof infoObj.playing === 'object'
    ? infoObj.playing
    : {}) as Record<string, unknown>

  const model = toStringValue(infoObj.model)
  const vername = toStringValue(infoObj.vername)

  return {
    versionText: `${model}${vername ? ` ${vername}` : ''}`.trim(),
    playingName: normalizePlayingName(toStringValue(playingObj.name, '')),
    memTotal: Math.max(0, Math.round(toFiniteNumber(memObj.total))),
    memFree: Math.max(0, Math.round(toFiniteNumber(memObj.free))),
    storageTotal: Math.max(0, Math.round(toFiniteNumber(storageObj.total))),
    storageFree: Math.max(0, Math.round(toFiniteNumber(storageObj.free))),
    serialNo: toStringValue(infoObj.serialno, '-')
  }
}

export async function readDeviceInfoFromDevice(config: DeviceConfig): Promise<ParsedDeviceInfo> {
  const endpoint = `${config.httpProtocol}://${config.host}:${config.port}/api/info.json`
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

  const info = extractDeviceInfo(payload)
  if (!info) {
    throw new Error('Unable to parse info from response payload')
  }

  return info
}

