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
  | "empilhado" | "trajeto" | "linha" | "hora" | "distancia"
  | "etiqueta" | "baloes" | "tabela" | "lateral" | "icone" | "cidade" | "parciais";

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
  const styles: StickerStyleOption[] = [{ id: "empilhado", label: "Empilhado" }];
  if (hasRoute) styles.push({ id: "trajeto", label: "Trajeto" }, { id: "linha", label: "Linha" });
  if (hasDate) styles.push({ id: "hora", label: "Hora" });
  styles.push({ id: "distancia", label: "Distância" });
  if (hasDate) styles.push({ id: "etiqueta", label: "Etiqueta" });
  styles.push(
    { id: "baloes", label: "Balões" },
    { id: "tabela", label: "Tabela" },
    { id: "lateral", label: "Lateral" },
    { id: "icone", label: "Pegadas" },
  );
  if (stickerSplits(data).length > 0) styles.push({ id: "parciais", label: "Parciais" });
  styles.push({ id: "cidade", label: "Cidade" });
  return styles;
}

// ─── Desenho ─────────────────────────────────────────────────────────────────

const FONT = '"Space Grotesk", Inter, system-ui, sans-serif';
const WHITE = "#ffffff";
const SOFT_WHITE = "rgba(255,255,255,0.82)";
const PURPLE = "#a855f7";

type Ctx = CanvasRenderingContext2D;
type TextAlign = "left" | "center" | "right";

