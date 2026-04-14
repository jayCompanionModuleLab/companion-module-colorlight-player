import type { CompanionActionDefinitions } from '@companion-module/base'
import type { ActionContext } from '../types'
import { logger } from '../log'
import { setupReadBrightnessAction, setupSetBrightnessAction } from './brightness'
import { setupReadColorLaunchModeAction, setupSetColorLaunchModeAction } from './colorLaunchMode'
import { setupReadDeviceInfoAction, setupSelectDeviceInfoFieldAction } from './deviceInfo'
import { setupReadInputModeAction, setupSetInputModeAction } from './inputMode'
import { setupReadVolumeAction, setupSetVolumeAction } from './volume'

/**
 * action ids
 */
export enum ACTION_ID {
  SET_BRIGHTNESS = 'set_brightness',
  READ_BRIGHTNESS = 'read_brightness',
  SET_VOLUME = 'set_volume',
  READ_VOLUME = 'read_volume',
  SET_INPUT_MODE = 'set_input_mode',
  READ_INPUT_MODE = 'read_input_mode',
  SET_COLOR_LAUNCH_MODE = 'set_color_launch_mode',
  READ_COLOR_LAUNCH_MODE = 'read_color_launch_mode',
  READ_DEVICE_INFO = 'read_device_info',
  SELECT_DEVICE_INFO_FIELD = 'select_device_info_field'
}

/**
 * init actions
 */
export function setupActions(context: ActionContext): CompanionActionDefinitions {
  const actions: CompanionActionDefinitions = {
    [ACTION_ID.SET_BRIGHTNESS]: setupSetBrightnessAction(context),
    [ACTION_ID.READ_BRIGHTNESS]: setupReadBrightnessAction(context),
    [ACTION_ID.SET_VOLUME]: setupSetVolumeAction(context),
    [ACTION_ID.READ_VOLUME]: setupReadVolumeAction(context),
    [ACTION_ID.SET_INPUT_MODE]: setupSetInputModeAction(context),
    [ACTION_ID.READ_INPUT_MODE]: setupReadInputModeAction(context),
    [ACTION_ID.SET_COLOR_LAUNCH_MODE]: setupSetColorLaunchModeAction(context),
    [ACTION_ID.READ_COLOR_LAUNCH_MODE]: setupReadColorLaunchModeAction(context),
    [ACTION_ID.READ_DEVICE_INFO]: setupReadDeviceInfoAction(context),
    [ACTION_ID.SELECT_DEVICE_INFO_FIELD]: setupSelectDeviceInfoFieldAction(context)
  }

  logger.info('Actions setup completed.')

  return actions
}
