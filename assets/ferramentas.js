/* Interface das calculadoras. As fórmulas ficam em calculos.js. */
(()=>{
const {T,AVISO,parseBR,fmtBR}=window.DC,$=id=>document.getElementById(id);
const id=document.body.dataset.ferramenta;
let active=null,last='';
function calculate(){let t=active;if(!t)return;let rows;try{let inputs=[...$('dc-fields').querySelectorAll('input')];let vazios=t.fields.filter((f,i)=>inputs[i].value.trim()==='');if(vazios.length)throw Error('Para calcular, informe: '+vazios.map(f=>f.label).join('; ')+'.');let vals=inputs.map(x=>parseBR(x.value));let fora=t.fields.find((f,i)=>!Number.isFinite(vals[i])||vals[i]<f.min||vals[i]>f.max);if(fora)throw Error('Confira o valor de “'+fora.label+'”'+(fora.max<1e12?': use um número entre '+fmtBR(fora.min,fora.label)+' e '+fmtBR(fora.max,fora.label)+'.':'.'));rows=t.calc(vals);if(rows.some(r=>/NaN|Infinity|∞/.test(String(r[1]))))throw Error('Resultado fora dos limites de cálculo.'); $('dc-results').replaceChildren(...rows.map(([k,v])=>{let d=document.createElement('div');d.className='dc-result';let a=document.createElement('small'),b=document.createElement('strong');a.textContent=k;b.textContent=v;d.append(a,b);return d}));last=t.title+'\n'+t.fields.map((f,i)=>f.label+': '+$('dc-fields').querySelectorAll('input')[i].value).join('\n')+'\n'+rows.map(x=>x.join(': ')).join('\n')+'\n'+t.note+'\n'+AVISO;$('dc-copy').disabled=false;$('dc-print').disabled=false;}catch(e){$('dc-results').textContent=e.message;last='';$('dc-copy').disabled=true;$('dc-print').disabled=true;}}
if(id&&$('dc-work')){
 const abrir=()=>{const t=active=T.find(x=>x.id===id),fields=$('dc-fields');if(!t)return;fields.replaceChildren();
  t.fields.forEach((v,i)=>{const l=document.createElement('label'),input=document.createElement('input');input.id='campo-'+i;
   input.type='text';input.inputMode=v.min<0?'text':'decimal';input.autocomplete='off';input.required=true;input.value=v.value===''?'':fmtBR(v.value,v.label);
    input.addEventListener('blur',()=>{const n=parseBR(input.value);if(Number.isFinite(n))input.value=fmtBR(n,v.label)});l.append(document.createTextNode(v.label),input);
   fields.append(l);input.addEventListener('input',calculate)});calculate()};
 $('dc-reset').onclick=abrir;$('dc-print').onclick=()=>window.print();
 $('dc-copy').onclick=async()=>{try{await navigator.clipboard.writeText(last);$('dc-status').textContent='Resultado copiado.'}catch(e){$('dc-status').textContent='Não foi possível copiar. Selecione o texto ou use a impressão.'}};
 abrir();
}
})();
