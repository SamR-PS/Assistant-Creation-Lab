self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for (const windowClient of windows) {
      if ('focus' in windowClient) return windowClient.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow('/dashboard');
  })());
});
