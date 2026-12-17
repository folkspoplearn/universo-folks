import { CHARACTERS } from './characters';
import { htmlToText } from './visual';
import { boardOf, boardText, tokenOf, type Board, type Token } from './board';
import { withoutMarks } from './narration';
import { sheetTaskOf, type SheetTask } from './sheet-sim';

/**
 * Atividades das aulas (widget da tela, "confere rapidinho") e simuladores da prática.
 * O conteúdo do cliente tem ~20 formatos; aqui eles viram poucos jeitos de interagir, com a regra
 * junto, para a web e o app se comportarem igual. As telas só desenham.
 */
export interface ActivityOption {
  text: string;
  ok: boolean;
  why?: string;
  /** quanto muda o medidor */
  delta?: number;
  /** indicadores da ligação (KPI) */
  kpi?: { seconds: number; solved: boolean; score: number };
  /** resposta em figura (Escola); `text` é o nome dela, para o leitor de tela */
  token?: Token;
  /** o comentário para a narração, com as marcas de inglês ([[ ]]) */
  spoken?: string;
}
export interface ChoiceStep {
  /** etiqueta curta ("SEMANA 1", "Motivo") */
  tag?: string;
  /** situação, frase ou item em jogo */
  text?: string;
  /** frase a melhorar */
  quote?: string;
  /** falas do cliente já ouvidas (registro no sistema) */
  heard?: string[];
  /** acontece ao chegar neste passo (bateria) */
  before?: number;
  options: ActivityOption[];
  /** opções fixas e curtas (grupos, sim/não): ficam lado a lado e na mesma ordem */
  inline?: boolean;
  /** quadro da pergunta e item a separar (Escola) */
  board?: Board;
  item?: Token;
  /** respostas em cartões lado a lado: figuras ou textos curtos */
  cards?: boolean;
  /** o que a narração fala ao abrir o passo ([[ ]] = inglês) */
  say?: string;
  /** fecha a rodada: mostra o que foi montado e o comentário */
  result?: { label?: string; from: number; sep: string };
  after?: string;
}
export interface Meter { label: string; value: number; goal: number; start: number; unit: string; ok: boolean; pct: number; text: string }
export interface ChoicesActivity {
  kind: 'choices';
  title?: string;
  /** right: só avança com a certa; meter: toda escolha conta e o final depende do medidor */
  mode: 'right' | 'meter';
  steps: ChoiceStep[];
  meter?: { label: string; start: number; goal: number; unit: string };
  kpi?: { tma: number; fcr: number; nps: number };
  win?: { title?: string; text?: string };
  lose?: string;
  nextLabel?: string;
}
export type Tone = 'g' | 'm' | 'b';
export interface DialogOption { text: string; to: string; tone: Tone; why: string }
export interface DialogActivity {
  kind: 'dialog';
  cast: string;
  label: string;
  place?: string;
  context: string;
  start: string;
  nodes: Record<string, { say: string; options: DialogOption[]; end?: Tone }>;
  ends: Record<Tone, { title: string; text: string }>;
}
export interface OrderActivity { kind: 'order'; title?: string; sentence: boolean; pieces: string[]; answer: string[]; fb?: string }
export interface LineRound { say: string; board?: Board; answer: Token[]; pieces: Token[]; fb: string; spoken: string }
/** Tocar na ordem, em rodadas (Escola). A peça intrusa fica em `pieces` e não em `answer`. */
export interface LineActivity { kind: 'line'; rounds: LineRound[] }
export interface PairsRound { title?: string; say: string; left: Token[]; right: Token[]; /** palavras da esquerda em inglês */ english: boolean; why: string; fb: string; spoken: string }
/** Formar pares: uma de cada lado (Escola). A direita já vem embaralhada; left[k] combina com `match[k]`. */
export interface PairsActivity { kind: 'pairs'; rounds: Array<PairsRound & { match: string[] }> }
export interface WordsActivity { kind: 'words'; pause: boolean; nextLabel: string; rounds: Array<{ words: string[]; hit: number[]; fb: string; tip?: string }> }
export interface FlipActivity { kind: 'flip'; labels: [string, string] | null; cards: Array<{ front: string; back: string; note?: string }> }
export interface StepsActivity { kind: 'steps'; list: string[] }
export interface BreatheActivity { kind: 'breathe'; cycles: number; fb?: string }
export interface ReflectActivity { kind: 'reflect'; title: string; questions: Array<{ label: string; ask: string; example: string }> }
export interface KanbanActivity { kind: 'kanban'; wip: number; cards: Array<{ text: string; due: string; done: string }>; fb?: string }
export interface SheetActivity { kind: 'sheet'; task: SheetTask }
export type Activity = ChoicesActivity | DialogActivity | OrderActivity | WordsActivity | FlipActivity | StepsActivity | BreatheActivity | ReflectActivity | KanbanActivity | SheetActivity | LineActivity | PairsActivity;

