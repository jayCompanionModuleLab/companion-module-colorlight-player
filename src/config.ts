import type { SomeCompanionConfigField } from '@companion-module/base'
import type { DeviceConfig } from './types'
import { Regex } from '@companion-module/base'

/**
 * default config
 */
export const defaultConfig: DeviceConfig = {
  host: '192.168.42.129',
  port: 8989,
  password: 'Console@1234',
  model: 'A100',
  showAdvancedSettings: false,
  httpProtocol: 'http',
  requestTimeoutMs: 3000,
  brightnessPollIntervalMs: 3000,
  volumePollIntervalMs: 3000,
  inputModePollIntervalMs: 3000,
  colorLaunchModePollIntervalMs: 3000,
  infoPollIntervalMs: 5000
}

/**
 * Generate config fields
 */
export function generateConfigFields(): SomeCompanionConfigField[] {
  const advancedVisible = (options: Record<string, unknown>): boolean =>
    options.showAdvancedSettings === true

  return [
    {
      type: 'textinput',
      id: 'host',
      label: 'Target IP',
      width: 8,
      default: '192.168.42.129',
      regex: Regex.IP
    },
    {
      type: 'textinput',
      id: 'port',
      label: 'Target Port',
      width: 4,
      default: '8989',
      regex: Regex.PORT
    },
    {
      type: 'textinput',
      id: 'password',
      label: 'Basic Auth Password',
      width: 6,
      default: 'Console@1234',
      regex: Regex.SOMETHING
    },
    {
      type: 'dropdown',
      id: 'model',
      label: 'Model',
      width: 6,
      choices: [
        {
          id: 'A100',
          label: 'A100'
        },
        {
          id: 'A200',
          label: 'A200'
        },
        {
          id: 'A500',
          label: 'A500'
        },
        {
          id: 'A800',
          label: 'A800'
        },
        {
          id: 'AX',
          label: 'AX'
        }
      ],
      default: 'A100'
    },
    {
      type: 'checkbox',
      id: 'showAdvancedSettings',
      label: 'Show advanced settings',
      width: 6,
      default: false
    },
    {
      type: 'dropdown',
      id: 'httpProtocol',
      label: 'HTTP Protocol',
      width: 4,
      isVisible: advancedVisible,
      default: 'http',
      choices: [
        {
          id: 'http',
          label: 'HTTP'
        },
        {
          id: 'https',
          label: 'HTTPS'
        }
      ]
    },
    {
      type: 'number',
      id: 'requestTimeoutMs',
      label: 'HTTP Timeout (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 3000,
      min: 500,
      max: 60000,
      step: 100
    },
    {
      type: 'number',
      id: 'brightnessPollIntervalMs',
      label: 'Brightness Poll Interval (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 3000,
      min: 1000,
      max: 60000,
      step: 500
    },
    {
      type: 'number',
      id: 'volumePollIntervalMs',
      label: 'Volume Poll Interval (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 3000,
      min: 1000,
      max: 60000,
      step: 500
    },
    {
      type: 'number',
      id: 'inputModePollIntervalMs',
      label: 'Input Mode Poll Interval (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 3000,
      min: 1000,
      max: 60000,
      step: 500
    },
    {
      type: 'number',
      id: 'colorLaunchModePollIntervalMs',
      label: 'Color Launch Mode Poll Interval (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 3000,
      min: 1000,
      max: 60000,
      step: 500
    },
    {
      type: 'number',
      id: 'infoPollIntervalMs',
      label: 'Info Poll Interval (ms)',
      width: 6,
      isVisible: advancedVisible,
      default: 5000,
      min: 1000,
      max: 60000,
      step: 500
    },
    
  ]
}
