import type { CompanionActionDefinition } from '@companion-module/base'
import type { ActionContext } from '../types'
import { logger } from '../log'
import { readVolumeFromDevice, setVolumeToDevice } from '../http/volume'

type OptionValues = {
  volume: number
}

export function setupSetVolumeAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Set volume (HTTP)',
    options: [
      {
        type: 'number',
        label: 'Volume (0-100)',
        id: 'volume',
        min: 0,
        max: 100,
        default: 50,
        required: true
      }
    ],
    callback: async (action) => {
      const { volume = 50 } = action.options as OptionValues
      const volumePercent = Math.max(0, Math.min(100, Math.round(volume)))

      try {
        // Read once before setting to use real device maxVolume (commonly 15), not a stale default.
        const current = await readVolumeFromDevice(context.config)
        context.state.volumeFromApi = current

        const maxVolume = Math.max(1, current.maxVolume)
        const deviceVolume = Math.round((volumePercent * maxVolume) / 100)

        await setVolumeToDevice(context.config, deviceVolume)
        context.state.volumeFromApi = { musicvolume: deviceVolume, maxVolume }
        logger.info(`Set volume success: ${volumePercent}% -> ${deviceVolume}/${maxVolume}`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Set volume request error: ${message}`)
      }
    }
  }
}

export function setupReadVolumeAction(context: ActionContext): CompanionActionDefinition {
  return {
    name: 'Read volume now (HTTP)',
    options: [],
    callback: async () => {
      try {
        const volume = await readVolumeFromDevice(context.config)
        context.state.volumeFromApi = volume
        logger.info(`Read volume success: ${volume.musicvolume}/${volume.maxVolume} (${context.state.volumePercent}%)`)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        logger.error(`Read volume request error: ${message}`)
      }
    }
  }
}
