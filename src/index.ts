// @asyncbase/nestjs — NestJS module for AsyncBase.

export { AsyncBaseModule } from "./asyncbase.module"
export { AsyncBaseQueueProxy } from "./queue-proxy"
export { Processor } from "./decorators/processor.decorator"
export { Process } from "./decorators/process.decorator"
export { InjectQueue } from "./decorators/inject-queue.decorator"
export {
  ASYNCBASE_CLIENT,
  ASYNCBASE_MODULE_OPTIONS,
  queueToken,
} from "./asyncbase.constants"
export type {
  AsyncBaseModuleOptions,
  AsyncBaseModuleAsyncOptions,
  AsyncBaseOptionsFactory,
  RegisterQueueOptions,
  ProcessorMetadata,
} from "./interfaces"
export type {
  ConsumedMessage,
  Queue,
  SendOptions,
  PullOptions,
  AsyncBaseError,
} from "@asyncbase/sdk"
