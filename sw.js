/* Comercial PRG Software: só para mostrar os avisos da agenda (não guarda páginas em cache) */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const d = e.notification.data || {}, acao = e.action;
  if (acao === "fechar") return;
  // o que o sistema aberto deve fazer: abrir a ficha, ir para a agenda ou adiar o aviso
  const msg = acao === "adiar" ? { adiar: { id: d.id, tipo: d.tipo, ts: d.ts } } : d.view ? { ir: d.view } : d.id ? { abrir: d.id } : null;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((abertas) => {
    for (const c of abertas) {
      if (c.url.indexOf(self.registration.scope) === 0) {
        if (msg) c.postMessage(msg);
        return acao === "adiar" ? undefined : c.focus();
      }
    }
    if (acao === "adiar") return;
    return self.clients.openWindow(self.registration.scope + (d.view ? "#/" + d.view : d.id ? "?abrir=" + encodeURIComponent(d.id) : ""));
  }));
});
