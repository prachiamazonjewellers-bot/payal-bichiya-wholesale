// एडमिन ऐप: सिर्फ़ ऐप की तरह इंस्टॉल होने के लिए। कुछ भी सेव (cache) नहीं करता, हमेशा ताज़ा डेटा।
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
