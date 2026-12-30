self.addEventListener('push', event => {
  let message={};
  try { message=event.data?.json()||{}; } catch {}
  const path=typeof message.url==='string'&&message.url.startsWith('/')&&!message.url.startsWith('//')?message.url:'/dashboard';
  event.waitUntil(self.registration.showNotification(String(message.title||'Daymark reminder').slice(0,120),{
    body:String(message.body||'You have a Daymark reminder.').slice(0,500),
    tag:String(message.tag||'daymark-reminder').slice(0,128),
    icon:'/static/aster-icon.png',badge:'/static/aster-icon.png',data:{url:path}
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const destination=new URL(event.notification.data?.url||'/dashboard',self.location.origin);
    if(destination.origin!==self.location.origin)destination.pathname='/dashboard';
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for (const windowClient of windows) {
      if (windowClient.url.startsWith(self.location.origin)) {
        if ('navigate' in windowClient) await windowClient.navigate(destination.href);
        if ('focus' in windowClient) return windowClient.focus();
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(destination.href);
  })());
});
