export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 480;
export const CODE_FONT = '"DM Mono", "Courier New", monospace';
export const LINE_Y0 = 40;
export const INDENT_PX = 48;
export const BLOCK_HEIGHT = 42;
export const BLOCK_PAD = 18;
export const NOTCH_R = 8;
export const HIGHLIGHT_COLOR = 0x4cc9f0;
export const HIGHLIGHT_COLOR_HARD = 0xff6b6b;

export const BLOCK_TYPES = {
  var: {
    key: "var",
    nameKey: "pythonBlocks.types.var.name",
    helpKey: "pythonBlocks.types.var.help",
    cor: 0x4cc9f0,
  },
  valor: {
    key: "valor",
    nameKey: "pythonBlocks.types.valor.name",
    helpKey: "pythonBlocks.types.valor.help",
    cor: 0xffd166,
  },
  op: {
    key: "op",
    nameKey: "pythonBlocks.types.op.name",
    helpKey: "pythonBlocks.types.op.help",
    cor: 0xff9f43,
  },
  ctrl: {
    key: "ctrl",
    nameKey: "pythonBlocks.types.ctrl.name",
    helpKey: "pythonBlocks.types.ctrl.help",
    cor: 0xb388ff,
  },
  func: {
    key: "func",
    nameKey: "pythonBlocks.types.func.name",
    helpKey: "pythonBlocks.types.func.help",
    cor: 0x6ee7a0,
  },
  pont: {
    key: "pont",
    nameKey: "pythonBlocks.types.pont.name",
    helpKey: "pythonBlocks.types.pont.help",
    cor: 0xcfd8dc,
  },
};

export const toCssColor = (n) => "#" + n.toString(16).padStart(6, "0");

const token = (tipo) => (texto) => ({ texto, tipo });
export const VAR = token("var");
export const VAL = token("valor");
export const OP = token("op");
export const CTRL = token("ctrl");
export const FUN = token("func");
export const PON = token("pont");
