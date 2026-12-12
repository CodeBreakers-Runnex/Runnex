import { useState } from "react";
import { cn } from "@/lib/utils";

// Evento sem imagem (ou com URL quebrada) mostrava o texto alternativo
// cru ("featured"/"event") no lugar da foto; cai num gradiente da marca.
export default function EventImage({ src, className }: { src?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className={cn(className, "bg-gradient-to-br from-purple-600/50 via-purple-900/40 to-secondary")} aria-hidden="true" />;
  }
  return <img src={src} alt="" className={className} onError={() => setFailed(true)} />;
}
