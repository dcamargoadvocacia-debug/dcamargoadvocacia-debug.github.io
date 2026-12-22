/* Interface das calculadoras. As fórmulas ficam em calculos.js. */
(()=>{
const {T,AVISO,parseBR,fmtBR}=window.DC,$=id=>document.getElementById(id);
const id=document.body.dataset.ferramenta;
let active=null,last='',linhas=null;
/* Folha de impressão (PDF): método de cálculo e resultado em destaque de cada simulação */
const FOLHA={
financiamento:[3,'SAC: amortização constante (principal ÷ prazo) somada aos juros sobre o saldo devedor. Price: parcela fixa obtida pela fórmula de anuidade, com juros compostos mensais.'],
reajuste:[0,'Aluguel atual × (1 + índice acumulado ÷ 100).'],
correcao:[0,'Valor original × (1 + índice acumulado ÷ 100).'],
juros:[1,'Simples: principal × (1 + taxa × períodos). Compostos: principal × (1 + taxa) elevado ao número de períodos.'],
multa:[1,'Multa integral × (meses restantes ÷ prazo total do contrato), conforme o critério de proporcionalidade do art. 4º da Lei 8.245/1991.'],
'aluguel-atraso':[3,'Aluguel corrigido pelo índice informado. Multa e juros simples incidem sobre o valor corrigido.'],
'aluguel-dias':[1,'(Aluguel mensal ÷ dias da base contratual) × dias de ocupação.'],
caucao:[0,'Aluguel × número de meses, observado o limite de três meses do art. 38, § 2º, da Lei 8.245/1991.'],
amortizar:[2,'Saldo após o pagamento extraordinário, com nova parcela pela Tabela Price, mantidos a taxa e o prazo restante.'],
metro:[0,'Preço ÷ área informada.']};
const no=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
const montarFolha=()=>{document.querySelector('.folha')?.remove();document.body.classList.toggle('tem-folha',!!linhas);if(!linhas)return;
 const t=active,[p,metodo]=FOLHA[t.id],s=no('div','folha'),topo=no('div','f-topo'),logo=no('img'),id=no('div','f-id'),c=no('div','f-corpo'),pe=no('div','f-pe');
 logo.src=document.querySelector('.topo .logo img').src;logo.alt='DCAMARGO Advocacia';id.append(no('b','','dcamargoadvocacia.com.br'),no('span','','Direito imobiliário e direito público'));topo.append(logo,id);
 const tabela=(titulo,itens,destaque)=>{const b=no('section'),tb=no('table');b.append(no('h2','',titulo),tb);itens.forEach(([k,v],i)=>{const tr=no('tr',i===destaque?'f-dest':'');tr.append(no('td','',k),no('td','',v));tb.append(tr)});return b};
 const campos=[...$('dc-fields').querySelectorAll('input')],texto=(titulo,x)=>{const b=no('section');b.append(no('h2','',titulo),no('p','',x));return b};
 c.append(no('small','','Simulação imobiliária'),no('h1','',t.title),
  tabela('Dados informados',t.fields.map((f,i)=>{const u=/^(.*?)\s*\((R\$|%|m²)\)$/.exec(f.label),v=campos[i].value.trim();return u?[u[1],u[2]==='R$'?'R$ '+v:u[2]==='%'?v+'%':v+' m²']:[f.label,v]})),
  tabela('Resultado',linhas,p),texto('Critério de cálculo',metodo),texto('Observações',t.note+' '+AVISO));
 const e=no('div'),d=no('div');e.append(no('b','','DCAMARGO Advocacia'),no('span','','Claudio Camargo · OAB/SC 64.520'),no('span','','Paraná · Santa Catarina · Rio Grande do Sul'));
 d.append(no('span','','WhatsApp (47) 99955-4408'),no('span','','dcamargoadvocacia@gmail.com'),no('b','','dcamargoadvocacia.com.br'));pe.append(e,d);s.append(topo,c,pe);document.body.append(s)};
const tituloPagina=document.title;
addEventListener('beforeprint',()=>{montarFolha();if(linhas)document.title=active.title.replace(/:/g,'')+' - DCAMARGO Advocacia'});
addEventListener('afterprint',()=>{document.title=tituloPagina;document.querySelector('.folha')?.remove();document.body.classList.remove('tem-folha')});
function calculate(){let t=active;if(!t)return;let rows;try{let inputs=[...$('dc-fields').querySelectorAll('input')];let vazios=t.fields.filter((f,i)=>inputs[i].value.trim()==='');if(vazios.length)throw Error('Para calcular, informe: '+vazios.map(f=>f.label).join('; ')+'.');let vals=inputs.map(x=>parseBR(x.value));let fora=t.fields.find((f,i)=>!Number.isFinite(vals[i])||vals[i]<f.min||vals[i]>f.max);if(fora)throw Error('Confira o valor de “'+fora.label+'”'+(fora.max<1e12?': use um número entre '+fmtBR(fora.min,fora.label)+' e '+fmtBR(fora.max,fora.label)+'.':'.'));rows=t.calc(vals);if(rows.some(r=>/NaN|Infinity|∞/.test(String(r[1]))))throw Error('Resultado fora dos limites de cálculo.'); $('dc-results').replaceChildren(...rows.map(([k,v])=>{let d=document.createElement('div');d.className='dc-result';let a=document.createElement('small'),b=document.createElement('strong');a.textContent=k;b.textContent=v;d.append(a,b);return d}));linhas=rows;last=t.title+'\n'+t.fields.map((f,i)=>f.label+': '+$('dc-fields').querySelectorAll('input')[i].value).join('\n')+'\n'+rows.map(x=>x.join(': ')).join('\n')+'\n'+t.note+'\n'+AVISO;$('dc-copy').disabled=false;$('dc-print').disabled=false;}catch(e){$('dc-results').textContent=e.message;last='';linhas=null;$('dc-copy').disabled=true;$('dc-print').disabled=true;}}
if(id&&$('dc-work')){
 const abrir=()=>{const t=active=T.find(x=>x.id===id),fields=$('dc-fields');if(!t)return;fields.replaceChildren();
  t.fields.forEach((v,i)=>{const l=document.createElement('label'),input=document.createElement('input');input.id='campo-'+i;
   input.type='text';input.inputMode=v.min<0?'text':'decimal';input.autocomplete='off';input.required=true;input.value=v.value===''?'':fmtBR(v.value,v.label);
    input.addEventListener('blur',()=>{const n=parseBR(input.value);if(Number.isFinite(n))input.value=fmtBR(n,v.label)});l.append(document.createTextNode(v.label),input);
   fields.append(l);input.addEventListener('input',calculate)});calculate()};
 $('dc-reset').onclick=abrir;$('dc-print').onclick=async()=>{montarFolha();try{await document.querySelector('.folha img')?.decode()}catch(e){}window.print()};
 $('dc-copy').onclick=async()=>{try{await navigator.clipboard.writeText(last);$('dc-status').textContent='Resultado copiado.'}catch(e){$('dc-status').textContent='Não foi possível copiar. Selecione o texto ou use a impressão.'}};
 abrir();
}
})();