type Raw = Record<string, unknown>;
const isRec = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const opt = (v: unknown): string | undefined => str(v) || undefined;
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Embaralha sempre do mesmo jeito para o mesmo texto: a certa vem primeiro no conteúdo, e a tela não pode trocar a ordem a cada desenho. */
export function steadyShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    const j = ((h ^ (h >>> 13)) >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const mix = (o: ActivityOption[], seed: string) => steadyShuffle(o, seed + o.map((x) => x.text).join('|'));
/** [textos], [motivos] e a posição da certa */
const optionsOf = (texts: unknown, whys: unknown, right = 0): ActivityOption[] => arr(texts).map((t, k) => ({ text: str(t), ok: k === right, why: opt(arr(whys)[k]) }));

const choices = (a: Omit<ChoicesActivity, 'kind' | 'mode'> & { mode?: ChoicesActivity['mode'] }): ChoicesActivity | null =>
  a.steps.length && a.steps.every((s) => s.options.length > 1 && s.options.every((o) => o.text)) ? { kind: 'choices', mode: 'right', ...a } : null;

/** "Legal, ético, transparente e seguro": as quatro perguntas, na ordem. */
const ETHICS = ['É legal?', 'É ético?', 'É transparente?', 'É seguro para todos?'];

const BUILDERS: Record<string, (w: Raw) => Activity | null> = {
  SORTG(w) {
    const groups = arr(w.groups).map(str);
    return choices({ title: 'Onde entra cada um?', steps: arr(w.items).map(arr).map((it) => ({
      text: str(it[0]), inline: true, options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: opt(it[2]) })),
    })) });
  },
  SLOTS(w) {
    const steps: ChoiceStep[] = [];
    for (const r of arr(w.rounds).filter(isRec)) {
      const from = steps.length;
      const slots = arr(r.slots).map(arr);
      slots.forEach((s, k) => steps.push({
        tag: str(s[0]), text: opt(r.ctx), quote: opt(r.raw) ?? opt(r.say), options: mix(optionsOf(s[1], s[2]), str(r.ctx ?? r.raw)),
        ...(k === slots.length - 1 ? { result: { label: opt(w.outLab), from, sep: str(w.sep) || ' ' }, after: opt(r.fb) } : {}),
      }));
    }
    return choices({ steps });
  },
  POSE: body,
  PALCO: body,
  LIGA(w) {
    const pairs = arr(w.pairs).map((p) => (isRec(p) ? [p.left, p.right, p.why] : arr(p)));
    return matchSteps(pairs.map((p) => ({ left: str(p[0]), right: str(p[1]), why: opt(p[2]) })));
  },
  LACUNA(w) {
    const steps: ChoiceStep[] = [];
    for (const r of arr(w.rounds).filter(isRec)) {
      const gaps = arr(r.gaps).map(str);
      gaps.forEach((g, k) => {
        // lacunas já preenchidas aparecem no texto; a da vez fica em destaque
        let n = 0;
        const text = str(r.t).replace(/_{2,}/g, () => { const i = n++; return i < k ? gaps[i] : i === k ? '［ ? ］' : '____'; });
        steps.push({ text, options: mix(arr(r.bank).map((b) => ({ text: str(b), ok: str(b) === g })), text), ...(k === gaps.length - 1 ? { after: opt(r.fb) } : {}) });
      });
    }
    return choices({ title: 'Complete a frase', steps });
  },
  CRM(w) {
    const lines = arr(w.lines).map(str);
    const conf = arr(w.conf);
    const steps: ChoiceStep[] = arr(w.fields).map(arr).map((f) => ({ tag: str(f[0]), heard: lines.slice(0, num(f[4], lines.length)), text: 'O que você registra neste campo?', options: mix(optionsOf(f[1], f[3], num(f[2])), str(f[0])) }));
    if (conf.length) steps.push({ tag: 'Confirmar', heard: lines, text: 'Como você confirma antes de encerrar?', options: mix(optionsOf(conf[0], conf[2], num(conf[1])), 'conf') });
    return choices({ title: `Atendimento de ${str(w.cust)} · protocolo ${str(w.prot)}`, steps, win: { text: opt(w.fb) } });
  },
  ETICA4(w) {
    const steps: ChoiceStep[] = [];
    for (const r of arr(w.rounds).filter(isRec)) {
      const ans = arr(r.ans);
      ans.forEach((yes, k) => steps.push({
        tag: ETHICS[k], text: str(r.sit), inline: true,
        options: [true, false].map((v) => ({ text: v ? 'Sim' : 'Não', ok: v === yes, why: opt(arr(v === yes ? r.why : r.no)[k]) })),
        ...(k === ans.length - 1 ? { after: opt(r.fb) } : {}),
      }));
    }
    return choices({ title: 'As quatro perguntas', steps, win: { text: opt(w.end) } });
  },
  MEDIDOR(w) {
    return choices({
      mode: 'meter', meter: { label: str(w.unit), start: num(w.start), goal: num(w.goal), unit: '%' }, nextLabel: opt(w.nx),
      steps: arr(w.ev).map(arr).map((e, k) => ({ tag: `${str(w.step) || 'MOMENTO'} ${k + 1}`, text: str(e[0]), options: mix(arr(e[1]).map(arr).map((o) => ({ text: str(o[0]), delta: num(o[1]), ok: num(o[1]) > 0, why: opt(o[2]) })), str(e[0])) })),
      win: { title: opt(w.winSay) ?? opt(w.winT), text: opt(w.fb) }, lose: opt(w.lose),
    });
  },
  BAT(w) {
    const acts = arr(w.acts).map(arr).map((o) => ({ text: str(o[0]), delta: num(o[1]), ok: num(o[1]) > 0, why: opt(o[2]) }));
    return choices({
      mode: 'meter', meter: { label: 'Sua bateria', start: num(w.start), goal: num(w.goal), unit: '%' },
      steps: arr(w.ev).map(arr).map((e, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: str(e[0]), before: num(e[1]), options: mix(acts, str(e[0])) })),
      win: { title: 'Você chegou bem ao fim do turno', text: opt(w.fb) }, lose: 'A bateria acabou antes do fim do turno. Tente de novo, recarregando entre as ligações.',
    });
  },
  KPI(w) {
    const m = isRec(w.meta) ? w.meta : {};
    return choices({
      mode: 'meter', kpi: { tma: num(m.tma, 300), fcr: num(m.fcr, 80), nps: num(m.nps, 8) },
      steps: arr(w.calls).filter(isRec).map((c, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: str(c.c), options: mix(arr(c.o).map(arr).map((o) => ({ text: str(o[0]), ok: o[5] === 'g', why: opt(o[4]), kpi: { seconds: num(o[1]), solved: o[2] === true, score: num(o[3]) } })), str(c.c)) })),
      win: { title: 'Indicadores na meta', text: opt(w.fb) }, lose: 'Algum indicador ficou fora da meta. Tente de novo, equilibrando tempo, solução e cuidado.',
    });
  },
  CHAT: dialog,
  DIALOG: dialog,
  ORDEM(w) {
    const list = arr(w.list).map(str).filter(Boolean);
    return order(list, list, false, opt(w.fb));
  },
  TAPW(w) {
    const rounds = arr(w.rounds).filter(isRec).map((r) => ({ words: arr(r.w).map(str), hit: arr(r.hit).map((h) => num(h, -1)).filter((h) => h >= 0), fb: str(r.fb), tip: opt(r.tip) })).filter((r) => r.words.length && r.hit.length);
    return rounds.length ? { kind: 'words', pause: w.gap === true, nextLabel: str(w.nx) || 'Próxima frase', rounds } : null;
  },
  FLIP(w) {
    const cards = arr(w.list).map(arr).map((c) => ({ front: str(c[0]), back: str(c[1]), note: opt(c[2]) })).filter((c) => c.front && c.back);
    const lab = arr(w.lab).map(str);
    return cards.length ? { kind: 'flip', labels: lab.length >= 2 ? [lab[0], lab[1]] : null, cards } : null;
  },
  STEPS(w) {
    const list = arr(w.list).map(str).filter(Boolean);
    return list.length > 1 ? { kind: 'steps', list } : null;
  },
  RESP: (w) => ({ kind: 'breathe', cycles: Math.max(1, Math.min(10, num(w.cycles, 3))), fb: opt(w.fb) }),
  REFLECT(w) {
    const questions = arr(w.qs).map(arr).map((q) => ({ label: str(q[0]), ask: str(q[1]), example: str(q[2]) })).filter((q) => q.ask || q.label);
    return questions.length ? { kind: 'reflect', title: str(w.outT) || 'Sua reflexão', questions } : null;
  },
  KANBAN(w) {
    const cards = arr(w.cards).map(arr).map((c) => ({ text: str(c[0]), due: str(c[1]), done: str(c[2]) })).filter((c) => c.text);
    return cards.length ? { kind: 'kanban', wip: Math.max(1, num(w.wip, 2)), cards, fb: opt(w.fb) } : null;
  },
  XL: sheet,
  EXCEL: sheet,
  // ---- Escola
  KTAP(w) {
    return choices({ title: 'Toque na resposta', steps: arr(w.rounds).filter(isRec).map((r) => {
      const opts = arr(r.o).map(tokenOf);
      const right = arr(r.o).indexOf(r.ok);
      const title = withoutMarks(str(r.t));
      const ask = withoutMarks(str(r.say));
      const seen = boardOf(opt(r.vis));
      return {
        say: str(r.say) || str(r.t),
        // a pergunta que já está escrita no quadro não se repete
        text: seen && boardText(seen).toLowerCase() === (ask || title).toLowerCase() ? undefined : ask || title,
        // o título curto só aparece quando diz algo que a pergunta não diz
        board: seen ?? (title && ask && !ask.toLowerCase().includes(title.toLowerCase().replace(/[.…?!]+$/, '')) ? { t: 'text' as const, text: title, look: 'plain' as const } : undefined),
        cards: opts.some((o) => o.svg) || opts.every((o) => o.text.length <= 16 && o.text.split(/\s/).every((x) => x.length <= 10)),
        options: opts.map((t, k) => ({
          text: withoutMarks(t.text), ok: k === right, ...(t.svg ? { token: t } : {}),
          ...(k === right ? { spoken: opt(r.fb) } : {}),
          why: k === right ? praise(r.fb) : t.svg ? `${t.gender === 'a' ? 'Essa é a' : 'Esse é o'} ${t.text}.` : undefined,
        })),
      };
    }) });
  },
  KSORT(w) {
    const ask = str(w.ask);
    const groups = arr(w.b).map(str);
    return choices({ title: ask, steps: arr(w.items).map(arr).map((it) => {
      const item = tokenOf(it[0]);
      const say = str(it[3]);
      const hint = withoutMarks(say);
      const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      return {
        // a fala vira texto na tela só quando acrescenta algo ao item ("Cabe numa mão. Uma uva.")
        say: say ? (say.includes('?') ? say : `${say} ${ask}`) : `${item.text}. ${ask}`,
        item: { ...item, text: withoutMarks(item.text) }, inline: true, text: hint && !plain(item.text).includes(plain(hint)) ? hint : undefined,
        options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: praise(it[2]), spoken: opt(it[2]) })),
      };
    }) });
  },
  KLINE(w) {
    const rounds: LineRound[] = arr(w.rounds).filter(isRec).map((r) => {
      const answer = arr(r.seq).map(tokenOf);
      const board = boardOf(opt(r.vis));
      return { say: str(r.say) || 'Toque na ordem certa.', ...(board ? { board } : {}), answer, pieces: scrambled([...answer, ...arr(r.x).map(tokenOf)], answer, (t) => t.text), fb: praise(r.fb) ?? '', spoken: str(r.fb) };
    }).filter((r) => r.answer.length > 1);
    return rounds.length ? { kind: 'line', rounds } : null;
  },
  KPAR(w) {
    const rounds = arr(w.rounds).filter(isRec).map((r) => {
      const pairs = arr(r.pairs).map(arr).filter((p) => p.length >= 2).map((p) => [tokenOf(p[0]), tokenOf(p[1])] as const);
      const rights = pairs.map((p) => p[1]);
      return {
        title: opt(r.t), say: str(r.say) || 'Forme os pares.', english: r.en === true, why: praise(r.why) ?? '', fb: praise(r.fb) ?? '', spoken: str(r.fb),
        left: pairs.map((p) => p[0]), right: scrambled(rights, rights, (t) => t.text), match: rights.map((t) => t.text),
      };
    }).filter((r) => r.left.length > 1);
    return rounds.length ? { kind: 'pairs', rounds } : null;
  },
};

