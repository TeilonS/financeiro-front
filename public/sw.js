/*
 * Service Worker de desinstalação.
 *
 * O app tinha notificações push, removidas porque nenhuma tela as usava.
 * Quem abriu o app antes da remoção ficou com o service worker antigo
 * registrado no navegador: ele continuaria ativo para sempre, segurando
 * escopo e cache, porque um service worker só sai se outro mandar sair.
 *
 * Este arquivo precisa continuar existindo nesta mesma URL até que os
 * navegadores da família tenham passado por aqui pelo menos uma vez. Só
 * depois disso dá para apagá-lo de vez.
 */

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Cancela a inscrição de push que tenha sobrado.
    try {
      const inscricao = await self.registration.pushManager.getSubscription()
      if (inscricao) await inscricao.unsubscribe()
    } catch { /* navegador sem suporte a push: nada a cancelar */ }

    // Limpa qualquer cache deixado por versões anteriores.
    try {
      const nomes = await caches.keys()
      await Promise.all(nomes.map((n) => caches.delete(n)))
    } catch { /* sem Cache Storage: nada a limpar */ }

    await self.registration.unregister()

    // Recarrega as abas abertas para que soltem o controle deste worker.
    const abas = await self.clients.matchAll({ type: 'window' })
    for (const aba of abas) aba.navigate(aba.url)
  })())
})
