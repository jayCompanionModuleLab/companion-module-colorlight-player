import type { CompanionActionDefinition } from '@companion-module/base'
import type { ActionContext } from '../types'
import { logger } from '../log'
import { mapPercentToDeviceBrightness, readBrightnessFromDevice, setBrightnessToDevice } from '../http/brightness'

type OptionValues = {
  brightness: number
}

export function setupSetBrightnessAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Set brightness (HTTP)',
    options: [
      {
        type: 'number',
        label: 'Brightness (1-100)',
        id: 'brightness',
        min: 1,
        max: 100,
        default: 50,
        required: true
      }
    ],
    callback: async (action) => {
      const { brightness = 50 } = action.options as OptionValues
      const brightnessPercent = Math.max(1, Math.min(100, Math.round(brightness)))
      const brightnessDevice = mapPercentToDeviceBrightness(brightnessPercent)

      try {
        await setBrightnessToDevice(context.config, brightnessDevice)
        context.state.deviceBrightness = brightnessDevice
        logger.info(`Set brightness success: ${brightnessPercent}% -> ${brightnessDevice}/255`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Set brightness request error: ${message}`)
      }
    }
  }
}

export function setupReadBrightnessAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Read brightness now (HTTP)',
    options: [],
    callback: async () => {
      try {
        const brightnessDevice = await readBrightnessFromDevice(context.config)
        context.state.deviceBrightness = brightnessDevice
        logger.info(`Read brightness success: ${brightnessDevice}/255 (${context.state.brightnessPercent}%)`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Read brightness request error: ${message}`)
      }
    }
  }
}
