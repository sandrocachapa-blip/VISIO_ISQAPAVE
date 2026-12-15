/* Arranque */
'use strict';
(async () => {
  const S = VI.state;
  S.doc = VI.newDoc();
  VI.initUI();
  VI.setTool('pointer');
  let opened = false;
  try {
    const last = await VI.dbMeta('last');
    if (last?.id) { await VI.openStored(last.id); if (last.page) VI.switchPage(last.page); opened = true; }
  } catch (e) { console.warn('Sem recuperação local', e); }
  if (!opened) {
    VI.openDoc(VI.TEMPLATES.find(t => t.id === 'org-isqapave').make());
    VI.toast('Bem-vindo ao Visio ISQAPAVE — o organigrama da ISQAPAVE está aberto. Ficheiro › Novo para outros modelos.', 6000);
  }
  // abrir ficheiro passado por ?modelo=
  const tpl = new URLSearchParams(location.search).get('modelo');
  if (tpl) { const t = VI.TEMPLATES.find(x => x.id === tpl); if (t) VI.openDoc(t.make()); }
  window.addEventListener('beforeunload', () => { if (S.dirty) VI.persist(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
