import type { CompanionPresetDefinitions } from '@companion-module/base'
import type { ProcessorBase } from '../types'
import { combineRgb } from '@companion-module/base'
import { ACTION_ID } from '../actions'
import { FEEDBACK_ID } from '../feedbacks'

export enum PRESET_ID {
  BRIGHTNESS_QUICK_BUTTON = 'brightness_quick_button',
  VOLUME_QUICK_BUTTON = 'volume_quick_button',
  BASIC_INFO_DISPLAY_BUTTON = 'basic_info_display_button'
}

type InputModeChoice = {
  id: string
  label: string
}

type PlayModeChoice = {
  id: number
  label: string
  shortText: string
}

function getInputModeChoices(model: ProcessorBase['config']['model']): InputModeChoice[] {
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

function getPlayModeChoices(): PlayModeChoice[] {
  return [
    { id: 0, label: 'Meeting Mode', shortText: 'MEETING' },
    { id: 1, label: 'Program Play Mode', shortText: 'PROGRAM' },
    { id: 2, label: 'Play Box Mode', shortText: 'PLAYBOX' }
  ]
}

export function setupPresets(context: ProcessorBase): CompanionPresetDefinitions {
  const white = combineRgb(255, 255, 255)
  const black = combineRgb(0, 0, 0)
  const green = combineRgb(0, 140, 0)
  const red = combineRgb(200, 0, 0)
  const blue = combineRgb(0, 90, 180)

  const presets: CompanionPresetDefinitions = {
    [PRESET_ID.BRIGHTNESS_QUICK_BUTTON]: {
      type: 'button',
      category: 'Brightness',
      name: 'Brightness quick button',
      style: {
        text: 'BRT\\n$(colorlight:brightness_text)',
        alignment: 'center:center',
        size: 'auto',
        color: white,
        bgcolor: black
      },
      feedbacks: [
        {
          feedbackId: FEEDBACK_ID.SET_BRIGHTNESS,
          options: {
            threshold: 50,
            fg_high: white,
            bg_high: green,
            fg_low: white,
            bg_low: red
          }
        }
      ],
      steps: [
        {
          down: [
            {
              actionId: ACTION_ID.SET_BRIGHTNESS,
              options: {
                brightness: 50
              }
            }
          ],
          up: []
        }
      ]
    },
    [PRESET_ID.VOLUME_QUICK_BUTTON]: {
      type: 'button',
      category: 'Volume',
      name: 'Volume quick button',
      style: {
        text: 'VOL\\n$(colorlight:volume_text)',
        alignment: 'center:center',
        size: 'auto',
        color: white,
        bgcolor: black
      },
      feedbacks: [],
      steps: [
        {
          down: [
            {
              actionId: ACTION_ID.SET_VOLUME,
              options: {
                volume: 50
              }
            }
          ],
          up: []
        }
      ]
    },
    [PRESET_ID.BASIC_INFO_DISPLAY_BUTTON]: {
      type: 'button',
      category: 'Device Info',
      name: 'Basic info display button',
      style: {
        text: '$(colorlight:info_selected_label)\\n$(colorlight:info_selected_value)',
        size: 'auto',
        color: white,
        bgcolor: combineRgb(80, 80, 80)
      },
      feedbacks: [],
      steps: [
        {
          down: [
            {
              actionId: ACTION_ID.SELECT_DEVICE_INFO_FIELD,
              options: {
                field: 'version'
              }
            },
            {
              actionId: ACTION_ID.READ_DEVICE_INFO,
              options: {}
            }
          ],
          up: []
        }
      ]
    }
  }

  const inputModeChoices = getInputModeChoices(context.config.model)
  for (const choice of inputModeChoices) {
    presets[`input_source_${choice.id}`] = {
      type: 'button',
      category: 'Input Source',
      name: `Set input source: ${choice.label}`,
      style: {
        text: `IN\\n${choice.label}`,
        size: 'auto',
        color: white,
        bgcolor: blue
      },
      feedbacks: [],
      steps: [
        {
          down: [
            {
              actionId: ACTION_ID.SET_INPUT_MODE,
              options: {
                inputMode: choice.id
              }
            }
          ],
          up: []
        }
      ]
    }
  }

  const playModeChoices = getPlayModeChoices()
  for (const choice of playModeChoices) {
    presets[`play_mode_${choice.id}`] = {
      type: 'button',
      category: 'Play Mode',
      name: `Set play mode: ${choice.label}`,
      style: {
        text: `MODE\\n${choice.shortText}`,
        size: 'auto',
        color: white,
        bgcolor: combineRgb(125, 60, 180)
      },
      feedbacks: [],
      steps: [
        {
          down: [
            {
              actionId: ACTION_ID.SET_COLOR_LAUNCH_MODE,
              options: {
                colorLaunchMode: choice.id
              }
            }
          ],
          up: []
        }
      ]
    }
  }

  return presets
}
