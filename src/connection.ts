import type { ConnectionContext } from './types'
import { InstanceStatus } from '@companion-module/base'
import { logger } from './log'

class Connection {
  // connection context
  private context: ConnectionContext

  constructor(context: ConnectionContext) {
    this.context = context
  }

  /**
   * build full http url
   */
  private buildUrl(path: string): string {
    const protocol = this.context.config.httpProtocol ?? 'http'
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    return `${protocol}://${this.context.config.host}:${this.context.config.port}${normalizedPath}`
  }

  /**
   * get command api url
   */
  private getCommandUrl(): string {
    return this.buildUrl('/api/command')
  }

  /**
   * open transport
   */
  public open(host: string, port: number): void {
    if (!host || !port) {
      this.context.updateStatus(InstanceStatus.BadConfig, 'Host or port is empty.')
      return
    }

    this.context.updateStatus(InstanceStatus.Connecting)
    logger.info(`HTTP transport ready: ${this.context.config.httpProtocol ?? 'http'}://${host}:${port}`)
    this.context.updateStatus(InstanceStatus.Ok)
  }

  /**
   * close transport
   */
  public close(): void {
    this.context.updateStatus(InstanceStatus.Disconnected)
  }

  /**
   * send command data through http
   */
  public async send(data: Buffer): Promise<boolean> {
    const timeoutMs = Math.max(500, this.context.config.requestTimeoutMs ?? 3000)
    const commandHex = data.toString('hex').toUpperCase()
    const url = this.getCommandUrl()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          protocol: 'V-Protocol',
          commandHex,
          commandBytes: Array.from(data.values())
        }),
        signal: controller.signal
      })

      if (!response.ok) {
        const message = `HTTP command failed: ${response.status} ${response.statusText}`
        logger.error(`${message}, url=${url}, command=${commandHex}`)
        this.context.updateStatus(InstanceStatus.ConnectionFailure, message)
        return false
      }

      this.context.updateStatus(InstanceStatus.Ok)
      logger.debug(`HTTP command sent: ${commandHex}`)
      return true
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      logger.error(`HTTP command error: ${message}, url=${url}, command=${commandHex}`)
      this.context.updateStatus(InstanceStatus.ConnectionFailure, message)
      return false
    } finally {
      clearTimeout(timeout)
    }
  }
}

export { Connection }
