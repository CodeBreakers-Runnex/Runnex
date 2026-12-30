// Adesivos de compartilhamento da corrida: PNG com fundo transparente, para
// colocar por cima de uma foto ou vídeo (Stories, WhatsApp etc.).
// Tudo é desenhado no canvas, sem biblioteca. As funções de formatação e de
// projeção do trajeto são puras (testadas); o desenho em si só roda no
// navegador/WebView.
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { splitPace, type RunSplit } from "@/lib/runSplits";
import type { DistanceUnit } from "@/lib/settings";

export type StickerStyleId =
  | "placar" | "trajeto" | "faixa" | "relogio" | "velocidade" | "peitoral"
  | "medalha" | "painel" | "fita" | "pista" | "parciais" | "cidade";

export interface StickerPoint {
  lat: number;
  lng: number;
}

export interface StickerData {
  distanceKm: number;
  durationSeconds: number;
  /** Ritmo médio por km, como o app grava: 5'17". */
  pace: string;
  route?: StickerPoint[] | null;
  date?: Date | null;
  unit?: DistanceUnit;
  /** Digitada pela pessoa: a corrida não guarda onde aconteceu. */
  city?: string;
  splits?: RunSplit[] | null;
  /** Ganho de elevação em metros, quando a corrida tem. */
  elevationGainM?: number | null;
}

export interface StickerStyleOption {
  id: StickerStyleId;
  label: string;
}

export const STICKER_WIDTH = 1080;
export const STICKER_HEIGHT = 1920;

const KM_TO_MI = 0.621371;
const KM_PER_MI = 1.609344;
const MAX_DRAWN_POINTS = 400;

// ─── Formatação ──────────────────────────────────────────────────────────────

export function formatStickerDistance(km: number, unit: DistanceUnit = "km") {
  const value = unit === "mi" ? km * KM_TO_MI : km;
  return { value: (Number.isFinite(value) ? value : 0).toFixed(2).replace(".", ","), unit };
}

/** "13m 53s" abaixo de 1 hora; "1h 25m" a partir de 1 hora. */
export function formatStickerDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  if (minutes > 0) return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
  return `${seconds}s`;
}

