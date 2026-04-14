import type { CompanionVariableDefinition, CompanionVariableValues } from '@companion-module/base'
import { formatBytesToGb, getDeviceInfoSelectedValue } from '../deviceInfo'
import type { DeviceInfoDisplayField } from '../deviceInfo'

export enum VARIABLE_ID {
  BRIGHTNESS_DEVICE = 'brightness_device',
  BRIGHTNESS_PERCENT = 'brightness_percent',
  BRIGHTNESS_TEXT = 'brightness_text',
  VOLUME_DEVICE = 'volume_device',
  VOLUME_PERCENT = 'volume_percent',
  VOLUME_TEXT = 'volume_text',
  VOLUME_MAX = 'volume_max',
  INPUT_MODE_VALUE = 'input_mode_value',
  INPUT_MODE_LABEL = 'input_mode_label',
  COLOR_LAUNCH_MODE_VALUE = 'color_launch_mode_value',
  COLOR_LAUNCH_MODE_LABEL = 'color_launch_mode_label',
  INFO_VERSION = 'info_version',
  INFO_PLAYING_NAME = 'info_playing_name',
  INFO_MEM_TOTAL = 'info_mem_total',
  INFO_MEM_FREE = 'info_mem_free',
  INFO_STORAGE_TOTAL = 'info_storage_total',
  INFO_STORAGE_FREE = 'info_storage_free',
  INFO_SERIALNO = 'info_serialno',
  INFO_SELECTED_LABEL = 'info_selected_label',
  INFO_SELECTED_VALUE = 'info_selected_value'
}

export function setupVariableDefinitions(): CompanionVariableDefinition[] {
  return [
    {
      variableId: VARIABLE_ID.BRIGHTNESS_DEVICE,
      name: 'Brightness (device 1-255)'
    },
    {
      variableId: VARIABLE_ID.BRIGHTNESS_PERCENT,
      name: 'Brightness (percent 1-100)'
    },
    {
      variableId: VARIABLE_ID.BRIGHTNESS_TEXT,
      name: 'Brightness text (eg. 75%)'
    },
    {
      variableId: VARIABLE_ID.VOLUME_DEVICE,
      name: 'Volume (device raw value)'
    },
    {
      variableId: VARIABLE_ID.VOLUME_PERCENT,
      name: 'Volume (percent 0-100)'
    },
    {
      variableId: VARIABLE_ID.VOLUME_TEXT,
      name: 'Volume text (eg. 65%)'
    },
    {
      variableId: VARIABLE_ID.VOLUME_MAX,
      name: 'Volume max value (from API)'
    },
    {
      variableId: VARIABLE_ID.INPUT_MODE_VALUE,
      name: 'Input source raw value (eg. dvi/hdmi1)'
    },
    {
      variableId: VARIABLE_ID.INPUT_MODE_LABEL,
      name: 'Input source display label'
    },
    {
      variableId: VARIABLE_ID.COLOR_LAUNCH_MODE_VALUE,
      name: 'Play mode raw value (0/1/2)'
    },
    {
      variableId: VARIABLE_ID.COLOR_LAUNCH_MODE_LABEL,
      name: 'Play mode display label'
    },
    {
      variableId: VARIABLE_ID.INFO_VERSION,
      name: 'Device version (model + vername)'
    },
    {
      variableId: VARIABLE_ID.INFO_PLAYING_NAME,
      name: 'Current playing program name'
    },
    {
      variableId: VARIABLE_ID.INFO_MEM_TOTAL,
      name: 'Memory total'
    },
    {
      variableId: VARIABLE_ID.INFO_MEM_FREE,
      name: 'Memory free'
    },
    {
      variableId: VARIABLE_ID.INFO_STORAGE_TOTAL,
      name: 'Storage total'
    },
    {
      variableId: VARIABLE_ID.INFO_STORAGE_FREE,
      name: 'Storage free'
    },
    {
      variableId: VARIABLE_ID.INFO_SERIALNO,
      name: 'Serial number'
    },
    {
      variableId: VARIABLE_ID.INFO_SELECTED_LABEL,
      name: 'Selected info label for button display'
    },
    {
      variableId: VARIABLE_ID.INFO_SELECTED_VALUE,
      name: 'Selected info value for button display'
    }
  ]
}

