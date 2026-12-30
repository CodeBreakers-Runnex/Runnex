// Folha "Compartilhar corrida": galeria com os estilos de adesivo (PNG
// transparente) e os botões para enviar, salvar ou copiar a imagem.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { useBackHandler } from "@/hooks/useBackHandler";
import {
  STICKER_HEIGHT,
  STICKER_WIDTH,
  availableStickerStyles,
  drawSticker,
  ensureStickerFonts,
  renderStickerBlob,
  type StickerData,
  type StickerStyleId,
} from "@/lib/runSticker";
import {
  canCopySticker,
  copyStickerBlob,
  saveStickerBlob,
  shareStickerBlob,
  stickerFileName,
} from "@/services/shareSticker";
import type { RunSplit } from "@/lib/runSplits";
import { cn } from "@/lib/utils";

const PREVIEW_WIDTH = 360;
const CITY_KEY = "runnex-sticker-city";
const CHECKERBOARD = "repeating-conic-gradient(#3a3a40 0% 25%, #28282c 0% 50%) 0 0 / 24px 24px";

interface StickerSheetProps {
  open: boolean;
  onClose: () => void;
  data: StickerData;
  /** Busca as parciais ao abrir; sem elas, o estilo Parciais não aparece. */
  loadSplits?: () => Promise<RunSplit[]>;
  /** Atalho para o compartilhar só texto que já existia. */
  onShareText?: () => void;
}

type Busy = "share" | "download" | "copy" | null;

const readCity = () => {
  try {
    return localStorage.getItem(CITY_KEY) ?? "";
  } catch {
    return "";
  }
};

function StickerThumb({ data, style }: { data: StickerData; style: StickerStyleId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return undefined;
    void ensureStickerFonts().then(() => {
      if (alive) drawSticker(ctx, data, style, PREVIEW_WIDTH / STICKER_WIDTH);
    });
    return () => {
      alive = false;
    };
  }, [data, style]);
  return (
    <canvas
      ref={ref}
      width={PREVIEW_WIDTH}
      height={Math.round((PREVIEW_WIDTH * STICKER_HEIGHT) / STICKER_WIDTH)}
      aria-hidden="true"
      className="block aspect-[9/16] w-full"
      style={{ background: CHECKERBOARD }}
    />
  );
}

