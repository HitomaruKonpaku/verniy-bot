import { NestFactory } from '@nestjs/core'
import 'dotenv/config'
import './axios'
import { AppModule } from './app.module'
import { AppService } from './app.service'
import { logger, toggleDebugConsole } from './logger'

async function bootstrap() {
  logger.info(Array(50).fill('=').join(''))

  if (!process.env.NODE_ENV && !process.env.LOG_LEVEL && !process.env.LOG_CONSOLE_LEVEL) {
    toggleDebugConsole()
  }

  const app = await NestFactory.createApplicationContext(AppModule)
  const appService = app.get(AppService)
  await appService.start()
}

bootstrap()
