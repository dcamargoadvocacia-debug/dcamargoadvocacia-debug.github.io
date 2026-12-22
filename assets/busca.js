/* Página de pesquisa. O índice (busca-indice.js) é gerado a partir do conteúdo do site. */
(()=>{
const E=window.INDICE,el=id=>document.getElementById(id),q=el('global-q'),out=el('global-results'),filtros=el('global-filters');
const norm=x=>window.semAcento(x).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim(),stop=new Set('a o os as de da do das dos em um uma para por que com meu minha meus minhas eu quero posso como nao e se'.split(' '));
const D=E.map(e=>({...e,t:norm(e.titulo),a:norm(e.sinonimos+' '+e.desc),b:norm(e.texto)}));let cat='Todos',limite=12;
function render(){const f=norm(q.value),termos=f.split(' ').filter(x=>x.length>1&&!stop.has(x));
 const r=D.map(e=>({...e,p:termos.reduce((z,w)=>z+(e.t.includes(w)?8:e.a.includes(w)?5:e.b.includes(w)?1:0),0)+(f&&e.t.includes(f)?25:0)+(f&&e.a.includes(f)?20:0)})).filter(e=>(!termos.length||e.p>0)&&(cat==='Todos'||e.cat===cat)).sort((x,y)=>y.p-x.p);
 el('global-count').textContent=r.length?r.length+(r.length===1?' resultado.':' resultados.'):'Nada encontrado. Tente outra palavra ou fale com o escritório.';
 out.replaceChildren(...r.slice(0,limite).map(e=>{const a=document.createElement('a');a.href=window.LINK(e.href);const s=document.createElement('small'),b=document.createElement('strong'),d=document.createElement('span');s.textContent=e.cat;b.textContent=e.titulo;d.textContent=e.desc;a.append(s,b,d);return a}));el('global-more').hidden=r.length<=limite}
for(const c of ['Todos',...new Set(E.map(e=>e.cat))]){const b=document.createElement('button');b.type='button';b.textContent=c;b.setAttribute('aria-pressed',String(c===cat));b.onclick=()=>{cat=c;limite=12;for(const x of filtros.children)x.setAttribute('aria-pressed',String(x===b));render()};filtros.append(b)}
el('global-more').onclick=()=>{limite+=12;render()};q.addEventListener('input',()=>{limite=12;render()});document.querySelector('.global-form').addEventListener('submit',e=>{e.preventDefault();render()});
const ler=()=>{let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}q.value=h.replace(/-/g,' ');render()};addEventListener('hashchange',ler);ler();
})();
