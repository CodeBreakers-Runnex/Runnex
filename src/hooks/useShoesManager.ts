import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/services/apiClient";
import { assignActivityShoe, createShoe, getShoes, shoeInput, updateShoe } from "@/services/shoesApi";
import type { FeedActivity, RunningShoe, ShoeInput } from "@/types";
import { shoeErrorMessage } from "@/lib/shoeFormat";

// Tênis e últimas 50 corridas do usuário, com salvar, tornar padrão e
// vincular tênis a uma corrida. Respostas que chegam depois de trocar de
// conta são descartadas (scopeRef).
export function useShoesManager(uid: string | undefined) {
  const scopeRef = useRef(uid);
  scopeRef.current = uid;
  const [loadedUid, setLoadedUid] = useState<string>();
  const [storedShoes, setShoes] = useState<RunningShoe[]>([]);
  const [storedActivities, setActivities] = useState<FeedActivity[]>([]);
  const shoes = loadedUid === uid ? storedShoes : [];
  const activities = loadedUid === uid ? storedActivities : [];
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [assigning, setAssigning] = useState<string | null>(null);

  useEffect(() => { setBusy(false); setAssigning(null); }, [uid]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    if (!uid)
      return () => {
        cancelled = true;
      };
    Promise.all([
      getShoes(),
      api.get<FeedActivity[]>(`/activities/user/${uid}?limit=50`),
    ])
      .then(([nextShoes, runs]) => {
        if (!cancelled) {
          setLoadedUid(uid);
          setShoes(nextShoes);
          setActivities(runs);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(shoeErrorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid, reload]);

  const putInList = (saved: RunningShoe) =>
    setShoes((prev) => {
      const updated = prev
        .filter((item) => item.id !== saved.id)
        .map((item) => (saved.isDefault ? { ...item, isDefault: false } : item));
      return [saved, ...updated];
    });

  // Roda uma gravação de tênis com a trava `busy` e o descarte por conta.
  const withBusy = async (run: () => Promise<RunningShoe>, onDone: () => void, message: string) => {
    if (!uid || busy || assigning) return;
    setBusy(true);
    try {
      const saved = await run();
      if (scopeRef.current !== uid) return;
      putInList(saved);
      onDone();
      toast.success(message);
    } catch (cause) {
      if (scopeRef.current === uid) toast.error(shoeErrorMessage(cause));
    } finally {
      if (scopeRef.current === uid) setBusy(false);
    }
  };

  /** Cria (editing null) ou atualiza um tênis; `onSaved` fecha o formulário. */
  const save = (editing: RunningShoe | null, values: ShoeInput, onSaved: () => void) =>
    withBusy(() => (editing ? updateShoe(editing.id, values) : createShoe(values)), onSaved, "Tênis salvo.");

  const makeDefault = (shoe: RunningShoe) =>
    withBusy(() => updateShoe(shoe.id, { ...shoeInput(shoe), isDefault: true }), () => undefined, "Tênis padrão atualizado.");

  const assign = async (run: FeedActivity, id: string) => {
    if (!uid || assigning || busy) return;
    setAssigning(run.id);
    try {
      const saved = await assignActivityShoe(run.id, id || null);
      if (scopeRef.current !== uid) return;
      setActivities((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      const updated = await getShoes();
      if (scopeRef.current !== uid) return;
      setShoes(updated);
      toast.success("Tênis da corrida atualizado.");
    } catch (cause) {
      if (scopeRef.current === uid) toast.error(shoeErrorMessage(cause));
    } finally {
      if (scopeRef.current === uid) setAssigning(null);
    }
  };

  return {
    shoes,
    activities,
    loading,
    error,
    busy,
    assigning,
    retry: () => setReload((n) => n + 1),
    save,
    makeDefault,
    assign,
  };
}