/** A tela já diz "Isso!": o comentário entra sem repetir. */
function praise(v: unknown): string | undefined {
  return withoutMarks(str(v)).replace(/^isso!\s*/i, '') || undefined;
}
/** Embaralha sem nunca começar pronto. */
function scrambled<T>(pieces: T[], answer: T[], key: (t: T) => string): T[] {
  let mixed = steadyShuffle(pieces, answer.map(key).join('|'));
  for (let n = 1; n < pieces.length && answer.every((a, k) => key(mixed[k]) === key(a)); n++) mixed = [...mixed.slice(1), mixed[0]];
  return mixed;
}

function body(w: Raw): Activity | null {
  return choices({ title: 'Escolha a melhor postura', win: { title: opt(w.ok), text: opt(w.fb) }, steps: arr(w.rows).map(arr).map((r) => ({ tag: str(r[0]), options: mix(optionsOf(r[1], [r[2], r[3]]), str(r[0])) })) });
}
function sheet(w: Raw): Activity | null {
  const task = sheetTaskOf(w);
  return task ? { kind: 'sheet', task } : null;
}
function order(pieces: string[], answer: string[], sentence: boolean, fb?: string, title?: string): OrderActivity | null {
  if (answer.length < 2) return null;
  return { kind: 'order', sentence, pieces: scrambled(pieces, answer, (p) => p), answer, fb, title };
}
function matchSteps(pairs: Array<{ left: string; right: string; why?: string }>): Activity | null {
  const rights = steadyShuffle([...new Set(pairs.map((p) => p.right))], pairs.map((p) => p.left).join('|'));
  return choices({ title: 'Qual combina?', steps: pairs.map((p) => ({ text: p.left, options: rights.map((r) => ({ text: r, ok: r === p.right, ...(r === p.right ? { why: p.why } : {}) })) })) });
}
const ENDS: DialogActivity['ends'] = {
  g: { title: 'Boa conversa', text: 'Você ouviu, respondeu com cuidado e chegou a um bom final.' },
  m: { title: 'Quase lá', text: 'Resolveu, mas faltou cuidado em algum ponto. Tente outro caminho.' },
  b: { title: 'A conversa desandou', text: 'Volte e tente de novo, por outro caminho.' },
};
const tone = (v: unknown): Tone => (v === 'g' || v === 'm' ? v : 'b');
function dialog(w: Raw): Activity | null {
  const d = isRec(w.dlg) ? w.dlg : null;
  const n = d && isRec(d.n) ? d.n : null;
  if (!d || !n) return null;
  const nodes: DialogActivity['nodes'] = {};
  for (const [id, x] of Object.entries(n)) {
    if (!isRec(x)) return null;
    const options = arr(x.opts).map(arr).map((o) => ({ text: str(o[0]), to: str(o[1]), tone: tone(o[2]), why: str(o[3]) }));
    nodes[id] = { say: str(x.say), options: steadyShuffle(options, str(x.say) + id), ...(x.end ? { end: tone(x.end) } : {}) };
  }
  const start = str(d.start);
  // conversa quebrada (aponta para uma fala que não existe) não entra: a pessoa ficaria presa
  if (!nodes[start] || Object.values(nodes).some((x) => !x.end && (!x.options.length || x.options.some((o) => !nodes[o.to])))) return null;
  const ends = isRec(d.end) ? d.end : {};
  const end = (t: Tone) => { const e = arr(ends[t]); return e.length ? { title: str(e[0]), text: str(e[1]) } : ENDS[t]; };
  const cast = str(d.cast);
  const name = str(d.who) || CHARACTERS[cast]?.name || 'Cliente';
  return {
    kind: 'dialog', cast, label: d.call === true ? `${name} · ao telefone` : [name, str(d.role)].filter(Boolean).join(' · '), place: opt(d.place),
    context: str(d.ctx), start, nodes, ends: { g: end('g'), m: end('m'), b: end('b') },
  };
}

