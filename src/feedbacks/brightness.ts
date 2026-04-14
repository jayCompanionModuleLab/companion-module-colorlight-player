import type { CompanionAdvancedFeedbackDefinition } from '@companion-module/base'
import type { FeedbackContext } from '../types'
import { combineRgb } from '@companion-module/base'

export function setupBrightnessFeedback(context: FeedbackContext): CompanionAdvancedFeedbackDefinition {
  const white = combineRgb(255, 255, 255)
  const red = combineRgb(200, 0, 0)
  const green = combineRgb(0, 140, 0)

  return {
    type: 'advanced',
    name: 'Brightness threshold',
    description: 'Change button style when brightness percent is above threshold',
    options: [
      {
        type: 'number',
        id: 'threshold',
        label: 'Threshold (%)',
        default: 50,
        min: 1,
        max: 100
      },
      {
        type: 'colorpicker',
        id: 'fg_high',
        label: 'Foreground (>= threshold)',
        default: white
      },
      {
        type: 'colorpicker',
        id: 'bg_high',
        label: 'Background (>= threshold)',
        default: green
      },
      {
        type: 'colorpicker',
        id: 'fg_low',
        label: 'Foreground (< threshold)',
        default: white
      },
      {
        type: 'colorpicker',
        id: 'bg_low',
        label: 'Background (< threshold)',
        default: red
      }
    ],
    callback: (feedback) => {
      const threshold = Number(feedback.options.threshold ?? 50)
      const isHigh = context.state.brightnessPercent >= threshold

      return {
        color: isHigh ? (feedback.options.fg_high as number) : (feedback.options.fg_low as number),
        bgcolor: isHigh ? (feedback.options.bg_high as number) : (feedback.options.bg_low as number)
      }
    }
  }
}
