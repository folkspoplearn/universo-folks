# Conteúdo do Empresarial ("Para o trabalho")

| Arquivo | O que é |
|---|---|
| `folks-content-empresarial.json` | Os 17 planetas do Empresarial: cursos, capítulos, aulas, práticas e certificação. Já conferido com o `packages/content-ingest` da `main` (0 erros). |
| `LEIAME.md` | O que mudou em cada lote e os formatos novos que o app ainda precisa renderizar. |

Os personagens usados nas cenas e conversas (`who`/`character`) são os mesmos 9 do elenco, cujos SVGs estão em `conteudo/personagens/` (PR #2).

## Como conferir antes de importar
```bash
npm --prefix packages/content-ingest run build
node -e "const I=require('./packages/content-ingest/dist');const r=I.ingest({content:require('./conteudo/empresarial/folks-content-empresarial.json')});console.log('erros',r.errors,'avisos',r.warnings)"
```
Os avisos (995) são os widgets, as metodologias e os simuladores que ainda faltam no app. A lista está no `LEIAME.md`.