/** Atividade de um widget ou simulador; null = o app ainda não sabe desenhar esse formato. */
export function activityOf(raw: unknown): Activity | null {
  if (!isRec(raw)) return null;
  const type = (str(raw.type) || str(raw.id)).toUpperCase();
  return Object.prototype.hasOwnProperty.call(BUILDERS, type) ? BUILDERS[type](raw) : null;
}
/**
 * Simulador de uma questão da prática. Na planilha, o pedido do personagem vem no visual da questão
 * (<b>nome · cargo</b>“pedido”): vira a fala dele, e a tela não repete o visual.
 */
export function simulatorActivityOf(q: { simulator?: unknown; visual?: { html?: string } | null }): { activity: Activity; hideVisual: boolean } | null {
  const activity = activityOf(q.simulator);
  if (!activity) return null;
  const cast = isRec(q.simulator) ? str(q.simulator.requestedBy) : '';
  const m = q.visual?.html?.match(/<b>([^<]+)<\/b>\s*“([^<”]+)”/);
  if (activity.kind !== 'sheet' || activity.task.who || !cast || !m) return { activity, hideVisual: false };
  return { activity: { kind: 'sheet', task: { ...activity.task, who: { cast, label: htmlToText(m[1]), ask: htmlToText(m[2]) } } }, hideVisual: true };
}
/** Formatos prontos na web e no app (packages/content-ingest usa a mesma lista nos avisos da importação). */
export const ACTIVITY_TYPES = Object.keys(BUILDERS);