export default function StickerSheet({ open, onClose, data, loadSplits, onShareText }: StickerSheetProps) {
  const reduceMotion = useReducedMotion();
  const [city, setCity] = useState(readCity);
  const [splits, setSplits] = useState<RunSplit[] | null>(null);
  const stickerData = useMemo<StickerData>(() => ({ ...data, city, splits: data.splits ?? splits }), [data, city, splits]);
  const styles = useMemo(() => availableStickerStyles(stickerData), [stickerData]);
  const [chosen, setChosen] = useState<StickerStyleId>("empilhado");
  const [busy, setBusy] = useState<Busy>(null);
  const loadSplitsRef = useRef(loadSplits);
  loadSplitsRef.current = loadSplits;
  // Se o estilo escolhido deixou de existir (ex.: corrida sem trajeto), cai no primeiro.
  const style = styles.some((item) => item.id === chosen) ? chosen : styles[0].id;

  useBackHandler(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || splits || !loadSplitsRef.current) return undefined;
    let alive = true;
    // Falhou (sem internet, servidor antigo): os outros estilos continuam.
    loadSplitsRef.current().then((list) => { if (alive) setSplits(list); }).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [open, splits]);

  const changeCity = (value: string) => {
    setCity(value);
    try {
      localStorage.setItem(CITY_KEY, value);
    } catch {
      // Sem armazenamento, só não lembra na próxima vez.
    }
  };

  const makeBlob = async () => {
    const blob = await renderStickerBlob(stickerData, style);
    if (!blob) toast.error("Não foi possível gerar o adesivo neste aparelho.");
    return blob;
  };

  const run = async (kind: Exclude<Busy, null>, action: (blob: Blob) => Promise<void> | void) => {
    if (busy) return;
    if (style === "cidade" && !city.trim()) {
      toast.info("Digite a cidade para usar este adesivo.");
      return;
    }
    setBusy(kind);
    try {
      const blob = await makeBlob();
      if (blob) await action(blob);
    } finally {
      setBusy(null);
    }
  };

  const share = () =>
    run("share", async (blob) => {
      const result = await shareStickerBlob(blob, stickerFileName());
      if (result === "downloaded") toast.success("Adesivo baixado.");
      else if (result === "failed") toast.error("Não foi possível compartilhar o adesivo.");
    });

  const download = () =>
    run("download", async (blob) => {
      if (await saveStickerBlob(blob, stickerFileName())) toast.success("Adesivo salvo.");
      else toast.error("Não foi possível salvar aqui. Use Compartilhar.");
    });

  const copy = () =>
    run("copy", async (blob) => {
      if (await copyStickerBlob(blob)) toast.success("Adesivo copiado.");
      else toast.error("Não foi possível copiar a imagem. Use Compartilhar.");
    });

  const fade = { duration: reduceMotion ? 0 : 0.2 };

  // No body: dentro do cartão, o vidro (backdrop-filter) e o overflow-hidden
  // prenderiam e cortariam a folha.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="sticker-sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          className="fixed inset-0 z-[1200] flex items-end justify-center p-4 sm:items-center"
        >
          <div className="absolute inset-0 bg-background/75 backdrop-blur-md" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sticker-title"
            initial={reduceMotion ? false : { y: 28, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { y: 28, scale: 0.97 }}
            transition={fade}
            className={cn(GLASS_CARD_CLASS, "relative flex max-h-[92vh] w-full max-w-md flex-col p-5")}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.24em] text-muted-foreground">Adesivo</p>
                <h2 id="sticker-title" className="font-display text-2xl font-black text-purple-500">
                  Compartilhar corrida
                </h2>
              </div>
              <button
                onClick={onClose}
                className="bg-card border border-border flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div role="group" aria-label="Estilo do adesivo" className="-mx-1 grid min-h-0 flex-1 auto-rows-max grid-cols-2 gap-3 overflow-y-auto px-1 py-1">
              {styles.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setChosen(item.id)}
                  aria-pressed={item.id === style}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border-2 pb-2 transition-colors",
                    item.id === style ? "border-purple-500 bg-purple-600/20" : "border-border bg-card",
                  )}
                >
                  <StickerThumb data={stickerData} style={item.id} />
                  <span className="mt-2 block text-sm font-bold">{item.label}</span>
                  {item.id === style && (
                    <Check size={18} aria-hidden="true" className="absolute right-2 top-2 rounded-full bg-purple-600 p-0.5 text-white" />
                  )}
                </button>
              ))}
            </div>

            {style === "cidade" && (
              <label className="mt-3 block text-sm font-bold">
                Cidade
                <input
                  value={city}
                  onChange={(event) => changeCity(event.target.value)}
                  maxLength={40}
                  placeholder="Onde você correu?"
                  autoComplete="off"
                  className="mt-1 h-12 w-full rounded-xl border border-border bg-card px-4 text-base font-normal"
                />
              </label>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={share}
                disabled={busy !== null}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60"
              >
                <Share2 size={16} /> {busy === "share" ? "Gerando..." : "Compartilhar"}
              </button>
              <button
                type="button"
                onClick={download}
                disabled={busy !== null}
                aria-label="Salvar adesivo"
                className="bg-card border border-border flex h-12 w-12 items-center justify-center rounded-xl text-foreground disabled:opacity-60"
              >
                <Download size={18} />
              </button>
              {canCopySticker() && (
                <button
                  type="button"
                  onClick={copy}
                  disabled={busy !== null}
                  aria-label="Copiar adesivo"
                  className="bg-card border border-border flex h-12 w-12 items-center justify-center rounded-xl text-foreground disabled:opacity-60"
                >
                  <Copy size={18} />
                </button>
              )}
            </div>

            {onShareText && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onShareText();
                }}
                className="mt-3 w-full text-center text-xs font-bold text-muted-foreground underline"
              >
                Enviar só como texto
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
