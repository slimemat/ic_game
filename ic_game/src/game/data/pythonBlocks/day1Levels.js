import { VAR, VAL, OP, CTRL, FUN, PON } from "./constants.js";

export const DAY_1_SERVICES = [
  {
    id: "cadastro",
    clienteCor: "#ff9f43",
    arquivo: "cadastro.py",
    saida: "Estagiário",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("cargo"), OP("="), VAL('"Estagiário"')],
        distratores: [OP("=="), VAL('"Gerente"')],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("cargo"), PON(")")],
        distratores: [FUN("input("), VAL('"cargo"')],
      },
    ],
  },
  {
    id: "totem",
    clienteCor: "#f783ac",
    arquivo: "totem.py",
    saida: "Bem-vindo ao Café Aurora",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("loja"), OP("="), VAL('"Café Aurora"')],
        distratores: [OP("=="), VAL('"Padaria Sol"')],
      },
      {
        indent: 0,
        blocos: [VAR("saudacao"), OP("="), VAL('"Bem-vindo ao "')],
        distratores: [VAL('"Tchau, "'), OP("+")],
      },
      {
        indent: 0,
        blocos: [
          FUN("print("),
          VAR("saudacao"),
          OP("+"),
          VAR("loja"),
          PON(")"),
        ],
        distratores: [FUN("input("), VAL('" e "')],
      },
    ],
  },
  {
    id: "ponto",
    clienteCor: "#4cc9f0",
    arquivo: "ponto.py",
    saida: "Chegou no horário",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("hora"), OP("="), VAL("9")],
        distratores: [OP("=="), VAL("18")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("hora"), OP("<="), VAL("9"), PON(":")],
        distratores: [OP(">="), CTRL("while")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Chegou no horário"'), PON(")")],
        distratores: [VAL('"Chegou atrasado"')],
      },
    ],
  },
  {
    id: "estoque",
    clienteCor: "#6ee7a0",
    arquivo: "estoque.py",
    saida: "Repor estoque",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("estoque"), OP("="), VAL("0")],
        distratores: [OP("=="), VAL("50")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("estoque"), OP(">"), VAL("0"), PON(":")],
        distratores: [OP("<"), CTRL("for")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Vender produto"'), PON(")")],
        distratores: [VAL('"Repor estoque"')],
      },
      {
        indent: 0,
        blocos: [CTRL("else"), PON(":")],
        distratores: [CTRL("elif"), CTRL("if")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Repor estoque"'), PON(")")],
        distratores: [VAL('"Vender produto"')],
      },
    ],
  },
  {
    id: "orcamento",
    clienteCor: "#b388ff",
    arquivo: "orcamento.py",
    saida: "Orçamento estourado",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("preco"), OP("="), VAL("450")],
        distratores: [OP("=="), VAL("45")],
      },
      {
        indent: 0,
        blocos: [VAR("quantidade"), OP("="), VAL("5")],
        distratores: [VAL("50"), OP("+")],
      },
      {
        indent: 0,
        blocos: [
          VAR("gasto"),
          OP("="),
          VAR("preco"),
          OP("*"),
          VAR("quantidade"),
        ],
        distratores: [OP("+"), VAL("0")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("gasto"), OP(">"), VAL("2000"), PON(":")],
        distratores: [OP("<"), VAL("200")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Orçamento estourado"'), PON(")")],
        distratores: [VAL('"Dentro do orçamento"')],
      },
    ],
  },
  {
    id: "acesso",
    clienteCor: "#ff6b6b",
    arquivo: "acesso.py",
    saida: "Acesso liberado",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("nivel"), OP("="), VAL("3")],
        distratores: [OP("=="), VAL("1")],
      },
      {
        indent: 0,
        blocos: [VAR("ativo"), OP("="), VAL("True")],
        distratores: [VAL("False"), OP("==")],
      },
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
        distratores: [VAL('"Acesso negado"')],
      },
    ],
  },
  {
    id: "relatorio",
    clienteCor: "#ffd166",
    interno: true,
    arquivo: "relatorio.py",
    saida: "30",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("total"), OP("="), VAL("0")],
        distratores: [OP("=="), VAL("30")],
      },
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
        distratores: [OP("-"), VAL("3")],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("total"), PON(")")],
        distratores: [VAR("dia"), FUN("input(")],
      },
    ],
  },
];