/** "Confere rapidinho": questão solta da tela ou do vídeo, corrigida na hora e sem nota. */
export function checkActivityOf(raw: unknown): { prompt: string; activity: Activity } | null {
  if (!isRec(raw)) return null;
  const prompt = str(raw.prompt);
  const make = (): Activity | null => {
    switch (raw.type) {
      case 'SINGLE_CHOICE':
      case 'TRUE_FALSE': {
        const options = arr(raw.options).filter(isRec).map((o) => ({ text: str(o.text), ok: o.isCorrect === true, why: opt(o.feedback) }));
        return options.some((o) => o.ok) ? choices({ steps: [{ options: raw.type === 'TRUE_FALSE' ? options : mix(options, prompt), inline: raw.type === 'TRUE_FALSE', after: opt(raw.explanation) }] }) : null;
      }
      case 'CLASSIFY': return BUILDERS.SORTG({ groups: raw.groups, items: arr(raw.items).filter(isRec).map((i) => [i.text, i.group, i.feedback]) });
      case 'MATCH_PAIRS': return matchSteps(arr(raw.pairs).filter(isRec).map((p) => ({ left: str(p.left), right: str(p.right) })));
      case 'ORDER':
      case 'BUILD_SENTENCE': return order(arr(raw.pieces).map(str), arr(raw.answer).map(str), raw.type === 'BUILD_SENTENCE', opt(raw.explanation));
      case 'SIMULATOR': return activityOf(raw.simulator);
      default: return null;
    }
  };
  const activity = make();
  return activity ? { prompt, activity } : null;
}

