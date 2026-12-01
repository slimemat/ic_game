import { VAR, VAL, OP, CTRL, FUN, PON } from "./constants.js";

export const DAY_2_SERVICES = [
  {
    id: "time-novo",
    clienteCor: "#ff9f43",
    arquivo: "equipe.py",
    saida: "3",
    linhas: [
      {
        indent: 0,
        blocos: [
          VAR("equipe"),
          OP("="),
          PON("["),
          VAL('"Ana"'),
          PON(","),
          VAL('"Bia"'),
          PON(","),
          VAL('"Caio"'),
          PON("]"),
        ],
        distratores: [PON("("), VAL('"Davi"')],
      },
      {
        indent: 0,
        blocos: [FUN("print("), FUN("len("), VAR("equipe"), PON(")"), PON(")")],
        distratores: [FUN("input("), VAR("nomes")],
      },
    ],
  },
  {
    id: "faixas",
    clienteCor: "#4cc9f0",
    arquivo: "faixas.py",
    saida: "Atraso leve",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("atraso"), OP("="), VAL("20")],
        distratores: [OP("=="), VAL("2")],
      },
      {
        indent: 0,
        blocos: [CTRL("if"), VAR("atraso"), OP("<"), VAL("10"), PON(":")],
        distratores: [OP(">"), CTRL("while")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Pontual"'), PON(")")],
        distratores: [VAL('"Atraso leve"')],
      },
      {
        indent: 0,
        blocos: [CTRL("elif"), VAR("atraso"), OP("<"), VAL("30"), PON(":")],
        distratores: [CTRL("else"), OP("<=")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Atraso leve"'), PON(")")],
        distratores: [VAL('"Atraso grave"')],
      },
    ],
  },
  {
    id: "promocao",
    clienteCor: "#f783ac",
    arquivo: "promocao.py",
    saida: "Café em dobro",
    linhas: [
      {
        indent: 0,
        blocos: [VAR("dia"), OP("="), VAL('"terca"')],
        distratores: [OP("=="), VAL('"sexta"')],
      },
      {
        indent: 0,
        blocos: [
          CTRL("if"),
          VAR("dia"),
          OP("=="),
          VAL('"terca"'),
          OP("or"),
          VAR("dia"),
          OP("=="),
          VAL('"quarta"'),
          PON(":"),
        ],
        distratores: [OP("and"), OP("=")],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Café em dobro"'), PON(")")],
        distratores: [VAL('"Sem promoção"')],
      },
    ],
  },
  {
    id: "compras",
    clienteCor: "#6ee7a0",
    arquivo: "compras.py",
    saida: "Comprar ovo",
    linhas: [
      {
        indent: 0,
        blocos: [
          VAR("produtos"),
          OP("="),
          PON("["),
          VAL('"leite"'),
          PON(","),
          VAL('"arroz"'),
          PON("]"),
        ],
        distratores: [PON("("), VAL('"ovo"')],
      },
      {
        indent: 0,
        blocos: [
          CTRL("if"),
          VAL('"ovo"'),
          OP("not"),
          OP("in"),
          VAR("produtos"),
          PON(":"),
        ],
        distratores: [OP("and"), VAL('"leite"')],
      },
      {
        indent: 1,
        blocos: [FUN("print("), VAL('"Comprar ovo"'), PON(")")],
        distratores: [VAL('"Tem ovo"')],
      },
    ],
  },
  {
    id: "gastos",
    clienteCor: "#b388ff",
    arquivo: "gastos.py",
    saida: "250",
    linhas: [
      {
        indent: 0,
        blocos: [
          VAR("gastos"),
          OP("="),
          PON("["),
          VAL("120"),
          PON(","),
          VAL("80"),
          PON(","),
          VAL("50"),
          PON("]"),
        ],
        distratores: [PON("("), VAL("500")],
      },
      {
        indent: 0,
        blocos: [VAR("total"), OP("="), VAL("0")],
        distratores: [OP("=="), VAL("250")],
      },
      {
        indent: 0,
        blocos: [CTRL("for"), VAR("g"), CTRL("in"), VAR("gastos"), PON(":")],
        distratores: [CTRL("while"), FUN("range(")],
      },
      {
        indent: 1,
        blocos: [VAR("total"), OP("="), VAR("total"), OP("+"), VAR("g")],
        distratores: [OP("-"), VAR("gastos")],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("total"), PON(")")],
        distratores: [VAR("g"), FUN("input(")],
      },
    ],
  },
  {
    id: "aprovados",
    clienteCor: "#ffd166",
    interno: true,
    arquivo: "aprovados.py",
    saida: "2",
    linhas: [
      {
        indent: 0,
        blocos: [
          VAR("notas"),
          OP("="),
          PON("["),
          VAL("7"),
          PON(","),
          VAL("4"),
          PON(","),
          VAL("9"),
          PON(","),
          VAL("5"),
          PON("]"),
        ],
        distratores: [PON("("), VAL("6")],
      },
      {
        indent: 0,
        blocos: [VAR("aprovados"), OP("="), VAL("0")],
        distratores: [OP("=="), VAL("2")],
      },
      {
        indent: 0,
        blocos: [CTRL("for"), VAR("n"), CTRL("in"), VAR("notas"), PON(":")],
        distratores: [CTRL("while"), VAR("aprovados")],
      },
      {
        indent: 1,
        blocos: [CTRL("if"), VAR("n"), OP(">="), VAL("6"), PON(":")],
        distratores: [OP(">"), OP("==")],
      },
      {
        indent: 2,
        blocos: [
          VAR("aprovados"),
          OP("="),
          VAR("aprovados"),
          OP("+"),
          VAL("1"),
        ],
        distratores: [OP("-"), VAL("6")],
      },
      {
        indent: 0,
        blocos: [FUN("print("), VAR("aprovados"), PON(")")],
        distratores: [VAR("n"), FUN("input(")],
      },
    ],
  },
];
