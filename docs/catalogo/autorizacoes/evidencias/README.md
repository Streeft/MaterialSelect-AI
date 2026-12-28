# Evidências de licença — leitura de 23/12/2026

Cópias das páginas oficiais, para cumprir a condição C0 de
[`fontes.md`](../../fontes.md) §2. **Nenhum dado de material foi baixado.** A
leitura foi feita pelo agente, num navegador automatizado e sem login. **O autor
aprovou a Wikidata e os dois itens do JARVIS-DFT em 23/12/2026.**

## O que foi decidido

| Fonte | O que a página oficial diz | Falta | Decisão do autor |
|---|---|---|---|
| **Wikidata** | Dado estruturado (espaços *main*, *property*, *lexeme* e *entity schema*) sob CC0. Texto dos outros espaços sob CC BY-SA 4.0. | Nada. | **Aprovada**, com as condições da §4.2. |
| **JARVIS-DFT 3D**, v11 | CC BY 4.0 na página do item e no registro do DOI. | Decidir como marcar o calculado. | **Aprovada**, só este item e esta versão. |
| **JARVIS-DFT 2D**, v8 | CC BY 4.0 na página do item e no registro do DOI. | Decidir como marcar o calculado. | **Aprovada**, só este item e esta versão. |
| **Materials Project** | **Não lida.** O site bloqueia acesso automático. | Você abrir a página e salvar o PDF. | Sem decisão. |

A aprovação da licença não libera a coleta do JARVIS: antes, falta decidir como marcar
dado **calculado** (D-103, etapa F1).

### Materials Project: o que você precisa fazer

O servidor respondeu 403 e pediu para usar o cliente oficial da API e não raspar o
site. O bloqueio não foi contornado. A cópia do Internet Archive só mostra
"Loading...".

1. Abra <https://next-gen.materialsproject.org/about/terms> no seu navegador.
2. Confira: a licença ainda é CC BY 4.0? O uso comercial é permitido? O pedido de
   avisar o suporte antes de um download grande continua lá?
3. Salve em PDF nesta pasta, como `AAAA-MM-DD-materials-project-terms.pdf`. Antes,
   veja se o PDF não mostra seu nome nem seu e-mail: o repositório é público.
4. Faça o mesmo com <https://next-gen.materialsproject.org/about/cite>.

## Divergência conferida no JARVIS

A API do figshare (`api.figshare.com/v2/articles/…`) devolve a licença **vazia**
nos dois itens, em todas as versões. Não foi tratada como ausência de licença por
três motivos:

- a página pública dos dois itens mostra "CC BY 4.0";
- o DataCite, que registra o DOI, traz `cc-by-4.0` nos dois, no DOI geral e no da
  versão (`api.datacite.org/dois/10.6084/m9.figshare.6815699.v11` e
  `….6815705.v8`);
- a mesma API também devolve licença vazia em itens de outros autores.

Na coleta, a licença deve vir do DataCite, não da API do figshare.

## Alcance no JARVIS

O índice do JARVIS-Tools (<https://pages.nist.gov/jarvis/databases/>) lista também
conjuntos de **outras bases**: Materials Project, AFLOW, OQMD, C2DB, COD,
Alexandria e outras. Eles **não** estão cobertos por estas duas linhas. Cada um
precisa de linha própria.

## Arquivos

| Arquivo | Página | SHA-256 |
|---|---|---|
| [`2026-12-23-cc-by-4.0.pdf`](2026-12-23-cc-by-4.0.pdf) | <https://creativecommons.org/licenses/by/4.0/> | `746a66051f57e5aa4056058d001d70b6cc87698244edaf5b8ca03c3085a315bf` |
| [`2026-12-23-cc0-1.0.pdf`](2026-12-23-cc0-1.0.pdf) | <https://creativecommons.org/publicdomain/zero/1.0/> | `82a038d546fa8323dc269fcb69d3df7f7834c7d70585033ec99b45a935952d32` |
| [`2026-12-23-jarvis-dft-2d-figshare-v8.png`](2026-12-23-jarvis-dft-2d-figshare-v8.png) | <https://doi.org/10.6084/m9.figshare.6815705.v8> | `c5bb5aa743c76466b81ba15d367747cb11a6639e99276e8e906ebe888eb8515d` |
| [`2026-12-23-jarvis-dft-3d-figshare-v11.png`](2026-12-23-jarvis-dft-3d-figshare-v11.png) | <https://doi.org/10.6084/m9.figshare.6815699.v11> | `793a88f8b68441c5c36dcfe2fe2ab53181adcb1ceb55603428ad293640ccfd1b` |
| [`2026-12-23-nist-open-license.pdf`](2026-12-23-nist-open-license.pdf) | <https://www.nist.gov/open/license> | `e28e41539e82c07324d8161d0a7d44b51ec6481b0fa8ba657add47cc08fef760` |
| [`2026-12-23-wikidata-copyright.pdf`](2026-12-23-wikidata-copyright.pdf) | <https://www.wikidata.org/wiki/Wikidata:Copyright> | `d98e5171a2ae8937b309325be758078c7c706d89c5b41f02a5a0fbabfee6bb46` |
| [`2026-12-23-wikidata-licensing.pdf`](2026-12-23-wikidata-licensing.pdf) | <https://www.wikidata.org/wiki/Wikidata:Licensing> | `e4c8ad5d7b82d66de938a9641284ce3985ab8442ae13c9ca9fc0bf3f29348176` |

As páginas da Wikidata estão sob CC BY-SA 4.0 e as da Creative Commons sob CC BY 4.0;
os autores são os citados em cada página. A imagem do figshare tem o aviso de cookies
por cima: nada foi aceito.

## Leitura de 28/12/2026

| Arquivo | O que é | SHA-256 |
|---|---|---|
| [`2026-12-28-mil-hdbk-5j-capa-e-avisos.pdf`](2026-12-28-mil-hdbk-5j-capa-e-avisos.pdf) | Capa do MIL-HDBK-5J e os avisos de cancelamento de 2004 e 2006, do [ASSIST](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=53876). As três páginas trazem *Distribution Statement A*. | `fd70bc9a22a8c315e9e79a087ed5a9baec973c8a8c92661c7761051e61218b1b` |
| [`2026-12-28-datacite-licencas.json`](2026-12-28-datacite-licencas.json) | Licença registrada no DataCite para o alumínio 6061-T651, os aços estruturais e o CORR-DATA. | `18cb46d74f1e52890e1ae06f659f829ba17be6f9e06dfb041e9c8d0dfa10edce` |

O autor aprovou as três fontes e o download do manual em 28/12/2026.
