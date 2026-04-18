import { Inject } from "@nestjs/common"
import { queueToken } from "../asyncbase.constants"

/**
 * Inject a queue-scoped AsyncBaseQueueProxy into a service.
 *
 *   @Injectable()
 *   export class MailerService {
 *     constructor(@InjectQueue("emails") private readonly emails: AsyncBaseQueueProxy) {}
 *   }
 */
export const InjectQueue = (name: string): ReturnType<typeof Inject> =>
  Inject(queueToken(name))
