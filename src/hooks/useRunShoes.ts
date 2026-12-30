import { useEffect, useRef, useState } from "react";
import { getShoes } from "@/services/shoesApi";
import type { RunningShoe } from "@/types";

const defaultShoeId = (shoes: RunningShoe[]) => shoes.find((shoe) => shoe.isDefault && !shoe.retired)?.id ?? null;

// Carrega os tênis do usuário e controla qual está vinculado à corrida.
// `selectionMade` evita que a carga assíncrona sobrescreva uma escolha
// feita antes (pelo usuário ou pela recuperação de uma corrida salva).
export function useRunShoes(uid: string | undefined) {
  const [shoes, setShoes] = useState<RunningShoe[]>([]);
  const [selectedShoeId, setSelectedShoeId] = useState<string | null>(null);
  const [loadingShoes, setLoadingShoes] = useState(true);
  const [shoeLoadError, setShoeLoadError] = useState(false);
  const selectionMade = useRef(false);

  useEffect(() => {
    let cancelled = false;
    selectionMade.current = false;
    setSelectedShoeId(null);
    setShoes([]);
    setLoadingShoes(true);
    setShoeLoadError(false);
    if (!uid) return () => { cancelled = true; };
    getShoes().then((items) => {
      if (cancelled) return;
      setShoes(items);
      if (!selectionMade.current) setSelectedShoeId(defaultShoeId(items));
    }).catch(() => { if (!cancelled) setShoeLoadError(true); })
      .finally(() => { if (!cancelled) setLoadingShoes(false); });
    return () => { cancelled = true; };
  }, [uid]);

  const chooseShoe = (id: string | null) => {
    selectionMade.current = true;
    setSelectedShoeId(id);
  };

  return {
    shoes,
    selectedShoeId,
    selectedShoe: shoes.find((shoe) => shoe.id === selectedShoeId),
    loadingShoes,
    shoeLoadError,
    chooseShoe,
    resetToDefault: () => setSelectedShoeId(defaultShoeId(shoes)),
  };
}
