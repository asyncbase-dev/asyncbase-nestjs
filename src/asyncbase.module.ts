import { Module } from "@nestjs/common"
import type { DynamicModule, Provider, Type } from "@nestjs/common"
import { DiscoveryModule } from "@nestjs/core"
import { Queue as SdkQueue } from "@asyncbase/sdk"
import {
  ASYNCBASE_CLIENT,
  ASYNCBASE_MODULE_OPTIONS,
  queueToken,
} from "./asyncbase.constants"
import { AsyncBaseExplorer } from "./explorer.service"
import { AsyncBaseQueueProxy } from "./queue-proxy"
import type {
  AsyncBaseModuleAsyncOptions,
  AsyncBaseModuleOptions,
  AsyncBaseOptionsFactory,
  RegisterQueueOptions,
} from "./interfaces"

/**
 * Root module for AsyncBase in a NestJS app.
 *
 *   @Module({
 *     imports: [
 *       AsyncBaseModule.forRoot({ apiKey: process.env.ASYNCBASE_KEY! }),
 *       AsyncBaseModule.registerQueue({ name: "emails" }),
 *     ],
 *     providers: [EmailsConsumer, MailerService],
 *   })
 *   export class AppModule {}
 *
 * `forRoot` / `forRootAsync` exposes the singleton SDK client.
 * `registerQueue` binds a per-queue AsyncBaseQueueProxy for injection.
 * The Explorer scans @Processor classes on bootstrap.
 */
@Module({})
export class AsyncBaseModule {
  static forRoot(options: AsyncBaseModuleOptions): DynamicModule {
    const optionsProvider: Provider = {
      provide: ASYNCBASE_MODULE_OPTIONS,
      useValue: options,
    }
    return {
      module: AsyncBaseModule,
      global: true,
      imports: [DiscoveryModule],
      providers: [optionsProvider, clientProvider(), AsyncBaseExplorer],
      exports: [ASYNCBASE_CLIENT, AsyncBaseExplorer],
    }
  }

  static forRootAsync(options: AsyncBaseModuleAsyncOptions): DynamicModule {
    return {
      module: AsyncBaseModule,
      global: true,
      imports: [DiscoveryModule, ...(options.imports ?? [])],
      providers: [
        ...asyncOptionsProviders(options),
        clientProvider(),
        AsyncBaseExplorer,
      ],
      exports: [ASYNCBASE_CLIENT, AsyncBaseExplorer],
    }
  }

  /**
   * Bind an `AsyncBaseQueueProxy` for the given queue name. Inject it via
   * `@InjectQueue("emails") private readonly emails: AsyncBaseQueueProxy`.
   * You can register multiple queues per app by calling this multiple times.
   */
  static registerQueue(...queues: RegisterQueueOptions[]): DynamicModule {
    const providers: Provider[] = queues.map((q) => ({
      provide: queueToken(q.name),
      inject: [ASYNCBASE_CLIENT],
      useFactory: (sdk: SdkQueue) => new AsyncBaseQueueProxy(sdk, q.name),
    }))
    return {
      module: AsyncBaseModule,
      providers,
      exports: providers,
    }
  }
}

function clientProvider(): Provider {
  return {
    provide: ASYNCBASE_CLIENT,
    inject: [ASYNCBASE_MODULE_OPTIONS],
    useFactory: (opts: AsyncBaseModuleOptions) =>
      new SdkQueue(opts.apiKey, opts.baseUrl ? { baseUrl: opts.baseUrl } : {}),
  }
}

function asyncOptionsProviders(options: AsyncBaseModuleAsyncOptions): Provider[] {
  if (options.useFactory) {
    return [
      {
        provide: ASYNCBASE_MODULE_OPTIONS,
        useFactory: options.useFactory,
        inject: options.inject ?? [],
      },
    ]
  }
  const useClass = (options.useExisting ?? options.useClass) as Type<AsyncBaseOptionsFactory>
  if (!useClass) {
    throw new Error(
      "AsyncBaseModule.forRootAsync requires useFactory, useExisting, or useClass.",
    )
  }
  return [
    {
      provide: ASYNCBASE_MODULE_OPTIONS,
      inject: [useClass],
      useFactory: (factory: AsyncBaseOptionsFactory) => factory.createAsyncBaseOptions(),
    },
    ...(options.useClass ? [{ provide: useClass, useClass }] : []),
  ]
}
