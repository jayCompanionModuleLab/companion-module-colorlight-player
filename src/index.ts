import type { SomeCompanionConfigField } from '@companion-module/base'
import type { ProcessorBase, DeviceConfig } from './types'
import type { DeviceInfoDisplayField } from './deviceInfo'
import { InstanceBase, runEntrypoint } from '@companion-module/base'
import { defaultConfig, generateConfigFields } from './config'
import { Connection } from './connection'
import { StateCache } from './state'
import { setupLogger, logger } from './log'
import { setupActions } from './actions'
import { setupFeedbacks } from './feedbacks'
import {
  buildBrightnessVariableValues,
  buildColorLaunchModeVariableValues,
  buildDeviceInfoVariableValues,
  buildInputModeVariableValues,
  buildVolumeVariableValues,
  setupVariableDefinitions
} from './variables'
import { readBrightnessFromDevice } from './http/brightness'
import { readColorLaunchModeFromDevice } from './http/colorLaunchMode'
import { readDeviceInfoFromDevice } from './http/info'
import { readInputModeFromDevice } from './http/inputMode'
import { readVolumeFromDevice } from './http/volume'
import { setupPresets } from './presets'

const BRIGHTNESS_POLL_ERROR_LOG_INTERVAL_MS = 15000
const VOLUME_POLL_ERROR_LOG_INTERVAL_MS = 15000
const INPUT_MODE_POLL_ERROR_LOG_INTERVAL_MS = 15000
const COLOR_LAUNCH_MODE_POLL_ERROR_LOG_INTERVAL_MS = 15000
const INFO_POLL_ERROR_LOG_INTERVAL_MS = 15000

class CltProcessor extends InstanceBase<DeviceConfig> implements ProcessorBase {
  // device config
  public config: DeviceConfig
  // connection instance
  public connection: Connection
  // state cache
  public state: StateCache
  private brightnessPollTimer: NodeJS.Timeout | null = null
  private brightnessPollInFlight = false
  private brightnessPollFailureStartedAt: number | null = null
  private lastBrightnessPollErrorLogAt = 0
  private volumePollTimer: NodeJS.Timeout | null = null
  private volumePollInFlight = false
  private volumePollFailureStartedAt: number | null = null
  private lastVolumePollErrorLogAt = 0
  private inputModePollTimer: NodeJS.Timeout | null = null
  private inputModePollInFlight = false
  private inputModePollFailureStartedAt: number | null = null
  private lastInputModePollErrorLogAt = 0
  private colorLaunchModePollTimer: NodeJS.Timeout | null = null
  private colorLaunchModePollInFlight = false
  private colorLaunchModePollFailureStartedAt: number | null = null
  private lastColorLaunchModePollErrorLogAt = 0
  private infoPollTimer: NodeJS.Timeout | null = null
  private infoPollInFlight = false
  private infoPollFailureStartedAt: number | null = null
  private lastInfoPollErrorLogAt = 0

  constructor(internal: unknown) {
    super(internal)

    this.config = defaultConfig

    this.connection = new Connection(this)

    const stateContext = {
      triggerFeedbacks: this.checkFeedbacks.bind(this),
      setBrightnessVariables: (deviceBrightness: number, brightnessPercent: number) => {
        this.setVariableValues(buildBrightnessVariableValues(deviceBrightness, brightnessPercent))
      },
      setVolumeVariables: (deviceVolume: number, volumePercent: number, maxVolume: number) => {
        this.setVariableValues(buildVolumeVariableValues(deviceVolume, volumePercent, maxVolume))
      },
      setInputModeVariables: (inputMode: string, _inputModeLabel: string) => {
        this.setVariableValues(buildInputModeVariableValues(inputMode))
      },
      setColorLaunchModeVariables: (mode: number, _modeLabel: string) => {
        this.setVariableValues(buildColorLaunchModeVariableValues(mode))
      },
      setDeviceInfoVariables: (
        versionText: string,
        playingName: string,
        memTotal: number,
        memFree: number,
        storageTotal: number,
        storageFree: number,
        serialNo: string,
        selectedField: DeviceInfoDisplayField
      ) => {
        this.setVariableValues(
          buildDeviceInfoVariableValues(
            versionText,
            playingName,
            memTotal,
            memFree,
            storageTotal,
            storageFree,
            serialNo,
            selectedField
          )
        )
      }
    }
    this.state = new StateCache(stateContext)

    // init logger
    setupLogger(this.log.bind(this))
  }

