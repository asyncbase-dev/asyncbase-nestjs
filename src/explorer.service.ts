import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common"
import { DiscoveryService, MetadataScanner, Reflector } from "@nestjs/core"
import type { Queue as SdkQueue } from "@asyncbase/sdk"
import {
  ASYNCBASE_CLIENT,
  PROCESS_METADATA,
  PROCESSOR_METADATA,
} from "./asyncbase.constants"
import type { ProcessorMetadata } from "./interfaces"

/**
 * Scans the Nest DI container for classes decorated with @Processor.
 * For each one, finds the @Process-annotated method and spawns a
 * long-running consume loop that invokes it with each incoming message.
 * Acks on normal return, nacks on throw (SDK handles exp-backoff).
 *
 * Loops are aborted via AbortController on OnApplicationShutdown so
 * queue:work-style graceful shutdown works with Nest.
 */
@Injectable()
export class AsyncBaseExplorer implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger("AsyncBaseExplorer")
  private readonly abort = new AbortController()
  private loops: Promise<void>[] = []

  constructor(
    private readonly discovery: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
    @Inject(ASYNCBASE_CLIENT) private readonly sdk: SdkQueue,
  ) {}

  onApplicationBootstrap(): void {
    const providers = this.discovery.getProviders()
    for (const wrapper of providers) {
      if (!wrapper.metatype || !wrapper.instance) continue
      const meta = this.reflector.get<ProcessorMetadata | undefined>(
        PROCESSOR_METADATA,
        wrapper.metatype,
      )
      if (!meta) continue

      const handlerName = this.findProcessMethod(wrapper.instance)
      if (!handlerName) {
        this.log.warn(
          `${wrapper.metatype.name} has @Processor("${meta.queue}") but no @Process method — skipping`,
        )
        continue
      }

      this.log.log(
        `starting consume loop: ${wrapper.metatype.name}.${handlerName} → queue=${meta.queue} group=${meta.options.group} waitSeconds=${meta.options.waitSeconds} batchSize=${meta.options.batchSize}`,
      )
      this.loops.push(this.runLoop(wrapper.instance, handlerName, meta))
    }
    this.log.log(`bootstrap complete — ${this.loops.length} consumer loop(s) active`)
  }

  async onApplicationShutdown(): Promise<void> {
    this.log.log("shutdown requested — aborting consume loops")
    this.abort.abort()
    await Promise.allSettled(this.loops)
  }

  private findProcessMethod(instance: object): string | undefined {
    const proto = Object.getPrototypeOf(instance)
    for (const methodName of this.metadataScanner.getAllMethodNames(proto)) {
      if (this.reflector.get<boolean>(PROCESS_METADATA, proto[methodName])) {
        return methodName
      }
    }
    return undefined
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async runLoop(instance: any, methodName: string, meta: ProcessorMetadata): Promise<void> {
    const handler = instance[methodName].bind(instance) as (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      msg: any,
    ) => Promise<void> | void

    try {
      for await (const msg of this.sdk.consume(meta.queue, {
        group: meta.options.group,
        consumer: meta.options.consumer,
        batchSize: meta.options.batchSize,
        waitSeconds: meta.options.waitSeconds,
        visibilitySeconds: meta.options.visibilitySeconds,
        idlePollMs: meta.options.idlePollMs,
        signal: this.abort.signal,
      })) {
        try {
          await handler(msg)
          await msg.ack()
        } catch (err) {
          this.log.warn(
            `[${meta.queue}/${msg.id}] handler threw: ${(err as Error).message} — nacking`,
          )
          try {
            await msg.nack()
          } catch (nackErr) {
            this.log.error(
              `[${meta.queue}/${msg.id}] nack failed: ${(nackErr as Error).message}`,
            )
          }
        }
      }
    } catch (err) {
      if (!this.abort.signal.aborted) {
        this.log.error(`[${meta.queue}] consume loop died: ${(err as Error).message}`)
      }
    }
    this.log.log(`[${meta.queue}] consume loop exited`)
  }
}
