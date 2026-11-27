# Bilheteria concorrente

Projeto final de Paradigmas de Linguagens de Programação. Enunciado completo no Blackboard.

Os arquivos de `src/` que vocês escrevem já existem, vazios; o `tipos.ts` e o `servidor.ts` vêm prontos. O que vai em cada um está no passo
indicado do enunciado:

| Arquivo | Passo do enunciado |
| :--- | :--- |
| `src/tipos.ts` (pronto) | 1: os tipos |
| `src/regras.ts` | 2: meia-entrada |
| `src/preco.ts` | 3: preço (funcional) |
| `src/dominio.ts` | 4: evento e erros (orientado a objetos) |
| `src/bilheteria.ts` | 5: a venda, onde a concorrência aparece |
| `src/servidor.ts` (pronto) e `src/main.ts` | 6: ligar o servidor |

Não alterem `src/pagamento.ts`, `src/servidor.ts`, `src/bench.ts` nem `testes/`: a correção usa os originais.

Para começar, sigam o `GUIA.md`. Depois dele, os comandos são:

```bash
npm install
npm test          # correção automática: mostra os pontos
npm start         # serviço em http://localhost:3000
npm run bench     # com o serviço no ar: 200 pedidos simultâneos no evento 1, dois por poltrona
```

Exemplo de pedido:

```bash
curl -X POST localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

---

## Preencham (avaliado no vídeo)

**Link do vídeo:** 

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Jamily Alves Rodrigues | Milly56 | `dominio.ts` (Evento e erros OO) e README (perguntas de OO) |
| Lígia Kaylanne Maia | ligiakaylanne | `regras.ts`, `preco.ts`, `main.ts`, perguntas funcionais e benchmark |

### Decisões

1. **Concorrência.** Como vocês garantem que duas pessoas não ficam com a mesma poltrona? Onde estava o
   `await` perigoso?
2. **OO.** O que o `Evento` esconde e por quê? Por que o `reservar` é tudo ou nada? Por que os erros são uma hierarquia de classes?
3. **Funcional.** O que ganhamos com `preco.ts` puro? Como vocês testariam ele sem subir o servidor?
4. **Se fosse em outro paradigma.** Escolham uma das partes e expliquem como ficaria em outro
   paradigma, e se ficaria melhor ou pior.
5. **Concorrente × paralelo.** O Node roda o JavaScript numa linha só: os pedidos de vocês são
   concorrentes, não paralelos. O que mudaria se a venda rodasse em vários núcleos ao mesmo tempo?

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | | | | |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram:

## Perguntas de Programação Funcional

### O que ganhamos com `preco.ts` puro?

As funções de `preco.ts` recebem os dados necessários e retornam um novo resultado, sem modificar pessoas, ingressos ou listas recebidas. Isso torna os cálculos previsíveis: para os mesmos argumentos, o resultado é sempre o mesmo. O módulo pode ser testado diretamente, sem iniciar o servidor ou depender de pagamento e concorrência.

### Como vocês testariam `preco.ts` sem subir o servidor?

Chamaríamos `valorDoIngresso(80)("meia")`, `montarIngressos(100, pessoas, direitoAMeia)` e `calcularTotal(ingressos)` diretamente em testes com dados conhecidos. Também podemos testar `aplicarTaxa(0.1)(100)` e verificar que as listas originais continuam sem alterações.

### Por que foram usadas funções puras, fábricas de funções, `map()` e `reduce()`?

Funções puras evitam efeitos colaterais e tornam o cálculo fácil de compreender e testar. `valorDoIngresso()` e `aplicarTaxa()` são fábricas: recebem uma configuração e retornam uma função pronta para calcular vários valores. `montarIngressos()` usa `map()` para criar um ingresso para cada pessoa preservando a ordem e sem alterar o pedido original. `calcularTotal()` usa `reduce()` para agregar os valores dos ingressos e, em seguida, aplica a taxa de serviço.

*Tabela do benchmark pendente: a implementação completa ainda depende da exportação de `criarBilheteria` em `src/bilheteria.ts`, necessária para iniciar o servidor e obter resultados reais.*

## Perguntas de Orientação a Objetos

### Onde há encapsulamento?

Em `Evento`, os dados do evento e o conjunto de poltronas reservadas são privados. Os getters expõem as informações sem permitir que o código externo altere diretamente a disponibilidade; reservas e liberações passam pelos métodos `reservar` e `liberar`.

### Onde há herança?

Os erros formam a hierarquia `ErroDominio` → `ErroDeNegocio` → `DadosInvalidosErro`, `NaoEncontradoErro`, `PoltronaOcupadaErro` e `PagamentoErro`. Cada erro de negócio herda a mensagem e informa seu status HTTP.

### Onde há polimorfismo ou abstração?

O tratador de erros em `servidor.ts` verifica `instanceof ErroDeNegocio` e responde usando `status` e `message`, sem precisar de um ramo separado para cada classe concreta. A hierarquia abstrai os erros que compartilham esse contrato, enquanto subclasses fornecem statuses distintos.

### Por que usar erros personalizados em vez de `Error` genérico?

As classes identificam a causa do problema e permitem ao servidor distinguir dados inválidos (400), evento inexistente (404), poltrona ocupada (409) e falha no pagamento (502), mantendo mensagens apropriadas sem tratar falhas inesperadas como erros de negócio.

### OO: O que o `Evento` esconde e por quê?

Ele esconde os campos e o conjunto de poltronas reservadas para preservar as regras de capacidade e impedir alterações externas inválidas. Quem usa a classe consulta os getters e altera reservas apenas pelos métodos da própria classe.

### OO: Por que o `reservar` é tudo ou nada?

`reservar` valida a lista inteira — incluindo limites, duplicatas e poltronas já ocupadas — antes de atualizar o conjunto. Assim, se uma poltrona falhar, nenhuma das outras fica reservada parcialmente.

### OO: Por que os erros são uma hierarquia de classes?

A hierarquia reúne erros de negócio sob `ErroDeNegocio`, o que permite ao servidor responder a todos com um único tratamento, usando a mensagem e o status específicos de cada subclasse. Também facilita ao restante do código distinguir uma falha esperada de um erro interno.
