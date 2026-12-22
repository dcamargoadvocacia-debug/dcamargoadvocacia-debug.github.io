/* Comportamento comum a todas as páginas. Cada bloco só roda se o elemento existir. */
(()=>{
const el=id=>document.getElementById(id), base=document.documentElement.dataset.base;
/* Na prévia os endereços são relativos; no site publicado, começam com "/". */
const L=window.LINK=p=>{if(base===undefined)return p;const [c,h]=p.split('#');return base+c.replace(/^\//,'')+'index.html'+(h?'#'+h:'')};
const semAcento=window.semAcento=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=window.SLUG=s=>semAcento(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ZAP='https://wa.me/5547999554408?text=',EMAIL='dcamargoadvocacia@gmail.com',zap=t=>ZAP+encodeURIComponent(t);

/* Endereços antigos (#areas/reurb etc.) levam à página nova */
const antigo=()=>{let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}
 const [a,b,...r]=h.split('/');if(!b&&!['areas','ferramentas','guias','radar','escritorio','contato','privacidade','busca'].includes(a))return;
 let d=null;if(a==='guia')d='/guias/'+b+'/';else if(a==='areas')d=!b?'/areas/':b==='grupo'?'/areas/#grupo-'+r[0]:'/areas/'+b+'/';
 else if(a==='ferramentas')d=!b?'/ferramentas/':b==='categoria'||b==='busca'?'/ferramentas/#'+b+'-'+slug(r.join(' ')):'/ferramentas/'+b+'/';
 else if(a==='radar')d=b?'/radar/'+b+'/':'/radar/';else if(a==='contato')d='/contato/'+(b?'#'+b:'');else if(a==='busca')d='/busca/'+(b?'#'+slug(b):'');
 else if(['guias','escritorio','privacidade'].includes(a))d='/'+a+'/';
 if(d)location.replace(L(d))};
if(document.body.dataset.pagina==='inicio')antigo();

/* Menu no celular */
const botao=document.querySelector('.abrir'),menu=el('menu');
const fechar=()=>{menu.classList.remove('aberto');botao.setAttribute('aria-expanded','false')};
botao.addEventListener('click',()=>{const a=botao.getAttribute('aria-expanded')!=='true';menu.classList.toggle('aberto',a);botao.setAttribute('aria-expanded',String(a))});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('aberto')){fechar();botao.focus()}});

/* Busca geral: leva à página de pesquisa */
if(document.body.dataset.pagina!=='busca')document.querySelectorAll('.global-form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const v=slug(f.querySelector('input').value);location.href=L('/busca/'+(v?'#'+v:''))}));
el('v5-search')?.addEventListener('submit',e=>{e.preventDefault();const v=slug(el('v5-query').value);location.href=L('/ferramentas/'+(v?'#busca-'+v:''))});

/* Situações da triagem (página inicial) */
if(el('p-titulo')){
  const SIT = {
    'sem-escritura': { t: 'Imóvel sem escritura', r: 'O imóvel está registrado em nome de terceiro, e o interessado possui contrato particular, cessões ou apenas a posse.', docs: ['Contratos de compra e venda ou de cessão', 'Comprovantes de pagamento', 'Matrícula ou certidão do imóvel, se houver', 'Carnês de IPTU e contas de consumo', 'Fotografias e identificação de confrontantes'], cam: [['Escritura e registro', 'Quando o vendedor pode outorgar a escritura'], ['Adjudicação compulsória', 'Extrajudicial ou judicial'], ['Usucapião', 'Extrajudicial ou judicial'], ['REURB', 'Quando há núcleo informal']], guia: 'sem-escritura' },
    'heranca': { t: 'Inventário e partilha', r: 'O imóvel permanece em nome da pessoa falecida e a partilha precisa ser formalizada e registrada.', docs: ['Certidão de óbito', 'Documentos dos herdeiros', 'Certidão de casamento ou de união estável do falecido', 'Matrícula atualizada do imóvel', 'Testamento, se houver'], cam: [['Inventário extrajudicial', 'Quando presentes os requisitos legais'], ['Inventário judicial', 'Quando há litígio ou impedimento'], ['Sobrepartilha', 'Para bem não incluído no inventário'], ['Planejamento', 'Doação, usufruto e testamento']], guia: 'inventario' },
    'compra': { t: 'Compra e venda', r: 'Análise do imóvel, das partes e do contrato antes da assinatura ou do pagamento do sinal.', docs: ['Matrícula atualizada do imóvel', 'Documentos e certidões do vendedor', 'Proposta ou minuta do contrato', 'Situação do IPTU e do condomínio', 'Habite-se e planta, se houver construção'], cam: [['Análise do imóvel', 'Matrícula, ônus e regularidade'], ['Contrato', 'Revisão ou elaboração'], ['Escritura e registro', 'ITBI e transferência'], ['Conflitos', 'Atraso, desistência ou vícios']], guia: 'antes-de-comprar' },
    'aluguel': { t: 'Locação', r: 'Dúvida ou conflito em contrato de locação, por parte do locador ou do locatário.', docs: ['Contrato de locação e aditivos', 'Laudo de vistoria de entrada', 'Comprovantes de pagamento', 'Documentos da garantia', 'Notificações trocadas'], cam: [['Contrato', 'Revisão ou elaboração'], ['Negociação', 'Acordo entre as partes'], ['Despejo ou cobrança', 'Quando não há acordo'], ['Revisional ou renovatória', 'Valor e renovação do contrato']], guia: 'aluguel' },
    'condominio': { t: 'Condomínio', r: 'Questões de cotas, assembleias, obras ou convivência, como condômino ou síndico.', docs: ['Convenção e regimento interno', 'Atas das assembleias', 'Boletos e extratos das cotas', 'Notificações e multas', 'Fotos ou laudos, se houver obra ou dano'], cam: [['Orientação', 'Ao síndico ou ao condômino'], ['Convenção e regimento', 'Revisão e atualização'], ['Cotas', 'Cobrança ou defesa'], ['Ação judicial', 'Sobre deliberação ou conflito']], guia: 'condominio' },
    'leilao': { t: 'Financiamento e leilão', r: 'Parcelas do financiamento em atraso, intimação do Registro de Imóveis ou leilão designado.', alerta: 'Prazos curtos: procure orientação assim que receber a intimação do Registro de Imóveis.', docs: ['Contrato de financiamento', 'Extrato da dívida e das parcelas pagas', 'Intimação do Registro de Imóveis, se houver', 'Edital do leilão, se publicado', 'Matrícula atualizada'], cam: [['Renegociação', 'Com a instituição financeira'], ['Pagamento no prazo', 'Mantém o contrato'], ['Preferência', 'Reaquisição até o segundo leilão'], ['Defesa', 'Quando há irregularidade no procedimento']], guia: 'leilao' }
  };
  const mostrarSit = chave => {
    const s = SIT[chave]; if (!s) return;
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.sit === chave)));
    el('p-titulo').textContent = s.t;
    el('p-resumo').textContent = s.r;
    el('p-alerta').hidden = !s.alerta; el('p-alerta').textContent = s.alerta || '';
    el('p-docs').innerHTML = s.docs.map(d => '<li>' + esc(d) + '</li>').join('');
    el('p-caminhos').innerHTML = s.cam.map(c => '<div><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></div>').join('');
    el('p-zap').href = zap('Olá. Vim pelo site e gostaria de orientação sobre: ' + s.t.toLowerCase() + '.');
    el('p-guia').href = L('/guias/' + s.guia + '/');
  };
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { mostrarSit(c.dataset.sit); if (window.matchMedia('(max-width: 900px)').matches) el('painel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  mostrarSit('sem-escritura');
  el('outra-enviar').addEventListener('click', () => {
    const t = el('outra-txt').value.trim();
    window.open(zap('Olá. Vim pelo site. ' + (t || 'Gostaria de orientação sobre um imóvel.')), '_blank', 'noopener');
  });
}

/* Lista de áreas: busca e filtros */
const q=el('q');
if(q){
 const temas=[...document.querySelectorAll('.tema')],filtros=[...document.querySelectorAll('.filtro')];let grupo='todas';
 const aplicar=()=>{const termos=semAcento(q.value.trim()).split(/\s+/).filter(Boolean);let n=0;
  temas.forEach(t=>{const ok=(grupo==='todas'||t.dataset.grupo===grupo)&&termos.every(x=>semAcento(t.textContent+' '+(t.dataset.busca||'')).includes(x));t.hidden=!ok;if(ok)n++});
  el('contagem').textContent=n===0?'Nenhum tema encontrado.':n===1?'1 tema.':n+' temas.';el('vazio').hidden=n>0;
  filtros.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.grupo===grupo)))};
 filtros.forEach(b=>b.addEventListener('click',()=>{grupo=b.dataset.grupo;aplicar()}));q.addEventListener('input',aplicar);
 el('limpar').addEventListener('click',()=>{grupo='todas';q.value='';aplicar();q.focus()});
 const ler=()=>{const m=location.hash.match(/^#grupo-(.+)/);if(m&&filtros.some(b=>b.dataset.grupo===m[1]))grupo=m[1];aplicar()};
 addEventListener('hashchange',ler);ler();
}

/* Formulário de contato */
if(el('form-contato')){
  const NOMES = { 'sem-escritura': 'Imóvel sem escritura', heranca: 'Inventário e partilha', compra: 'Compra e venda', aluguel: 'Locação', condominio: 'Condomínio', leilao: 'Financiamento e leilão', outro: 'Outro assunto' };
  el('form-contato').addEventListener('submit', e => {
    e.preventDefault();
    const canal = (e.submitter && e.submitter.dataset.canal) || 'whats';
    const assunto = el('c-assunto').value, cidade = el('c-cidade').value.trim(), resumo = el('c-resumo').value.trim();
    const erro = el('c-erro');
    if (!resumo) { erro.textContent = 'Escreva um resumo da situação.'; erro.hidden = false; el('c-resumo').focus(); return; }
    if (!el('c-ok').checked) { erro.textContent = 'Marque a concordância com a política de privacidade.'; erro.hidden = false; el('c-ok').focus(); return; }
    erro.hidden = true;
    const linhas = ['Olá. Vim pelo site.'];
    if (assunto) linhas.push('Assunto: ' + NOMES[assunto]);
    if (cidade) linhas.push('Cidade do imóvel: ' + cidade);
    linhas.push('Situação: ' + resumo);
    const texto = linhas.join('\n');
    if (canal === 'email') location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Contato pelo site' + (assunto ? ' · ' + NOMES[assunto] : '')) + '&body=' + encodeURIComponent(texto);
    else window.open(zap(texto), '_blank', 'noopener');
  });
  const ass=location.hash.slice(1);if(NOMES[ass])el('c-assunto').value=ass;
}
if(el('form-radar')){
  /* Assinatura do Radar */
  el('form-radar').addEventListener('submit', e => {
    e.preventDefault();
    const email = el('radar-email').value.trim(), erro = el('radar-erro');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { erro.textContent = 'Informe um e-mail válido.'; erro.hidden = false; el('radar-email').focus(); return; }
    if (!el('radar-ok').checked) { erro.textContent = 'Marque a concordância para assinar.'; erro.hidden = false; el('radar-ok').focus(); return; }
    erro.hidden = true;
    location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Assinar o Radar imobiliário') + '&body=' + encodeURIComponent('Quero receber o Radar imobiliário neste e-mail: ' + email);
  });
}

/* Simulação do guia de adjudicação de imóvel penhorado */
if(el('adj-credit')){
 const ids=['adj-credit','adj-value','adj-offer'],m=x=>x.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const adj=()=>{const [c,v,o]=ids.map(i=>el(i).valueAsNumber),r=el('adj-result');
  if(![c,v,o].every(x=>Number.isFinite(x)&&x>=0)||v<=0||o<v){r.textContent='Informe valores válidos. A oferta não pode ser menor que a avaliação.';return}
  r.textContent='Diferença a depositar: '+m(Math.max(0,o-c))+' · Saldo do crédito: '+m(Math.max(0,c-o))};
 ids.forEach(i=>el(i).addEventListener('input',adj));adj();
}
})();
