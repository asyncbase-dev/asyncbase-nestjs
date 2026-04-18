// DI tokens + reflect-metadata keys.
// Using strings instead of Symbol so Nest's forwardRef + reflection play nice.

export const ASYNCBASE_CLIENT = "ASYNCBASE_CLIENT"
export const ASYNCBASE_MODULE_OPTIONS = "ASYNCBASE_MODULE_OPTIONS"

export function queueToken(name: string): string {
  return `ASYNCBASE_QUEUE::${name}`
}

// Metadata keys set by decorators + scanned by ExplorerService.
export const PROCESSOR_METADATA = "asyncbase:processor"
export const PROCESS_METADATA = "asyncbase:process"