/** Aceita o ritmo do app (5'16"), "mm:ss", "hh:mm:ss" e "mm:ss/km"; devolve segundos ou null. */
export function parseClock(text: string | null | undefined): number | null {
  const match = /^(?:(\d+):)?(\d{1,3})[:'](\d{2})/.exec((text ?? "").trim());
  if (!match) return null;
  const [, hours, minutes, seconds] = match;
  return Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** Ritmo por km ("5:17") convertido para a unidade escolhida. */
export function formatStickerPace(pace: string, unit: DistanceUnit = "km") {
  const perKm = parseClock(pace);
  const label = unit === "mi" ? "/mi" : "/km";
  if (perKm === null || perKm <= 0) return { value: "--:--", unit: label };
  const seconds = Math.round(unit === "mi" ? perKm * KM_PER_MI : perKm);
  return { value: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`, unit: label };
}

export const formatStickerClock = (date: Date) => format(date, "HH:mm");
export const formatStickerWeekday = (date: Date) => format(date, "EEEE", { locale: ptBR });
export const formatStickerDate = (date: Date) => format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR });

// ─── Trajeto ─────────────────────────────────────────────────────────────────

/**
 * Projeta o trajeto (lat/lng) para pixels dentro de width x height, mantendo
 * a proporção real (corrige o encolhimento da longitude pela latitude) e
 * centralizando. Devolve [] se não houver trajeto desenhável (menos de 2
 * pontos válidos ou todos no mesmo lugar).
 */
export function projectRoute(points: StickerPoint[] | null | undefined, width: number, height: number) {
  const valid = (points ?? []).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  if (valid.length < 2) return [];

  const meanLat = valid.reduce((sum, p) => sum + p.lat, 0) / valid.length;
  const kx = Math.cos((meanLat * Math.PI) / 180);
  const xs = valid.map((p) => p.lng * kx);
  const ys = valid.map((p) => -p.lat);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  // Uns 10 metros de variação: abaixo disso é GPS parado, não trajeto.
  if (Math.max(spanX, spanY) < 0.0001) return [];

  const scale = Math.min(spanX > 0 ? width / spanX : Infinity, spanY > 0 ? height / spanY : Infinity);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;
  const step = Math.max(1, Math.ceil(valid.length / MAX_DRAWN_POINTS));
  const projected = valid.map((_, i) => ({
    x: offsetX + (xs[i] - minX) * scale,
    y: offsetY + (ys[i] - minY) * scale,
  }));
  const kept = projected.filter((_, i) => i % step === 0);
  // Mantém sempre o último ponto, para o trajeto fechar onde terminou.
  if (step > 1) kept.push(projected[projected.length - 1]);
  return kept;
}

// ─── Parciais ────────────────────────────────────────────────────────────────

const MAX_SPLIT_ROWS = 12;

/**
 * Km completos para o gráfico. Acima de 12, agrupa km seguidos para caber:
 * uma maratona vira blocos de 4 km. As parciais são sempre por km.
 */
export function stickerSplits(data: StickerData) {
  const full = (data.splits ?? []).filter((split) => split.complete);
  const size = Math.max(1, Math.ceil(full.length / MAX_SPLIT_ROWS));
  const rows: { label: string; pace: string; secondsPerKm: number }[] = [];
  for (let i = 0; i < full.length; i += size) {
    const group = full.slice(i, i + size);
    const seconds = group.reduce((sum, split) => sum + split.seconds, 0);
    const first = group[0].km;
    const last = group[group.length - 1].km;
    rows.push({
      label: first === last ? `${first}` : `${first}-${last}`,
      pace: splitPace({ km: first, distanceKm: group.length, seconds, complete: true }),
      secondsPerKm: seconds / group.length,
    });
  }
  return rows;
}

// ─── Estilos disponíveis ─────────────────────────────────────────────────────

export function availableStickerStyles(data: StickerData): StickerStyleOption[] {
  const hasRoute = projectRoute(data.route, 100, 100).length > 0;
  const hasDate = Boolean(data.date && !Number.isNaN(data.date.getTime()));
  const styles: StickerStyleOption[] = [{ id: "placar", label: "Placar" }];
  if (hasRoute) styles.push({ id: "trajeto", label: "Trajeto" }, { id: "faixa", label: "Chegada" });
  if (hasDate) styles.push({ id: "peitoral", label: "Peitoral" });
  styles.push({ id: "medalha", label: "Medalha" }, { id: "pista", label: "Pista" }, { id: "velocidade", label: "Velocidade" });
  if (hasDate) styles.push({ id: "relogio", label: "Relógio" });
  if (stickerSplits(data).length > 0) styles.push({ id: "parciais", label: "Parciais" });
  styles.push({ id: "painel", label: "Painel" }, { id: "fita", label: "Fita" }, { id: "cidade", label: "Cidade" });
  return styles;
}

// ─── Desenho ─────────────────────────────────────────────────────────────────
// Linguagem visual do Runnex: peças cheias em preto e roxo, inclinadas como
// quem corre, e objetos de prova (peitoral, medalha, pista, placa, relógio).

const FONT = '"Space Grotesk", Inter, system-ui, sans-serif';
const WHITE = "#ffffff";
const INK = "#0d0a14";
const LILAC = "#d8b4fe";
const PURPLE = "#a855f7";
const DEEP = "#7c3aed";
/** Inclinação das peças: quanto anda para o lado a cada pixel de altura. */
const SLANT = 0.2;

type Ctx = CanvasRenderingContext2D;
type TextAlign = "left" | "center" | "right";
type TextOptions = { weight?: number; color?: string; align?: TextAlign; tracking?: number; maxWidth?: number };

function setFont(ctx: Ctx, size: number, weight = 700, tracking = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${tracking}px`;
}

function textWidth(ctx: Ctx, text: string, size: number, weight = 700, tracking = 0) {
  ctx.save();
  setFont(ctx, size, weight, tracking);
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/** Escreve o texto; com maxWidth, diminui a fonte até caber. */
function drawText(ctx: Ctx, text: string, x: number, y: number, size: number, opts: TextOptions = {}) {
  const weight = opts.weight ?? 700;
  const tracking = opts.tracking ?? 0;
  const width = textWidth(ctx, text, size, weight, tracking);
  const fit = opts.maxWidth && width > opts.maxWidth ? opts.maxWidth / width : 1;
  ctx.save();
  setFont(ctx, size * fit, weight, tracking * fit);
  ctx.fillStyle = opts.color ?? WHITE;
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** RUNNEX com o X destacado, centralizado em cx. */
function drawWordmark(ctx: Ctx, cx: number, baseline: number, size: number, color = WHITE, accent = PURPLE) {
  const tracking = size * 0.12;
  const head = textWidth(ctx, "RUNNE", size, 700, tracking);
  const left = cx - (head + textWidth(ctx, "X", size)) / 2;
  drawText(ctx, "RUNNE", left, baseline, size, { align: "left", tracking, color });
  drawText(ctx, "X", left + head, baseline, size, { align: "left", color: accent });
}

function fill(ctx: Ctx, color: string | CanvasGradient, trace: () => void, shadow = false) {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  trace();
  ctx.fill();
  ctx.restore();
}

function stroke(ctx: Ctx, color: string | CanvasGradient, width: number, trace: () => void) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  trace();
  ctx.stroke();
  ctx.restore();
}

/** Peça inclinada: a base fica recuada para a esquerda em relação ao topo. */
function slab(ctx: Ctx, x: number, y: number, width: number, height: number, color: string | CanvasGradient, shadow = false) {
  const lean = height * SLANT;
  fill(ctx, color, () => {
    ctx.moveTo(x + lean, y);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x + width - lean, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
  }, shadow);
}

const box = (ctx: Ctx, x: number, y: number, width: number, height: number, radius: number) => () => ctx.roundRect(x, y, width, height, radius);
const dot = (ctx: Ctx, x: number, y: number, radius: number) => () => ctx.arc(x, y, radius, 0, Math.PI * 2);

/** Trajeto com largada (anel) e chegada (ponto cheio). */
function drawRoute(ctx: Ctx, data: StickerData, cx: number, cy: number, width: number, height: number) {
  const points = projectRoute(data.route, width, height);
  if (!points.length) return;
  ctx.save();
  ctx.translate(cx - width / 2, cy - height / 2);
  const trace = () => points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  stroke(ctx, INK, 40, trace);
  stroke(ctx, PURPLE, 20, trace);
  const start = points[0];
  const end = points[points.length - 1];
  fill(ctx, INK, dot(ctx, start.x, start.y, 32));
  stroke(ctx, WHITE, 10, dot(ctx, start.x, start.y, 18));
  fill(ctx, INK, dot(ctx, end.x, end.y, 32));
  fill(ctx, WHITE, dot(ctx, end.x, end.y, 22));
  ctx.restore();
}

function statsOf(data: StickerData) {
  const unit = data.unit ?? "km";
  return {
    distance: formatStickerDistance(data.distanceKm, unit),
    pace: formatStickerPace(data.pace, unit),
    time: formatStickerDuration(data.durationSeconds),
  };
}

function statList(data: StickerData) {
  const { distance, pace, time } = statsOf(data);
  const list = [
    { label: "DISTÂNCIA", value: `${distance.value} ${distance.unit}` },
    { label: "RITMO", value: `${pace.value} ${pace.unit}` },
    { label: "TEMPO", value: time },
  ];
  if (data.elevationGainM != null) list.push({ label: "ELEVAÇÃO", value: `${Math.round(data.elevationGainM)} m` });
  return list;
}

/** Placar: peças em degrau, a da distância em roxo. */
function drawScoreboard(ctx: Ctx, data: StickerData) {
  const stats = statList(data);
  const height = 190;
  const top = 960 - (stats.length * (height + 18)) / 2;
  stats.forEach((stat, i) => {
    const main = i === 0;
    const x = 200 - i * 40;
    const y = top + i * (height + 18);
    slab(ctx, x, y, 760, height, main ? DEEP : INK, true);
    drawText(ctx, stat.label, x + 90, y + 60, 32, { align: "left", color: LILAC, tracking: 4 });
    drawText(ctx, stat.value, x + 74, y + 152, 96, { align: "left", maxWidth: 600 });
  });
  const y = top + stats.length * (height + 18);
  slab(ctx, 200 - stats.length * 40, y, 330, 76, PURPLE, true);
  drawWordmark(ctx, 365 - stats.length * 40, y + 55, 46, WHITE, INK);
}

/** Trajeto num cartão escuro com rodapé roxo. */
function drawRouteCard(ctx: Ctx, data: StickerData, cx: number) {
  const [x, y, width, height] = [120, 420, 840, 1080];
  ctx.save();
  fill(ctx, INK, box(ctx, x, y, width, height, 56), true);
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 56);
  ctx.clip();
  fill(ctx, DEEP, () => ctx.rect(x, y + height - 250, width, 250));
  ctx.restore();
  drawWordmark(ctx, cx, y + 100, 54);
  drawRoute(ctx, data, cx, y + 470, 620, 560);
  statList(data).slice(0, 3).forEach((stat, i) => {
    const sx = x + 150 + i * 270;
    drawText(ctx, stat.value, sx, y + height - 125, 58, { maxWidth: 240 });
    drawText(ctx, stat.label, sx, y + height - 70, 26, { color: LILAC, tracking: 3 });
  });
}

/** Faixa de chegada atravessando a imagem, com o trajeto acima. */
function drawBanner(ctx: Ctx, data: StickerData, cx: number) {
  const [distance, pace, time] = statList(data);
  drawRoute(ctx, data, cx, 720, 760, 700);
  ctx.save();
  ctx.translate(cx, 1370);
  ctx.rotate(-0.09);
  fill(ctx, DEEP, () => ctx.rect(-700, -120, 1400, 190), true);
  fill(ctx, INK, () => ctx.rect(-700, 70, 1400, 100));
  // Quadriculado de chegada na borda de cima.
  for (let i = 0; i < 70; i += 1) fill(ctx, i % 2 ? WHITE : INK, () => ctx.rect(-700 + i * 20, -140, 20, 20));
  drawText(ctx, distance.value, -470, 25, 140, { align: "left", maxWidth: 560 });
  drawWordmark(ctx, 310, 10, 62, WHITE, INK);
  drawText(ctx, `${pace.value}   /   ${time.value}`.replace("/km   /", "/km   •").replace("/mi   /", "/mi   •"), -470, 138, 52, { align: "left", weight: 600 });
  ctx.restore();
}

/** Relógio de 24 h: o ponto roxo marca a hora da corrida. */
function drawClock(ctx: Ctx, date: Date, cx: number) {
  const cy = 900;
  const angle = (hours: number) => (hours / 24) * Math.PI * 2 - Math.PI / 2;
  const now = date.getHours() + date.getMinutes() / 60;
  fill(ctx, INK, dot(ctx, cx, cy, 360), true);
  for (let h = 0; h < 24; h += 1) {
    const a = angle(h);
    const inner = h % 6 === 0 ? 285 : 305;
    stroke(ctx, h <= now ? PURPLE : "#4b4458", h % 6 === 0 ? 12 : 7, () => {
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * 325, cy + Math.sin(a) * 325);
    });
  }
  const a = angle(now);
  fill(ctx, WHITE, dot(ctx, cx + Math.cos(a) * 360, cy + Math.sin(a) * 360, 38));
  fill(ctx, DEEP, dot(ctx, cx + Math.cos(a) * 360, cy + Math.sin(a) * 360, 26));
  drawText(ctx, formatStickerClock(date), cx, cy + 45, 172);
  drawText(ctx, formatStickerWeekday(date).toUpperCase(), cx, cy + 125, 40, { color: LILAC, tracking: 4, maxWidth: 440 });
  drawWordmark(ctx, cx, cy - 130, 44);
}

/** Só a distância, com riscos de velocidade atrás. */
function drawSpeed(ctx: Ctx, data: StickerData) {
  const { distance } = statsOf(data);
  [[60, 760, 420, PURPLE], [20, 850, 300, DEEP], [90, 940, 360, INK], [40, 1030, 260, PURPLE]].forEach(([x, y, width, color]) => {
    slab(ctx, x as number, y as number, width as number, 34, color as string);
  });
  slab(ctx, 190, 720, 830, 370, INK, true);
  slab(ctx, 190, 1090, 830, 24, PURPLE);
  drawText(ctx, distance.value, 590, 965, 250, { maxWidth: 610 });
  drawText(ctx, distance.unit === "mi" ? "MILHAS" : "QUILÔMETROS", 560, 1045, 48, { color: LILAC, tracking: 10 });
  slab(ctx, 640, 1134, 340, 80, DEEP, true);
  drawWordmark(ctx, 810, 1191, 46, WHITE, INK);
}

/** Número de peito: a distância é o número do atleta. */
function drawBib(ctx: Ctx, data: StickerData, date: Date, cx: number) {
  const { distance, time } = statsOf(data);
  const [width, height] = [820, 620];
  ctx.save();
  ctx.translate(cx, 960);
  ctx.rotate(-0.05);
  const [x, y] = [-width / 2, -height / 2];
  fill(ctx, WHITE, box(ctx, x, y, width, height, 28), true);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 28);
  ctx.clip();
  fill(ctx, DEEP, () => ctx.rect(x, y, width, 150));
  fill(ctx, INK, () => ctx.rect(x, y + height - 120, width, 120));
  ctx.restore();
  drawWordmark(ctx, 0, y + 102, 76, WHITE, INK);
  drawText(ctx, distance.value, 0, y + 385, 240, { color: INK, maxWidth: 720 });
  drawText(ctx, distance.unit === "mi" ? "MILHAS" : "QUILÔMETROS", 0, y + 466, 38, { color: DEEP, tracking: 8 });
  drawText(ctx, `${format(date, "dd.MM.yyyy")}  •  ${time}`, 0, y + height - 43, 48, { maxWidth: 640 });
  // Furos dos alfinetes.
  for (const px of [x + 44, -x - 44]) for (const py of [y + 44, -y - 44]) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    fill(ctx, INK, dot(ctx, px, py, 15));
    ctx.restore();
  }
  ctx.restore();
}

