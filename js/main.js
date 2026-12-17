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
  // abrir ficheiro passado por ?modelo=
  const tpl = new URLSearchParams(location.search).get('modelo');
  // organigramas atualizados: abrem uma vez por revisão (o desenho anterior fica em Ficheiro › Abrir recente)
  const TPL_REV = '2026-12-17b';
  let seen = null; try { seen = localStorage.getItem('visiq.tplrev'); } catch { }
  if (!tpl && (!opened || seen !== TPL_REV)) {
    VI.openDoc(VI.TEMPLATES.find(t => t.id === 'org-isqapave-2026-all').make());
    VI.switchPage(1); VI.persist();
    try { localStorage.setItem('visiq.tplrev', TPL_REV); } catch { }
    VI.toast(opened ? 'Organigramas ISQAPAVE atualizados abertos (Nominal e Geral Funcional 31-12-2026, nas abas em baixo). O desenho anterior continua em Ficheiro › Abrir.' : 'Bem-vindo ao Visio ISQAPAVE — os organigramas da ISQAPAVE estão abertos. Ficheiro › Novo para outros modelos.', 8000);
  }
  if (tpl) { const t = VI.TEMPLATES.find(x => x.id === tpl); if (t) VI.openDoc(t.make()); }
  window.addEventListener('beforeunload', () => { if (S.dirty) VI.persist(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