  /**
   * init connection instance
   */
  public async init(config: DeviceConfig, isFirstInit: boolean): Promise<void> {
    logger.info('Init connection instance.')

    if (!isFirstInit) {
      logger.info('Manually update config after init.')
    }

    // Always run full config bootstrap so actions/feedbacks are consistently registered.
    await this.configUpdated(config)
  }

  /**
   * destroy connection instance
   */
  public async destroy(): Promise<void> {
    this.stopBrightnessPolling()
    this.stopVolumePolling()
    this.stopInputModePolling()
    this.stopColorLaunchModePolling()
    this.stopInfoPolling()
    this.connection.close()

    logger.info('Destroy connection instance.')
  }

  /**
   * init actions
   */
  private initActions(): void {
    logger.info('Init actions.')

    this.setActionDefinitions(setupActions(this))
  }

  /**
   * init feedbacks
   */
  private initFeedbacks(): void {
    logger.info('Init feedbacks.')

    this.setFeedbackDefinitions(setupFeedbacks(this))
  }

  /**
   * init variables
   */
  private initVariables(): void {
    this.setVariableDefinitions(setupVariableDefinitions())
    this.setVariableValues({
      ...buildBrightnessVariableValues(this.state.deviceBrightness, this.state.brightnessPercent),
      ...buildVolumeVariableValues(this.state.deviceVolume, this.state.volumePercent, this.state.volumeMaxValue),
      ...buildInputModeVariableValues(this.state.inputMode),
      ...buildColorLaunchModeVariableValues(this.state.colorLaunchMode),
      ...buildDeviceInfoVariableValues(
        this.state.deviceInfo.versionText,
        this.state.deviceInfo.playingName,
        this.state.deviceInfo.memTotal,
        this.state.deviceInfo.memFree,
        this.state.deviceInfo.storageTotal,
        this.state.deviceInfo.storageFree,
        this.state.deviceInfo.serialNo,
        this.state.deviceInfoDisplayField
      )
    })
  }

  /**
   * init presets
   */
  private initPresets(): void {
    this.setPresetDefinitions(setupPresets(this))
  }

  private stopBrightnessPolling(): void {
    if (this.brightnessPollTimer) {
      clearInterval(this.brightnessPollTimer)
      this.brightnessPollTimer = null
    }

    this.brightnessPollFailureStartedAt = null
    this.lastBrightnessPollErrorLogAt = 0
  }

  private stopVolumePolling(): void {
    if (this.volumePollTimer) {
      clearInterval(this.volumePollTimer)
      this.volumePollTimer = null
    }

    this.volumePollFailureStartedAt = null
    this.lastVolumePollErrorLogAt = 0
  }

  private stopInputModePolling(): void {
    if (this.inputModePollTimer) {
      clearInterval(this.inputModePollTimer)
      this.inputModePollTimer = null
    }

    this.inputModePollFailureStartedAt = null
    this.lastInputModePollErrorLogAt = 0
  }

  private stopColorLaunchModePolling(): void {
    if (this.colorLaunchModePollTimer) {
      clearInterval(this.colorLaunchModePollTimer)
      this.colorLaunchModePollTimer = null
    }

    this.colorLaunchModePollFailureStartedAt = null
    this.lastColorLaunchModePollErrorLogAt = 0
  }

  private stopInfoPolling(): void {
    if (this.infoPollTimer) {
      clearInterval(this.infoPollTimer)
      this.infoPollTimer = null
    }

    this.infoPollFailureStartedAt = null
    this.lastInfoPollErrorLogAt = 0
  }

