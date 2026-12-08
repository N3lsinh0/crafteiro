/* Service worker do Crafteiro — versão mínima e segura.
 *
 * O que ele faz:
 * - Guarda em cache só o "casco" do site (a página, o manifest e os ícones),
 *   para o app abrir rápido e mostrar alguma coisa mesmo sem internet.
 * - Navegação (abrir a página): tenta a internet primeiro, para o usuário
 *   sempre ver a versão mais nova do site. Se não tiver internet, usa o
 *   casco guardado.
 * - Preços do Albion, imagens dos itens e Firebase/Google login: NUNCA
 *   entram em cache. São sempre buscados na internet, senão o preço
 *   ficaria velho e o login poderia quebrar.
 * - Sem internet, o app abre, mas os preços não carregam — isso é
 *   esperado, porque preço vem da internet.
 */
const CACHE_NAME = 'crafteiro-v2';
const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Só GET, só do nosso próprio site. Tudo de fora (Albion, Firebase,
  // Google) passa direto, sem cache.
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // Navegação / abrir a página: internet primeiro, cache se falhar.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          return response;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Arquivos do nosso site (ícones, manifest): cache primeiro.
  event.respondWith(
    caches.match(event.request).then(
      (cached) => cached || fetch(event.request)
    )
  );
});
