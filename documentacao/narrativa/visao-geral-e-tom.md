# Visão Geral Narrativa e Tom do Jogo

Este documento é o ponto de partida para escrever ou revisar **diálogos, nomes de chamados e arcos de história** do projeto. Antes de escrever qualquer cena nova, leia este guia e a ficha individual de cada personagem participante em [`./personagens/`](./personagens/).

---

## 1. Premissa e Ambientação

- **Gênero / Tom:** Comédia de escritório e cotidiano de suporte/TI.
- **Abordagem dos puzzles:** Os mini-jogos (girar peças, sequências de cores, espelhamento de matrizes) são tratados com naturalidade dentro do universo como **chamados comuns de trabalho**. Evitar "tecnês" exagerado ou explicações pseudo-científicas longas (ex.: *"banco de dados milenar"*, *"restauração lógica do HD"*).
- **Progressão de mundo (Planejado):** O jogo começa na **Logicompany** (pequena empresa que passou por cortes de gastos recentemente). No futuro, o protagonista poderá evoluir de cargo ou migrar para outras empresas.

---

## 2. Regras Invariáveis (Regras de Ouro)

1. **Protagonista anônimo e sem gênero:**
   - Em **nenhum momento** o personagem do jogador revela seu nome ou seu gênero (piada interna contínua da narrativa).
   - Evitar vocativos com marcação de gênero (*"vindo(a)"*, *"prontinho(a)"*, *"querido(a)"*, *"sozinho(a)"*, *"estagiário(a)"*). Preferir construções naturalmente neutras (*"essa pessoa"*, *"novato"* só se impessoal, ou termos neutros como *"meu bem"*, *"meu anjo"*, *"você"*).
2. **Ritmo de chat curto:**
   - Os diálogos acontecem em formato de mensageiro corporativo com pausa de digitação.
   - Manter **1 a 2 frases curtas por balão** sempre que possível, deixando o texto humano e ágil.
3. **Voz do Painel de Chamados (`story.stages.*.description`):**
   - A descrição de cada chamado no Painel aparece dentro de um balão com a foto e o nome da **Malu** — portanto, deve soar sempre como um recado dela, nunca como um relatório técnico impessoal.

---

## 3. Índice de Personagens

| Personagem | ID (`characters.js`) | Papel na Logicompany | Ficha |
| :--- | :--- | :--- | :--- |
| **Malu** | `assistant` | Assistente geral / suporte social | [malu.md](./personagens/malu.md) |
| **Sérgio W.** | `manager` | Chefe / CEO do departamento | [sergio-w.md](./personagens/sergio-w.md) |
| **Dra. Helena** | `taskGiver01` | Cliente / Pesquisadora | [dra-helena.md](./personagens/dra-helena.md) |
| **Rardi** | `formerITguyName` *(referenciado)* | Ex-TI (demitido no corte de gastos) | [rardi.md](./personagens/rardi.md) |
| **Tipster Bot** | `tipster_bot` | Sistema automatizado do turno noturno | [tipster-bot.md](./personagens/tipster-bot.md) |

---

## 4. Documentos Relacionados

- **Sistema futuro de afinidade / relação:** [sistema-afinidade-futuro.md](./sistema-afinidade-futuro.md)
- **Strings e variáveis i18n:** [frontend_i18n.md](../frontend_i18n.md)

