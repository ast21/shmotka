/** Поддерживает ли браузер плавные переходы и разрешено ли движение. */
export function canAnimate(): boolean;
/** Выполняет `change` внутри перехода. Для React вторым аргументом передайте `flushSync`. */
export function animate(change: () => void, run?: (change: () => void) => void): Promise<void>;
/** Имя общего перехода для элемента: `<li style={named('habit-3')}>`. */
export function named(name: string): { viewTransitionName: string };
