# @asyncbase/nestjs

NestJS module for [AsyncBase](https://asyncbase.dev). Decorator-driven
consumer pattern (`@Processor` / `@Process` / `@InjectQueue`) over the
`@asyncbase/sdk` queue client.

```bash
npm i @asyncbase/sdk @asyncbase/nestjs reflect-metadata
```

## Register the module

```ts
// app.module.ts
import { Module } from "@nestjs/common"
import { AsyncBaseModule } from "@asyncbase/nestjs"
import { EmailsConsumer } from "./emails.consumer"
import { MailerService } from "./mailer.service"

@Module({
  imports: [
    AsyncBaseModule.forRoot({
      apiKey: process.env.ASYNCBASE_KEY!,
    }),
    AsyncBaseModule.registerQueue({ name: "emails" }),
  ],
  providers: [EmailsConsumer, MailerService],
})
export class AppModule {}
```

## Produce — `@InjectQueue`

```ts
// mailer.service.ts
import { Injectable } from "@nestjs/common"
import { AsyncBaseQueueProxy, InjectQueue } from "@asyncbase/nestjs"

@Injectable()
export class MailerService {
  constructor(
    @InjectQueue("emails") private readonly emails: AsyncBaseQueueProxy,
  ) {}

  async welcome(to: string) {
    await this.emails.send({ to, template: "welcome" })
  }
}
```

## Consume — `@Processor` / `@Process`

```ts
// emails.consumer.ts
import { Logger } from "@nestjs/common"
import { Processor, Process, type ConsumedMessage } from "@asyncbase/nestjs"

@Processor("emails", {
  group: "emails-workers",
  visibilitySeconds: 60,
  batchSize: 10,
  waitSeconds: 5,
})
export class EmailsConsumer {
  private readonly log = new Logger("EmailsConsumer")

  @Process()
  async handle(msg: ConsumedMessage): Promise<void> {
    this.log.log(`processing ${msg.id}`)
    await send(msg.payload)
    // return normally → ack
    // throw → nack (SDK applies exp-backoff; DLQ after N retries)
  }
}
```

The module's explorer scans `@Processor`-decorated classes at
`onApplicationBootstrap`, finds the `@Process` method, and spawns a
long-running consume loop with `AbortController` wired to
`onApplicationShutdown` — graceful shutdown works out of the box.

## Options

### `AsyncBaseModule.forRootAsync`

```ts
AsyncBaseModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => ({
    apiKey: config.getOrThrow("ASYNCBASE_KEY"),
    baseUrl: config.get("ASYNCBASE_BASE_URL"),
  }),
  inject: [ConfigService],
})
```

### `@Processor(queue, options)`

| Option | Default | Description |
|--------|---------|-------------|
| `group` | `<queue>-workers` | Consumer group name |
| `consumer` | auto-generated | Stable consumer id for XAUTOCLAIM |
| `visibilitySeconds` | 60 | Server-side visibility timeout per pull |
| `batchSize` | 10 | Max messages per pull |
| `waitSeconds` | 5 | Long-poll duration (0..20) |
| `idlePollMs` | 1000 | Sleep between empty polls (with long-poll, often unused) |

### Registering multiple queues

```ts
@Module({
  imports: [
    AsyncBaseModule.forRoot({ apiKey: ... }),
    AsyncBaseModule.registerQueue(
      { name: "emails" },
      { name: "webhooks" },
      { name: "billing" },
    ),
  ],
})
```

## Error handling

The module auto-acks on handler return and auto-nacks on throw. If you
need fine-grained control (e.g. "release back to queue WITHOUT incrementing
attempt count"), call `msg.ack()` / `msg.nack()` yourself inside the
handler and return.

Handler throws are logged at `warn` level (`[queue/msg_id] handler threw:
<msg> — nacking`). A nack failure is logged at `error`.

## Graceful shutdown

On `SIGINT` / `SIGTERM`, call `app.enableShutdownHooks()` before
`await app.init()` / `app.listen()` — Nest then calls our
`onApplicationShutdown`, which:

1. Aborts the `AbortController` passed to every consume loop.
2. Awaits all in-flight loops to finish their current message.
3. Returns.

## Requirements

- `@nestjs/common` + `@nestjs/core` 10.x or 11.x
- Node 18+ / Bun 1.x
- `reflect-metadata` imported before `NestFactory`

## License

MIT
