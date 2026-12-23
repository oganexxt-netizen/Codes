/* =====================================================================
   مولّد أكواد الاشتراك — سيرفس وركر
   مع كل تعديل في أي ملف: غيّري رقم النسخة تحت (codes-shell-v2 → v3).
   ===================================================================== */
var CACHE_NAME = 'codes-shell-v3';
var SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-512-maskable.png',
  'icon-180.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* التنقّل: بنقدّم index.html من الكاش (عشان تفتح أوفلاين)،
     وبنحدّثه في الخلفية للمرة الجاية.
     الـ hash (زي #activate=CODE) مش بيتبعت للسيرفر أصلاً، فإحنا مش بنلمسه
     ومش بنعمل أي redirect، يعني معالجة لينك التفعيل بتفضل زي ما هي. */
  if (req.mode === 'navigate') {
    event.respondWith((async function () {
      var cache = await caches.open(CACHE_NAME);
      var cached = await cache.match('index.html');
      var fresh = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put('index.html', res.clone());
        return res;
      }).catch(function () { return null; });

      if (cached) {
        event.waitUntil(fresh.catch(function () {}));
        return cached;
      }
      var res = await fresh;
      if (res) return res;
      return new Response(
        '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
        '<title>أوفلاين</title><p style="font-family:sans-serif;padding:24px">' +
        'الصفحة مش محفوظة على الجهاز. افتحيها مرة والتليفون متصل بالنت.</p></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    })());
    return;
  }

  /* الأيقونات والمانيفست: كاش أولاً وبعدين الشبكة. */
  event.respondWith((async function () {
    var cache = await caches.open(CACHE_NAME);
    var cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      var res = await fetch(req);
      if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      return cached || Response.error();
    }
  })());
});
