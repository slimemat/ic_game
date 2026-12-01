import { VAR, VAL, OP, CTRL, FUN, PON } from "./constants.js";

export const DAY_3_BUG_SERVICES = [
  {
    id: "bug-totem",
    tipo: "bug",
    clienteCor: "#f783ac",
    arquivo: "totem.py",
    saida: "Bem-vindo ao Café Aurora",
    saidaComBug: "Café AuroraBem-vindo ao ",
    defeito: {
      linha: 2,
      blocos: [FUN("print("), VAR("loja"), OP("+"), VAR("saudacao"), PON(")")],
    },
    linhas: [
      { indent: 0, blocos: [VAR("loja"), OP("="), VAL('"Café Aurora"')] },
      { indent: 0, blocos: [VAR("saudacao"), OP("="), VAL('"Bem-vindo ao "')] },
      {
        indent: 0,
        blocos: [
          FUN("print("),
          VAR("saudacao"),
          OP("+"),
          VAR("loja"),
          PON(")"),
        ],
        distratores: [FUN("input("), OP("-")],
      },
    ],
  },
  {
    id: "bug-ponto",
    tipo: "bug",
    clienteCor: "#4cc9f0",
    arquivo: "ponto.py",
    saida: "Chegou atrasado",
    saidaComBug: "Chegou no horário",
    defeito: {
      linha: 1,
      blocos: [CTRL("if"), VAR("hora"), OP(">="), VAL("9"), PON(":")],
    },
    linhas: [
      { indent: 0, blocos: [VAR("hora"), OP("="), VAL("11")] },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("hora"), OP("<="), VAL("9"), PON(":")],
        distratores: [OP(">="), OP("<")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Chegou no horário"'), PON(")")],
      },
      { indent: 0, blocos: [CTRL("else"), PON(":")] },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Chegou atrasado"'), PON(")")],
      },
    ],
  },
  {
    id: "bug-estoque",
    tipo: "bug",
    clienteCor: "#6ee7a0",
    arquivo: "estoque.py",
    saida: "Repor estoque",
    saidaComBug: "NameError: name 'estoques' is not defined",
    defeito: {
      linha: 1,
      blocos: [CTRL("if"), VAR("estoques"), OP(">"), VAL("0"), PON(":")],
    },
    linhas: [
      { indent: 0, blocos: [VAR("estoque"), OP("="), VAL("0")] },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("estoque"), OP(">"), VAL("0"), PON(":")],
        distratores: [VAR("estoques"), OP("<")],
      },
      { indent: 1, blocos: [FUN("print("), VAL('"Vender produto"'), PON(")")] },
      { indent: 0, blocos: [CTRL("else"), PON(":")] },
      { indent: 1, blocos: [FUN("print("), VAL('"Repor estoque"'), PON(")")] },
    ],
  },
  {
    id: "bug-orcamento",
    tipo: "bug",
    clienteCor: "#b388ff",
    arquivo: "orcamento.py",
    saida: "Orçamento estourado",
    saidaComBug: "",
    defeito: {
      linha: 2,
      blocos: [VAR("gasto"), OP("="), VAR("preco"), OP("+"), VAR("quantidade")],
    },
    linhas: [
      { indent: 0, blocos: [VAR("preco"), OP("="), VAL("450")] },
      { indent: 0, blocos: [VAR("quantidade"), OP("="), VAL("5")] },
      {
        indent: 0,
        blocos: [
          VAR("gasto"),
          OP("="),
          VAR("preco"),
          OP("*"),
          VAR("quantidade"),
        ],
        distratores: [OP("+"), OP("-")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("gasto"), OP(">"), VAL("2000"), PON(":")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Orçamento estourado"'), PON(")")],
      },
    ],
  },
  {
    id: "bug-acesso",
    tipo: "bug",
    clienteCor: "#ff6b6b",
    arquivo: "acesso.py",
    saida: "Acesso negado",
    saidaComBug: "Acesso liberado",
    defeito: {
      linha: 2,
      blocos: [
        CTRL("if"),
        VAR("nivel"),
        OP(">="),
        VAL("2"),
        OP("or"),
        VAR("ativo"),
        PON(":"),
      ],
    },
    linhas: [
      { indent: 0, blocos: [VAR("nivel"), OP("="), VAL("1")] },
      { indent: 0, blocos: [VAR("ativo"), OP("="), VAL("True")] },
      {
        indent: 0,
        blocos: [
          CTRL("if"),
          VAR("nivel"),
          OP(">="),
          VAL("2"),
          OP("and"),
          VAR("ativo"),
          PON(":"),
        ],
        distratores: [OP("or"), OP("<=")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Acesso liberado"'), PON(")")],
      },
      { indent: 0, blocos: [CTRL("else"), PON(":")] },
      { indent: 1, blocos: [FUN("print("), VAL('"Acesso negado"'), PON(")")] },
    ],
  },
  {
    id: "bug-relatorio",
    tipo: "bug",
    clienteCor: "#ffd166",
    interno: true,
    arquivo: "relatorio.py",
    saida: "30",
    saidaComBug: "SyntaxError: expected ':'",
    defeito: {
      linha: 1,
      blocos: [
        CTRL("for"),
        VAR("dia"),
        CTRL("in"),
        FUN("range("),
        VAL("3"),
        PON(")"),
      ],
    },
    linhas: [
      { indent: 0, blocos: [VAR("total"), OP("="), VAL("0")] },
      {
        indent: 0,
        blocos: [
          CTRL("for"),
          VAR("dia"),
          CTRL("in"),
          FUN("range("),
          VAL("3"),
          PON(")"),
          PON(":"),
        ],
        distratores: [CTRL("while"), VAL("30")],
      },
      {
        indent: 1,
        blocos: [VAR("total"), OP("="), VAR("total"), OP("+"), VAL("10")],
      },
      { indent: 0, blocos: [FUN("print("), VAR("total"), PON(")")] },
    ],
  },
];
