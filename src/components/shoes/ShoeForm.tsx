import { useState } from "react";
import type { FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { shoeInput } from "@/services/shoesApi";
import type { RunningShoe, ShoeInput } from "@/types";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { useBackHandler } from "@/hooks/useBackHandler";

const emptyShoe: ShoeInput = {
  name: "",
  brand: null,
  model: null,
  purchaseDate: null,
  initialKm: 0,
  limitKm: 600,
  isDefault: false,
  manuallyWorn: false,
  retired: false,
};

export default function ShoeForm({
  shoe,
  firstShoe,
  busy,
  onSave,
  onClose,
}: {
  shoe: RunningShoe | null;
  firstShoe: boolean;
  busy: boolean;
  onSave: (values: ShoeInput) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<ShoeInput>(() =>
    shoe ? shoeInput(shoe) : { ...emptyShoe, isDefault: firstShoe },
  );
  useBackHandler(true, () => { if (!busy) onClose(); });
  const set = <K extends keyof ShoeInput>(key: K, value: ShoeInput[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!values.name.trim()) {
      toast.error("Informe um nome para o tênis.");
      return;
    }
    if (
      !Number.isFinite(values.initialKm) ||
      !Number.isFinite(values.limitKm) ||
      values.initialKm < 0 ||
      values.limitKm <= 0
    ) {
      toast.error(
        "Informe uma quilometragem válida e um limite maior que zero.",
      );
      return;
    }
    onSave({
      ...values,
      name: values.name.trim(),
      brand: values.brand?.trim() || null,
      model: values.model?.trim() || null,
    });
  };

  return (
    <section
      className={cn(GLASS_CARD_CLASS, "p-5")}
      aria-labelledby="shoe-form-title"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 id="shoe-form-title" className="font-display text-xl font-black">
          {shoe ? "Editar tênis" : "Cadastrar tênis"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Fechar cadastro de tênis"
          className="rounded-xl p-2 text-muted-foreground"
        >
          <X size={20} />
        </button>
      </div>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold sm:col-span-2">
          Nome do tênis
          <input
            autoFocus
            required
            maxLength={80}
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputClass}
            placeholder="Meu tênis de treino"
          />
        </label>
        <label className="text-sm font-bold">
          Marca
          <input
            maxLength={80}
            value={values.brand ?? ""}
            onChange={(e) => set("brand", e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-bold">
          Modelo
          <input
            maxLength={80}
            value={values.model ?? ""}
            onChange={(e) => set("model", e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-bold">
          Data de compra (opcional)
          <input
            type="date"
            value={values.purchaseDate ?? ""}
            onChange={(e) => set("purchaseDate", e.target.value || null)}
            className={inputClass}
          />
        </label>
        <label className="text-sm font-bold">
          Quilômetros anteriores ao app
          <input
            required
            type="number"
            min="0"
            max="1000000"
            step="0.01"
            value={values.initialKm}
            onChange={(e) => set("initialKm", e.target.valueAsNumber)}
            className={inputClass}
          />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            Inclua somente o uso que não está nas corridas vinculadas.
          </span>
        </label>
        <label className="text-sm font-bold sm:col-span-2">
          Limite de uso em quilômetros
          <input
            required
            type="number"
            min="0.01"
            max="100000"
            step="0.01"
            value={values.limitKm}
            onChange={(e) => set("limitKm", e.target.valueAsNumber)}
            className={inputClass}
          />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            600 km é um valor inicial editável. Ajuste conforme seu tênis e a
            orientação do fabricante.
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={values.isDefault}
            disabled={values.retired}
            onChange={(e) => set("isDefault", e.target.checked)}
          />{" "}
          Usar como tênis padrão
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={values.manuallyWorn}
            onChange={(e) => set("manuallyWorn", e.target.checked)}
          />{" "}
          Já percebi desgaste neste tênis
        </label>
        {shoe && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={values.retired}
              onChange={(e) =>
                setValues((prev) => ({
                  ...prev,
                  retired: e.target.checked,
                  isDefault: e.target.checked ? false : prev.isDefault,
                }))
              }
            />{" "}
            Aposentar tênis e preservar seu histórico
          </label>
        )}
        <button
          disabled={busy}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50 sm:col-span-2"
        >
          {busy && <Loader2 size={18} className="animate-spin" />}{" "}
          {busy ? "Salvando..." : "Salvar tênis"}
        </button>
      </form>
    </section>
  );
}
