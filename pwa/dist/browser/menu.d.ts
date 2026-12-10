export type MenuHandle = {
  open(id: string, opener?: Element | null): boolean;
  close(id?: string): void;
  stop(): void;
};
export function connectMenu(options?: { document?: Document }): MenuHandle | null;
