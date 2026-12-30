// Esqueletos de carregamento: imitam o formato de cada tela para ela não
// "pular" quando os dados chegam. O brilho vem de .shimmer-sweep (index.css),
// que já para sozinho com "reduzir movimento".
import type { ReactNode } from "react";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Agrupa os blocos e avisa leitores de tela que algo está carregando. */
export function SkeletonGroup({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden className="contents">{children}</div>
    </div>
  );
}

const repeat = (count: number, render: (index: number) => ReactNode) => Array.from({ length: count }, (_, i) => render(i));

/** Cartão de corrida do feed (ActivityCard). */
export function ActivityCardSkeleton() {
  return (
    <div className={cn(GLASS_CARD_CLASS, "overflow-hidden")}>
      <div className="flex items-center gap-3 px-5 pb-3 pt-5">
        <Skeleton className="h-11 w-11 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-2.5 w-20" />
        </div>
      </div>
      <Skeleton className="mx-3 mb-1 aspect-[16/8] rounded-[1.8rem]" />
      <Skeleton className="mx-3 my-3 h-[68px] rounded-2xl" />
      <div className="flex gap-5 px-5 pb-5 pt-1">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-5 w-12" />
      </div>
    </div>
  );
}

export function FeedSkeleton({ count = 2 }: { count?: number }) {
  return (
    <SkeletonGroup label="Carregando o feed" className="space-y-6">
      {repeat(count, (i) => <ActivityCardSkeleton key={i} />)}
    </SkeletonGroup>
  );
}

/** Linha do ranking (AthleteRow). */
export function AthleteRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
      <Skeleton className="h-6 w-8" />
      <Skeleton className="h-11 w-11 rounded-2xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-2.5 w-16" />
      </div>
      <Skeleton className="h-6 w-14" />
    </div>
  );
}

export function RankingSkeleton({ count = 6, label = "Carregando o ranking" }: { count?: number; label?: string }) {
  return (
    <SkeletonGroup label={label} className="space-y-3">
      {repeat(count, (i) => <AthleteRowSkeleton key={i} />)}
    </SkeletonGroup>
  );
}

/** Aba Grupos: carrossel de grupos e cartão do grupo escolhido. */
export function GroupsTabSkeleton() {
  return (
    <SkeletonGroup label="Carregando os grupos">
      <div className="mb-5 flex gap-3 overflow-hidden">
        {repeat(3, (i) => <Skeleton key={i} className="h-24 w-36 flex-shrink-0 rounded-2xl" />)}
      </div>
      <div className={cn(GLASS_CARD_CLASS, "mb-5 space-y-3 p-5")}>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 flex-1 rounded-xl" />
        </div>
      </div>
      <div className="space-y-3">{repeat(3, (i) => <AthleteRowSkeleton key={i} />)}</div>
    </SkeletonGroup>
  );
}

/** Perfil: cabeçalho, topo com avatar e cartões de progresso. */
export function ProfileSkeleton() {
  return (
    <SkeletonGroup label="Carregando o perfil" className="app-shell block pb-24 safe-top">
      <div className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
        <Skeleton className="h-6 w-24" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 px-6 pt-8">
        <Skeleton className="h-28 w-28 rounded-full" />
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-56" />
      </div>
      <div className="mt-8 space-y-4 px-6">
        <div className="grid grid-cols-3 gap-3">{repeat(3, (i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-24 rounded-3xl" />
      </div>
    </SkeletonGroup>
  );
}

/** Cartão de evento (EventCard). */
export function EventCardSkeleton() {
  return (
    <div className={cn(GLASS_CARD_CLASS, "flex items-center gap-5 p-5")}>
      <Skeleton className="h-24 w-24 flex-shrink-0 rounded-2xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  );
}

export function EventsSkeleton({ embedded = false }: { embedded?: boolean }) {
  return (
    <SkeletonGroup label="Carregando os eventos" className={cn("block", embedded ? "pb-4" : "app-shell pb-24 safe-top")}>
      <div className="space-y-4 px-6 pt-6">
        <div className="flex gap-2">{repeat(3, (i) => <Skeleton key={i} className="h-9 w-24 rounded-full" />)}</div>
        <Skeleton className="h-44 rounded-3xl" />
        {repeat(3, (i) => <EventCardSkeleton key={i} />)}
      </div>
    </SkeletonGroup>
  );
}

/** Cartão de tênis (ShoeCard). */
export function ShoesSkeleton({ count = 2 }: { count?: number }) {
  return (
    <SkeletonGroup label="Carregando os tênis" className="space-y-4">
      {repeat(count, (i) => (
        <div key={i} className={cn(GLASS_CARD_CLASS, "space-y-3 p-5")}>
          <div className="flex justify-between">
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-8 w-8 rounded-xl" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Pet: o bicho no centro, nome, barra de nível e abas. */
export function PetSkeleton() {
  return (
    <SkeletonGroup label="Carregando o pet" className="app-shell block pb-24 safe-top">
      <div className="flex items-center justify-between px-6 py-4">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-10 w-10 rounded-full" />
      </div>
      <div className="flex flex-col items-center gap-3 px-6 pt-6">
        <Skeleton className="h-48 w-48 rounded-full" />
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-2 w-full max-w-xs rounded-full" />
      </div>
      <div className="mt-8 space-y-3 px-6">
        <Skeleton className="h-11 rounded-2xl" />
        {repeat(3, (i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
      </div>
    </SkeletonGroup>
  );
}

/** Tela de um grupo: cabeçalho, abas e publicações. */
export function GroupSkeleton() {
  return (
    <SkeletonGroup label="Carregando o grupo" className="app-shell block pb-24 safe-top">
      <div className="flex items-center gap-3 border-b border-border bg-card px-6 py-4">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-12 w-12 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="space-y-4 px-6 pt-6">
        <Skeleton className="h-24 rounded-3xl" />
        {repeat(2, (i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}
      </div>
    </SkeletonGroup>
  );
}
