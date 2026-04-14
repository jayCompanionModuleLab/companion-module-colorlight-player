import type { CompanionActionDefinition } from '@companion-module/base'
import type { ActionContext } from '../types'
import { logger } from '../log'
import { readColorLaunchModeFromDevice, setColorLaunchModeToDevice } from '../http/colorLaunchMode'

type OptionValues = {
  colorLaunchMode: number | string
}

function normalizeColorLaunchMode(value: number | string): number {
  const parsed = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(parsed)) return 0
  return Math.max(0, Math.min(2, Math.round(parsed)))
}

export function setupSetColorLaunchModeAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Set play mode (HTTP)',
    options: [
      {
        type: 'dropdown',
        id: 'colorLaunchMode',
        label: 'Play mode',
        default: 0,
        choices: [
          { id: 0, label: 'Meeting Mode' },
          { id: 1, label: 'Program Play Mode' },
          { id: 2, label: 'Play Box Mode' }
        ]
      }
    ],
    callback: async (action) => {
      const { colorLaunchMode = 0 } = action.options as OptionValues
      const mode = normalizeColorLaunchMode(colorLaunchMode)

      try {
        await setColorLaunchModeToDevice(context.config, mode)
        context.state.colorLaunchMode = mode
        logger.info(`Set play mode success: ${mode}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Set play mode request error: ${message}`)
      }
    }
  }
}

export function setupReadColorLaunchModeAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Read play mode now (HTTP)',
    options: [],
    callback: async () => {
      try {
        const mode = await readColorLaunchModeFromDevice(context.config)
        context.state.colorLaunchMode = mode
        logger.info(`Read play mode success: ${mode}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Read play mode request error: ${message}`)
      }
    }
  }
}

