// Cache name (change version when updating cached files)
const CACHE_NAME = 'ashluxury-cache-v1';

// Files to cache - only include critical assets that appear on multiple pages
const urlsToCache = [
  '/cdn/shop/t/1/assets/theme.css',
  '/cdn/shop/t/1/assets/theme.js',
  // Add other important assets that are used across multiple pages
];

// Make sure we're in a service worker context
if (typeof self !== 'undefined' && 'caches' in self) {
  // Install event - cache critical assets
  self.addEventListener('install', event => {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then(cache => {
          console.log('Opened cache:', CACHE_NAME);
          return cache.addAll(urlsToCache);
        })
        .catch(error => {
          console.error('Cache installation failed:', error);
        })
    );
  });

  // Fetch event - improve with network-first strategy for dynamic content
  self.addEventListener('fetch', event => {
    // Skip cross-origin requests
    if (!event.request.url.startsWith(self.location.origin)) {
      return;
    }
    
    // Skip non-GET requests
    if (event.request.method !== 'GET') {
      return;
    }
    
    // Skip admin, checkout and cart pages
    if (
      event.request.url.includes('/admin') ||
      event.request.url.includes('/checkout') ||
      event.request.url.includes('/cart') ||
      event.request.url.includes('/account')
    ) {
      return;
    }
    
    // Network first for HTML (for fresh content)
    if (event.request.headers.get('Accept').includes('text/html')) {
      event.respondWith(
        fetch(event.request)
          .then(response => {
            // Clone the response
            const responseToCache = response.clone();
            
            // Update cache
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            
            return response;
          })
          .catch(() => {
            // If network fails, try cache
            return caches.match(event.request);
          })
      );
      return;
    }
    
    // Cache first for assets
    event.respondWith(
      caches.match(event.request)
        .then(cachedResponse => {
          // Return cached response if found
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // Otherwise, fetch from network
          return fetch(event.request)
            .then(response => {
              // Don't cache non-successful responses
              if (!response || response.status !== 200 || response.type !== 'basic') {
                return response;
              }
              
              // Clone the response as it can only be consumed once
              const responseToCache = response.clone();
              
              // Cache the fetched response
              caches.open(CACHE_NAME)
                .then(cache => {
                  cache.put(event.request, responseToCache);
                })
                .catch(error => {
                  console.error('Cache put failed:', error);
                });
              
              return response;
            })
            .catch(error => {
              console.error('Fetch failed:', error);
              // You could return a custom offline page here
              // return caches.match('/offline.html');
            });
        })
    );
  });

  // Activate event - clean up old caches
  self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    
    event.waitUntil(
      caches.keys().then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheWhitelist.indexOf(cacheName) === -1) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        // Claim clients so the service worker is in control immediately
        return self.clients.claim();
      })
    );
  });
} else {
  console.log('Service Worker or Cache API not supported in this environment');
}