# Como atualizar o site
Os textos ficam nesta pasta. As páginas publicadas são geradas a partir dela; não edite as páginas geradas.

- `modelo.html`: início, guias, radar, escritório, contato, privacidade e lista de áreas
- `paginas/`: regularização, usucapião, REURB e municípios
- `metadados.json`: títulos e descrições para o Google
- `calculadoras/`: código das calculadoras, **desativadas** desde 22/12/2026. Para reativar: `CALCULADORAS=True` em `gerar.py`, gerar as páginas e recolocar `calculadoras/botao-links.html` em `links/index.html` (antes de "Site do escritório")
- `calculadoras/calculos.js`: fórmulas das calculadoras

Depois de alterar, rode `python3 _fonte/gerar.py`.
