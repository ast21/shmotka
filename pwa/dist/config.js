const HEX = /^#[0-9a-f]{6}$/i;
export function definePwa(config) {
    if (!/^[a-z][a-z0-9-]*$/.test(config.id))
        throw new Error(`definePwa: id «${config.id}» — латиницей, цифрами и дефисом`);
    if (!config.name)
        throw new Error('definePwa: нужно name');
    if (!/^\/(?!\/)/.test(config.icon))
        throw new Error('definePwa: icon — путь на своём сайте, например /icon-192.png');
    if (typeof config.accent !== 'string') {
        for (const color of [config.accent.dark, config.accent.light, config.accent.fg]) {
            if (color !== undefined && !HEX.test(color))
                throw new Error(`definePwa: цвет «${color}» — в виде #rrggbb`);
        }
    }
    return config;
}
