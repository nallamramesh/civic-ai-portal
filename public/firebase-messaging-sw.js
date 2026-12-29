/* eslint-disable no-undef */
// Firebase Cloud Messaging background service worker.
// Replace config values at build/deploy time or serve via dynamic injection.
// Note: Firebase client web config keys are safe public identifiers.
importScripts('https://www.gstatic.com/firebasejs/11.1.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.1.0/firebase-messaging-compat.js');

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(urlToOpen);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'INIT_FIREBASE_CONFIG' && !firebase.apps.length) {
    try {
      firebase.initializeApp(event.data.config);
      const messaging = firebase.messaging();
      messaging.onBackgroundMessage(function (payload) {
        const title = payload.notification?.title || 'Civic AI Notification';
        const options = {
          body: payload.notification?.body || 'You have an update on a grievance.',
          data: payload.data || {},
        };
        self.registration.showNotification(title, options);
      });
    } catch (e) {
      console.error('FCM worker init failed:', e);
    }
  }
});
