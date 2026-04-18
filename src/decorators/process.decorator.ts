import { SetMetadata } from "@nestjs/common"
import { PROCESS_METADATA } from "../asyncbase.constants"

/**
 * Marks a method inside a @Processor class as the message handler.
 * The decorated method receives a ConsumedMessage. Return value is ignored.
 * Throw to nack (the SDK applies exp-backoff per attempt; DLQ after N).
 *
 * Exactly one @Process method per class is supported today. If your logic
 * branches by payload type, switch inside the handler.
 */
export const Process = (): MethodDecorator => SetMetadata(PROCESS_METADATA, true)
