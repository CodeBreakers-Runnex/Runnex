// Entrega do adesivo: no app Android abre a folha de compartilhar do sistema
// (WhatsApp, Instagram, Fotos, Drive...); no navegador usa o compartilhar do
// aparelho, e baixa ou copia a imagem quando isso não existe.
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export type StickerShareResult = "shared" | "downloaded" | "cancelled" | "failed";

const isNative = () => Capacitor.isNativePlatform();

/** Baixar só faz sentido no navegador; no Android o caminho é compartilhar. */
export const canDownloadSticker = () => !isNative();

export const canCopySticker = () =>
  !isNative() && typeof ClipboardItem !== "undefined" && Boolean(navigator.clipboard?.write);

export function stickerFileName(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `runnex-adesivo-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.png`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}

const wasCancelled = (error: unknown) => {
  const text = `${(error as { name?: string })?.name ?? ""} ${(error as { message?: string })?.message ?? ""}`.toLowerCase();
  return text.includes("abort") || text.includes("cancel");
};

export function downloadStickerBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function shareStickerBlob(blob: Blob, fileName: string): Promise<StickerShareResult> {
  try {
    if (isNative()) {
      const { uri } = await Filesystem.writeFile({
        path: fileName,
        data: await blobToBase64(blob),
        directory: Directory.Cache,
      });
      await Share.share({ title: "Minha corrida no Runnex", files: [uri], dialogTitle: "Compartilhar adesivo" });
      return "shared";
    }
    const file = new File([blob], fileName, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Minha corrida no Runnex" });
      return "shared";
    }
    downloadStickerBlob(blob, fileName);
    return "downloaded";
  } catch (error) {
    return wasCancelled(error) ? "cancelled" : "failed";
  }
}

export async function copyStickerBlob(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}
