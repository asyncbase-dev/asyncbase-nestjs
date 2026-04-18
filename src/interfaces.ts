import type { ModuleMetadata, Type } from "@nestjs/common"

export interface AsyncBaseModuleOptions {
  /** `sk_live_...` or `sk_test_...`. Required. */
  apiKey: string
  /** Defaults to https://api.asyncbase.dev */
  baseUrl?: string
}

export interface AsyncBaseOptionsFactory {
  createAsyncBaseOptions(): Promise<AsyncBaseModuleOptions> | AsyncBaseModuleOptions
}

export interface AsyncBaseModuleAsyncOptions extends Pick<ModuleMetadata, "imports"> {
  useExisting?: Type<AsyncBaseOptionsFactory>
  useClass?: Type<AsyncBaseOptionsFactory>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  useFactory?: (...args: any[]) => Promise<AsyncBaseModuleOptions> | AsyncBaseModuleOptions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  inject?: any[]
}

export interface RegisterQueueOptions {
  /** Queue name. Must match `^[a-zA-Z0-9_-]{1,128}$`. */
  name: string
  /** Consumer group. Defaults to `<queue-name>-workers`. */
  group?: string
  /** Stable consumer id. Defaults to a per-process random hex. */
  consumer?: string
  /** Visibility timeout in seconds for pulled messages. Default 60. */
  visibilitySeconds?: number
  /** Max messages per pull batch. Default 10. Max 100. */
  batchSize?: number
  /** Long-poll seconds per pull. Default 5. Max 20. */
  waitSeconds?: number
  /** Idle poll interval in ms when the queue is empty. Default 1000. */
  idlePollMs?: number
}

export interface ProcessorMetadata {
  queue: string
  options: {
    group: string
    consumer?: string
    visibilitySeconds: number
    batchSize: number
    waitSeconds: number
    idlePollMs: number
  }
}
