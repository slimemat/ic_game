# Sistema de Relação e Afinidade (Especificação Futura)

> [!NOTE]
> Este documento descreve uma **mecânica futura**, separada das fichas de lore em [`./personagens/`](./personagens/). A bíblia narrativa define *quem são* os personagens e *como reagem*; este sistema apenas mede pontos de afinidade e libera vantagens práticas no gameplay.

---

## 1. Ideia Central

Ao longo dos diálogos, favores e chamados opcionais, o jogador acumula (ou perde) afinidade com determinados personagens. Quanto maior a relação com alguém, mais esse personagem se torna um aliado — desbloqueando vantagens mecânicas ou eventos/sidequests exclusivas.

---

## 2. Como Encaixa na Arquitetura Atual

O projeto já possui a base necessária em `ic_game/src/stores/story.js` (`storyDecisions`, persistência em `localStorage`) e `ic_game/src/data/characters.js`:

```
Escolha em cutscene (dialogues/index.js)
   │  onSelect: ({ story }) => story.adjustRelationship("assistant", +1)
   ▼
Pinia Store (story.js)
   │  relationships: { assistant: 2, manager: 1, taskGiver01: 0, tipster_bot: 0 }
   ▼
Regras de Desbloqueio / Vantagens (gameplay & hub)
   ├── Nível 1 (Conhecido) → falas mais amigáveis
   ├── Nível 2 (Colega)    → vantagem leve (ex.: dica ou bônus de XP)
   └── Nível 3 (Aliado)    → vantagem forte ou sidequest exclusiva
```

### Estrutura sugerida no `story.js` (quando for implementar)
- **Estado persistido:** `relationships = ref({ assistant: 0, manager: 0, taskGiver01: 0, tipster_bot: 0 })` (com migração de save no `SAVE_VERSION`).
- **Actions:** `adjustRelationship(charId, delta)` e getter `getRelationshipTier(charId)`.
- **Gatilhos:** nós de `choices` em `dialogues/index.js` ou conclusão de chamados/favores especiais no painel.

---

## 3. Direção de Recompensas por Personagem

| Personagem | O que aumenta a afinidade | Possível vantagem ao virar aliado |
| :--- | :--- | :--- |
| **Malu** (`assistant`) | Assumir tarefas que ela empurra, cobrir ausências, aceitar favores pessoais. | Reduz atrito burocrático, avisa antes sobre chamados difíceis ou libera sidequest do ex-namorado. |
| **Sérgio W.** (`manager`) | Resolver chamados urgentes, trabalhar até tarde no Dia 1, manter bom desempenho. | Bônus de XP em entregas, acesso antecipado a promoções/novos projetos. |
| **Dra. Helena** (`taskGiver01`) | Resolver os pedidos dela sem erros (3 estrelas). | Libera lotes extras de chamados bem pagos. |
| **Tipster Bot** (`tipster_bot`) | Escolher o turno noturno e interagir nos horários fora do expediente. | Dicas/atalhos extras durante desafios noturnos. |

