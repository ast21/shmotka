import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, Send } from 'lucide-react';
import { disablePush, enablePush, pushState, testPush } from '../push/client.js';
const TEXT = {
    loading: 'Проверяю…',
    error: 'Не удалось проверить уведомления. Проверьте связь и откройте экран заново.',
    unavailable: 'Уведомления пока не настроены на сервере.',
    install: 'На iPhone и iPad уведомления работают только в установленном приложении (iOS 16.4 и новее): «Поделиться» → «На экран „Домой“», затем откройте приложение оттуда.',
    unsupported: 'Этот браузер не поддерживает уведомления.',
    denied: 'Уведомления запрещены. Разрешите их в настройках браузера или телефона и откройте приложение заново.',
    off: 'Выключены на этом устройстве.',
    on: 'Включены на этом устройстве.',
};
/** Switching notifications on and off for this device, and a test one sent by the server. */
export function PushSettings({ api = '/api/push' }) {
    const [state, setState] = useState('loading');
    const [publicKey, setPublicKey] = useState('');
    const [busy, setBusy] = useState(false);
    const working = useRef(false);
    const [note, setNote] = useState('');
    useEffect(() => {
        let alive = true;
        // Again on return: the permission may have been changed in the system settings.
        const read = () => {
            if (document.visibilityState === 'hidden' || working.current)
                return;
            pushState(api).then((result) => {
                if (!alive || working.current)
                    return; // an action in progress knows better
                setState(result.state);
                setPublicKey(result.publicKey ?? '');
            }, () => { if (alive)
                setState('error'); });
        };
        read();
        document.addEventListener('visibilitychange', read);
        return () => { alive = false; document.removeEventListener('visibilitychange', read); };
    }, [api]);
    async function run(action) {
        working.current = true;
        setBusy(true);
        setNote('');
        try {
            await action();
        }
        catch (error) {
            setNote(`Не получилось: ${error instanceof Error ? error.message : 'неизвестная ошибка'}.`);
        }
        finally {
            working.current = false;
            setBusy(false);
        }
    }
    return _jsxs("section", { "aria-label": "\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F", className: "flex flex-col gap-3 rounded-xl border border-line bg-base-200 p-4", children: [_jsxs("p", { role: "status", className: "flex items-start gap-2 text-sm", children: [state === 'on' ? _jsx(Bell, { size: 18, className: "mt-0.5 shrink-0 text-success" }) : _jsx(BellOff, { size: 18, className: "mt-0.5 shrink-0 text-muted" }), _jsx("span", { children: TEXT[state] })] }), state === 'off' && _jsxs("button", { type: "button", className: "btn btn-primary", disabled: busy, onClick: () => void run(async () => { setState(await enablePush(publicKey, api)); }), children: [busy ? _jsx("span", { "aria-hidden": "true", className: "loading loading-spinner loading-sm" }) : _jsx(Bell, { size: 16 }), "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"] }), state === 'on' && _jsxs(_Fragment, { children: [_jsxs("button", { type: "button", className: "btn btn-primary", disabled: busy, onClick: () => void run(async () => {
                            const seconds = await testPush(api);
                            setNote(`Отправим через ${seconds} секунд — сверните приложение и заблокируйте экран.`);
                        }), children: [_jsx(Send, { size: 16 }), "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0442\u0435\u0441\u0442\u043E\u0432\u043E\u0435"] }), _jsxs("button", { type: "button", className: "btn btn-ghost", disabled: busy, onClick: () => void run(async () => { await disablePush(api); setState('off'); }), children: [_jsx(BellOff, { size: 16 }), "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u044F"] })] }), note && _jsx("p", { role: "status", className: "text-sm text-muted", children: note })] });
}