// ------------------------------------------------------------------ escolhas
export interface ChoicesState {
  i: number;
  /** opção marcada no passo atual */
  picked: number | null;
  /** erradas já tentadas neste passo */
  tried: number[];
  /** escolha final de cada passo */
  picks: number[];
  end: 'won' | 'lost' | null;
}
export const startChoices = (): ChoicesState => ({ i: 0, picked: null, tried: [], picks: [], end: null });
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function pickChoice(a: ChoicesActivity, s: ChoicesState, k: number): ChoicesState {
  if (s.end || s.tried.includes(k)) return s;
  if (s.picked !== null && (a.mode === 'meter' || a.steps[s.i].options[s.picked].ok)) return s; // já decidido
  return { ...s, picked: k, tried: a.mode === 'right' && !a.steps[s.i].options[k].ok ? [...s.tried, k] : s.tried };
}
/** O passo atual está resolvido e dá para seguir? */
export const choiceSettled = (a: ChoicesActivity, s: ChoicesState) => s.picked !== null && (a.mode === 'meter' || a.steps[s.i].options[s.picked].ok);
export function nextChoice(a: ChoicesActivity, s: ChoicesState): ChoicesState {
  if (!choiceSettled(a, s)) return s;
  const picks = [...s.picks, s.picked!];
  if (s.i < a.steps.length - 1) return { i: s.i + 1, picked: null, tried: [], picks, end: null };
  const end = a.mode === 'right' || metersOf(a, { ...s, picks, picked: null, i: a.steps.length }).every((m) => m.ok) ? 'won' : 'lost';
  return { ...s, picks, end };
}

