import type { CompanionActionDefinition, DropdownChoice } from '@companion-module/base'
import type { ActionContext, DeviceConfig } from '../types'
import { logger } from '../log'
import { readInputModeFromDevice, setInputModeToDevice } from '../http/inputMode'

type OptionValues = {
  inputMode: string
}

function getInputModeChoices(model: DeviceConfig['model']): DropdownChoice[] {
  if (model === 'A100' || model === 'A200') {
    return [
      { id: 'dvi', label: 'Internal Media' },
      { id: 'hdmi', label: 'HDMI' }
    ]
  }

  if (model === 'AX') {
    return [
      { id: 'dvi', label: 'Internal Media' },
      { id: 'hdmi1', label: 'HDMI1' },
      { id: 'hdmi2', label: 'HDMI2' }
    ]
  }

  return [
    { id: 'dvi', label: 'Internal Media' },
    { id: 'hdmi1', label: 'HDMI1' },
    { id: 'hdmi2', label: 'HDMI2' },
    { id: 'hdmi3', label: 'HDMI3' }
  ]
}

export function setupSetInputModeAction(context: ActionContext): CompanionActionDefinition {
  const choices = getInputModeChoices(context.config.model)

  return {
    name: 'Set input source (HTTP)',
    options: [
      {
        type: 'dropdown',
        id: 'inputMode',
        label: 'Input source',
        default: choices[0]?.id ?? 'dvi',
        choices
      }
    ],
    callback: async (action) => {
      const { inputMode = 'dvi' } = action.options as OptionValues

      try {
        await setInputModeToDevice(context.config, inputMode)
        context.state.inputMode = inputMode
        logger.info(`Set input source success: ${inputMode}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Set input source request error: ${message}`)
      }
    }
  }
}

export function setupReadInputModeAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Read input source now (HTTP)',
    options: [],
    callback: async () => {
      try {
        const inputMode = await readInputModeFromDevice(context.config)
        context.state.inputMode = inputMode
        logger.info(`Read input source success: ${inputMode}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Read input source request error: ${message}`)
      }
    }
  }
}

