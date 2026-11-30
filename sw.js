'use strict';

// Service worker apenas para instalação PWA e uso offline.
// Network-first: o conteúdo publicado com ?v=... sempre vence o cache.
const VERSAO_CACHE = 'atf-v20261130a';
const PREFIXO_CACHE = 'atf-';

self.addEventListener('install', (evento) => {
    evento.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (evento) => {
    evento.waitUntil((async () => {
        const chaves = await caches.keys();
        await Promise.all(
            chaves
                .filter((chave) => chave.startsWith(PREFIXO_CACHE) && chave !== VERSAO_CACHE)
                .map((chave) => caches.delete(chave))
        );
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (evento) => {
    const requisicao = evento.request;
    if (requisicao.method !== 'GET') return;

    const url = new URL(requisicao.url);
    if (url.origin !== self.location.origin) return;
    if (url.pathname.endsWith('/sw.js')) return;

    evento.respondWith((async () => {
        const cache = await caches.open(VERSAO_CACHE);
        try {
            // GitHub Pages responde com max-age=600 até para URLs versionados.
            // "reload" ignora esse cache HTTP; o cache interno continua só para offline.
            const resposta = await fetch(requisicao, { cache: 'reload' });
            if (resposta.ok && resposta.type === 'basic') {
                cache.put(requisicao, resposta.clone()).catch(() => {});
            }
            return resposta;
        } catch (erro) {
            const salva = await cache.match(requisicao);
            if (salva) return salva;
            if (requisicao.mode === 'navigate') {
                const inicio = await cache.match(new URL('index.html', self.registration.scope));
                if (inicio) return inicio;
            }
            throw erro;
        }
    })());
});
