# Plano de Refatoração de Fluxo, Progressão e Arquitetura (`ic_game`)

> [!NOTE]
> A documentação pré-existente do repositório encontra-se em [`documentacao/`](../documentacao/contexto-geral-para-ia.md). Este documento consolida o **Discovery** do código real e as **decisões de arquitetura e produto** fechadas para guiar as próximas etapas de implementação (poderá ser referenciado em `documentacao/contexto-geral-para-ia.md` em uma etapa futura).

## Sumário

1. [Contexto e Diagnóstico do Estado Atual](#1-contexto-e-diagnóstico-do-estado-atual)
2. [Arquitetura de Mundo, Campanha e Blocos Python](#2-arquitetura-de-mundo-campanha-e-blocos-python)
3. [Sistema Unificado de Passagem de Tempo e Resumo Visual Novel](#3-sistema-unificado-de-passagem-de-tempo-e-resumo-visual-novel)
4. [Desbloqueio da Aba Desafios e Modo Hard](#4-desbloqueio-da-aba-desafios-e-modo-hard)
5. [Cheat Codes em Produção e Painel de Debug](#5-cheat-codes-em-produção-e-painel-de-debug)
6. [Extensibilidade Futura: Neurociência e Estilos de Aprendizagem](#6-extensibilidade-futura-neurociência-e-estilos-de-aprendizagem)
7. [Roadmap Faseado de Implementação e Verificação](#7-roadmap-faseado-de-implementação-e-verificação)

---

## 1. Contexto e Diagnóstico do Estado Atual

### 1.1. Fluxo da Campanha, Progressão e Painel de Chamados
- **Orquestração central (`ic_game/src/App.vue`, `ic_game/src/stores/story.js`, `ic_game/src/stores/progression.js`):**
  - A navegação de alto nível no Modo História é dirigida por `STORY_CHECKPOINTS`: `intro-cutscene` → `dashboard` → `task-intro-cutscene` → `minigame` → `post-stage-cutscene` → `promotion` → `lobby`.
  - A persistência da história usa `ic_game:story-progress` (`SAVE_VERSION = 2`), e a progressão de carreira usa `ic_game:progression-state` (`PROGRESSION_SAVE_VERSION = 2`), com `totalXp`, `completedStageIds`, `completedTutorialIds` e `RANKS` (`intern` 0 XP, `junior_analyst` 2000 XP, `pleno_analyst` 5000 XP, `senior_analyst` 10000 XP) definidos em `ic_game/src/game/data/progressionConfig.js`.
  - A campanha linear (`STORY_STAGES`) conta hoje com **5 chamados iniciais**:
    1. `stage-1-intern-onboarding` — `pattern-recognition` (10 fases de rotação).
    2. `stage-2-corrupted-archives` — `pattern-recognition` (5 fases de transformação; diurno `11–15` ou noturno `16–20` conforme `storyDecisions.stage2TimeOfDay`; `opensLobbyOnComplete: true`).
    3. `stage-3-advanced-system` — `pattern-recognition` (5 fases de cores `21–25`).
    4. `stage-4-matrix-manipulation` — `matrix-mirror` (10 fases `1–10`).
    5. `stage-5-matrix-hard` — `matrix-mirror` (10 fases `11–20`; se o jogador recusar em `post-matrix-mirror-1`, volta ao Lobby).
- **Painel de 5 Chamados (`ic_game/src/components/StoryDashboard.vue`):**
  - Exibe um *stepper* horizontal de 5 nós derivado de `STORY_STAGES` e um card único em formato de pasta do Windows com tags de dificuldade (`TASK_TAGS`), meta de desafios, XP e recado da assistente **Malu**.
- **Seletor de Capítulos (`ic_game/src/components/tabs/StoryTab.vue`, `ic_game/src/composables/useStoryChapterSelect.js`, `ic_game/src/game/logic/storyChapters.js`):**
  - Lista Prólogo + todas as etapas de `STORY_STAGES`, mas hoje permite clicar e iniciar qualquer etapa livremente (`status: "available"`), sem trava de progressão.
- **Aba Desafios (`ic_game/src/components/tabs/ChallengesTab.vue`, `ic_game/src/data/games.json`):**
  - Renderiza os 5 itens de `games.json` (`test-platformer`, `pattern-recognition`, `matrix-mirror`, `charade-game`, `python-blocks`) **todos desbloqueados por padrão**, sem avaliação de pré-requisitos nem seleção de dificuldade (`Normal` / `Hard`).
- **Motor de Desbloqueio Existente (`ic_game/src/game/logic/unlockConditions.js`):**
  - Já implementa um *registry* desacoplado seguindo o Open/Closed Principle (`registerUnlockEvaluator`, `evaluateUnlockCondition`), usado atualmente em `ic_game/src/stores/customization.js` para skins de mão (`free` e `xp`), com assinatura já preparada para receber `completedStageIds` e `levelStars` no contexto.

### 1.2. Ferramenta Atual de Debug Local
- Em `StoryTab.vue`, há um rodapé recolhível condicionado a `import.meta.env.DEV` que renderiza `ic_game/src/components/story/StoryDebugPanel.vue` apoiado por `ic_game/src/composables/useDebugActions.js`.
- Permite alterar `stage2TimeOfDay` (`night`/`day`), `lastStageStars` (`1–3`), saltar para cutscenes (`intro`, `pre-1`, `post-1`, `post-2`), abrir telas (`dashboard`, `promotion`), saltar para etapas `1–3` e resetar tutoriais/progresso.
- **Lacunas:** não possui atalhos para as Etapas 4–5 (`matrix-mirror`), `charade-game`, `python-blocks` nem controles para período/relógio unificado, e fica inacessível em builds de produção (`!DEV`).

### 1.3. Blocos Python e Charadas
- **Blocos Python (`ic_game/src/components/PythonBlocksGame.vue`, `ic_game/src/game/data/pythonBlocks/*`, `ic_game/src/services/pythonBlocksStorage.js`, `ic_game/src/locales/pythonBlocks/pt-BR.json`):**
  - Opera como um micro-ecossistema isolado: recebe a prop `storyMode`, mas não a utiliza; não concede XP ao `progressionStore`, não dialoga com `story.js` e mantém chaves próprias de `localStorage` (`ic_game:python-blocks:*`).
  - **Horário e passagem de tempo:** `DAY_DEFINITIONS` define 3 dias (`day1Levels.js`, `day2Levels.js`, `day3BugLevels.js`) com horários fixos por serviço (ex.: Dia 1 com `08:30`, `09:20`, `10:10`, `11:00`, intervalo de almoço após 4 serviços, e `13:40`, `15:10`, `16:40`).
  - **Transições (`DayTransitionOverlay.vue`):** overlay animado com transição de céu/sol/lua/prédios, relógio animado (`06:00→08:00`, `12:00→13:30`, `17:00→18:00`), diálogos em efeito máquina de escrever (`Sérgio W`, `Malu`, `Narrador`), resumo de aprendizados do dia, pergunta de percepção (`Tranquilo / Desafiador / Difícil`, salva em `perceptions`) e botão de hora-extra (`HARD_LEVELS`).
  - **E-mails (`EmailOrderModal.vue`):** modal em janela de cliente de e-mail com remetente, selo `Dia X · Serviço Y de Z`, timestamp (`Seg, 08:30`), nota opcional do gerente, checklist numerado e comparativo de saída (`Aparece na tela` vs. `Deveria aparecer`) no Dia 3. *Observação narrativa:* possui ocorrências de `"Estagiário(a)"` / `"estagiário(a)"` que violam a regra de protagonista anônimo e sem gênero (`documentacao/narrativa/visao-geral-e-tom.md`).
  - **Modo Hard próprio:** 3 desafios cronometrados (`hardLevels.js` + `usePythonBlocksTimer.js`) com ranking local de tempos e bloqueio até concluir o Dia 1 (ou `modoLivre`).
- **Charadas (`ic_game/src/components/CharadeGame.vue`, `ic_game/src/game/data/CharadeLevels.js`, `ic_game/src/game/scenes/CharadeScene.js`):**
  - Grade lógica estilo Einstein em Vue com fundo pixel-art Phaser, seletor tátil mobile-first, pistas riscáveis e tutorial Spotlight (`CHARADE_TUTORIAL_ID` integrado a `progression.js`).
  - Possui 3 fases (`charade-1` easy 3×3, `charade-2` easy 3×4, `charade-3` medium 4×4 com `nightTheme: true`) e dicas em 2 níveis (post-it do Rardi + revelar célula com XP zero).
  - Ainda não está integrado ao Modo História (`App.vue` não passa `:story-mode`), não concede XP ao `progressionStore` e não possui Modo Hard dedicado.

### 1.4. Histórico Git de `PatternRecognition` — Mecânica e *Game Feel*
A análise do histórico Git em `PatternRecognition` evidencia cinco marcos principais de evolução:
1. **Protótipo inicial (`349e7e8`, `4460cc4`, `deb886f`):** mecânica dividida em *click-to-cycle* na Dificuldade 1 (clicar no slot `?` para ciclar valores) e seleção por clique na Dificuldade 2; viewport fixo `600×800` (`Scale.FIT`) e feedback mínimo.
2. **Unificação para Drag-and-Drop (`dfbd685`):** substituição do *click-to-cycle* por arraste único até o slot `?` e extração das regras puras (`AnswerSlot`, `evaluateAnswer`) em `ic_game/src/game/logic/PatternRecognitionRules.js`.
3. **Identidade Tátil e *Juice* (`e0138ed`, `8edefb3`, `8a5f890`, `9181d84`, `ee2cea4`):** cenário de escritório com nuvens em movimento, post-its brancos na bandeja que viram amarelos ao encaixar, escala elevada no arraste (`DRAG_SCALE = 1.15`), carimbo `"APROVADO"`, transição física de *swipe*, botão Confirmar 3D (`87871ae`), desafios compostos em 2 etapas encadeadas e turno noturno com Tipster Bot.
4. **Ergonomia Mobile e QoL (`f8c99f8`, `a4a0b70`, `212cd74`, `d7dd07c`):** toque rápido com auto-arraste (`handlePieceTap`, `dragDistanceThreshold = 10`), reorganização por *swap* entre post-its na bandeja (`TrayArrangement`), posição variável do `?` e layout responsivo compacto (`< 540px`).
5. **Randomização e "Satisfação" do Jogador (`a276ecc`, `065b384`, `36851c5`):** gerador procedural em `ic_game/src/game/logic/patternLevelGenerator.js`, obrigatoriedade de ângulo inicial não-trivial (`[90, 180, 270]`) nas fases 1–4 e adição de arco pontilhado em `semicircle.svg` e `wedge.svg` para leitura imediata de orientação.

> **Diretriz de *Game Feel*:** todas as futuras expansões (incluindo variantes Hard e novos minigames) devem preservar essa resposta tátil dupla (arraste + toque rápido), confirmações físicas com carimbo/transição e referências geométricas sem ambiguidade visual.

---

## 2. Arquitetura de Mundo, Campanha e Blocos Python

### 2.1. Identidade das Duas Empresas e Papel de Cada Jogo
- **Logicompany (`logicompany`):** empresa de suporte/operações focada em testes e chamados de raciocínio lógico abstrato, espacial e dedutivo. Abriga:
  - `pattern-recognition` (Reconhecimento de Padrões — sequências, transformações, cores)
  - `matrix-mirror` (Espelhamento e Coordenadas de Matrizes)
  - `charade-game` (Detetive de Charadas — entra como novo arco/chamado oficial da **Logicompany**, recebendo integração com `storyMode`, briefing em `StoryMode.vue` e recompensa de XP em `progression.js`)
- **Empresa Parceira de Programação (`partner_dev`, nome final parametrizado via `story.variables.partnerCompanyName` no i18n):** empresa de tecnologia parceira focada em desenvolvimento e resolução de bugs. Abriga:
  - `python-blocks` como **trilha inicial fechada de programação ("Teste de Aptidão / Estágio Dev")**.

### 2.2. Gatilho de Desbloqueio, Trava Inicial e Sistema de Intercâmbio
1. **Desbloqueio por Promoção de Cargo:**
   - Ao alcançar o cargo alvo configurado no plano de carreira (ex.: `junior_analyst` em `RANKS`, parametrizável por `rankId`), um evento de desbloqueio é marcado no `storyStore`.
   - Ao retornar ao Lobby (`HubShell.vue`), o jogador recebe um **popup de notificação/convite (`CareerOfferModal.vue`)** informando que desbloqueou a trilha inicial na Empresa Parceira de Programação.
2. **Trilha Inicial Fechada (Teste de Aptidão):**
   - Enquanto `devTrackStatus` for `'offered'` ou `'in_progress'` (antes de concluir os 3 dias iniciais de `PythonBlocks`), novos desafios de programação da história permanecem **travados** atrás da conclusão dessa trilha ("prova de dignidade").
   - Durante a trilha `PythonBlocks`, outros desafios bloqueados ou marcados como em pausa dependem do estado da trilha; o jogador pode pausar/sair para o Lobby preservando o progresso do dia na Empresa Parceira, mas não avança na trilha avançada de programação até finalizar os 3 dias do teste inicial.
3. **Intercâmbio / Promoção entre Empresas:**
   - Ao concluir a trilha inicial (`devTrackStatus = 'completed'`), a Empresa Parceira passa a integrar o mapa da carreira.
   - O jogador desbloqueia o **Intercâmbio entre Empresas** (campo `activeCompanyId: 'logicompany' | 'partner_dev'` e `unlockedCompanies: string[]` em `story.js`), permitindo alternar/ser alocado entre chamados da Logicompany e novos desafios de programação integrados à história principal.

```mermaid
flowchart TD
    A["Campanha Logicompany (Pattern + Matrix + Charadas)"] -->|"Atinge cargo alvo (ex: Analista Jr)"| B["Flag devOfferPending = true"]
    B -->|"Ao abrir HubShell"| C["Popup no Lobby: Oferta da Empresa Parceira"]
    C -->|"Aceitar ou abrir depois"| D["Trilha Fechada: PythonBlocks (Dias 1 a 3)"]
    D -->|"Enquanto nao concluir"| E["Desafios avanados Dev bloqueados na Historia"]
    D -->|"Conclui Dia 3"| F["devTrackStatus = completed"]
    F --> G["Desbloqueia Intercambio / Promocao entre Logicompany e Empresa Parceira"]
```

### 2.3. Reaproveitamento da Infraestrutura de `PythonBlocks`
- **Componente Compartilhado de E-mail:** extrair `EmailOrderModal.vue` para um componente reutilizável de briefing corporativo (`ClientEmailModal.vue`), mantendo suporte a `notaGerente`, comparativo `obtido` vs. `esperado` e tematização por empresa (`companyName`, paleta).
- **Unificação de Persistência e XP:**
  - Conectar a conclusão de serviços e dias do `PythonBlocksGame.vue` a `useProgressionStore().addXp(...)` (com trava contra farm infinito no replay de serviços já concluídos, concedendo XP integral na 1ª conclusão e eventual bônus de recorde no Hard).
  - Migrar/sincronizar o estado da trilha para `story.js` mantendo leitura retrocompatível das chaves legadas em `pythonBlocksStorage.js`.
- **Conformidade Narrativa (`visao-geral-e-tom.md`):** revisar todas as ocorrências em `ic_game/src/locales/pythonBlocks/pt-BR.json` removendo marcações de gênero como `"Estagiário(a)"` / `"estagiário(a)"` em favor de formas neutras (ex.: `"Suporte Técnico"`, `"Equipe Dev"`, `"você"`).

---

## 3. Sistema Unificado de Passagem de Tempo e Resumo Visual Novel

### 3.1. Modelo de Estado de Expediente (`story.js` — `SAVE_VERSION = 3`)
Substituir o controle fragmentado (`currentDay` isolado + `stage2TimeOfDay` acoplando turno noturno a fases difíceis) por um modelo único de relógio de expediente:

```javascript
// Estrutura persistida em useStoryStore (SAVE_VERSION = 3)
workdayClock: {
  day: 1,                  // Dia atual (1-based)
  minutesOfDay: 510,       // Minutos desde 00:00 (ex.: 510 = 08:30)
  period: "morning",       // "morning" | "lunch" | "afternoon" | "overtime"
},
activeCompanyId: "logicompany",
unlockedCompanies: ["logicompany"],
devTrackStatus: "locked",  // "locked" | "offered" | "in_progress" | "completed"
pendingCareerOffer: false,
dailyLog: [
  // Eventos concluídos no dia atual para compor o Resumo Visual Novel
  // {
  //   id: "log-1",
  //   timestampMinutes: 510,
  //   period: "morning",
  //   companyId: "logicompany",
  //   stageId: "stage-1-intern-onboarding",
  //   gameId: "pattern-recognition",
  //   titleKey: "story.stages.stage1.title",
  //   stars: 3,
  //   xpEarned: 225,
  //   choiceKeys: ["..."],
  //   learnedKeys: ["..."],
  // }
],
daySummaries: [
  // Histórico resumido dos dias encerrados (incluindo percepção do jogador)
],
```

- **Migração `v2 → v3`:** ao carregar saves `version === 2`, inicializar `workdayClock` com `day = data.currentDay || 1`, mapear `storyDecisions.stage2TimeOfDay === 'night'` para `period = 'overtime'` apenas quando aplicável à Etapa 2, e manter `dailyLog = []` e `devTrackStatus = 'locked'` (ou `'offered'` se já tiver atingido o cargo-alvo).

### 3.2. Dinâmica entre Fases, Virada de Dia e Resumo Visual Novel
1. **Avanço de Relógio Orientado a Dados:**
   - Cada etapa em `STORY_STAGES` (e cada serviço dos dias em `PythonBlocks`) declara `clockAdvanceMinutes` (ou `scheduledMinutes`) e `learnedKeys` / `summaryKey`.
   - Ao concluir um chamado, `story.logWorkdayActivity(...)` registra o item no `dailyLog` e avança `workdayClock.minutesOfDay`, atualizando `period` (`morning` → `lunch` → `afternoon` → `overtime` se o jogador aceitar hora-extra).
2. **Transição Unificada (`WorkdayTransitionOverlay.vue`):**
   - Evolui e unifica o visual animado do `DayTransitionOverlay.vue` (céu, sol/lua, relógio digital animado) com a mecânica de fade-out + efeito sonoro `morningCock` do `StoryMode.vue`, respeitando `settings.reducedMotion`.
   - Suporta quatro modos: `start_day`, `lunch`, `overtime_offer` e `end_day`.
   - **Resumo Visual Novel no `end_day`:** renderiza um cartão dinâmico baseado no `dailyLog` do dia:
     - O que o jogador escolheu fazer (ex.: aceitou hora-extra, ajudou cliente X, priorizou acessibilidade);
     - Chamados entregues e estrelas médias;
     - Total de XP ganho no dia;
     - Lista consolidada do que foi aprendido (`learnedKeys`);
     - Pergunta rápida de percepção do dia (como no `PythonBlocks`) gravada em `daySummaries` e na telemetria.
3. **Desacoplamento de Hora-Extra vs. Aba Desafios:**
   - Trabalhar em `overtime` (turno noturno) é uma **decisão narrativa opcional** dentro da campanha (que muda o cenário para noturno, habilita interações com `Tipster Bot` e pode render bônus de XP/afinidade).
   - **Desafios e Modo Hard da aba Desafios são totalmente independentes do relógio da história:** podem ser jogados a qualquer momento sem exigir que o jogador esteja no período noturno nem avançar o relógio da campanha.

```mermaid
stateDiagram-v2
    [*] --> morning: "Inicio do Dia (08:00)"
    morning --> lunch: "Metade do expediente (12:00)"
    lunch --> afternoon: "Retorno (13:30)"
    afternoon --> overtime: "Aceita hora-extra (opcional)"
    afternoon --> end_day: "Encerra expediente (17:00+)"
    overtime --> end_day: "Conclui hora-extra"
    end_day --> start_next_day: "Resumo Visual Novel + Fade-out"
    start_next_day --> morning: "Dia N+1"
```

---

## 4. Desbloqueio da Aba Desafios e Modo Hard

### 4.1. Catálogo Declarativo de Jogos (`challengesCatalog.js`)
Evoluir `ic_game/src/data/games.json` para um catálogo estruturado (ou complementar com `ic_game/src/game/data/challengesCatalog.js`) contendo:
- `id`, `companyId`, `category`, `icon`, `previewImage`
- `visibleByDefault`: `true` para os 4 jogos principais (`pattern-recognition`, `matrix-mirror`, `charade-game`, `python-blocks`) e `false` para `test-platformer` (Star Runner), que passa a ficar **oculto em produção** e visível apenas em `DEV` ou via cheat (`showHiddenGames`).
- `unlockCondition`: condição para liberar o card na aba Desafios — regra definida: **após jogar/concluir o 1º chamado daquele jogo na História** (ex.: `{ type: "stage_completed", stageId: "stage-1-intern-onboarding" }` para `pattern-recognition`, `{ type: "stage_completed", stageId: "stage-4-matrix-manipulation" }` para `matrix-mirror`, etc.).
- `supportsHard` e `hardUnlockCondition`: condição para liberar a variante Hard do jogo (após concluir o arco normal correspondente na História ou trilha).

### 4.2. Extensão do Motor `unlockConditions.js`
Estender `ic_game/src/game/logic/unlockConditions.js` com avaliadores puros adicionais:
- `stage_completed` (`{ stageId }`)
- `any_stage_completed` (`{ stageIds }`)
- `all_stages_completed` (`{ stageIds }`)
- `rank_reached` (`{ rankId }`)
- `track_completed` (`{ trackId }`)

O contexto passado por um composable/getter compartilhado (`unlockContext`) incluirá:
`{ totalXp, currentRankId, completedStageIds, unlockedCompanies, devTrackStatus, cheats: { unlockAllLevels, showHiddenGames } }`.
Quando `cheats.unlockAllLevels === true`, `evaluateUnlockCondition` retorna `{ unlocked: true, unlockedByCheat: true, ... }` sem mutar o progresso real.

### 4.3. UX no Card da Aba Desafios e Contrato de Dificuldade
- **Posicionamento do Switch de Modo Hard (Opção 1 — no card antes de entrar):**
  - Em `ChallengesTab.vue`:
    - **Card bloqueado:** mostra ícone de cadeado, estado visual opaco e descrição clara de qual chamado/marco da História desbloqueia o jogo.
    - **Card desbloqueado:** exibe um seletor segmentado compacto `Normal | Hard` no próprio card antes de clicar em **Jogar**. Se `hardUnlockCondition` ainda não foi cumprida, o segmento `Hard` fica travado com cadeado e texto explicativo do pré-requisito.
- **Trava Coerente na Aba História (`StoryTab.vue` / `storyChapters.js`):**
  - Capítulos ainda não alcançados na campanha passam a exibir estado `locked` (não clicáveis), liberando conforme a progressão real — exceto quando `UNLOCKLEVELS` ou `StoryDebugPanel` estiverem ativos.
- **Contrato Unificado `:difficulty` nos Minigames:**
  - `gameSessionStore` armazena `selectedDifficulty` (`"normal" | "hard"`), repassado por `App.vue` como prop `:difficulty` quando o jogo é aberto pela aba Desafios:
    - `PatternRecognitionGame.vue`: `normal` = pool progressivo padrão; `hard` = transformações avançadas (6 opções, 2 etapas encadeadas, antigo pool `stage2_night` + regras procedurais mais exigentes).
    - `MatrixMirrorGame.vue`: `normal` = fases 1–10; `hard` = fases 11–20 (`4×4`/`4×5` e relações `L, C`).
    - `PythonBlocksGame.vue`: `normal` = serviços dos dias 1–3; `hard` = `HARD_LEVELS` cronometrados com ranking.
    - `CharadeGame.vue`: `normal` = grades atuais (`3×3`, `3×4`, `4×4`); `hard` = futuro lote de grades `4×4+` com pistas compostas/indiretas.

---

## 5. Cheat Codes em Produção e Painel de Debug

### 5.1. Posicionamento Discreto na Aba História (`StoryTab.vue`)
- Manter o botão discreto de reset no rodapé de `StoryTab.vue` e adicionar, ao lado/abaixo dele, um gatilho discreto recolhível (ex.: `"Código de acesso"`) disponível **tanto em DEV quanto em produção**.
- Ao expandir, exibe um campo de texto + botão **Aplicar**, feedback de validação via i18n e chips discretos dos cheats ativos com opção de desativar individualmente.
- O `StoryDebugPanel.vue` permanece automático em `import.meta.env.DEV`, e em produção só é montado quando o cheat de debug (`DEVMODE`) estiver ativo.

### 5.2. Arquitetura do Registry Extensível
- **Registry puro (`ic_game/src/game/logic/cheatRegistry.js`):**
  - Mapa declarativo `{ [CODE]: { id, labelKey, descriptionKey, toggleable, apply(store) } }`.
  - Normaliza o texto digitado (`input.trim().toUpperCase()`).
  - Permite registrar novos códigos sem alterar a UI do `StoryTab.vue`.
- **Store isolada (`ic_game/src/stores/cheats.js`):**
  - Persiste separadamente em `localStorage` (`ic_game:cheats-state:v1`), **sem nunca modificar `totalXp`, `completedStageIds` ou `completedTasks`**.
  - Estado inicial previsto:
    - `unlockAllLevels: false` — ativado/alternado por **`UNLOCKLEVELS`** (libera todos os capítulos em `StoryTab.vue`, todos os jogos e Modos Hard em `ChallengesTab.vue`, e `modoLivre` no `PythonBlocksGame.vue`, sem alterar XP ou promoções reais).
    - `showDebugPanel: false` — ativado/alternado por **`DEVMODE`** (exibe `StoryDebugPanel.vue` em produção para saltos de história/cutscenes e revela jogos ocultos como `test-platformer`).
- **Atualização do `StoryDebugPanel.vue` e `useDebugActions.js`:**
  - Expandir os presets para cobrir Etapas 4 e 5 (`matrix-mirror`), `charade-game`, estados da trilha `python-blocks` (`devTrackStatus`) e controles de `workdayClock` (dia e período).
- **Isolamento de Ranking e Telemetria:**
  - Runs iniciadas com `unlockAllLevels` ou saltos de debug carregam `cheatActive: true`, não gravam recordes oficiais em ranking e ficam sinalizadas nos eventos de telemetria.

---

## 6. Extensibilidade Futura: Neurociência e Estilos de Aprendizagem

### 6.1. Objetivo Arquitetural
A camada futura de estilos de aprendizagem (baseada em pesquisa de mestrado/IC) **não fará parte da narrativa** inicialmente. Seu papel será:
1. Coletar dados comportamentais padronizados ao longo das fases (incluindo um conjunto futuro de fases calibradoras para tunagem do perfil);
2. Inferir o perfil/estilo de aprendizagem preferencial do jogador;
3. **Adaptar automaticamente a entrega de dicas e o estilo de suporte dos jogos** (visual, interativo, textual passo a passo, exemplo resolvido) sem reescrever os componentes ou cenas Phaser.

### 6.2. Pontos de Extensão Leves a Preparar Desde Já
1. **Serviço de Telemetria Pedagógica (`ic_game/src/services/learningTelemetry.js`):**
   - API única `trackLearningEvent(eventName, payload)` que enfileira eventos estruturados em buffer local (`ic_game:telemetry-events:v1`, com limite máximo de itens e `schemaVersion: 1`) prontos para envio em lote futuro ao `backend/` (Express + Prisma + PostgreSQL).
   - **Catálogo mínimo de eventos:**
     - `stage_started`: `{ gameId, stageId, levelId, difficulty, companyId, isCalibration, cheatActive, timestamp }`
     - `attempt_submitted`: `{ gameId, levelId, isCorrect, latencyMs, attemptIndex, errorCategory }`
     - `hint_opened`: `{ gameId, levelId, hintModality, timeBeforeHintMs }` — onde `hintModality` distingue `'visual' | 'textual' | 'interactive' | 'worked_example' | 'reveal'`
     - `tutorial_finished`: `{ tutorialId, outcome: 'completed' | 'skipped', durationMs, interactionsCount }`
     - `stage_completed`: `{ gameId, stageId, levelId, totalTimeMs, mistakes, stars, hintsCountByModality, xpAwarded }`
     - `self_perception_submitted`: `{ day, perception }` (unifica a coleta que hoje existe só no `PythonBlocks`)
2. **Metadados Cognitivos nos Catálogos:**
   - Adicionar campo opcional `learningMeta` nos configs de `STORY_STAGES`, `LEVEL_CONFIGS`, `CharadeLevels` e `challengesCatalog.js`:
     ```javascript
     learningMeta: {
       cognitiveDomains: ["spatial-rotation", "mental-mirroring"],
       availableHintModalities: ["visual", "interactive", "textual"],
       isCalibrationCandidate: false,
     }
     ```
3. **Interface Futura de Adaptação de Dicas (`learningAdaptation.js`):**
   - Os componentes de dica (`RardiHintPostIt.vue`, `InteractiveTutorialModal.vue`, painel de dicas do `CharadeGame.vue` e gaveta do `PythonBlocksHud.vue`) devem manter suas opções de apresentação separáveis via um descriptor `hintStrategy` (`preferredModality`, `autoExpandVisual`), permitindo que um futuro `learnerProfileStore` direcione a experiência sem alterar o loop principal dos minigames.

---

## 7. Roadmap Faseado de Implementação e Verificação

| Fase | Escopo Principal | Arquivos-Alvo Principais | Critérios de Verificação |
| :--- | :--- | :--- | :--- |
| **Fase 1** | Motor de desbloqueio OCP, Catálogo de Desafios, Cheat Registry (`UNLOCKLEVELS`, `DEVMODE`), trava de capítulos e ocultar `test-platformer` | `unlockConditions.js`, `challengesCatalog.js`, `cheats.js`, `cheatRegistry.js`, `ChallengesTab.vue`, `StoryTab.vue`, `StoryDebugPanel.vue` | Testes unitários em `unlockConditions.test.js`, `cheatRegistry.test.js` e `storyChapters.test.js`; `UNLOCKLEVELS` libera UI sem alterar `totalXp`. |
| **Fase 2** | Contrato unificado de dificuldade (`Normal \| Hard`) no switch do card e nos minigames | `gameSession.js`, `App.vue`, `ChallengesTab.vue`, `PatternRecognitionGame.vue`, `MatrixMirrorGame.vue`, `PythonBlocksGame.vue` | Entrar em qualquer desafio no modo `Normal` ou `Hard` carrega o conjunto correto de fases sem erros de runtime; `npm run build` limpo. |
| **Fase 3** | Sistema unificado de expediente (`workdayClock`, `dailyLog`), desacoplamento de hora-extra vs. Desafios e `WorkdayTransitionOverlay` com resumo Visual Novel | `story.js` (`SAVE_VERSION = 3`), `progressionConfig.js`, `StoryMode.vue`, `WorkdayTransitionOverlay.vue`, `useDebugActions.js` | Teste de migração de save `v2 → v3`; resumo do fim do dia reflete escolhas, XP e aprendizados reais do dia; Desafios funcionam em qualquer horário. |
| **Fase 4** | Integração de `CharadeGame` na Logicompany + Trilha Dev (`PythonBlocks`), componente compartilhado de e-mail, gênero neutro, popup pós-promoção e Intercâmbio | `CharadeGame.vue`, `PythonBlocksGame.vue`, `ClientEmailModal.vue`, `HubShell.vue`, `CareerOfferModal.vue`, `locales/pythonBlocks/pt-BR.json` | Fluxo completo: promoção → popup no Lobby → trava da quest inicial → conclusão libera intercâmbio; auditoria de i18n sem termos com marcação de gênero. |
| **Fase 5** | Camada base de telemetria pedagógica e `learningMeta` nos catálogos (+ rascunho de tabela no Prisma) | `learningTelemetry.js`, `progressionConfig.js`, `challengesCatalog.js`, `backend/prisma/` (etapa futura) | Eventos emitidos nos 4 jogos com `cheatActive` sinalizado e schema versionado; zero impacto de performance no loop Phaser. |

### Checklist Transversal Obrigatório
- Rodar `npm test` e `npm run build` em `ic_game/` ao final de cada fase.
- Manter 100% das strings de UI e narrativa em `ic_game/src/locales/pt-BR.json` (e `pythonBlocks/pt-BR.json`) seguindo `documentacao/frontend_i18n.md`.
- Respeitar `settings.reducedMotion` nas novas animações de transição de dia e modais.
- Garantir migração retrocompatível de `localStorage` para usuários com saves anteriores (`v1`/`v2`).

---

## 8. Especificação Futura: Enunciados Elaborados e Raciocínio no Canvas (Matrizes)

Para futuras expansões do `MatrixMirror` (pós-Etapa 5 ou modos avançados), os novos enunciados devem incentivar o uso do canvas do Phaser como ferramenta de planejamento e dedução, evitando resolução mecânica apressada:

1. **Regras Compostas com Exceção / Interseção:**
   - Combinar predicados numéricos simples com restrições posicionais (ex.: *"Selecione as células onde Linha + Coluna seja par, exceto na primeira e na última linha"* ou *"Marque onde Linha × Coluna ≥ 8 apenas nas colunas ímpares"*).
2. **Enunciados Situacionais (Auditorias da Logicompany):**
   - Mini-problemas ligados à operação da empresa (ex.: *"No painel de backup, ative a diagonal principal e todas as células imediatamente acima dela, deixando a última coluna vazia"*).
3. **Espelho com Filtro (2 Etapas Mentais):**
   - Exigir reflexão espacial combinada com critério de posição (ex.: *"Espelhe o padrão original na vertical, mas marque apenas o que cair nas colunas ímpares"*).
4. **Modo Rascunho / Lápis no Canvas (Evolução de UX):**
   - Introduzir um alternador opcional de rascunho (ou toque longo) permitindo marcar células candidatas em estado visual neutro/cinza antes de consolidar os post-its definitivos.

---

## 9. Especificação Futura: Enunciados Elaborados e Planejamento no Canvas (`PatternRecognition`)

Para evoluir a profundidade cognitiva sem retomar a repetitividade de sequências idênticas, futuras atualizações de `PatternRecognition` devem explorar:

1. **Enunciados Situacionais Multi-Restrição:**
   - Problemas contextualizados como auditorias da Logicompany (ex.: calibração de relógios em turnos ou sequências com condição dupla), estimulando o jogador a reordenar e comparar peças na bandeja (`TrayArrangement`) antes de confirmar no slot `?`.
2. **Aritmética Angular Composta no Relógio:**
   - Combinar múltiplos de $30^\circ$ (`1h = 30°`) e $45^\circ$ em regras de aceleração (`+1h, +2h, +3h…`), regressão ou ciclos assimétricos de 3 passos (`+2h, +2h, -1h`).
3. **Sequências Multidimensionais (Híbridas):**
   - Expandir a mecânica híbrida (`color_rotation_hybrid`) para combinar até 3 variáveis visuais (Cor + Símbolo + Ângulo ou Cor + Espelho) em 2 etapas encadeadas no Modo Hard.
