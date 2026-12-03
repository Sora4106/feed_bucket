// Shared notification handling for both PWA channels.
// Keep this separate from cache handling so existing service-worker changes
// are not overwritten when notification features are updated.
(() => {
  self.addEventListener('push', (event) => {
    event.waitUntil((async () => {
      let payload = {};
      try {
        payload = event.data?.json() || {};
      } catch (_) {
        payload = {title: '飼料桶監控通知', body: event.data?.text?.() || ''};
      }
      const baseUrl = new URL('./', self.registration.scope);
      await self.registration.showNotification(payload.title || '飼料桶監控通知', {
        body: payload.body || '',
        tag: payload.tag || 'hub8735-notification',
        icon: new URL('icons/hao-icon-192.png', baseUrl).toString(),
        badge: new URL('icons/hao-icon-192.png', baseUrl).toString(),
        data: {
          url: payload.openInbox === true
            ? `${baseUrl.toString()}?hub_notification=1`
            : (payload.url || baseUrl.toString()),
          openInbox: payload.openInbox === true,
          eventId: payload.eventId || null,
          alertType: payload.alertType || 'general',
          monitorId: payload.monitorId || null,
        },
      });
    })());
  });

  self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil((async () => {
      const targetUrl = event.notification.data?.url ||
        new URL('./', self.registration.scope).toString();
      const windows = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
      if (event.notification.data?.openInbox === true) {
        const scope = new URL(self.registration.scope);
        for (const client of windows) {
          let clientUrl;
          try { clientUrl = new URL(client.url); } catch (_) { continue; }
          if (clientUrl.origin !== scope.origin ||
              !clientUrl.pathname.startsWith(scope.pathname) ||
              typeof client.navigate !== 'function') continue;
          try {
            const navigated = await client.navigate(targetUrl);
            if (navigated && typeof navigated.focus === 'function') {
              await navigated.focus();
              return;
            }
          } catch (_) { /* Fall back to another matching window or a new one. */ }
        }
        await self.clients.openWindow(targetUrl);
        return;
      }
      // Preserve the existing behavior for notifications from older servers.
      for (const client of windows) {
        if ('focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(targetUrl);
          return;
        }
      }
      await self.clients.openWindow(targetUrl);
    })());
  });
})();
