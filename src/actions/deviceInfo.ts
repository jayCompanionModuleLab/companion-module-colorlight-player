import type { CompanionActionDefinition } from '@companion-module/base'
import type { ActionContext } from '../types'
import type { DeviceInfoDisplayField } from '../deviceInfo'
import { DEVICE_INFO_DISPLAY_FIELD_CHOICES } from '../deviceInfo'
import { logger } from '../log'
import { readDeviceInfoFromDevice } from '../http/info'

type OptionValues = {
  field: DeviceInfoDisplayField
}

async function applySelectedField(context: ActionContext, field: DeviceInfoDisplayField): Promise<void> {
  context.state.deviceInfoDisplayField = field
  logger.info(`Selected basic info field for button display: ${field}`)

  // Refresh immediately so button text updates right after field switch.
  try {
    const info = await readDeviceInfoFromDevice(context.config)
    context.state.deviceInfo = info
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    logger.error(`Refresh basic info after field switch failed: ${message}`)
  }
}

export function setupSelectDeviceInfoFieldAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Select basic info field for button display',
    options: [
      {
        type: 'dropdown',
        id: 'field',
        label: 'Display field',
        default: 'version',
        choices: DEVICE_INFO_DISPLAY_FIELD_CHOICES
      }
    ],
    subscribe: (action) => {
      const { field = 'version' } = action.options as OptionValues
      void applySelectedField(context, field)
    },
    callback: async (action) => {
      const { field = 'version' } = action.options as OptionValues
      await applySelectedField(context, field)
    }
  }
}

export function setupReadDeviceInfoAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Read basic info now (HTTP)',
    options: [],
    callback: async () => {
      try {
        const info = await readDeviceInfoFromDevice(context.config)
        context.state.deviceInfo = info
        logger.info('Read basic info success')
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Read basic info request error: ${message}`)
      }
    }
  }
}

