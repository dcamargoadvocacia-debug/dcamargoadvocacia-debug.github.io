#!/usr/bin/env python3
"""Gera as páginas do site a partir de _fonte/.
Uso: python3 _fonte/gerar.py            (site)
     python3 _fonte/gerar.py --previa DIR (cópia com endereços relativos)
Precisa de Python com beautifulsoup4 e de Node."""
import copy,datetime,hashlib,html,json,pathlib,re,shutil,subprocess,sys
from bs4 import BeautifulSoup as B
F=pathlib.Path(__file__).resolve().parent; R=F.parent; SITE='https://dcamargoadvocacia.com.br'
PREVIA=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 and sys.argv[1]=='--previa' else None
OUT=PREVIA or R; HOJE=datetime.date.today().isoformat(); e=html.escape
lê=lambda n:(F/n).read_text(encoding='utf8')
M=json.loads(lê('metadados.json')); SIN=json.loads(lê('sinonimos.json')); doc=B(lê('modelo.html'),'html.parser')
DC=json.loads(subprocess.check_output(['node','-e',"require('%s');const d=globalThis.DC;console.log(JSON.stringify({T:d.T.map(({id,cat,title,desc,note})=>({id,cat,title,desc,note,grupo:d.groups[cat]||cat})),AVISO:d.AVISO}))"%(R/'assets/calculos.js').as_posix()]))
T={t['id']:t for t in DC['T']}
slug=lambda s:re.sub(r'[^a-z0-9]+','-',__import__('unicodedata').normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
ver=lambda n:hashlib.md5((R/'assets'/n).read_bytes()).hexdigest()[:8]

def rota(h):
    """Converte os endereços antigos do modelo (#areas/grupo/x) nos novos."""
    from urllib.parse import unquote
    if not h.startswith('#') or h.startswith('#i-') or h in('#','#conteudo'): return h
    p=unquote(h[1:]).split('/')
    if p[0]=='areas': return '/areas/#grupo-'+p[2] if p[1:2]==['grupo'] else '/areas/'+p[1]+'/'
    if p[0]=='ferramentas': return '/ferramentas/#%s-%s'%(p[1],slug(p[2]))
    if p[0]=='contato': return '/contato/#'+p[1]
    if p[0]=='busca': return '/busca/'+('#'+slug(p[1]) if len(p)>1 else '')
    raise ValueError(h)
for a in doc.find_all('a',href=True): a['href']=rota(a['href'])

pag={d['data-pagina']:d for d in doc.find_all(attrs={'data-pagina':True})}
miolo=lambda k:''.join(str(x) for x in pag[k].contents)
corpo=doc.body; antes=[]; depois=[]; alvo=antes
for x in list(corpo.children):
    if getattr(x,'name',None)=='main': alvo=depois; continue
    alvo.append(str(x))
antes=''.join(antes); depois=''.join(depois)
org=json.loads(doc.find('script',type='application/ld+json').string)
icone=lambda i:f'<svg aria-hidden="true"><use href="#{i}"></use></svg>'
ZAP='https://wa.me/5547999554408?text='
zap=lambda t:e(ZAP+__import__('urllib.parse').parse.quote('Olá. Vim pelo site e gostaria de orientação sobre: '+t+'.'))
USADOS={}
def escreve(p,sec,titulo,desc,conteudo,trilha=(),scripts=(),attrs='',indexa=True):
    if len(desc)>165: desc=desc[:160].rsplit(' ',1)[0].rstrip(' ,;:')+'…'
    url=SITE+p; ld=[org] if p=='/' else [{'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i+1,'name':n,'item':SITE+u} for i,(n,u) in enumerate([('Início','/')]+list(trilha))]}]
    og=titulo.split(' · ')[0] if p!='/' else titulo
    ant=antes.replace(f'data-sec="{sec}"',f'data-sec="{sec}" aria-current="page"',1)
    js=''.join(f'<script defer src="/assets/{s}?v={ver(s) if (R/"assets"/s).exists() else HOJE}"></script>\n' for s in ['site.js',*scripts])
    t=f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width,initial-scale=1" name="viewport"/>
<title>{e(titulo)}</title>
<meta content="{e(desc)}" name="description"/>
{'' if indexa else '<meta content="noindex" name="robots"/>'}
<link href="{url}" rel="canonical"/>
<meta content="#0E0E0E" name="theme-color"/>
<meta content="website" property="og:type"/><meta content="pt_BR" property="og:locale"/><meta content="DCAMARGO Advocacia" property="og:site_name"/>
<meta content="{e(og)}" property="og:title"/><meta content="{e(desc)}" property="og:description"/><meta content="{url}" property="og:url"/>
<meta content="{SITE}/assets/og.jpg" property="og:image"/><meta content="1200" property="og:image:width"/><meta content="630" property="og:image:height"/><meta content="DCAMARGO Advocacia: direito imobiliário" property="og:image:alt"/>
<meta content="summary_large_image" name="twitter:card"/>
<link href="/favicon.svg" rel="icon" type="image/svg+xml"/>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Raleway:wght@300;400;500;600&amp;display=swap" rel="stylesheet"/>
<link href="/assets/site.css?v={ver('site.css')}" rel="stylesheet"/>
{''.join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False)+'</script>' for x in ld)}
</head>
<body data-pagina="{sec if p!='/' else 'inicio'}"{attrs}>{ant}<main id="conteudo">
{conteudo}
</main>{depois}
{js}<script defer src="https://vlibras.gov.br/app/vlibras-plugin.js"></script>
<script>window.addEventListener('load',()=>{{try{{new window.VLibras.Widget('https://vlibras.gov.br/app');}}catch(e){{}}}});</script>
</body>
</html>
'''
    if PREVIA:
        base='../'*(p.count('/')-1) or './'
        def rel(m):
            u=m.group(2)
            if u.startswith('assets/') or u=='favicon.svg': return m.group(1)+base+re.sub(r'\?v=.*','',u)+'"'
            c,_,h=u.partition('#'); return m.group(1)+base+c+'index.html'+('#'+h if h else '')+'"'
        t=re.sub(r'((?:href|src)=")/(?!/)([^"]*)"',rel,t).replace('<html lang="pt-BR">',f'<html lang="pt-BR" data-base="{base}">')
        t=t.replace('<meta charset="utf-8"/>','<meta charset="utf-8"/>\n<meta content="noindex" name="robots"/>',1)
    d=OUT/p.strip('/'); d.mkdir(parents=True,exist_ok=True); (d/'index.html').write_text(t,encoding='utf8'); USADOS[p]=indexa

def topo(h1,sub,trilha):
    tr=''.join(f'<span aria-hidden="true">/</span>'+(f'<a href="{u}">{e(n)}</a>' if i<len(trilha)-1 else f'<span>{e(n)}</span>') for i,(n,u) in enumerate(trilha))
    return f'<section class="pagina-topo"><div class="wrap"><nav aria-label="Você está em" class="trilha"><a href="/">Início</a>{tr}</nav><h1 tabindex="-1">{e(h1)}</h1>'+(f'<p class="sub">{e(sub)}</p>' if sub else '')+'</div></section>'
def lateral(assunto,links,titulo='Leia também'):
    return f'<aside class="lateral"><div class="cta-caso"><b>Atendimento</b><p>Envie um resumo do caso. Os documentos podem ser encaminhados posteriormente.</p><a class="botao" href="{zap(assunto)}" rel="noopener" target="_blank">{icone("i-whats")}Contato pelo WhatsApp</a><a class="link" href="/contato/">Outras formas de contato</a></div>'+(f'<div class="outros"><b>{titulo}</b>'+''.join(f'<a href="{u}">{e(n)}</a>' for n,u in links)+'</div>' if links else '')+'</aside>'
artigo=lambda c,l:f'<section class="band" style="padding-top:56px"><div class="wrap artigo-grade"><article class="artigo">{c}</article>{l}</div></section>'
def ferr(*ids): return [(T[i]['title'] if i in T else 'Documentos imobiliários','/ferramentas/'+i+'/') for i in ids]

# ---------- páginas que já existiam ----------
sm=lambda p:(M[p]['titulo'],M[p]['descricao'])
escreve('/','inicio','DCAMARGO Advocacia · Regularização de imóveis e direito público no Sul do Brasil','Regularização de imóveis, usucapião, REURB, contratos e inventário. Assessoria a municípios e entidades no Paraná, em Santa Catarina e no Rio Grande do Sul.',miolo('inicio'))
for k,n in [('guias','Guias'),('radar','Radar imobiliário'),('escritorio','O escritório'),('contato','Contato'),('privacidade','Política de privacidade')]:
    escreve(f'/{k}/',k,*sm(f'/{k}/'),miolo(k),[(n,f'/{k}/')])
guias={k.split('/')[1]:pag[k].h1.text.strip() for k in pag if k.startswith('guia/')}
for g,h in guias.items():
    escreve(f'/guias/{g}/','guias',*sm(f'/guias/{g}/'),miolo('guia/'+g),[('Guias','/guias/'),(h,f'/guias/{g}/')])

# ---------- áreas ----------
TITULOS={}
GR={'regularizacao':'Regularização de imóveis','contratos':'Contratos imobiliários','patrimonio':'Patrimônio e sucessões','condominios':'Condomínios','territorio':'Urbanismo e imóveis rurais','institucional':'Municípios e OSCs'}
FG={'regularizacao':('documentos','usucapiao-custo','registro'),'contratos':('aquisicao','itbi','documentos'),'patrimonio':('inventario','itcmd-sc','partilha'),'condominios':('debito','rateio'),'territorio':('potencial','regularizar-obra','itr'),'institucional':('outorga','potencial')}
temas=pag['areas'].find_all('details',class_='tema'); nome={t['id']:t.strong.text.strip() for t in temas}
COMPLETAS={
 'usucapiao':('usucapiao.html','Usucapião extrajudicial e judicial','Reconhecimento da propriedade pela posse prolongada. Atuação no Paraná, em Santa Catarina e no Rio Grande do Sul.','Usucapião extrajudicial e judicial · DCAMARGO Advocacia','Requisitos da usucapião, procedimento no Registro de Imóveis, provas da posse e via judicial. Atuação nos três estados do Sul.','usucapião',[('Guia: prazos e modalidades','/guias/usucapiao/'),('Regularização de imóveis','/regularizacao-de-imoveis/'),('Custos da usucapião extrajudicial','/ferramentas/usucapiao-custo/')]),
 'reurb':('reurb.html','Regularização Fundiária Urbana (REURB)','Assessoria a moradores, associações e proprietários de núcleos urbanos informais.','REURB: Regularização Fundiária Urbana · DCAMARGO Advocacia','Regularização de núcleos urbanos informais: REURB-S e REURB-E, legitimados, etapas, e documentos. Atuação nos três estados do Sul.','REURB',[('Para municípios e OSCs','/areas/institucional/'),('Regularização de imóveis','/regularizacao-de-imoveis/'),('Radar: a data limite da legitimação fundiária','/radar/nota-reurb/')]),
 'institucional':('institucional.html','Municípios e entidades','Assessoria jurídica ao setor público e às organizações da sociedade civil.','Assessoria a municípios e entidades · DCAMARGO Advocacia','Apoio jurídico a prefeituras e OSCs: REURB, gestão de imóveis públicos, habitação, desapropriação e parcerias da Lei 13.019/2014.','assessoria a município ou OSC',[('Municípios','/municipios/'),('Entidades','/entidades/'),('Criação de ZEIS','/municipios/zeis/')])}
ix=copy.copy(pag['areas'])
for t in ix.find_all('details',class_='tema'):
    t['data-busca']=SIN.get(t['id'],'')
    t.div.append(B(f'<p class="rel"><a class="link ouroe" href="/areas/{t["id"]}/">Saiba mais sobre {e(nome[t["id"]])}</a></p>','html.parser'))
ix.find(id='contagem').string=f'{len(temas)} temas.'
escreve('/areas/','areas',*sm('/areas/'),''.join(map(str,ix.contents)),[('Áreas de atuação','/areas/')])
for t in temas:
    i=t['id']; g=t['data-grupo']; p=f'/areas/{i}/'; tr=[('Áreas de atuação','/areas/'),(nome[i],p)]
    if i in COMPLETAS:
        arq,h1,sub,ti,de,ass,li=COMPLETAS[i]; escreve(p,'areas',ti,de,topo(h1,sub,tr)+artigo(lê('paginas/'+arq),lateral(ass,li)),tr); continue
    pop=t.find(class_='popular').text+'. ' if t.find(class_='popular') else ''; d=copy.copy(t.div); ps=d.find_all('p',recursive=False); intro=ps[0].text.strip(); rel=[(a.text.strip(),a['href']) for a in d.select('.rel a')]
    c=f'<p class="lead">{e(pop+intro)}</p>'
    if d.ul: c+='<h2>Escopo da atuação</h2>'+str(d.ul)
    c+='<h2>Atendimento</h2><ol><li>Relato do caso, com indicação do município do imóvel.</li><li>Envio dos documentos disponíveis.</li><li>Análise jurídica e apresentação das medidas possíveis, com etapas, custos e riscos.</li></ol>'
    if rel: c+='<h2>Leitura complementar</h2><ul>'+''.join(f'<li><a class="link ouroe" href="{u}">{e(n)}</a></li>' for n,u in rel)+'</ul>'
    c+='<h2>Calculadoras e documentos</h2><ul>'+''.join(f'<li><a class="link ouroe" href="{u}">{e(n)}</a></li>' for n,u in ferr(*FG[g]))+'</ul><p class="aviso">Conteúdo informativo. A orientação jurídica depende da análise das circunstâncias e dos documentos de cada caso.</p>'
    outros=[x['id'] for x in temas if x['data-grupo']==g]; k=outros.index(i); viz=[outros[(k+n)%len(outros)] for n in range(1,min(5,len(outros)))]
    escreve(p,'areas',M[p]['titulo'],(pop+intro) if pop else M[p]['descricao'],topo(nome[i],GR[g],tr)+artigo(c,lateral(nome[i],[(nome[v],f'/areas/{v}/') for v in viz],'Temas relacionados')),tr)
# ---------- setor público e entidades ----------
sys.path.insert(0,str(F/'paginas')); sys.dont_write_bytecode=True
from publico import MUNICIPIOS,ENTIDADES
ul=lambda x:'<ul>'+''.join(f'<li>{e(i)}</li>' for i in x)+'</ul>'
PUB=[('municipios','Municípios',MUNICIPIOS,'Regularização fundiária, planejamento urbano, território e patrimônio imobiliário público.','Assessoria jurídica a municípios: ZEIS, REURB, plano diretor, imóveis públicos, áreas de risco e desapropriação. Atuação nos três estados do Sul.','A assessoria reúne os temas em que o direito imobiliário e o direito público se encontram. O trabalho complementa a procuradoria e as equipes técnicas, com pareceres, minutas e orientação de procedimentos.'),
 ('entidades','Entidades',ENTIDADES,'Organização institucional, patrimônio e parcerias com o Poder Público.','Assessoria jurídica a associações e OSCs: estatuto, sede, imunidade, parcerias, chamamento público e prestação de contas. Atuação nos três estados do Sul.','Associações, fundações e demais organizações da sociedade civil contam com orientação para organizar documentos, proteger o patrimônio e conduzir parcerias com o Poder Público.')]
for k,n,tm,sub,de,ab in PUB:
    base=[('Municípios e entidades','/areas/institucional/'),(n,f'/{k}/')]; c=f'<p class="lead" style="max-width:48rem">{e(ab)}</p>'
    for g in dict.fromkeys(v[0] for v in tm.values()):
        c+=f'<h2 class="pub-h">{e(g)}</h2><div class="lista-guias">'+''.join(f'<a href="/{k}/{i}/"><b>{e(v[1])}</b><span>{e(v[2])}</span></a>' for i,v in tm.items() if v[0]==g)+'</div>'
    escreve(f'/{k}/','areas',f'{n}: assessoria jurídica · DCAMARGO Advocacia',de,topo(n,sub,base)+f'<section class="band"><div class="wrap">{c}<p style="margin-top:36px"><a class="botao" href="{zap("assessoria a "+n.lower())}" rel="noopener" target="_blank">{icone("i-whats")}Contato pelo WhatsApp</a></p><p class="aviso">Conteúdo informativo. A orientação jurídica depende da análise de cada situação.</p></div></section>',base)
    for i,(g,t1,s1,ld,hi,at,po,dc,bl) in tm.items():
        pp=f'/{k}/{i}/'; t2=base+[(t1,pp)]; viz=[(v[1],f'/{k}/{j}/') for j,v in tm.items() if v[0]==g and j!=i] or [(v[1],f'/{k}/{j}/') for j,v in tm.items() if j!=i][:4]
        c=f'<p class="lead">{e(ld)}</p><h2>Situações mais comuns</h2>{ul(hi)}<h2>Escopo da atuação</h2>{ul(at)}<h2>O que a legislação prevê</h2>{ul(po)}<div class="caixa-docs"><h2>Documentos para a análise inicial</h2>{ul(dc)}</div><p class="aviso">Base legal: {e(bl)}. Conteúdo informativo. A orientação jurídica depende da análise de cada situação.</p>'
        escreve(pp,'areas',f'{t1} · {n} · DCAMARGO Advocacia',f'{s1} Atuação no Paraná, em Santa Catarina e no Rio Grande do Sul.',topo(t1,s1,t2)+artigo(c,lateral(t1,viz+[('Todos os temas: '+n,f'/{k}/')],'Temas relacionados')),t2)
p='/regularizacao-de-imoveis/'; tr=[('Regularização de imóveis',p)]
escreve(p,'areas','Regularização de imóveis no Sul do Brasil · DCAMARGO Advocacia','Regularização de imóvel sem escritura, construção não averbada e loteamento irregular. Atuação no Paraná, em Santa Catarina e no Rio Grande do Sul.',topo('Regularização de imóveis','Análise da matrícula, dos títulos e da posse para definir a via extrajudicial, administrativa ou judicial.',tr)+artigo(lê('paginas/regularizacao.html'),lateral('regularização de imóvel',[('Usucapião','/areas/usucapiao/'),('REURB','/areas/reurb/'),('Guia: imóvel sem escritura','/guias/sem-escritura/'),('Custos de regularização de obra','/ferramentas/regularizar-obra/')])),tr)

# ---------- radar ----------
notas=pag['radar'].find_all('article',class_='nota-radar')
for n in notas:
    i=n['id']; h=n.h2.text.strip(); p=f'/radar/{i}/'; tr=[('Radar imobiliário','/radar/'),(h,p)]; bl=n.find_all('div',recursive=False)[1]
    c=''.join(str(x) for x in bl.contents if getattr(x,'name',None)!='h2')
    escreve(p,'radar',*sm(p),topo(h,n.small.text+' · '+n.span.text,tr)+artigo(c+'<p class="aviso">Conteúdo informativo. A orientação jurídica depende da análise das circunstâncias e dos documentos de cada caso.</p>',lateral(h,[(o.h2.text.strip(),f'/radar/{o["id"]}/') for o in notas if o is not n][:4],'Outras notas')),tr)

# ---------- calculadoras ----------
fe=pag['ferramentas']; docs=str(fe.find(id='documentos'))
cat=copy.copy(fe); cat.find(id='documentos').decompose(); cat.find(id='dc-work').decompose(); cat.find(id='dc-back').decompose()
for t in T.values(): cat.find(id='dc-list').append(B(f'<a class="dc-tile" data-id="{t["id"]}" href="/ferramentas/{t["id"]}/"><strong>{e(t["title"])}</strong><span>{e(t["desc"])}</span><span class="dc-arrow" aria-hidden="true">›</span></a>','html.parser'))
cat.find(class_='dc-tools').insert_after(B('<section class="band areia"><div class="wrap"><h2>Documentos imobiliários</h2><p style="margin:12px 0 18px">Finalidade, órgão emissor e validade dos principais documentos.</p><a class="link ouroe" href="/ferramentas/documentos/">Consultar os documentos</a></div></section>','html.parser'))
JS=('calculos.js','ferramentas.js'); fdiv=lambda x:f'<div data-pagina="ferramentas">{x}</div>'
escreve('/ferramentas/','ferramentas',*sm('/ferramentas/'),fdiv(''.join(map(str,cat.contents))),[('Ferramentas','/ferramentas/')],JS)
tr=[('Ferramentas','/ferramentas/'),('Documentos imobiliários','/ferramentas/documentos/')]
escreve('/ferramentas/documentos/','ferramentas',*sm('/ferramentas/documentos/'),topo('Documentos imobiliários','Finalidade, órgão emissor e validade dos principais documentos.',tr)+docs,tr)
w=copy.copy(fe.find(id='dc-work')); del w['hidden']
for i in('dc-cat','dc-title','dc-desc'): w.find(id=i).decompose()
for t in T.values():
    p=f'/ferramentas/{t["id"]}/'; tr=[('Ferramentas','/ferramentas/'),(t['title'],p)]; x=copy.copy(w); x.find(id='dc-note').string=t['note']+' '+DC['AVISO']
    if t['id'].startswith('reforma-'): x.find(id='dc-note').append(B(' <a href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214compilado.htm" rel="noopener noreferrer" target="_blank">Consulte a LC 214/2025 atualizada.</a> <a href="https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/entenda" rel="noopener noreferrer" target="_blank">Cronograma: 2026 teste, 2027–2032 transição, 2033 regime integral.</a>','html.parser'))
    par=[o for o in T.values() if o['grupo']==t['grupo'] and o is not t][:6]
    m=(f'{t["title"]} · calculadora · DCAMARGO Advocacia',f'{t["desc"]} Calculadora gratuita, sem cadastro. {t["note"]}'[:158].rsplit(' ',1)[0]+'…')
    escreve(p,'ferramentas',*m,fdiv(topo(t['title'],t['desc'],tr)+f'<section class="band dc-tools"><div class="wrap"><a class="dc-back" href="/ferramentas/">‹ Todas as calculadoras</a>{x}<p class="dc-note">As simulações não constituem parecer jurídico, avaliação imobiliária ou cálculo tributário oficial. Confira os parâmetros com os órgãos competentes e os documentos do caso.</p></div></section><section class="band areia"><div class="wrap"><h2>Simulações relacionadas</h2><ul class="dc-links">'+''.join(f'<li><a class="link ouroe" href="/ferramentas/{o["id"]}/">{e(o["title"])}</a></li>' for o in par)+f'</ul><p style="margin-top:28px"><a class="botao" href="{zap(t["title"])}" rel="noopener" target="_blank">{icone("i-whats")}Contato pelo WhatsApp</a></p></div></section>'),tr,JS,f' data-ferramenta="{t["id"]}"')

# ---------- pesquisa ----------
I=[]; tx=lambda h:re.sub(r'\s+',' ',B(h,'html.parser').get_text(' ')).strip()
def ind(ti,de,hr,ca,si='',te=''): I.append(dict(titulo=ti,desc=de,href=hr,cat=ca,sinonimos=si,texto=te))
ind('Regularização de imóveis','Imóvel sem escritura, construção não averbada e terreno irregular.','/regularizacao-de-imoveis/','Áreas de atuação','casa sem escritura sem documento regularizar terreno contrato de gaveta',tx(lê('paginas/regularizacao.html')))
for t in temas:
    pop=t.find(class_='popular'); i=t['id']; ind(nome[i],pop.text if pop else t.div.p.text,f'/areas/{i}/','Áreas de atuação',SIN.get(i,''),tx(lê('paginas/'+COMPLETAS[i][0])) if i in COMPLETAS else tx(str(t)))
for k,n,tm,sub,de,ab in PUB:
    ind(n,sub,f'/{k}/',n,'setor publico prefeitura gestor publico' if k=='municipios' else 'osc ong associacao terceiro setor mrosc',ab)
    for i,v in tm.items(): ind(v[1],v[2],f'/{k}/{i}/',n,{'zeis':'zona especial de interesse social zeis','parcerias':'mrosc termo de fomento colaboracao','areas-de-risco':'enchente encosta app'}.get(i,''),v[3]+' '+' '.join(v[4]+v[5]+v[6]))
for g,h in guias.items():
    s=pag['guia/'+g].find(class_='sub') or pag['guia/'+g].find(class_='lead'); ind(h,s.text.strip() if s else '',f'/guias/{g}/','Guias',SIN.get(g,''),tx(miolo('guia/'+g)))
for t in T.values(): ind(t['title'],t['desc'],f'/ferramentas/{t["id"]}/','Calculadoras','imposto da obra construir casa' if re.search('sero|inss|iss|cub|sinapi',t['title'],re.I) else 'cancelar compra desistir apartamento dinheiro de volta' if 'distrato' in t['title'].lower() else '')
for d in fe.find(id='documentos').find_all('details'): ind(d.summary.text,d.p.text,'/ferramentas/documentos/','Documentos','validade prazo onde conseguir')
for n in notas: ind(n.h2.text.strip(),n.p.text,f'/radar/{n["id"]}/','Radar')
for d in pag['inicio'].select('.faq details'): ind(d.summary.text,d.p.text,'/','Dúvidas frequentes')
indice='/* Gerado por _fonte/gerar.py */\nwindow.INDICE='+json.dumps(I,ensure_ascii=False)+';\n'
(R/'assets/busca-indice.js').write_text(indice,encoding='utf8')
escreve('/busca/','busca','Pesquisa · DCAMARGO Advocacia','Pesquise áreas, guias, calculadoras e documentos no site da DCAMARGO Advocacia.',miolo('busca'),[('Pesquisa','/busca/')],('busca-indice.js','busca.js'),indexa=False)

if PREVIA:
    shutil.copytree(R/'assets',OUT/'assets',dirs_exist_ok=True); shutil.copy(R/'favicon.svg',OUT)
else:
    (R/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{SITE}{p}</loc><lastmod>{HOJE}</lastmod></url>\n' for p,i in USADOS.items() if i)+'</urlset>\n',encoding='utf8')
print(len(USADOS),'páginas')
