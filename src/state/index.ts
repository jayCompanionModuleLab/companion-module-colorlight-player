import type { StateContext } from '../types'
import type { DeviceInfoDisplayField, ParsedDeviceInfo } from '../deviceInfo'
import { FEEDBACK_ID } from '../feedbacks'
import { logger } from '../log'

/**
 * state cache
 */
class StateCache {
  private context: StateContext
  public blackScreen: boolean
  public freezeScreen: boolean
  public brightnessDevice: number
  public volumeDevice: number
  public volumeMax: number
  public currentInputMode: string
  public currentColorLaunchMode: number
  public deviceInfoSnapshot: ParsedDeviceInfo
  public selectedDeviceInfoField: DeviceInfoDisplayField

  constructor(context: StateContext) {
    this.context = context

    this.blackScreen = false
    this.freezeScreen = false
    this.brightnessDevice = 0
    this.volumeDevice = 0
    this.volumeMax = 100
    this.currentInputMode = ''
    this.currentColorLaunchMode = 0
    this.deviceInfoSnapshot = {
      versionText: '-',
      playingName: '无',
      memTotal: 0,
      memFree: 0,
      storageTotal: 0,
      storageFree: 0,
      serialNo: '-'
    }
    this.selectedDeviceInfoField = 'version'
  }

  get isBlackScreen(): boolean {
    return this.blackScreen
  }

  set isBlackScreen(value: boolean) {
    this.blackScreen = value

    logger.info(`Black screen state changed: ${value}`)
  }

  get isFreezeScreen(): boolean {
    return this.freezeScreen
  }

  set isFreezeScreen(value: boolean) {
    this.freezeScreen = value

    logger.info(`Freeze screen state changed: ${value}`)
  }

  get deviceBrightness(): number {
    return this.brightnessDevice
  }

  get brightnessPercent(): number {
    return Math.round((this.brightnessDevice * 100) / 255)
  }

  set deviceBrightness(value: number) {
    this.brightnessDevice = Math.max(0, Math.min(255, Math.round(value)))

    logger.info(
      `Brightness state changed: device=${this.brightnessDevice}/255 (${this.brightnessPercent}%)`
    )

    this.context.setBrightnessVariables(this.brightnessDevice, this.brightnessPercent)
    this.context.triggerFeedbacks(FEEDBACK_ID.SET_BRIGHTNESS)
  }

  get deviceVolume(): number {
    return this.volumeDevice
  }

  get volumeMaxValue(): number {
    return this.volumeMax
  }

  get volumePercent(): number {
    if (this.volumeMax <= 0) return 0
    return Math.round((this.volumeDevice * 100) / this.volumeMax)
  }

  set volumeFromApi(value: { musicvolume: number; maxVolume?: number }) {
    if (typeof value.maxVolume === 'number' && Number.isFinite(value.maxVolume) && value.maxVolume > 0) {
      this.volumeMax = Math.round(value.maxVolume)
    }

    this.volumeDevice = Math.max(0, Math.min(this.volumeMax, Math.round(value.musicvolume)))

    logger.info(
      `Volume state changed: device=${this.volumeDevice}/${this.volumeMax} (${this.volumePercent}%)`
    )

    this.context.setVolumeVariables(this.volumeDevice, this.volumePercent, this.volumeMax)
  }

  get inputMode(): string {
    return this.currentInputMode
  }

  set inputMode(value: string) {
    this.currentInputMode = (value || '').toLowerCase()

    let inputModeLabel = this.currentInputMode
    if (this.currentInputMode === 'dvi') inputModeLabel = 'Internal Media'
    else if (this.currentInputMode === 'hdmi') inputModeLabel = 'HDMI'
    else if (this.currentInputMode === 'hdmi1') inputModeLabel = 'HDMI1'
    else if (this.currentInputMode === 'hdmi2') inputModeLabel = 'HDMI2'
    else if (this.currentInputMode === 'hdmi3') inputModeLabel = 'HDMI3'

    logger.info(`Input source state changed: ${this.currentInputMode}`)
    this.context.setInputModeVariables(this.currentInputMode, inputModeLabel)
  }

  get colorLaunchMode(): number {
    return this.currentColorLaunchMode
  }

  set colorLaunchMode(value: number) {
    this.currentColorLaunchMode = Math.max(0, Math.min(2, Math.round(value)))

    let modeLabel = 'Unknown'
    if (this.currentColorLaunchMode === 0) modeLabel = 'Meeting Mode'
    else if (this.currentColorLaunchMode === 1) modeLabel = 'Program Play Mode'
    else if (this.currentColorLaunchMode === 2) modeLabel = 'Play Box Mode'

    logger.info(`Play mode state changed: ${this.currentColorLaunchMode}`)
    this.context.setColorLaunchModeVariables(this.currentColorLaunchMode, modeLabel)
  }

  get deviceInfo(): ParsedDeviceInfo {
    return this.deviceInfoSnapshot
  }

  set deviceInfo(value: ParsedDeviceInfo) {
    this.deviceInfoSnapshot = value
    logger.info(`Device info state changed: version="${value.versionText}", serial="${value.serialNo}"`)
    this.syncDeviceInfoVariables()
  }

  get deviceInfoDisplayField(): DeviceInfoDisplayField {
    return this.selectedDeviceInfoField
  }

  set deviceInfoDisplayField(value: DeviceInfoDisplayField) {
    this.selectedDeviceInfoField = value
    logger.info(`Device info display field changed: ${value}`)
    this.syncDeviceInfoVariables()
  }

  private syncDeviceInfoVariables(): void {
    this.context.setDeviceInfoVariables(
      this.deviceInfoSnapshot.versionText,
      this.deviceInfoSnapshot.playingName,
      this.deviceInfoSnapshot.memTotal,
      this.deviceInfoSnapshot.memFree,
      this.deviceInfoSnapshot.storageTotal,
      this.deviceInfoSnapshot.storageFree,
      this.deviceInfoSnapshot.serialNo,
      this.selectedDeviceInfoField
    )
  }
}

export { StateCache }
