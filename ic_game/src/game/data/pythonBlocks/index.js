import { DAY_1_SERVICES } from "./day1Levels.js";
import { DAY_2_SERVICES } from "./day2Levels.js";
import { DAY_3_BUG_SERVICES } from "./day3BugLevels.js";
import { HARD_LEVELS } from "./hardLevels.js";

const DAY_DEFINITIONS = [
  {
    numero: 1,
    horarios: ["08:30", "09:20", "10:10", "11:00", "13:40", "15:10", "16:40"],
    intervaloApos: 3,
    servicos: DAY_1_SERVICES,
  },
  {
    numero: 2,
    horarios: ["08:30", "09:40", "10:50", "13:30", "15:00", "16:30"],
    intervaloApos: 2,
    perguntaDia: 1,
    servicos: DAY_2_SERVICES,
  },
  {
    numero: 3,
    horarios: ["08:30", "09:40", "10:50", "13:30", "15:00", "16:30"],
    intervaloApos: 2,
    perguntaDia: 2,
    temContinuacao: true,
    servicos: DAY_3_BUG_SERVICES,
  },
];

function buildDays(definitions) {
  let startIndex = 0;
  return definitions.map((def) => {
    const servicos = def.servicos.map((servico, idx) => ({
      ...servico,
      dia: def.numero,
      horario: def.horarios[idx],
      ordemNoDia: idx + 1,
      totalNoDia: def.servicos.length,
    }));
    const day = {
      ...def,
      servicos,
      indiceInicial: startIndex,
    };
    startIndex += servicos.length;
    return day;
  });
}

export const DAYS = buildDays(DAY_DEFINITIONS);
export const NORMAL_LEVELS = DAYS.flatMap((d) => d.servicos);
export { HARD_LEVELS };
export const ALL_LEVELS = [...NORMAL_LEVELS, ...HARD_LEVELS];
export const TOTAL_NORMAL = NORMAL_LEVELS.length;

/**
 * Resolve todos os textos localizados de uma fase a partir do `t`/`tm` do vue-i18n.
 * @param {object} level
 * @param {Function} t
 * @param {Function} tm
 */
export function resolveLevelTexts(level, t, tm) {
  const baseKey = `pythonBlocks.levels.${level.id}`;
  const clientData = tm(`${baseKey}.client`) || {};
  const emailData = tm(`${baseKey}.email`) || {};
  const lineHints = tm(`${baseKey}.lineHints`) || [];
  const weekday = level.dia ? t(`pythonBlocks.days.${level.dia}.weekday`) : "";
  const hora = level.dia
    ? `${weekday.slice(0, 3)}, ${level.horario}`
    : emailData.hora || "";

  const isBug = level.tipo === "bug";
  const defaultBugOrders = tm("pythonBlocks.bugDefaultOrders") || [];

  return {
    titulo: t(`${baseKey}.title`),
    resumo: t(`${baseKey}.summary`),
    cliente: {
      ...clientData,
      cor: level.clienteCor,
    },
    email: {
      ...emailData,
      interno: Boolean(level.interno),
      hora,
      ...(isBug
        ? {
            obtido: level.saidaComBug,
            esperado: level.saida,
            pedidos: emailData.pedidos || defaultBugOrders,
          }
        : {}),
    },
    agradecimento: t(`${baseKey}.thanks`),
    aprendizado: t(`${baseKey}.learning`),
    dicaBusca: isBug ? t(`${baseKey}.searchHint`) : "",
    lineHints,
  };
}

/**
 * Resolve todos os textos localizados de um dia a partir do `t`/`tm` do vue-i18n.
 * @param {object} day
 * @param {Function} t
 * @param {Function} tm
 */
export function resolveDayTexts(day, t, tm) {
  const baseKey = `pythonBlocks.days.${day.numero}`;
  const questionData = day.perguntaDia ? tm(`${baseKey}.question`) : null;
  const aprendizados = day.servicos.map((s) =>
    t(`pythonBlocks.levels.${s.id}.learning`),
  );

  return {
    numero: day.numero,
    semana: t(`${baseKey}.weekday`),
    titulo: t(`${baseKey}.title`),
    subtitulo: t(`${baseKey}.subtitle`),
    abertura: tm(`${baseKey}.opening`) || [],
    almoco: tm(`${baseKey}.lunch`) || null,
    fechamento: tm(`${baseKey}.closing`) || [],
    pergunta: questionData
      ? {
          dia: day.perguntaDia,
          texto: questionData.text,
          opcoes: questionData.options,
        }
      : null,
    continua: day.temContinuacao ? t(`${baseKey}.continuation`) : "",
    aprendizados,
  };
}
