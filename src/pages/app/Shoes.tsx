import { useEffect, useState } from "react";
import HelpButton from "@/components/help/HelpButton";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Footprints, Loader2, Plus, RefreshCw } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { useShoesManager } from "@/hooks/useShoesManager";
import type { RunningShoe } from "@/types";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import ScreenTitle from "@/components/ScreenTitle";
import ShoeForm from "@/components/shoes/ShoeForm";
import ShoeCard from "@/components/shoes/ShoeCard";
import ShoeRunHistory from "@/components/shoes/ShoeRunHistory";

export default function Shoes() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const uid = user?.uid;
  const { shoes, activities, loading, error, busy, assigning, retry, save, makeDefault, assign } = useShoesManager(uid);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RunningShoe | null>(null);
  const [showRetired, setShowRetired] = useState(false);

  // Trocar de conta fecha o formulário e esquece o tênis em edição.
  useEffect(() => { setEditing(null); setFormOpen(false); }, [uid]);

  const locked = busy || !!assigning;
  const openForm = (shoe: RunningShoe | null) => {
    setEditing(shoe);
    setFormOpen(true);
  };

  const active = shoes.filter((shoe) => !shoe.retired);
  const visible = showRetired ? shoes : active;
  const alerts = active.filter((shoe) => shoe.status === "attention" || shoe.status === "worn");

  return (
    <main className="min-h-screen bg-background px-4 pb-28 pt-6 text-foreground safe-top sm:px-6">
      <header className="mb-6 flex items-center gap-3">
        <button onClick={() => navigate("/profile")} aria-label="Voltar ao perfil" className="rounded-xl border border-border p-2">
          <ArrowLeft size={20} />
        </button>
        <ScreenTitle title="Meus tênis" className="flex-1" />
        <HelpButton topic="tenis" className="h-9 w-9" />
        <button
          disabled={loading || !!error || locked}
          onClick={() => openForm(null)}
          className="flex items-center gap-2 rounded-xl bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Cadastrar</span>
        </button>
      </header>

      <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
        Acompanhe o uso dos seus tênis e escolha qual usar em cada corrida. Os
        estados são estimativas pela quilometragem e pelo desgaste que você
        informar.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-10" role="status">
          <Loader2 className="animate-spin" /> Carregando tênis...
        </div>
      ) : error ? (
        <div className={cn(GLASS_CARD_CLASS, "p-5")} role="alert">
          <p>{error}</p>
          <button onClick={() => { setFormOpen(false); retry(); }} className="mt-4 flex items-center gap-2 font-bold text-primary">
            <RefreshCw size={16} /> Tentar novamente
          </button>
        </div>
      ) : (
        <>
          {formOpen && (
            <div className="mb-6">
              <ShoeForm
                key={editing?.id ?? "new"}
                shoe={editing}
                firstShoe={active.length === 0}
                busy={locked}
                onSave={(values) => save(editing, values, () => setFormOpen(false))}
                onClose={() => setFormOpen(false)}
              />
            </div>
          )}

          {alerts.length > 0 && (
            <div role="status" className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
              <p className="font-bold">{alerts.length} tênis com aviso de uso</p>
              <p className="mt-1 text-muted-foreground">
                {alerts.map((shoe) => shoe.name).join(", ")}. Confira o solado e
                o amortecimento e atualize o desgaste percebido.
              </p>
            </div>
          )}

          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-bold">Seus tênis ({visible.length})</h2>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={showRetired} onChange={(e) => setShowRetired(e.target.checked)} />{" "}
              Mostrar aposentados
            </label>
          </div>

          {visible.length === 0 && (
            <div className={cn(GLASS_CARD_CLASS, "p-8 text-center")}>
              <Footprints className="mx-auto mb-3 text-primary" size={32} />
              <h3 className="font-bold">{shoes.length ? "Nenhum tênis ativo" : "Cadastre seu primeiro tênis"}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Informe o uso anterior e escolha um limite para começar a
                acompanhar.
              </p>
              <button onClick={() => openForm(null)} className="mt-4 font-bold text-primary">
                Cadastrar tênis
              </button>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((shoe) => (
              <ShoeCard
                key={shoe.id}
                shoe={shoe}
                disabled={locked}
                onEdit={() => {
                  openForm(shoe);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onMakeDefault={() => makeDefault(shoe)}
              />
            ))}
          </div>

          <p className="my-5 text-xs leading-relaxed text-muted-foreground">
            Bom estado: abaixo de 80% do limite. 
            Atenção: de 80% a menos de
            100%. Gasto: 100% ou desgaste informado. 
            Quilometragem não mede a condição física do tênis; observe também seu uso e conservação.
          </p>

          <ShoeRunHistory runs={activities} shoes={shoes} disabled={locked} assigningRunId={assigning} onAssign={assign} />
        </>
      )}
    </main>
  );
}
