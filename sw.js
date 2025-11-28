const CACHE_NAME = 'gestor-notas-v4-ghpages';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './logo.png',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
];

self.addEventListener('install', (event) => {
  // Instalação: Cacheia os arquivos estáticos principais imediatamente
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // 1. Se estiver no cache, retorna do cache (offline first)
        if (response) {
          return response;
        }

        // 2. Se não, busca na rede
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then(
          (response) => {
            // Verifica se a resposta é válida
            if(!response || response.status !== 200 || (response.type !== 'basic' && response.type !== 'cors')) {
              return response;
            }

            // 3. Clona a resposta da rede e salva no cache dinamicamente
            // Isso garante que as bibliotecas e arquivos de build sejam salvos
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => {
                // Apenas cacheia requests http/https (evita esquemas chrome-extension:// etc)
                if (event.request.url.startsWith('http')) {
                    cache.put(event.request, responseToCache);
                }
              });

            return response;
          }
        ).catch(() => {
            // Fallback opcional se falhar a rede e não tiver no cache
        });
      })
  );
});

self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});