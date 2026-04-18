import { Injectable, SetMetadata } from "@nestjs/common"
import { PROCESSOR_METADATA } from "../asyncbase.constants"
import type { ProcessorMetadata, RegisterQueueOptions } from "../interfaces"

/**
 * Mark a class as the consumer for a queue. Must also be @Injectable() so
 * Nest resolves dependencies. One @Process-annotated method per class is
 * invoked per incoming message.
 *
 *   @Processor("emails")
 *   export class EmailsConsumer {
 *     @Process()
 *     async handle(msg: ConsumedMessage) {
 *       await send(msg.payload)
 *       // return normally → ack. Throw → nack (exp-backoff).
 *     }
 *   }
 *
 * Pass options to tune concurrency + visibility timeout:
 *
 *   @Processor("emails", { visibilitySeconds: 120, batchSize: 20 })
 */
export function Processor(
  queue: string,
  options: Omit<RegisterQueueOptions, "name"> = {},
): ClassDecorator {
  const meta: ProcessorMetadata = {
    queue,
    options: {
      group: options.group ?? `${queue}-workers`,
      consumer: options.consumer,
      visibilitySeconds: options.visibilitySeconds ?? 60,
      batchSize: options.batchSize ?? 10,
      waitSeconds: options.waitSeconds ?? 5,
      idlePollMs: options.idlePollMs ?? 1000,
    },
  }
  return (target: Function) => {
    Injectable()(target as never)
    SetMetadata(PROCESSOR_METADATA, meta)(target as never)
  }
}
