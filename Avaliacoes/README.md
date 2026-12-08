# Avaliações finais de Física

Esta pasta contém duas avaliações:

- `index.html?serie=2o%20ano`: Física térmica, óptica e ondulatória.
- `index.html?serie=3o%20ano`: eletricidade, magnetismo e física moderna.

Cada avaliação possui 100 afirmações em 50 pares contraditórios. O par só pontua quando as duas respostas estão corretas. As afirmações são embaralhadas e separadas para reduzir respostas por posição.

## Identificação e envio

A avaliação usa diretamente o formulário de identificação do `_shared/simulation-enhancer.js`: senha, turma da planilha, nome, bimestre, e-mail opcional e sugestões opcionais. A lista é carregada pela API protegida das simulações, sem copiar nomes para esta pasta. A série é definida pelo link da avaliação e somente turmas daquela série são aceitas.

A nota é enviada à mesma API de notas usada pelo enhancer, sem indicar bimestre ou coluna fixa para o destino. O bimestre escolhido é enviado separadamente como `bimestreAvaliacao`, registrado no payload original do histórico, para não direcionar a nota ao bloco bimestral. O cabeçalho é `Avaliação Final do 2º ano` ou `Avaliação Final do 3º ano`, conforme a avaliação. O script de notas deve localizar ou criar esse cabeçalho no fim da aba selecionada. O resultado somente é indicado como confirmado quando a API responde com sucesso; se o envio falhar, a nota calculada permanece na tela.

Antes da aplicação, teste com uma aba e um estudante de teste para verificar a implantação ativa e a coluna de destino. Nenhuma alteração no enhancer compartilhado é necessária.
