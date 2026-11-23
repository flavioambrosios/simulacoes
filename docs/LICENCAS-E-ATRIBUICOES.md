# Licenças e atribuições — portal escolar

Este inventário descreve as dependências e materiais encontrados no repositório. Não substitui os termos dos titulares nem constitui conclusão jurídica.

## Código e depósito Zenodo

O código do repositório declara MIT em `LICENSE`. O depósito [10.5281/zenodo.20737876](https://doi.org/10.5281/zenodo.20737876) é a versão `v1.0.0` do arquivo Zenodo e declara CC BY 4.0, com criador `flavioambrosios`. Não apresentar as duas declarações como se fossem a mesma licença: confirmar qual licença deve reger futuras versões e atualizar, se necessário, os metadados do Zenodo. Essa atualização externa não foi feita nesta revisão.

## PhET

Páginas HTML do repositório incorporam simulações PhET em iframes. Existem avisos locais CC BY 4.0 e CC BY-NC 4.0, e vários iframes usam URLs `latest`, que não fixam uma versão. Conferir a licença, a versão e o texto de atribuição de cada simulação na [página oficial de licenciamento](https://phet.colorado.edu/en/licensing) antes de redistribuir conteúdo PhET; a licença MIT do repositório não se estende a ele.

Os créditos devem manter a atribuição exigida pelo PhET (incluindo “PhET Interactive Simulations, University of Colorado Boulder” e URL, quando aplicável). A lista de páginas que incorporam PhET pode ser localizada pelos iframes `phet.colorado.edu` no código.

## Questões e figuras do ENEM

O banco compartilhado diferencia itens marcados como oficiais de exercícios autorais semelhantes ao exame. A interface exibe a fonte registrada e encaminha para [provas e gabaritos oficiais do INEP](https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos).

Os recortes e imagens em `_shared/enem-figures/` derivam de cadernos de prova. A origem oficial não basta, por si só, para concluir que cada reprodução pode ser republicada. Verificar e documentar os termos e permissões aplicáveis por item antes da redistribuição; não classificá-los genericamente como domínio público nem sob MIT. Conferir também a fidelidade de transcrições, alternativas, caderno e gabarito.

## Bibliotecas e serviços externos

| Componente | Referência observada | Licença / ação |
|---|---|---|
| Three.js | `three@0.128.0` em cdnjs; `OrbitControls` em jsDelivr | O Three.js r128 declara MIT. Preservar o aviso de copyright/licença se redistribuir os arquivos; confirmar a origem e os termos do arquivo de controles usado. |
| MathJax | `mathjax@3` em jsDelivr | O projeto MathJax declara Apache-2.0. Fixar uma versão exata e registrar o aviso da versão efetivamente servida. |
| Polyfill.io | Script remoto em páginas do átomo de hidrogênio | Registrar origem, versão, licença e necessidade antes de redistribuir ou espelhar. |

As versões servidas por CDNs podem mudar ou deixar de estar disponíveis. Registrar versões exatas, URLs e licenças de cada dependência que venha a ser redistribuída. Os iframes PhET e os demais serviços externos fazem conexões fora do domínio do portal.

## Imagens locais

| Arquivo(s) | Informação disponível | Pendência |
|---|---|---|
| `_shared/enem-figures/*` | Figuras e recortes associados a questões do ENEM; descrições e referências estão no banco e em `_shared/enem-figures/README.md` | Verificar e documentar a permissão/termos de reprodução de cada figura. |
| `Calorimetria/tchuf-stop-30.gif` | O escopo do piloto o descreve como autorizado | Registrar titular, fonte e evidência/termos da autorização. |
| `FotossinteseSolar/FotossinteseGif.gif` | Documentação informa que foi criado pelo autor no PowerPoint | Explicitar os termos de uso e registrar a fonte de elementos incorporados, se houver. |
| `RelatividadeEspecial/photon_inside.gif`, `photon_outside.gif` | Animações locais | Registrar autoria/origem e licença. |

Não reutilizar ou republicar um ativo cuja origem ou autorização não esteja esclarecida. Atualizar este inventário quando a procedência for confirmada.