export function buildBrightnessVariableValues(
  deviceBrightness: number,
  brightnessPercent: number
): CompanionVariableValues {
  return {
    [VARIABLE_ID.BRIGHTNESS_DEVICE]: String(deviceBrightness),
    [VARIABLE_ID.BRIGHTNESS_PERCENT]: String(brightnessPercent),
    [VARIABLE_ID.BRIGHTNESS_TEXT]: `${brightnessPercent}%`
  }
}

export function buildVolumeVariableValues(
  deviceVolume: number,
  volumePercent: number,
  maxVolume: number
): CompanionVariableValues {
  return {
    [VARIABLE_ID.VOLUME_DEVICE]: String(deviceVolume),
    [VARIABLE_ID.VOLUME_PERCENT]: String(volumePercent),
    [VARIABLE_ID.VOLUME_TEXT]: `${volumePercent}%`,
    [VARIABLE_ID.VOLUME_MAX]: String(maxVolume)
  }
}

function mapInputModeToLabel(inputMode: string): string {
  const mode = (inputMode || '').toLowerCase()
  if (mode === 'dvi') return 'Internal Media'
  if (mode === 'hdmi') return 'HDMI'
  if (mode === 'hdmi1') return 'HDMI1'
  if (mode === 'hdmi2') return 'HDMI2'
  if (mode === 'hdmi3') return 'HDMI3'
  return inputMode || '-'
}

export function buildInputModeVariableValues(inputMode: string): CompanionVariableValues {
  return {
    [VARIABLE_ID.INPUT_MODE_VALUE]: inputMode || '',
    [VARIABLE_ID.INPUT_MODE_LABEL]: mapInputModeToLabel(inputMode)
  }
}

function mapColorLaunchModeToLabel(mode: number): string {
  if (mode === 0) return 'Meeting Mode'
  if (mode === 1) return 'Program Play Mode'
  if (mode === 2) return 'Play Box Mode'
  return 'Unknown'
}

export function buildColorLaunchModeVariableValues(mode: number): CompanionVariableValues {
  return {
    [VARIABLE_ID.COLOR_LAUNCH_MODE_VALUE]: String(mode),
    [VARIABLE_ID.COLOR_LAUNCH_MODE_LABEL]: mapColorLaunchModeToLabel(mode)
  }
}

export function buildDeviceInfoVariableValues(
  versionText: string,
  playingName: string,
  memTotal: number,
  memFree: number,
  storageTotal: number,
  storageFree: number,
  serialNo: string,
  selectedField: DeviceInfoDisplayField
): CompanionVariableValues {
  const selected = getDeviceInfoSelectedValue(selectedField, {
    versionText,
    playingName,
    memTotal,
    memFree,
    storageTotal,
    storageFree,
    serialNo
  })

  return {
    [VARIABLE_ID.INFO_VERSION]: versionText || '-',
    [VARIABLE_ID.INFO_PLAYING_NAME]: playingName || '无',
    [VARIABLE_ID.INFO_MEM_TOTAL]: formatBytesToGb(memTotal),
    [VARIABLE_ID.INFO_MEM_FREE]: formatBytesToGb(memFree),
    [VARIABLE_ID.INFO_STORAGE_TOTAL]: formatBytesToGb(storageTotal),
    [VARIABLE_ID.INFO_STORAGE_FREE]: formatBytesToGb(storageFree),
    [VARIABLE_ID.INFO_SERIALNO]: serialNo || '-',
    [VARIABLE_ID.INFO_SELECTED_LABEL]: selected.label,
    [VARIABLE_ID.INFO_SELECTED_VALUE]: selected.value
  }
}