function drawMedal(ctx: Ctx, data: StickerData, cx: number) {
  const { distance, pace, time } = statsOf(data);
  const cy = 1090;
  const ribbon = (side: 1 | -1, color: string) => fill(ctx, color, () => {
    ctx.moveTo(cx + side * 250, 420);
    ctx.lineTo(cx + side * 90, 420);
    ctx.lineTo(cx - side * 70, 860);
    ctx.lineTo(cx + side * 90, 860);
    ctx.closePath();
  });
  ribbon(-1, PURPLE);
  ribbon(1, DEEP);
  // Borda serrilhada.
  fill(ctx, PURPLE, () => {
    for (let i = 0; i < 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      const r = i % 2 ? 322 : 340;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  }, true);
  fill(ctx, INK, dot(ctx, cx, cy, 296));
  stroke(ctx, DEEP, 6, dot(ctx, cx, cy, 270));
  drawWordmark(ctx, cx, cy - 135, 44);
  drawText(ctx, distance.value, cx, cy + 45, 170, { maxWidth: 440 });
  drawText(ctx, distance.unit.toUpperCase(), cx, cy + 122, 44, { color: LILAC, tracking: 6 });
  drawText(ctx, time, cx, cy + 192, 46, { weight: 600 });
  slab(ctx, cx - 200, cy + 300, 400, 84, WHITE, true);
  drawText(ctx, `${pace.value} ${pace.unit}`, cx, cy + 361, 54, { color: INK });
}

/** Painel de treino: blocos de tamanhos diferentes. */
function drawBoard(ctx: Ctx, data: StickerData) {
  const [distance, pace, time, elevation] = statList(data);
  const top = 1180;
  const cell = (stat: { label: string; value: string }, x: number, y: number, width: number, height: number, color: string, size: number) => {
    fill(ctx, color, box(ctx, x, y, width, height, 36), true);
    drawText(ctx, stat.label, x + 36, y + 62, 28, { align: "left", color: LILAC, tracking: 4 });
    drawText(ctx, stat.value, x + 36, y + height - 40, size, { align: "left", maxWidth: width - 72 });
  };
  cell(distance, 70, top, 560, 300, DEEP, 130);
  cell(pace, 650, top, 360, 300, INK, 78);
  cell(time, 70, top + 320, elevation ? 460 : 620, 200, INK, 84);
  if (elevation) cell(elevation, 550, top + 320, 250, 200, INK, 68);
  const x = elevation ? 820 : 710;
  fill(ctx, PURPLE, box(ctx, x, top + 320, 1010 - x, 200, 36), true);
  drawWordmark(ctx, (x + 1010) / 2, top + 435, elevation ? 36 : 56, WHITE, INK);
}

/** Fita vertical na borda esquerda. */
function drawTape(ctx: Ctx, data: StickerData) {
  const width = 150;
  fill(ctx, DEEP, () => ctx.rect(0, 0, width, STICKER_HEIGHT), true);
  fill(ctx, INK, () => ctx.rect(width, 0, 14, STICKER_HEIGHT));
  // Marcas de fita métrica.
  for (let y = 40; y < STICKER_HEIGHT; y += 40) {
    const long = y % 200 === 0;
    fill(ctx, long ? WHITE : LILAC, () => ctx.rect(width - (long ? 44 : 24), y, long ? 44 : 24, 5));
  }
  const text = statList(data).map((stat) => stat.value).join("  /  ").replace(/ \/(km|mi)/g, "/$1");
  ctx.save();
  ctx.translate(82, 1500);
  ctx.rotate(-Math.PI / 2);
  drawText(ctx, text, 0, 0, 66, { align: "left", maxWidth: 1080 });
  ctx.restore();
  ctx.save();
  ctx.translate(82, 1720);
  ctx.rotate(-Math.PI / 2);
  drawWordmark(ctx, 0, 0, 54, WHITE, INK);
  ctx.restore();
}

/** Pista de atletismo vista de cima. */
function drawTrack(ctx: Ctx, data: StickerData, cx: number) {
  const { distance, pace, time } = statsOf(data);
  const cy = 960;
  const lane = (inset: number, color: string) => {
    const [w, h] = [800 - inset * 2, 1060 - inset * 2];
    fill(ctx, color, box(ctx, cx - w / 2, cy - h / 2, w, h, w / 2), inset === 0);
  };
  lane(0, DEEP);
  [46, 92, 138].forEach((inset) => {
    lane(inset - 3, WHITE);
    lane(inset, inset === 138 ? INK : DEEP);
  });
  // Linha de chegada quadriculada na reta da direita.
  for (let row = 0; row < 2; row += 1) for (let col = 0; col < 7; col += 1) {
    fill(ctx, (row + col) % 2 ? WHITE : INK, () => ctx.rect(cx + 262 + col * 19.7, cy + row * 20, 19.7, 20));
  }
  drawWordmark(ctx, cx, cy - 200, 58);
  drawText(ctx, distance.value, cx, cy + 20, 170, { maxWidth: 460 });
  drawText(ctx, distance.unit.toUpperCase(), cx, cy + 100, 46, { color: LILAC, tracking: 6 });
  drawText(ctx, time, cx, cy + 190, 60, { maxWidth: 440 });
  drawText(ctx, `${pace.value} ${pace.unit}`, cx, cy + 262, 48, { color: LILAC, weight: 600 });
}

/** Placa de rua com o nome da cidade. */
function drawCity(ctx: Ctx, city: string, data: StickerData, cx: number) {
  const name = (city.trim() || "Sua cidade").toUpperCase();
  const { distance, time } = statsOf(data);
  const nameSize = Math.min(120, (120 * 760) / textWidth(ctx, name, 120));
  fill(ctx, INK, box(ctx, cx - 18, 760, 36, 660, 10), true);
  fill(ctx, DEEP, box(ctx, 90, 720, 900, 250, 32), true);
  stroke(ctx, WHITE, 8, box(ctx, 110, 740, 860, 210, 22));
  drawText(ctx, name, cx, 845 + nameSize * 0.35, nameSize);
  // Segunda placa, em forma de seta.
  fill(ctx, INK, () => {
    ctx.moveTo(230, 1010);
    ctx.lineTo(850, 1010);
    ctx.lineTo(930, 1080);
    ctx.lineTo(850, 1150);
    ctx.lineTo(230, 1150);
    ctx.closePath();
  }, true);
  drawText(ctx, `${distance.value} ${distance.unit}  •  ${time}`, 560, 1102, 58, { maxWidth: 580 });
  fill(ctx, PURPLE, box(ctx, cx - 190, 1190, 380, 90, 20), true);
  drawWordmark(ctx, cx, 1252, 50, WHITE, INK);
}

/** Coluna mais alta = km mais rápido (em branco). */
function drawSplits(ctx: Ctx, data: StickerData, cx: number) {
  const rows = stickerSplits(data);
  const [x, y, width, height] = [90, 560, 900, 800];
  fill(ctx, INK, box(ctx, x, y, width, height, 56), true);
  drawText(ctx, "KM A KM", x + 60, y + 105, 60, { align: "left" });
  drawWordmark(ctx, x + width - 180, y + 102, 46);
  const slot = Math.min(150, (width - 100) / Math.max(rows.length, 1));
  const left = cx - (slot * rows.length) / 2;
  const base = y + height - 100;
  const speeds = rows.map((row) => 1 / row.secondsPerKm);
  const [slow, fast] = [Math.min(...speeds), Math.max(...speeds)];
  rows.forEach((row, i) => {
    // Diferenças pequenas de ritmo ficam visíveis; o mais lento ainda tem corpo.
    const ratio = fast > slow ? (speeds[i] - slow) / (fast - slow) : 1;
    const tall = 170 + ratio * 260;
    const middle = left + slot * (i + 0.5);
    const best = speeds[i] === fast;
    const half = slot * 0.36;
    // Só o topo é inclinado: a coluna toda inclinada afinaria nos km rápidos.
    fill(ctx, best ? WHITE : i % 2 ? PURPLE : DEEP, () => {
      ctx.moveTo(middle - half, base);
      ctx.lineTo(middle - half, base - tall + half * 0.5);
      ctx.lineTo(middle + half, base - tall);
      ctx.lineTo(middle + half, base);
      ctx.closePath();
    });
    drawText(ctx, row.pace, middle, base - tall - 18, 34, { maxWidth: slot * 0.92, color: best ? WHITE : LILAC });
    drawText(ctx, row.label, middle, base + 52, 36, { maxWidth: slot * 0.8, weight: 600 });
  });
}

/** Desenha o adesivo num canvas de 1080x1920 (escalado por `scale`), sem fundo. */
export function drawSticker(ctx: Ctx, data: StickerData, style: StickerStyleId, scale = 1) {
  const cx = STICKER_WIDTH / 2;
  const date = data.date ?? new Date();
  ctx.save();
  ctx.clearRect(0, 0, STICKER_WIDTH * scale, STICKER_HEIGHT * scale);
  ctx.scale(scale, scale);
  if (style === "placar") drawScoreboard(ctx, data);
  else if (style === "trajeto") drawRouteCard(ctx, data, cx);
  else if (style === "faixa") drawBanner(ctx, data, cx);
  else if (style === "relogio") drawClock(ctx, date, cx);
  else if (style === "velocidade") drawSpeed(ctx, data);
  else if (style === "peitoral") drawBib(ctx, data, date, cx);
  else if (style === "medalha") drawMedal(ctx, data, cx);
  else if (style === "painel") drawBoard(ctx, data);
  else if (style === "fita") drawTape(ctx, data);
  else if (style === "pista") drawTrack(ctx, data, cx);
  else if (style === "parciais") drawSplits(ctx, data, cx);
  else drawCity(ctx, data.city ?? "", data, cx);
  ctx.restore();
}

// ─── Exportação ──────────────────────────────────────────────────────────────

/** Espera as fontes da marca carregarem, para o canvas não desenhar com a reserva. */
export async function ensureStickerFonts() {
  if (typeof document === "undefined" || !document.fonts?.load) return;
  try {
    await Promise.all([document.fonts.load(`700 100px ${FONT}`), document.fonts.load(`600 40px ${FONT}`)]);
  } catch {
    // Sem a fonte, o canvas usa a fonte do sistema.
  }
}

/** Gera o PNG transparente (1080x1920 por padrão). Null se o canvas não estiver disponível. */
export async function renderStickerBlob(data: StickerData, style: StickerStyleId, width = STICKER_WIDTH): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * STICKER_HEIGHT) / STICKER_WIDTH);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  await ensureStickerFonts();
  drawSticker(ctx, data, style, width / STICKER_WIDTH);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}
