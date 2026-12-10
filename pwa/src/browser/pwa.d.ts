export type PwaHandle = {
  check(manual?: boolean): Promise<'update' | 'latest' | 'offline' | 'error'>;
  update(): Promise<boolean>;
  stop(): void;
};
export function connectPwa(options?: {
  document?: Document;
  fetch?: typeof fetch;
  navigator?: unknown;
  location?: { reload(): void };
  window?: unknown;
  interval?: number;
  waitWorker?: number;
  checkTimeout?: number;
}): PwaHandle | null;