  private async syncBrightnessFromDevice(): Promise<void> {
    if (this.brightnessPollInFlight) return
    this.brightnessPollInFlight = true

    try {
      const brightnessDevice = await readBrightnessFromDevice(this.config)
      this.state.deviceBrightness = brightnessDevice

      if (this.brightnessPollFailureStartedAt !== null) {
        const outageMs = Date.now() - this.brightnessPollFailureStartedAt
        logger.info(`Brightness poll recovered after ${outageMs}ms`)
      }
      this.brightnessPollFailureStartedAt = null
      this.lastBrightnessPollErrorLogAt = 0
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const now = Date.now()
      if (this.brightnessPollFailureStartedAt === null) {
        this.brightnessPollFailureStartedAt = now
      }

      if (
        this.lastBrightnessPollErrorLogAt === 0 ||
        now - this.lastBrightnessPollErrorLogAt >= BRIGHTNESS_POLL_ERROR_LOG_INTERVAL_MS
      ) {
        logger.error(`Brightness poll failed: ${message}`)
        this.lastBrightnessPollErrorLogAt = now
      }
    } finally {
      this.brightnessPollInFlight = false
    }
  }

  private startBrightnessPolling(): void {
    this.stopBrightnessPolling()
    const interval = Math.max(1000, this.config.brightnessPollIntervalMs || 3000)
    this.brightnessPollTimer = setInterval(() => {
      void this.syncBrightnessFromDevice()
    }, interval)
    // Run one immediate sync so button variables don't wait for the first interval tick.
    void this.syncBrightnessFromDevice()
  }

  private async syncVolumeFromDevice(): Promise<void> {
    if (this.volumePollInFlight) return
    this.volumePollInFlight = true

    try {
      const volume = await readVolumeFromDevice(this.config)
      this.state.volumeFromApi = volume

      if (this.volumePollFailureStartedAt !== null) {
        const outageMs = Date.now() - this.volumePollFailureStartedAt
        logger.info(`Volume poll recovered after ${outageMs}ms`)
      }
      this.volumePollFailureStartedAt = null
      this.lastVolumePollErrorLogAt = 0
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const now = Date.now()
      if (this.volumePollFailureStartedAt === null) {
        this.volumePollFailureStartedAt = now
      }

      if (
        this.lastVolumePollErrorLogAt === 0 ||
        now - this.lastVolumePollErrorLogAt >= VOLUME_POLL_ERROR_LOG_INTERVAL_MS
      ) {
        logger.error(`Volume poll failed: ${message}`)
        this.lastVolumePollErrorLogAt = now
      }
    } finally {
      this.volumePollInFlight = false
    }
  }

  private startVolumePolling(): void {
    this.stopVolumePolling()
    const interval = Math.max(1000, this.config.volumePollIntervalMs || 3000)
    this.volumePollTimer = setInterval(() => {
      void this.syncVolumeFromDevice()
    }, interval)
    void this.syncVolumeFromDevice()
  }

  private async syncInputModeFromDevice(): Promise<void> {
    if (this.inputModePollInFlight) return
    this.inputModePollInFlight = true

    try {
      const inputMode = await readInputModeFromDevice(this.config)
      this.state.inputMode = inputMode

      if (this.inputModePollFailureStartedAt !== null) {
        const outageMs = Date.now() - this.inputModePollFailureStartedAt
        logger.info(`Input mode poll recovered after ${outageMs}ms`)
      }
      this.inputModePollFailureStartedAt = null
      this.lastInputModePollErrorLogAt = 0
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const now = Date.now()
      if (this.inputModePollFailureStartedAt === null) {
        this.inputModePollFailureStartedAt = now
      }

      if (
        this.lastInputModePollErrorLogAt === 0 ||
        now - this.lastInputModePollErrorLogAt >= INPUT_MODE_POLL_ERROR_LOG_INTERVAL_MS
      ) {
        logger.error(`Input mode poll failed: ${message}`)
        this.lastInputModePollErrorLogAt = now
      }
    } finally {
      this.inputModePollInFlight = false
    }
  }

  private startInputModePolling(): void {
    this.stopInputModePolling()
    const interval = Math.max(1000, this.config.inputModePollIntervalMs || 3000)
    this.inputModePollTimer = setInterval(() => {
      void this.syncInputModeFromDevice()
    }, interval)
    void this.syncInputModeFromDevice()
  }

