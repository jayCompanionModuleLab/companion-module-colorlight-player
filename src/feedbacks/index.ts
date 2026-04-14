import type { CompanionFeedbackDefinitions } from '@companion-module/base'
import type { FeedbackContext } from '../types'
import { logger } from '../log'
import { setupBrightnessFeedback } from './brightness'

/**
 * feedbacks ID
 */
export enum FEEDBACK_ID {
  SET_BRIGHTNESS = 'setBrightness'
}

/**
 * init feedbacks
 */
export function setupFeedbacks(context: FeedbackContext): CompanionFeedbackDefinitions {
  const feedbacks: CompanionFeedbackDefinitions = {
    [FEEDBACK_ID.SET_BRIGHTNESS]: setupBrightnessFeedback(context)
  }

  logger.info('Feedbacks setup completed.')

  return feedbacks
}