/** Medidores com as escolhas feitas até agora (contando a que acabou de ser marcada). */
export function metersOf(a: ChoicesActivity, s: ChoicesState): Meter[] {
  const picks = s.picked !== null && s.picks.length === s.i ? [...s.picks, s.picked] : s.picks;
  const chosen = picks.map((k, i) => a.steps[i].options[k]);
  if (a.meter) {
    let v = a.meter.start;
    a.steps.forEach((st, i) => {
      if (i <= s.i) v = clamp(v + (st.before ?? 0));
      if (chosen[i]) v = clamp(v + (chosen[i].delta ?? 0));
    });
    return [{ ...a.meter, value: v, ok: v >= a.meter.goal, pct: v, text: `${v}${a.meter.unit}` }];
  }
  if (!a.kpi) return [];
  const k = chosen.flatMap((o) => (o.kpi ? [o.kpi] : []));
  const n = k.length;
  const avg = (f: (x: (typeof k)[number]) => number) => (n ? k.reduce((t, x) => t + f(x), 0) / n : 0);
  const [tma, fcr, nps] = [avg((x) => x.seconds), avg((x) => (x.solved ? 100 : 0)), avg((x) => x.score)];
  const time = (sec: number) => `${Math.floor(Math.round(sec) / 60)}min${String(Math.round(sec) % 60).padStart(2, '0')}`;
  const one = (v: number) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  return [
    { label: 'Tempo médio (TMA)', value: tma, goal: a.kpi.tma, start: 0, unit: 's', ok: n > 0 && tma <= a.kpi.tma, pct: clamp((tma / (a.kpi.tma * 1.5)) * 100), text: n ? `${time(tma)} · meta até ${time(a.kpi.tma)}` : `meta até ${time(a.kpi.tma)}` },
    { label: 'Resolvido de primeira (FCR)', value: fcr, goal: a.kpi.fcr, start: 0, unit: '%', ok: n > 0 && fcr >= a.kpi.fcr, pct: fcr, text: n ? `${Math.round(fcr)}% · meta ${a.kpi.fcr}%` : `meta ${a.kpi.fcr}%` },
    { label: 'Nota do cliente', value: nps, goal: a.kpi.nps, start: 0, unit: '', ok: n > 0 && nps >= a.kpi.nps, pct: nps * 10, text: n ? `${one(nps)} · meta ${one(a.kpi.nps)}` : `meta ${one(a.kpi.nps)}` },
  ];
}
/** Frase montada na rodada (ex.: pedido claro), quando o passo fecha uma rodada. */
export function builtText(a: ChoicesActivity, s: ChoicesState): { label?: string; text: string } | null {
  const r = a.steps[s.i]?.result;
  if (!r || !choiceSettled(a, s)) return null;
  const picks = s.picks.length === s.i ? [...s.picks, s.picked!] : s.picks;
  return { label: r.label, text: picks.slice(r.from, s.i + 1).map((k, j) => a.steps[r.from + j].options[k].text).join(r.sep) };
}

/** O que a narração fala depois da escolha. */
export function choiceSpeech(o: ActivityOption): string {
  const w = o.spoken ?? o.why ?? '';
  return o.ok ? (/^(isso|muito bem)/i.test(w) ? w : `Isso! ${w}`.trim()) : `${w ? `Quase. ${w}` : 'Ainda não.'} Tente outra.`;
}
/** Primeira fala da atividade: entra junto com a narração da tela, para uma não cortar a outra. */
export function openingSpeech(a: Activity | null): string {
  if (!a) return '';
  return a.kind === 'choices' ? (a.steps[0].say ?? '') : a.kind === 'line' || a.kind === 'pairs' ? a.rounds[0].say : '';
}

// ------------------------------------------------------------------ conversa
export interface DialogState { node: string; path: Array<{ say: string; option: DialogOption }> }
export const startDialog = (a: DialogActivity): DialogState => ({ node: a.start, path: [] });
export function answerDialog(a: DialogActivity, s: DialogState, k: number): DialogState {
  const n = a.nodes[s.node];
  const option = n.options[k];
  return n.end || !option ? s : { node: option.to, path: [...s.path, { say: n.say, option }] };
}
export const dialogEnd = (a: DialogActivity, s: DialogState): Tone | null => a.nodes[s.node].end ?? null;

