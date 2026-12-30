// Adesivos de compartilhamento da corrida: PNG com fundo transparente, para
// colocar por cima de uma foto ou vídeo (Stories, WhatsApp etc.).
// Tudo é desenhado no canvas, sem biblioteca. As funções de formatação e de
// projeção do trajeto são puras (testadas); o desenho em si só roda no
// navegador/WebView.
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DistanceUnit } from "@/lib/settings";

export type StickerStyleId = "empilhado" | "trajeto" | "linha" | "hora" | "distancia";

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

// ─── Estilos disponíveis ─────────────────────────────────────────────────────

export function availableStickerStyles(data: StickerData): StickerStyleOption[] {
  const hasRoute = projectRoute(data.route, 100, 100).length > 0;
  const hasDate = Boolean(data.date && !Number.isNaN(data.date.getTime()));
  const styles: StickerStyleOption[] = [{ id: "empilhado", label: "Empilhado" }];
  if (hasRoute) styles.push({ id: "trajeto", label: "Trajeto" }, { id: "linha", label: "Linha" });
  if (hasDate) styles.push({ id: "hora", label: "Hora" });
  styles.push({ id: "distancia", label: "Distância" });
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
