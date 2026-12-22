/* Interface das calculadoras. As fórmulas ficam em calculos.js. */
(()=>{
const {T,docs,AVISO,groups,featured,parseBR,fmtBR}=window.DC,$=id=>document.getElementById(id),norm=window.semAcento,group=t=>groups[t.cat]||t.cat;
const id=document.body.dataset.ferramenta;
let active=null,last='';
function calculate(){let t=active;if(!t)return;let rows;try{if(t.id==='checklist'){let c=[...$('dc-fields').querySelectorAll('input')].filter(x=>x.checked).length;rows=[['Itens conferidos',c+' de '+docs.length],['Progresso',Math.round(c/docs.length*100)+'%']];}else{let inputs=[...$('dc-fields').querySelectorAll('input')];let vazios=t.fields.filter((f,i)=>inputs[i].value.trim()==='');if(vazios.length)throw Error('Para calcular, informe: '+vazios.map(f=>f.label).join('; ')+'.');let vals=inputs.map(x=>parseBR(x.value));let fora=t.fields.find((f,i)=>!Number.isFinite(vals[i])||vals[i]<f.min||vals[i]>f.max);if(fora)throw Error('Confira o valor de “'+fora.label+'”'+(fora.max<1e12?': use um número entre '+fmtBR(fora.min,fora.label)+' e '+fmtBR(fora.max,fora.label)+'.':'.'));rows=t.calc(vals);if(rows.some(r=>/NaN|Infinity|∞/.test(String(r[1]))))throw Error('Resultado fora dos limites de cálculo.');} $('dc-results').replaceChildren(...rows.map(([k,v])=>{let d=document.createElement('div');d.className='dc-result';let a=document.createElement('small'),b=document.createElement('strong');a.textContent=k;b.textContent=v;d.append(a,b);return d}));last=t.title+'\n'+(t.fields?t.fields.map((f,i)=>f.label+': '+$('dc-fields').querySelectorAll('input')[i].value).join('\n')+'\n':'')+rows.map(x=>x.join(': ')).join('\n')+'\n'+t.note+'\n'+AVISO;$('dc-copy').disabled=false;$('dc-print').disabled=false;}catch(e){$('dc-results').textContent=e.message;last='';$('dc-copy').disabled=true;$('dc-print').disabled=true;}}
if(id&&$('dc-work')){
 const abrir=()=>{const t=active=T.find(x=>x.id===id),fields=$('dc-fields');if(!t)return;fields.replaceChildren();fields.classList.toggle('dc-check',id==='checklist');
  (t.fields||docs).forEach((v,i)=>{const l=document.createElement('label'),input=document.createElement('input');input.id='campo-'+i;
   if(id==='checklist'){input.type='checkbox';l.append(input,document.createTextNode(v))}
   else{input.type='text';input.inputMode=v.min<0?'text':'decimal';input.autocomplete='off';input.required=true;input.value=v.value===''?'':fmtBR(v.value,v.label);
    input.addEventListener('blur',()=>{const n=parseBR(input.value);if(Number.isFinite(n))input.value=fmtBR(n,v.label)});l.append(document.createTextNode(v.label),input)}
   fields.append(l);input.addEventListener('input',calculate)});calculate()};
 $('dc-reset').onclick=abrir;$('dc-print').onclick=()=>window.print();
 $('dc-copy').onclick=async()=>{try{await navigator.clipboard.writeText(last);$('dc-status').textContent='Resultado copiado.'}catch(e){$('dc-status').textContent='Não foi possível copiar. Selecione o texto ou use a impressão.'}};
 abrir();
}
if($('dc-list')){
 let filter='Destaques';const tiles=[...$('dc-list').children],cats=['Destaques',...new Set(T.map(group)),'Todas'];
 const list=()=>{const q=norm($('dc-search').value.trim());let n=0;
  for(const a of tiles){const t=T.find(x=>x.id===a.dataset.id),texto=norm(t.title+' '+t.cat+' '+t.desc+' '+group(t)+' '+(t.id==='sero'?'imposto construção inss receita federal':''));
   const ok=(q||filter==='Todas'||(filter==='Destaques'?featured.includes(t.id):group(t)===filter))&&q.split(/[\s-]+/).every(w=>texto.includes(w));a.hidden=!ok;if(ok)n++;
   a.style.order=!q&&filter==='Destaques'?featured.indexOf(t.id):0}
  $('dc-count').textContent=n?n+' '+(q?(n===1?'resultado encontrado':'resultados encontrados'):filter==='Destaques'?'ferramentas em destaque':'ferramentas'):'Nenhuma ferramenta encontrada. Tente outro termo.';
  [...$('dc-filters').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(cats[i]===filter)))};
 for(const c of cats){const b=document.createElement('button');b.type='button';b.textContent=c+(['Destaques','Todas'].includes(c)?'':' · '+T.filter(t=>group(t)===c).length);b.onclick=()=>{filter=c;$('dc-search').value='';list()};$('dc-filters').append(b)}
 $('dc-search').addEventListener('input',list);
 const ler=()=>{let h=location.hash.slice(1),m=h.match(/^(categoria|busca)-(.+)/);if(m){filter=m[1]==='categoria'&&cats.find(c=>window.SLUG(c)===m[2])||'Todas';$('dc-search').value=m[1]==='busca'?m[2].replace(/-/g,' '):''}list();if(m)$('dc-catalog').scrollIntoView({block:'start'})};
 addEventListener('hashchange',ler);ler();
}
})();
