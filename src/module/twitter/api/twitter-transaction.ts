import Bottleneck from 'bottleneck'
import { ClientTransaction, handleXMigration } from 'x-client-transaction-id'
import { baseLogger } from '../../../logger'

interface TransactionItem {
  value: string
  at: number
}

/**
 * @see https://github.com/Lqm1/x-client-transaction-id
 * @since 2025-11-08
 */
export class TwitterTransaction {
  private readonly logger = baseLogger.child({ context: TwitterTransaction.name })

  private readonly ttl = 1000
  private readonly initBackoffMs = [30000, 60000, 120000, 300000]

  private readonly transactionCollections: Record<string, Record<string, TransactionItem>> = {}
  private initFailCount = 0
  private initRetryAfter = 0

  private readonly clientLimiter = new Bottleneck({ maxConcurrent: 1 })
  private readonly transactionLimiter = new Bottleneck.Group({
    maxConcurrent: 1,
    minTime: this.ttl,
  })

  private transaction: ClientTransaction

  public async generateTransactionId(method: string, path: string): Promise<string> {
    // eslint-disable-next-line no-param-reassign
    method = method.toUpperCase()

    const res = await this.transactionLimiter.key(path).schedule(async () => {
      const now = Date.now()
      let transactionItem = this.transactionCollections[path]?.[method]
      if (transactionItem && now - transactionItem.at < this.ttl) {
        return transactionItem.value
      }

      const transaction = await this.initClient()
      const transactionId = await transaction.generateTransactionId(method, path)
      transactionItem = {
        value: transactionId,
        at: Date.now(),
      }
      this.logger.debug(`generateTransactionId | ${JSON.stringify({ method, path, data: transactionItem })}`)
      this.pruneTransactionCollections(transactionItem.at)
      this.transactionCollections[path] = { [method]: transactionItem }
      return transactionItem.value
    })

    return res
  }

  private pruneTransactionCollections(now: number) {
    const keys = Object.keys(this.transactionCollections)
    if (keys.length <= 100) {
      return
    }
    keys.forEach((key) => {
      const methods = this.transactionCollections[key]
      const hasFreshEntry = Object.values(methods).some((item) => now - item.at < this.ttl)
      if (!hasFreshEntry) {
        delete this.transactionCollections[key]
      }
    })
  }

  private async initClient() {
    if (this.transaction) {
      return this.transaction
    }
    const res = await this.clientLimiter.schedule(async () => {
      if (this.transaction) {
        return this.transaction
      }
      if (Date.now() < this.initRetryAfter) {
        throw new Error('initClient: cooling down after previous failure')
      }
      this.logger.info('initClient: create')
      try {
        const document = await handleXMigration()
        const transaction = await ClientTransaction.create(document)
        // Keys/indices/animationKey are cached during initialize(); drop DOM tree to free RAM
        Object.assign(transaction as unknown as Record<string, unknown>, { homePageDocument: null })
        this.transaction = transaction
        this.initFailCount = 0
        this.initRetryAfter = 0
        this.logger.info('initClient: ok')
        return this.transaction
      } catch (error) {
        const delay = this.initBackoffMs[Math.min(this.initFailCount, this.initBackoffMs.length - 1)]
        this.initFailCount += 1
        this.initRetryAfter = Date.now() + delay
        this.logger.error(
          `initClient: ${error instanceof Error ? error.message : String(error)}`,
          { retryInMs: delay },
        )
        throw error
      }
    })
    return res
  }
}