// ------------------------------------------------------------------ ordem, palavras e quadro
export interface OrderState { placed: number[]; wrong: number | null }
export const startOrder = (): OrderState => ({ placed: [], wrong: null });
/** Toca na próxima peça: a certa entra; a errada avisa e continua na lista. */
export function placePiece(a: OrderActivity, s: OrderState, k: number): OrderState {
  if (s.placed.includes(k) || s.placed.length >= a.answer.length) return s;
  return a.pieces[k] === a.answer[s.placed.length] ? { placed: [...s.placed, k], wrong: null } : { ...s, wrong: k };
}
export const orderFinished = (a: OrderActivity, s: OrderState) => s.placed.length >= a.answer.length;

export interface LineState extends OrderState { r: number }
export const startLine = (): LineState => ({ r: 0, placed: [], wrong: null });
export function tapLine(a: LineActivity, s: LineState, k: number): LineState {
  const r = a.rounds[s.r];
  const word = (t: Token) => `${t.text}@${t.scale ?? ''}`;
  return { r: s.r, ...placePiece({ kind: 'order', sentence: false, pieces: r.pieces.map(word), answer: r.answer.map(word) }, s, k) };
}
export const lineRoundDone = (a: LineActivity, s: LineState) => s.placed.length >= a.rounds[s.r].answer.length;
export const nextLine = (a: LineActivity, s: LineState): LineState => (lineRoundDone(a, s) && s.r < a.rounds.length - 1 ? { r: s.r + 1, placed: [], wrong: null } : s);
/** Por que a peça tocada ainda não entra. */
export const lineHint = (a: LineActivity, s: LineState): string =>
  s.wrong === null ? '' : a.rounds[s.r].answer.some((t) => t.text === a.rounds[s.r].pieces[s.wrong!].text) ? 'Esse vem depois. Tente outro.' : 'Esse não entra. Tente outro.';

export interface PairsState {
  r: number;
  /** o que está marcado em cada lado, esperando o par */
  left: number | null;
  right: number | null;
  /** pares formados: [esquerda, direita] */
  done: Array<[number, number]>;
  wrong: [number, number] | null;
}
export const startPairs = (): PairsState => ({ r: 0, left: null, right: null, done: [], wrong: null });
/** Toca de um lado (dá para começar por qualquer um): com um de cada, confere o par. */
export function tapPair(a: PairsActivity, s: PairsState, side: 'left' | 'right', k: number): PairsState {
  if (s.done.some((d) => d[side === 'left' ? 0 : 1] === k)) return s;
  const now = { ...s, wrong: null, [side]: s[side] === k ? null : k };
  if (now.left === null || now.right === null) return now;
  const round = a.rounds[s.r];
  const pair: [number, number] = [now.left, now.right];
  const ok = round.match[pair[0]] === round.right[pair[1]].text;
  return { ...now, left: null, right: null, ...(ok ? { done: [...s.done, pair] } : { wrong: pair }) };
}
export const pairsRoundDone = (a: PairsActivity, s: PairsState) => s.done.length >= a.rounds[s.r].left.length;
export const nextPairs = (a: PairsActivity, s: PairsState): PairsState => (pairsRoundDone(a, s) && s.r < a.rounds.length - 1 ? { ...startPairs(), r: s.r + 1 } : s);

export const wordsRight = (r: WordsActivity['rounds'][number], sel: number[]) => sel.length === r.hit.length && r.hit.every((h) => sel.includes(h));

export interface KanbanState { col: Array<0 | 1 | 2>; note: string | null }
export const startKanban = (a: KanbanActivity): KanbanState => ({ col: a.cards.map(() => 0), note: null });
export function moveCard(a: KanbanActivity, s: KanbanState, k: number): KanbanState {
  if (s.col[k] === 2) return s;
  if (s.col[k] === 0 && s.col.filter((c) => c === 1).length >= a.wip) return { ...s, note: `Só ${a.wip} em andamento por vez. Termine uma antes de começar outra.` };
  const col = s.col.map((c, j) => (j === k ? ((c + 1) as 0 | 1 | 2) : c));
  return { col, note: col[k] === 2 ? a.cards[k].done || null : null };
}
export const kanbanFinished = (s: KanbanState) => s.col.every((c) => c === 2);
