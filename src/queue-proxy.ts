// AsyncBaseQueueProxy — one per registered queue. Wraps the shared SDK
// Queue client with the queue name bound, so consumers can call
//     this.emails.send({ to: "a@b.com" })
// instead of repeating the queue name on every call.

import type { Queue as SdkQueue, SendOptions, PullOptions } from "@asyncbase/sdk"

export class AsyncBaseQueueProxy {
  constructor(
    private readonly sdk: SdkQueue,
    private readonly name: string,
  ) {}

  get queueName(): string {
    return this.name
  }

  send<T extends Record<string, unknown>>(
    payload: T,
    options?: SendOptions,
  ): ReturnType<SdkQueue["send"]> {
    return this.sdk.send(this.name, payload, options)
  }

  pull(options: Omit<PullOptions, "group"> & { group: string }) {
    return this.sdk.pull(this.name, options)
  }

  consume(options: Omit<PullOptions, "group"> & { group: string }) {
    return this.sdk.consume(this.name, options)
  }
}