  private async syncColorLaunchModeFromDevice(): Promise<void> {
    if (this.colorLaunchModePollInFlight) return
    this.colorLaunchModePollInFlight = true

    try {
      const mode = await readColorLaunchModeFromDevice(this.config)
      this.state.colorLaunchMode = mode

      if (this.colorLaunchModePollFailureStartedAt !== null) {
        const outageMs = Date.now() - this.colorLaunchModePollFailureStartedAt
        logger.info(`Play mode poll recovered after ${outageMs}ms`)
      }
      this.colorLaunchModePollFailureStartedAt = null
      this.lastColorLaunchModePollErrorLogAt = 0
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const now = Date.now()
      if (this.colorLaunchModePollFailureStartedAt === null) {
        this.colorLaunchModePollFailureStartedAt = now
      }

      if (
        this.lastColorLaunchModePollErrorLogAt === 0 ||
        now - this.lastColorLaunchModePollErrorLogAt >= COLOR_LAUNCH_MODE_POLL_ERROR_LOG_INTERVAL_MS
      ) {
        logger.error(`Play mode poll failed: ${message}`)
        this.lastColorLaunchModePollErrorLogAt = now
      }
    } finally {
      this.colorLaunchModePollInFlight = false
    }
  }

  private startColorLaunchModePolling(): void {
    this.stopColorLaunchModePolling()
    const interval = Math.max(1000, this.config.colorLaunchModePollIntervalMs || 3000)
    this.colorLaunchModePollTimer = setInterval(() => {
      void this.syncColorLaunchModeFromDevice()
    }, interval)
    void this.syncColorLaunchModeFromDevice()
  }

  private async syncInfoFromDevice(): Promise<void> {
    if (this.infoPollInFlight) return
    this.infoPollInFlight = true

    try {
      const info = await readDeviceInfoFromDevice(this.config)
      this.state.deviceInfo = info

      if (this.infoPollFailureStartedAt !== null) {
        const outageMs = Date.now() - this.infoPollFailureStartedAt
        logger.info(`Info poll recovered after ${outageMs}ms`)
      }
      this.infoPollFailureStartedAt = null
      this.lastInfoPollErrorLogAt = 0
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const now = Date.now()
      if (this.infoPollFailureStartedAt === null) {
        this.infoPollFailureStartedAt = now
      }

      if (
        this.lastInfoPollErrorLogAt === 0 ||
        now - this.lastInfoPollErrorLogAt >= INFO_POLL_ERROR_LOG_INTERVAL_MS
      ) {
        logger.error(`Info poll failed: ${message}`)
        this.lastInfoPollErrorLogAt = now
      }
    } finally {
      this.infoPollInFlight = false
    }
  }

  private startInfoPolling(): void {
    this.stopInfoPolling()
    const interval = Math.max(1000, this.config.infoPollIntervalMs || 5000)
    this.infoPollTimer = setInterval(() => {
      void this.syncInfoFromDevice()
    }, interval)
    void this.syncInfoFromDevice()
  }

  /**
   * config updated
   */
  public async configUpdated(config: DeviceConfig): Promise<void> {
    this.config = config

    logger.info('Config updated.')

    // Recreate TCP connection whenever instance config changes.
    // Companion users usually change host/port/http protocol from UI, so we reconnect here.
    if (this.config.host) {
      this.connection.open(this.config.host, this.config.port)
    } else {
      logger.error('Host config is empty.')
    }

    // Actions are always enabled after config is available.
    this.initActions()
    // Feedbacks are required for state readback (black/freeze/brightness).
    this.initFeedbacks()
    this.initVariables()
    this.initPresets()
    this.startBrightnessPolling()
    this.startVolumePolling()
    this.startInputModePolling()
    this.startColorLaunchModePolling()
    this.startInfoPolling()
  }

  /**
   * get config fields
   */
  public getConfigFields(): SomeCompanionConfigField[] {
    return generateConfigFields()
  }

  /**
   * trigger feedbacks by id
   */
  public triggerFeedback(id: string): void {
    this.checkFeedbacksById(id)
  }

  /**
   * send data
   */
  public async send(data: Buffer): Promise<boolean> {
    return this.connection.send(data)
  }
}

runEntrypoint(CltProcessor, [])
