import { VAR, VAL, OP, CTRL, FUN, PON } from "./constants.js";

export const HARD_LEVELS = [
  {
    id: "hard-reposicao",
    hard: true,
    tempoLimite: 180,
    clienteCor: "#6ee7a0",
    arquivo: "reposicao.py",
    saida: "4",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("estoque"), OP("="), VAL("10")],
        distratores: [OP("=="), VAL("3")],
      },
      {
        indent: 0,
        blocos: [VAR("dias"), OP("="), VAL("0")],
        distratores: [VAL("1"), OP("+")],
      },
      {
        indent: 0,
        blocos: [CTRL("while"), VAR("estoque"), OP(">"), VAL("0"), PON(":")],
        distratores: [CTRL("if"), OP("<")],
      },
      {
        indent: 1,
        blocos: [VAR("estoque"), OP("="), VAR("estoque"), OP("-"), VAL("3")],
        distratores: [OP("+"), VAL("10")],
      },
      {
        indent: 1,
        blocos: [VAR("dias"), OP("="), VAR("dias"), OP("+"), VAL("1")],
        distratores: [OP("-"), VAL("0")],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("dias"), PON(")")],
        distratores: [VAR("estoque"), FUN("input(")],
      },
    ],
  },
  {
    id: "hard-premium",
    hard: true,
    tempoLimite: 150,
    clienteCor: "#4cc9f0",
    arquivo: "premium.py",
    saida: "2",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("premium"), OP("="), VAL("0")],
        distratores: [OP("=="), VAL("1")],
      },
      {
        indent: 0,
        blocos: [
          CTRL("for"),
          VAR("entrega"),
          CTRL("in"),
          FUN("range("),
          VAL("1"),
          PON(","),
          VAL("8"),
          PON(")"),
          PON(":"),
        ],
        distratores: [CTRL("while"), VAL("7")],
      },
      {
        indent: 1,
        blocos: [
          CTRL("if"),
          VAR("entrega"),
          OP("%"),
          VAL("3"),
          OP("=="),
          VAL("0"),
          PON(":"),
        ],
        distratores: [OP("="), OP("/")],
      },
      {
        indent: 2,
        blocos: [VAR("premium"), OP("="), VAR("premium"), OP("+"), VAL("1")],
        distratores: [OP("-"), VAL("3")],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("premium"), PON(")")],
        distratores: [VAR("entrega"), FUN("input(")],
      },
    ],
  },
  {
    id: "hard-desconto",
    hard: true,
    tempoLimite: 150,
    clienteCor: "#b388ff",
    arquivo: "desconto.py",
    saida: "Desconto aplicado",
    linhas: [
      {
        indent: 0,
        blocos: [
          CTRL("def"),
          FUN("com_desconto("),
          VAR("valor"),
          PON(")"),
          PON(":"),
        ],
        distratores: [CTRL("for"), FUN("print(")],
      },
      {
        indent: 1,
        blocos: [CTRL("return"), VAR("valor"), OP("-"), VAL("20")],
        distratores: [OP("+"), VAL("150")],
      },
      {
        indent: 0,
        blocos: [
          VAR("total"),
          OP("="),
          FUN("com_desconto("),
          VAL("150"),
          PON(")"),
        ],
        distratores: [FUN("desconto("), VAL("20")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("total"), OP("<"), VAL("140"), PON(":")],
        distratores: [OP(">"), VAL("130")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Desconto aplicado"'), PON(")")],
        distratores: [VAL('"Sem desconto"')],
      },
    ],
  },
];
