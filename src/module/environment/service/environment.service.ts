import { Injectable } from '@nestjs/common'
import * as dotenv from 'dotenv'
import EventEmitter from 'events'
import { baseLogger, reloadLoggerLevels } from '../../../logger'
import { EnvironmentEvent } from '../enum/environment-event.enum'

@Injectable()
export class EnvironmentService extends EventEmitter {
  private readonly logger = baseLogger.child({ context: EnvironmentService.name })

  public reload() {
    dotenv.config({ override: true })
    reloadLoggerLevels()
    this.logger.warn('environment reloaded')
    this.emit(EnvironmentEvent.RELOAD)
  }
}
