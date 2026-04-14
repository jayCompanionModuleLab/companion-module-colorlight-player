import type { InstanceBase } from '@companion-module/base'
import type { StateCache } from './state'
import type { DeviceInfoDisplayField } from './deviceInfo'

/**
 * device config
 */
export type DeviceConfig = {
  host: string
  port: number
  password: string
  model: 'A100' | 'A200' | 'A500' | 'A800' | 'AX'
  showAdvancedSettings: boolean
  httpProtocol: 'http' | 'https'
  requestTimeoutMs: number
  brightnessPollIntervalMs: number
  volumePollIntervalMs: number
  inputModePollIntervalMs: number
  colorLaunchModePollIntervalMs: number
  infoPollIntervalMs: number
}

/**
 * base processor
 */
export interface ProcessorBase {
  config: DeviceConfig
  state: StateCache
  send(data: Buffer): Promise<boolean>
}

/**
 * action context
 */
export type ActionContext = ProcessorBase

/**
 * feedback context
 */
export type FeedbackContext = ProcessorBase

/**
 * state context
 */
export type StateContext = {
  triggerFeedbacks(...ids: string[]): void
  setBrightnessVariables(deviceBrightness: number, brightnessPercent: number): void
  setVolumeVariables(deviceVolume: number, volumePercent: number, maxVolume: number): void
  setInputModeVariables(inputMode: string, inputModeLabel: string): void
  setColorLaunchModeVariables(mode: number, modeLabel: string): void
  setDeviceInfoVariables(
    versionText: string,
    playingName: string,
    memTotal: number,
    memFree: number,
    storageTotal: number,
    storageFree: number,
    serialNo: string,
    selectedField: DeviceInfoDisplayField
  ): void
}

/**
 * connection context
 */
export type ConnectionContext = {
  config: DeviceConfig
} & Pick<InstanceBase<DeviceConfig>, 'updateStatus'>
