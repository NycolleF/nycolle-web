/* =========================================================
   COOKIES.JS
   Aviso de cookies + tag do Google com Modo de Consentimento.
   Enquanto a pessoa não aceita, a tag fica sem permissão de gravar
   cookies e só pode enviar sinais sem cookies.
   ========================================================= */
{
  // Cole aqui o código da tag do Google (G-XXXX ou AW-XXXX). Vazio = nada do Google é carregado.
  const TAG_GOOGLE = 'G-4G0H7H74C8';
  // Google Ads: a conta e a conversão "Solicitar cotação"
  const TAG_ADS = 'AW-18621442679';
  const CONVERSAO_ADS = TAG_ADS + '/rqwUCJqzktIdEPfUsq9F';

  const CHAVE = 'nyweb-cookies';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return null; } };
  const guardar = v => { try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) {} };
  let escolha = ler();

  /* ---------- 1. TAG DO GOOGLE ---------- */
  const permissoes = e => {
    const sim = v => v ? 'granted' : 'denied';
    return {
      analytics_storage: sim(e?.medicao),
      ad_storage: sim(e?.anuncios),
      ad_user_data: sim(e?.anuncios),
      ad_personalization: sim(e?.anuncios)
    };
  };
  if (TAG_GOOGLE) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    // A permissão precisa vir ANTES do config, senão a tag já nasce gravando cookies
    gtag('consent', 'default', permissoes(escolha));
    gtag('js', new Date());
    gtag('config', TAG_GOOGLE);
    gtag('config', TAG_ADS);
    document.head.append(Object.assign(document.createElement('script'), {
      async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + TAG_GOOGLE
    }));
  }

  // Lead = conversão no Google Ads + evento no Analytics (o whatsapp.html também usa)
  window.contarLead = function (depois) {
    window.gtag?.('event', 'conversion', { send_to: CONVERSAO_ADS });
    window.gtag?.('event', 'generate_lead', { method: 'whatsapp', event_callback: depois });
  };

  // Conta como lead todo clique em um link de WhatsApp (menos os marcados com data-sem-lead)
  document.querySelectorAll('a[href*="wa.me"]:not([data-sem-lead])').forEach(function (link) {
    link.addEventListener('click', function () {
      window.contarLead();
    });
  });

  // Quem mudou de ideia: apaga os cookies que o Google já tinha gravado
  const apagar = prefixo => document.cookie.split('; ').map(c => c.split('=')[0]).filter(n => prefixo.test(n)).forEach(n => {
    const fim = n + '=; Max-Age=0; path=/';
    document.cookie = fim;
    document.cookie = fim + '; domain=.' + location.hostname.replace(/^www\./, '');
  });

  /* ---------- 2. O AVISO ---------- */
  const aviso = document.createElement('section');
  aviso.className = 'cookies';
  aviso.hidden = true;
  aviso.tabIndex = -1;
  aviso.setAttribute('aria-label', 'Aviso de cookies');
  aviso.innerHTML = `
    <p>Utilizamos cookies para melhorar sua experiência. As tags do Google podem enviar sinais sem cookies mesmo sem aceitar. Você pode personalizar suas preferências. <a href="/privacidade.html">Política de privacidade</a></p>
    <form id="cookies-opcoes" hidden>
      <label><input type="checkbox" checked disabled><span><strong>Necessários</strong> Guardam esta escolha e fazem o site funcionar. Sempre ativos.</span></label>
      <label><input type="checkbox" name="medicao"><span><strong>Medição</strong> Mostram quais páginas são mais visitadas.</span></label>
      <label><input type="checkbox" name="anuncios"><span><strong>Anúncios</strong> Medem e personalizam anúncios do Google.</span></label>
      <button type="submit">Salvar preferências</button>
    </form>
    <div class="cookies-botoes">
      <button type="button" data-cookies="customizar" aria-expanded="false" aria-controls="cookies-opcoes">Customizar</button>
      <button type="button" data-cookies="recusar">Recusar</button>
      <button type="button" data-cookies="aceitar">Aceitar</button>
    </div>`;
  document.body.append(aviso);

  const opcoes = aviso.querySelector('form');
  const customizar = aviso.querySelector('[data-cookies=customizar]');
  const abrirOpcoes = abrir => {
    opcoes.hidden = !abrir;
    customizar.setAttribute('aria-expanded', abrir);
  };
  const mostrar = visivel => {
    aviso.hidden = !visivel;
    document.body.classList.toggle('com-cookies', visivel);
  };
  // No celular o botão do WhatsApp sobe para não ficar embaixo do aviso
  new ResizeObserver(() => document.body.style.setProperty('--altura-cookies', aviso.offsetHeight + 'px')).observe(aviso);

  const decidir = (medicao, anuncios) => {
    escolha = { medicao, anuncios };
    guardar(escolha);
    window.gtag?.('consent', 'update', permissoes(escolha));
    if (!medicao) apagar(/^_ga/);
    if (!anuncios) apagar(/^_gcl/);
    mostrar(false);
  };

  customizar.onclick = () => abrirOpcoes(opcoes.hidden);
  aviso.querySelector('[data-cookies=recusar]').onclick = () => decidir(false, false);
  aviso.querySelector('[data-cookies=aceitar]').onclick = () => decidir(true, true);
  opcoes.addEventListener('submit', e => {
    e.preventDefault();
    decidir(opcoes.medicao.checked, opcoes.anuncios.checked);
  });

  /* ---------- 3. LINK NO RODAPÉ: mudar de ideia depois ---------- */
  const link = Object.assign(document.createElement('button'), { type: 'button', className: 'cookies-link', textContent: 'Preferências de cookies' });
  link.onclick = () => {
    opcoes.medicao.checked = !!escolha?.medicao;
    opcoes.anuncios.checked = !!escolha?.anuncios;
    abrirOpcoes(true);
    mostrar(true);
    aviso.focus();
  };
  document.querySelector('.credito')?.append(' · ', link);

  // Páginas que só redirecionam (data-sem-aviso) não mostram o aviso
  if (!escolha && !document.body.hasAttribute('data-sem-aviso')) mostrar(true);
}
