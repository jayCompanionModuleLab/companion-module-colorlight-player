export type DeviceInfoDisplayField =
  | 'version'
  | 'playing_name'
  | 'mem_total'
  | 'mem_free'
  | 'storage_total'
  | 'storage_free'
  | 'serialno'

export type ParsedDeviceInfo = {
  versionText: string
  playingName: string
  memTotal: number
  memFree: number
  storageTotal: number
  storageFree: number
  serialNo: string
}

export const DEVICE_INFO_DISPLAY_FIELD_CHOICES: Array<{ id: DeviceInfoDisplayField; label: string }> = [
  { id: 'version', label: 'Version' },
  { id: 'playing_name', label: 'Current playing' },
  { id: 'mem_total', label: 'Memory total' },
  { id: 'mem_free', label: 'Memory free' },
  { id: 'storage_total', label: 'Storage total' },
  { id: 'storage_free', label: 'Storage free' },
  { id: 'serialno', label: 'SN' }
]

export function formatBytesToGb(value: number): string {
  const bytes = Number.isFinite(value) ? Math.max(0, value) : 0
  const gb = bytes / (1024 ** 3)
  return `${gb.toFixed(2)} GB`
}

export function getDeviceInfoSelectedValue(
  field: DeviceInfoDisplayField,
  info: ParsedDeviceInfo
): { label: string; value: string } {
  if (field === 'version') return { label: 'Version', value: info.versionText }
  if (field === 'playing_name') return { label: 'Current Program', value: info.playingName || '无' }
  if (field === 'mem_total') return { label: 'Memory Total', value: formatBytesToGb(info.memTotal) }
  if (field === 'mem_free') return { label: 'Memory Free', value: formatBytesToGb(info.memFree) }
  if (field === 'storage_total') return { label: 'Storage Total', value: formatBytesToGb(info.storageTotal) }
  if (field === 'storage_free') return { label: 'Storage Free', value: formatBytesToGb(info.storageFree) }
  return { label: 'Serial Number', value: info.serialNo }
}