function setFont(ctx: Ctx, size: number, weight = 700, tracking = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  (ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${tracking}px`;
}

/** Sombra suave: mantém o texto legível sobre fotos claras. */
function shade(ctx: Ctx) {
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 3;
}

function drawText(ctx: Ctx, text: string, x: number, y: number, size: number, opts: { weight?: number; color?: string; align?: TextAlign; tracking?: number } = {}) {
  ctx.save();
  setFont(ctx, size, opts.weight ?? 700, opts.tracking ?? 0);
  ctx.fillStyle = opts.color ?? WHITE;
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "alphabetic";
  shade(ctx);
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Número grande + unidade menor na mesma linha de base, centralizados. */
function drawValue(ctx: Ctx, value: string, unit: string, cx: number, baseline: number, valueSize: number, unitSize: number) {
  ctx.save();
  setFont(ctx, valueSize);
  const valueWidth = ctx.measureText(value).width;
  setFont(ctx, unitSize, 600);
  const gap = unit ? unitSize * 0.22 : 0;
  const unitWidth = unit ? ctx.measureText(unit).width : 0;
  const left = cx - (valueWidth + gap + unitWidth) / 2;
  ctx.restore();
  drawText(ctx, value, left, baseline, valueSize, { align: "left" });
  if (unit) drawText(ctx, unit, left + valueWidth + gap, baseline, unitSize, { align: "left", weight: 600 });
}

function drawStat(ctx: Ctx, label: string, value: string, unit: string, cx: number, top: number, labelSize: number, valueSize: number) {
  drawText(ctx, label, cx, top + labelSize, labelSize, { weight: 600, color: SOFT_WHITE });
  drawValue(ctx, value, unit, cx, top + labelSize + valueSize * 1.02, valueSize, valueSize * 0.62);
}

function drawWordmark(ctx: Ctx, cx: number, baseline: number, size: number) {
  ctx.save();
  setFont(ctx, size, 700, size * 0.3);
  const head = "RUNNE";
  const headWidth = ctx.measureText(head).width;
  const tailWidth = ctx.measureText("X").width;
  const left = cx - (headWidth + tailWidth) / 2;
  ctx.restore();
  drawText(ctx, head, left, baseline, size, { align: "left", tracking: size * 0.3 });
  drawText(ctx, "X", left + headWidth, baseline, size, { align: "left", tracking: size * 0.3, color: PURPLE });
}

function drawRoute(ctx: Ctx, data: StickerData, cx: number, cy: number, width: number, height: number) {
  const points = projectRoute(data.route, width, height);
  if (!points.length) return;
  ctx.save();
  ctx.translate(cx - width / 2, cy - height / 2);
  const trace = () => {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Contorno escuro translúcido por baixo, depois o traço roxo.
  trace();
  ctx.strokeStyle = "rgba(0,0,0,0.38)";
  ctx.lineWidth = 24;
  ctx.stroke();
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#c084fc");
  gradient.addColorStop(1, "#7c3aed");
  trace();
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 14;
  ctx.stroke();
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

/** Lista usada nos estilos que mostram tudo: tabela, balões e lateral. */
function allStats(data: StickerData) {
  const { distance, pace, time } = statsOf(data);
  const list = [
    { label: "Distância", value: `${distance.value} ${distance.unit}` },
    { label: "Ritmo", value: `${pace.value} ${pace.unit}` },
    { label: "Tempo", value: time },
  ];
  if (data.elevationGainM != null) list.push({ label: "Elevação", value: `${Math.round(data.elevationGainM)} m` });
  return list;
}

function outline(ctx: Ctx, width: number, trace: () => void) {
  ctx.save();
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  shade(ctx);
  ctx.beginPath();
  trace();
  ctx.stroke();
  ctx.restore();
}

function textWidth(ctx: Ctx, text: string, size: number, weight = 700) {
  ctx.save();
  setFont(ctx, size, weight);
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/** Diminui a fonte até o texto caber na largura. */
function fitSize(ctx: Ctx, text: string, size: number, maxWidth: number) {
  const width = textWidth(ctx, text, size);
  return width > maxWidth ? (size * maxWidth) / width : size;
}

// Pegadas do Lucide (licença ISC), o mesmo ícone usado no app.
const FOOTPRINTS = [
  "M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z",
  "M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z",
  "M16 17h4",
  "M4 13h4",
];

function drawFootprints(ctx: Ctx, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = PURPLE;
  ctx.lineWidth = 1.5;
  shade(ctx);
  FOOTPRINTS.forEach((path) => ctx.stroke(new Path2D(path)));
  ctx.restore();
}

function drawTag(ctx: Ctx, date: Date, cx: number) {
  const [left, right, top, bottom, teeth] = [cx - 260, cx + 260, 640, 1230, 10];
  outline(ctx, 6, () => {
    ctx.moveTo(left, bottom);
    ctx.lineTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    const step = (right - left) / (teeth * 2);
    for (let i = 1; i <= teeth * 2; i += 1) ctx.lineTo(right - i * step, bottom + (i % 2 ? 26 : 0));
  });
  drawWordmark(ctx, cx, 740, 50);
  drawFootprints(ctx, cx, 890, 190);
  const weekday = formatStickerWeekday(date);
  drawText(ctx, weekday, cx, 1090, fitSize(ctx, weekday, 72, 460));
  drawText(ctx, format(date, "d 'de' MMMM", { locale: ptBR }), cx, 1165, 42, { weight: 600, color: SOFT_WHITE });
}

function drawChips(ctx: Ctx, data: StickerData, cx: number) {
  const chips = allStats(data).map((stat) => `${stat.label} ${stat.value}`);
  if (data.date) chips.unshift(format(data.date, "d MMM yyyy", { locale: ptBR }));
  const [size, padX, height, gap, maxWidth] = [46, 36, 96, 20, 940];
  const rows: { text: string; width: number }[][] = [[]];
  for (const text of chips) {
    const width = textWidth(ctx, text, size, 600) + padX * 2;
    const row = rows[rows.length - 1];
    const used = row.reduce((sum, chip) => sum + chip.width + gap, 0);
    if (row.length && used + width > maxWidth) rows.push([{ text, width }]);
    else row.push({ text, width });
  }
  const top = 960 - (rows.length * (height + gap)) / 2;
  drawWordmark(ctx, cx, top - 50, 60);
  rows.forEach((row, r) => {
    const total = row.reduce((sum, chip) => sum + chip.width, 0) + gap * (row.length - 1);
    let x = cx - total / 2;
    const y = top + r * (height + gap);
    for (const chip of row) {
      const left = x;
      outline(ctx, 5, () => ctx.roundRect(left, y, chip.width, height, height / 2));
      drawText(ctx, chip.text, left + chip.width / 2, y + 64, size, { weight: 600 });
      x += chip.width + gap;
    }
  });
}

function drawTable(ctx: Ctx, data: StickerData) {
  const [left, right] = [90, STICKER_WIDTH - 90];
  const stats = allStats(data);
  let y = 1760 - stats.length * 88;
  drawText(ctx, "RUNNE", left, y - 70, 62, { align: "left", tracking: 18 });
  ctx.save();
  setFont(ctx, 62, 700, 18);
  const head = ctx.measureText("RUNNE").width;
  ctx.restore();
  drawText(ctx, "X", left + head, y - 70, 62, { align: "left", color: PURPLE });
  for (const stat of stats) {
    y += 88;
    drawText(ctx, stat.label, left, y - 28, 50, { align: "left", weight: 600 });
    drawText(ctx, stat.value, right, y - 28, 50, { align: "right" });
    const from = left + textWidth(ctx, stat.label, 50, 600) + 20;
    const to = right - textWidth(ctx, stat.value, 50) - 20;
    ctx.save();
    ctx.setLineDash([3, 14]);
    outline(ctx, 4, () => { ctx.moveTo(from, y - 32); ctx.lineTo(to, y - 32); });
    ctx.restore();
  }
}

/** Texto em pé na borda direita, deixando a foto livre. */
function drawSide(ctx: Ctx, data: StickerData) {
  const text = allStats(data).map((stat) => stat.value).join("   ·   ");
  ctx.save();
  ctx.translate(STICKER_WIDTH - 80, STICKER_HEIGHT / 2);
  ctx.rotate(-Math.PI / 2);
  drawText(ctx, text, 0, 0, fitSize(ctx, text, 64, 1500));
  drawWordmark(ctx, 0, -100, 46);
  ctx.restore();
}

function drawCity(ctx: Ctx, city: string, cx: number) {
  const name = city.trim() || "Sua cidade";
  const size = fitSize(ctx, name, 150, 900);
  outline(ctx, 12, () => {
    ctx.moveTo(cx, 850);
    ctx.bezierCurveTo(cx - 30, 800, cx - 85, 760, cx - 85, 695);
    ctx.arc(cx, 695, 85, Math.PI, 0);
    ctx.bezierCurveTo(cx + 85, 760, cx + 30, 800, cx, 850);
    ctx.moveTo(cx + 28, 695);
    ctx.arc(cx, 695, 28, 0, Math.PI * 2);
  });
  drawText(ctx, name, cx, 1020, size);
  drawWordmark(ctx, cx, 1150, 56);
}

/** Barra mais comprida = km mais rápido. */
function drawSplits(ctx: Ctx, data: StickerData, cx: number) {
  const rows = stickerSplits(data);
  const height = Math.min(96, 1000 / Math.max(rows.length, 1));
  const top = 960 - (rows.length * height) / 2;
  const fastest = Math.min(...rows.map((row) => row.secondsPerKm));
  const size = Math.min(48, height * 0.58);
  drawText(ctx, "Parciais por km", cx, top - 60, 58);
  rows.forEach((row, i) => {
    const middle = top + i * height + height / 2;
    drawText(ctx, row.label, 200, middle + size * 0.35, size, { align: "right", weight: 600 });
    drawText(ctx, row.pace, 900, middle + size * 0.35, size, { align: "left" });
    ctx.save();
    shade(ctx);
    ctx.fillStyle = row.secondsPerKm === fastest ? WHITE : PURPLE;
    ctx.beginPath();
    ctx.roundRect(230, middle - height * 0.25, 640 * (fastest / row.secondsPerKm), height * 0.5, height * 0.25);
    ctx.fill();
    ctx.restore();
  });
  drawWordmark(ctx, cx, top + rows.length * height + 100, 56);
}

/** Desenha o adesivo num canvas de 1080x1920 (escalado por `scale`), sem fundo. */
export function drawSticker(ctx: Ctx, data: StickerData, style: StickerStyleId, scale = 1) {
  ctx.save();
  ctx.clearRect(0, 0, STICKER_WIDTH * scale, STICKER_HEIGHT * scale);
  ctx.scale(scale, scale);
  const cx = STICKER_WIDTH / 2;
  const { distance, pace, time } = statsOf(data);

  if (style === "empilhado") {
    drawStat(ctx, "Distância", distance.value, distance.unit, cx, 620, 46, 132);
    drawStat(ctx, "Ritmo", pace.value, pace.unit, cx, 880, 46, 132);
    drawStat(ctx, "Tempo", time, "", cx, 1140, 46, 132);
    drawWordmark(ctx, cx, 1560, 64);
  } else if (style === "trajeto") {
    drawStat(ctx, "Distância", distance.value, distance.unit, cx, 330, 40, 104);
    drawStat(ctx, "Ritmo", pace.value, pace.unit, cx, 560, 40, 104);
    drawStat(ctx, "Tempo", time, "", cx, 790, 40, 104);
    drawRoute(ctx, data, cx, 1250, 680, 520);
    drawWordmark(ctx, cx, 1640, 56);
  } else if (style === "linha") {
    drawRoute(ctx, data, cx, 720, 780, 780);
    drawWordmark(ctx, cx, 1250, 60);
    const row = [
      { label: "Distância", value: distance.value, unit: distance.unit },
      { label: "Ritmo", value: pace.value, unit: pace.unit },
      { label: "Tempo", value: time, unit: "" },
    ];
    row.forEach((item, i) => drawStat(ctx, item.label, item.value, item.unit, 190 + i * 350, 1340, 34, 62));
  } else if (style === "hora") {
    const date = data.date ?? new Date();
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = WHITE;
    shade(ctx);
    ctx.beginPath();
    ctx.roundRect(cx - 300, 760, 600, 250, 125);
    ctx.stroke();
    ctx.restore();
    drawText(ctx, "HORA DA CORRIDA", cx, 830, 30, { weight: 600, color: SOFT_WHITE, tracking: 6 });
    drawText(ctx, formatStickerClock(date), cx, 955, 128);
    drawText(ctx, formatStickerWeekday(date), cx, 1100, 64, { weight: 600 });
    drawWordmark(ctx, cx, 1250, 56);
  } else if (style === "etiqueta") {
    drawTag(ctx, data.date ?? new Date(), cx);
  } else if (style === "baloes") {
    drawChips(ctx, data, cx);
  } else if (style === "tabela") {
    drawTable(ctx, data);
  } else if (style === "lateral") {
    drawSide(ctx, data);
  } else if (style === "icone") {
    drawFootprints(ctx, cx, 760, 620);
    drawWordmark(ctx, cx, 1200, 60);
    [
      { label: "Distância", value: distance.value, unit: distance.unit },
      { label: "Ritmo", value: pace.value, unit: pace.unit },
      { label: "Tempo", value: time, unit: "" },
    ].forEach((item, i) => drawStat(ctx, item.label, item.value, item.unit, 190 + i * 350, 1290, 34, 62));
  } else if (style === "cidade") {
    drawCity(ctx, data.city ?? "", cx);
  } else if (style === "parciais") {
    drawSplits(ctx, data, cx);
  } else {
    drawText(ctx, "DISTÂNCIA", cx, 800, 48, { weight: 600, color: SOFT_WHITE, tracking: 10 });
    drawValue(ctx, distance.value, distance.unit, cx, 1010, 230, 120);
    drawWordmark(ctx, cx, 1250, 60);
  }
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
