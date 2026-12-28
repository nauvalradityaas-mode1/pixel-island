// Buka dari simpanan dulu, lalu ambil versi terbaru di belakang layar.
const C = "pulau-halaman-v1";

async function perbarui(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (r.ok && !r.redirected) await (await caches.open(C)).put(url, r.clone());
  return r;
}

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(perbarui(self.registration.scope));
});

self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.mode !== "navigate" || q.url !== self.registration.scope) return;
  const baru = perbarui(q.url);
  e.waitUntil(baru.catch(() => {}));
  e.respondWith(caches.match(q.url, { cacheName: C }).then(lama => lama || baru));
});
