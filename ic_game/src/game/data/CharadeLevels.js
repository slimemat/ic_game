export const CHARADE_LEVELS = [
  {
    id: "charade-1",
    difficulty: "easy",
    nightTheme: false,
    titleKey: "charade.levels.l1.title",
    promptKey: "charade.levels.l1.prompt",
    hintKey: "charade.levels.l1.hint",
    columns: [
      { id: "col-1", labelKey: "charade.entities.desk_1" },
      { id: "col-2", labelKey: "charade.entities.desk_2" },
      { id: "col-3", labelKey: "charade.entities.desk_3" },
    ],
    categories: [
      {
        id: "analyst",
        labelKey: "charade.categories.analyst",
        options: [
          { id: "ana", labelKey: "charade.options.ana" },
          { id: "beto", labelKey: "charade.options.beto" },
          { id: "caio", labelKey: "charade.options.caio" },
        ],
      },
      {
        id: "drink",
        labelKey: "charade.categories.drink",
        options: [
          { id: "coffee", labelKey: "charade.options.coffee" },
          { id: "tea", labelKey: "charade.options.tea" },
          { id: "water", labelKey: "charade.options.water" },
        ],
      },
      {
        id: "language",
        labelKey: "charade.categories.language",
        options: [
          { id: "python", labelKey: "charade.options.python" },
          { id: "sql", labelKey: "charade.options.sql" },
          { id: "java", labelKey: "charade.options.java" },
        ],
      },
    ],
    clues: [
      {
        id: "c1-1",
        textKey: "charade.levels.l1.clues.c1",
        rule: {
          type: "at_column",
          category: "analyst",
          option: "beto",
          colIndex: 1,
        },
      },
      {
        id: "c1-2",
        textKey: "charade.levels.l1.clues.c2",
        rule: {
          type: "at_column",
          category: "drink",
          option: "coffee",
          colIndex: 0,
        },
      },
      {
        id: "c1-3",
        textKey: "charade.levels.l1.clues.c3",
        rule: {
          type: "at_column",
          category: "language",
          option: "python",
          colIndex: 1,
        },
      },
      {
        id: "c1-4",
        textKey: "charade.levels.l1.clues.c4",
        rule: {
          type: "at_column",
          category: "drink",
          option: "tea",
          colIndex: 2,
        },
      },
      {
        id: "c1-5",
        textKey: "charade.levels.l1.clues.c5",
        rule: {
          type: "same_column",
          catA: "analyst",
          optA: "caio",
          catB: "language",
          optB: "java",
        },
      },
      {
        id: "c1-6",
        textKey: "charade.levels.l1.clues.c6",
        rule: {
          type: "at_column",
          category: "analyst",
          option: "caio",
          colIndex: 2,
        },
      },
    ],
  },
  {
    id: "charade-2",
    difficulty: "easy",
    nightTheme: false,
    titleKey: "charade.levels.l2.title",
    promptKey: "charade.levels.l2.prompt",
    hintKey: "charade.levels.l2.hint",
    columns: [
      { id: "col-1", labelKey: "charade.entities.server_a" },
      { id: "col-2", labelKey: "charade.entities.server_b" },
      { id: "col-3", labelKey: "charade.entities.server_c" },
    ],
    categories: [
      {
        id: "rackColor",
        labelKey: "charade.categories.rack_color",
        options: [
          { id: "blue", labelKey: "charade.options.blue" },
          { id: "green", labelKey: "charade.options.green" },
          { id: "amber", labelKey: "charade.options.amber" },
        ],
      },
      {
        id: "os",
        labelKey: "charade.categories.os",
        options: [
          { id: "linux", labelKey: "charade.options.linux" },
          { id: "bsd", labelKey: "charade.options.bsd" },
          { id: "macos", labelKey: "charade.options.macos" },
        ],
      },
      {
        id: "protocol",
        labelKey: "charade.categories.protocol",
        options: [
          { id: "ssh", labelKey: "charade.options.ssh" },
          { id: "https", labelKey: "charade.options.https" },
          { id: "grpc", labelKey: "charade.options.grpc" },
        ],
      },
      {
        id: "shift",
        labelKey: "charade.categories.shift",
        options: [
          { id: "morning", labelKey: "charade.options.morning" },
          { id: "afternoon", labelKey: "charade.options.afternoon" },
          { id: "night", labelKey: "charade.options.night" },
        ],
      },
    ],
    clues: [
      {
        id: "c2-1",
        textKey: "charade.levels.l2.clues.c1",
        rule: {
          type: "at_column",
          category: "rackColor",
          option: "blue",
          colIndex: 0,
        },
      },
      {
        id: "c2-2",
        textKey: "charade.levels.l2.clues.c2",
        rule: {
          type: "at_column",
          category: "os",
          option: "linux",
          colIndex: 0,
        },
      },
      {
        id: "c2-3",
        textKey: "charade.levels.l2.clues.c3",
        rule: {
          type: "at_column",
          category: "protocol",
          option: "ssh",
          colIndex: 0,
        },
      },
      {
        id: "c2-4",
        textKey: "charade.levels.l2.clues.c4",
        rule: {
          type: "at_column",
          category: "shift",
          option: "afternoon",
          colIndex: 0,
        },
      },
      {
        id: "c2-5",
        textKey: "charade.levels.l2.clues.c5",
        rule: {
          type: "at_column",
          category: "rackColor",
          option: "amber",
          colIndex: 1,
        },
      },
      {
        id: "c2-6",
        textKey: "charade.levels.l2.clues.c6",
        rule: { type: "at_column", category: "os", option: "bsd", colIndex: 1 },
      },
      {
        id: "c2-7",
        textKey: "charade.levels.l2.clues.c7",
        rule: {
          type: "at_column",
          category: "protocol",
          option: "grpc",
          colIndex: 1,
        },
      },
      {
        id: "c2-8",
        textKey: "charade.levels.l2.clues.c8",
        rule: {
          type: "at_column",
          category: "shift",
          option: "morning",
          colIndex: 1,
        },
      },
      {
        id: "c2-9",
        textKey: "charade.levels.l2.clues.c9",
        rule: {
          type: "at_column",
          category: "shift",
          option: "night",
          colIndex: 2,
        },
      },
    ],
  },
  {
    id: "charade-3",
    difficulty: "medium",
    nightTheme: true,
    titleKey: "charade.levels.l3.title",
    promptKey: "charade.levels.l3.prompt",
    hintKey: "charade.levels.l3.hint",
    columns: [
      { id: "col-1", labelKey: "charade.entities.room_1" },
      { id: "col-2", labelKey: "charade.entities.room_2" },
      { id: "col-3", labelKey: "charade.entities.room_3" },
      { id: "col-4", labelKey: "charade.entities.room_4" },
    ],
    categories: [
      {
        id: "specialist",
        labelKey: "charade.categories.specialist",
        options: [
          { id: "helena", labelKey: "charade.options.helena" },
          { id: "malu", labelKey: "charade.options.malu" },
          { id: "sergio", labelKey: "charade.options.sergio" },
          { id: "rardi", labelKey: "charade.options.rardi" },
        ],
      },
      {
        id: "badge",
        labelKey: "charade.categories.badge",
        options: [
          { id: "red", labelKey: "charade.options.red" },
          { id: "blue", labelKey: "charade.options.blue" },
          { id: "green", labelKey: "charade.options.green" },
          { id: "yellow", labelKey: "charade.options.yellow" },
        ],
      },
      {
        id: "drink",
        labelKey: "charade.categories.drink",
        options: [
          { id: "coffee", labelKey: "charade.options.coffee" },
          { id: "tea", labelKey: "charade.options.tea" },
          { id: "juice", labelKey: "charade.options.juice" },
          { id: "water", labelKey: "charade.options.water" },
        ],
      },
      {
        id: "tool",
        labelKey: "charade.categories.tool",
        options: [
          { id: "terminal", labelKey: "charade.options.terminal" },
          { id: "debugger", labelKey: "charade.options.debugger" },
          { id: "profiler", labelKey: "charade.options.profiler" },
          { id: "linter", labelKey: "charade.options.linter" },
        ],
      },
    ],
    clues: [
      {
        id: "c3-1",
        textKey: "charade.levels.l3.clues.c1",
        rule: {
          type: "at_column",
          category: "specialist",
          option: "malu",
          colIndex: 0,
        },
      },
      {
        id: "c3-2",
        textKey: "charade.levels.l3.clues.c2",
        rule: {
          type: "at_column",
          category: "badge",
          option: "yellow",
          colIndex: 0,
        },
      },
      {
        id: "c3-3",
        textKey: "charade.levels.l3.clues.c3",
        rule: {
          type: "left_of",
          catA: "badge",
          optA: "blue",
          catB: "badge",
          optB: "green",
          strictlyAdjacent: true,
        },
      },
      {
        id: "c3-4",
        textKey: "charade.levels.l3.clues.c4",
        rule: {
          type: "at_column",
          category: "badge",
          option: "green",
          colIndex: 2,
        },
      },
      {
        id: "c3-5",
        textKey: "charade.levels.l3.clues.c5",
        rule: {
          type: "at_column",
          category: "specialist",
          option: "helena",
          colIndex: 2,
        },
      },
      {
        id: "c3-6",
        textKey: "charade.levels.l3.clues.c6",
        rule: {
          type: "same_column",
          catA: "specialist",
          optA: "helena",
          catB: "tool",
          optB: "debugger",
        },
      },
      {
        id: "c3-7",
        textKey: "charade.levels.l3.clues.c7",
        rule: {
          type: "at_column",
          category: "specialist",
          option: "rardi",
          colIndex: 1,
        },
      },
      {
        id: "c3-8",
        textKey: "charade.levels.l3.clues.c8",
        rule: {
          type: "same_column",
          catA: "specialist",
          optA: "rardi",
          catB: "drink",
          optB: "coffee",
        },
      },
      {
        id: "c3-9",
        textKey: "charade.levels.l3.clues.c9",
        rule: {
          type: "at_column",
          category: "drink",
          option: "tea",
          colIndex: 0,
        },
      },
      {
        id: "c3-10",
        textKey: "charade.levels.l3.clues.c10",
        rule: {
          type: "same_column",
          catA: "badge",
          optA: "red",
          catB: "drink",
          optB: "juice",
        },
      },
      {
        id: "c3-11",
        textKey: "charade.levels.l3.clues.c11",
        rule: {
          type: "same_column",
          catA: "specialist",
          optA: "malu",
          catB: "tool",
          optB: "linter",
        },
      },
      {
        id: "c3-12",
        textKey: "charade.levels.l3.clues.c12",
        rule: {
          type: "same_column",
          catA: "specialist",
          optA: "rardi",
          catB: "tool",
          optB: "terminal",
        },
      },
    ],
  },
];
