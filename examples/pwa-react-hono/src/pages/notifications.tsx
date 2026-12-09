import { PushSettings } from 'shmotka/pwa/react';

export function Notifications() {
  return <>
    <PushSettings />
    <p className="px-1 text-sm text-muted">Тестовое уведомление приходит через 15 секунд на это устройство и не содержит личных данных.</p>
  </>;
}
