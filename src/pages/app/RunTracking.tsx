import { useRunSamples } from "@/hooks/useRunSamples";
import HeartRateControls from "@/components/performance/HeartRateControls";
import { features } from "@/config/features";
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Maximize2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { saveActivity } from "@/services/database";
import { toast } from "sonner";
import { getBestUserPhotoURL } from "@/lib/user-photo";
import { elevationGain } from "@/lib/elevation";
import { decimateRoute } from "@/lib/route";
import { formatPace } from "@/services/activitiesApi";
import { clearPlannedRun, getPlannedRun, selectPlannedRun } from "@/lib/trainingRunSelection";
import { loadPlannedRun, completePlannedRun } from "@/services/plannedRun";
import { auth } from "@/config/firebase";
import type { Workout } from "@/types/training";
import { getShoes } from "@/services/shoesApi";
import { enqueueRun, isRetryableSaveError, newClientId, type QueuedRunPayload } from "@/services/offlineRuns";
import { useBackHandler } from "@/hooks/useBackHandler";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useRunShoes } from "@/hooks/useRunShoes";
import { useRunGps } from "@/hooks/useRunGps";
import {
  ACTIVE_RUN_STORAGE_KEY,
  MIN_DISTANCE_TO_SAVE_KM,
  type ActiveRunSnapshot,
  clearActiveRunSnapshot,
  estimateCalories,
  formatTime,
  getSaveErrorMessage,
} from "@/lib/runTracking";
import ShoePicker from "@/pages/app/run/ShoePicker";
import RunMap from "@/components/run/RunMap";
import RunStatsCard from "@/components/run/RunStatsCard";
import LiveRunPanel from "@/components/run/LiveRunPanel";
import RunStatusBanner from "@/components/run/RunStatusBanner";
import RunControls from "@/components/run/RunControls";
import RecoverRunDialog from "@/pages/app/run/RecoverRunDialog";
import MusicSheet from "@/pages/app/run/MusicSheet";
import RunSummary, { type RunSummaryData } from "@/pages/app/run/RunSummary";

const RunTracking = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [seconds, setSeconds] = useState(0);
  // Lido pelo cronômetro ao (re)começar, sem reiniciar o efeito a cada segundo.
  const secondsRef = useRef(0);
  secondsRef.current = seconds;
  const [isSimulating, setIsSimulating] = useState(false);
  const [isMusicOpen, setIsMusicOpen] = useState(false);
  // Durante a corrida: números em tela cheia (true) ou mapa (false).
  const [isExpanded, setIsExpanded] = useState(true);
  const [recoverableRun, setRecoverableRun] = useState<ActiveRunSnapshot | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [plannedRun, setPlannedRun] = useState<{ uid: string; workout: Workout } | null>(null);
  const plannedWorkout = plannedRun && plannedRun.uid === user?.uid ? plannedRun.workout : null;
  const runningOwner = useRef<string | null>(null);
  const finishClientId = useRef<string | null>(null);
  const accountVersion = useRef(0);
  const runningWorkoutId = useRef<number | undefined>();

  // A ordem dos hooks importa: os efeitos de tênis rodam antes do reset por
  // conta e da recuperação da corrida salva (que escolhe o tênis salvo).
  const shoes = useRunShoes(user?.uid);
  const { selectedShoeId } = shoes;
  const gps = useRunGps({ isRunning, isPaused, isSimulating });
  const { distance, path, currentPos, loadRoute, clearPosition, setTrackingStatus, elevationRef } = gps;
  const performance = useRunSamples(isRunning, isPaused, distance, seconds);
  const snapshotPerformance = performance.snapshot;
  useWakeLock(isRunning && !isPaused);

  useEffect(() => {
    accountVersion.current += 1;
    // O vínculo pode continuar pendente depois de salvar a atividade,
    // quando runningOwner já foi limpo. Cada conta começa sem esse bloqueio.
    setIsRunning(false);
    setIsPaused(false);
    setIsSaving(false);
    setRecoverableRun(null);
    setPlannedRun(null);
    setSeconds(0);
    loadRoute([], 0, 0);
    clearPosition();
    setConfirmExit(false);
    setIsMusicOpen(false);
    runningOwner.current = null;
    runningWorkoutId.current = undefined;
  }, [user?.uid, loadRoute, clearPosition]);

  // Ao abrir a tela, verifica se existe uma corrida que não chegou a ser
  // salva (ex: app foi encerrado pelo Android no meio do treino).
  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    let live = true;
    let workoutId = getPlannedRun(uid)?.workoutId;
    try {
      const raw = localStorage.getItem(ACTIVE_RUN_STORAGE_KEY);
      const snapshot = raw ? JSON.parse(raw) as ActiveRunSnapshot : null;
      if (snapshot?.userId === uid && Array.isArray(snapshot.path) && typeof snapshot.distance === "number" && snapshot.distance > 0.01) {
        setRecoverableRun(snapshot);
        shoes.chooseShoe(snapshot.shoeId ?? null);
        workoutId = snapshot.plannedWorkoutId;
        if (workoutId) selectPlannedRun(uid, workoutId); else clearPlannedRun(uid);
      } else if (snapshot && (!snapshot.userId || snapshot.userId === uid)) {
        clearActiveRunSnapshot();
      }
    } catch (error) {
      console.warn("Nao foi possivel ler a corrida salva:", error);
      clearActiveRunSnapshot();
    }
    if (workoutId) void loadPlannedRun(uid, workoutId).then(workout => { if (live) setPlannedRun({ uid, workout }); }).catch(error => { if (live) { setPlannedRun(null); toast.warning(error instanceof Error ? error.message : "Confira o treino selecionado na agenda."); } });
    return () => { live = false; };
    // chooseShoe só grava estado/ref; rodar de novo a cada render reabriria o aviso.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  // Salva um retrato da corrida a cada mudança relevante enquanto ela está
  // ativa, para poder recuperar depois de um fechamento inesperado do app.
  useEffect(() => {
    if (!isRunning || !user || runningOwner.current !== user.uid) return;
    try {
      const snapshot: ActiveRunSnapshot = { userId: user.uid, plannedWorkoutId: runningWorkoutId.current, shoeId: selectedShoeId, distance, seconds, path, isSimulating, savedAt: Date.now(), performance: snapshotPerformance(), elevation: elevationRef.current };
      localStorage.setItem(ACTIVE_RUN_STORAGE_KEY, JSON.stringify(snapshot));
    } catch (error) {
      console.warn("Nao foi possivel salvar o progresso da corrida:", error);
    }
  }, [isRunning, distance, seconds, path, isSimulating, user, selectedShoeId, snapshotPerformance, elevationRef]);

  // Cronômetro pelo relógio, não pela contagem de tiques: com a tela
  // bloqueada o WebView pode atrasar ou pular tiques do setInterval enquanto
  // o GPS nativo continua somando distância. Contando tiques, o tempo saía
  // menor que o real (ritmo errado e, no limite, velocidade acima de 30 km/h,
  // que o servidor recusa). O tique agora só atualiza a tela.
  useEffect(() => {
    if (!isRunning || isPaused) return undefined;
    const startedAt = Date.now();
    const base = secondsRef.current;
    const interval = setInterval(() => {
      setSeconds(base + Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, isPaused]);

  const pace = formatPace(seconds, distance);
  const calories = estimateCalories(distance);
  const showLivePanel = isRunning && isExpanded;
  // O ponto atual entra no fim porque o hook só grava a amostra depois do render.
  const liveSamples = useMemo(
    () => (showLivePanel ? [...snapshotPerformance().performanceSamples, { elapsedSeconds: seconds, distanceKm: distance }] : []),
    [showLivePanel, snapshotPerformance, seconds, distance],
  );

  const handleStart = () => {
    if (!user || shoes.loadingShoes || isSaving) return;
    runningOwner.current = user.uid;
    runningWorkoutId.current = plannedWorkout?.id ?? getPlannedRun(user.uid)?.workoutId;
    finishClientId.current = null;
    performance.reset();
    const startPoint = !isSimulating ? currentPos : null;
    setSeconds(0);
    loadRoute(startPoint ? [startPoint] : [], 0, 0);
    setTrackingStatus(isSimulating ? "Preparando simulacao" : startPoint ? "GPS pronto" : "Buscando sinal GPS");
    setIsPaused(false);
    setIsExpanded(true);
    setIsRunning(true);
  };

  const handleResumeRun = () => {
    if (!recoverableRun || isSaving || recoverableRun.userId !== user?.uid || auth.currentUser?.uid !== user?.uid) return;
    runningOwner.current = user.uid;
    runningWorkoutId.current = recoverableRun.plannedWorkoutId;
    shoes.chooseShoe(recoverableRun.shoeId ?? null);
    performance.restore(recoverableRun.performance);
    setSeconds(recoverableRun.seconds);
    loadRoute(recoverableRun.path, recoverableRun.distance, recoverableRun.path.length, recoverableRun.elevation);
    setIsSimulating(recoverableRun.isSimulating);
    setIsPaused(false);
    setIsExpanded(true);
    setIsRunning(true);
    setRecoverableRun(null);
    toast.success("Corrida retomada. O cronometro continua a partir de onde parou.");
  };

  const handleDiscardRun = () => {
    clearActiveRunSnapshot(user?.uid);
    if (user) clearPlannedRun(user.uid);
    setPlannedRun(null);
    shoes.resetToDefault();
    setRecoverableRun(null);
    toast.info("Corrida descartada.");
  };

  const handleBack = () => {
    if (isSaving) return;
    if (isRunning && !confirmExit) {
      setConfirmExit(true);
      toast.warning("Toque novamente para sair. Sua corrida fica salva e voce pode continuar depois.");
      return;
    }
    navigate("/");
  };

  // Botão voltar do Android. A ordem importa: o último registrado é atendido primeiro.
  useBackHandler(true, handleBack);
  // O aviso de corrida não finalizada exige escolher Continuar ou Descartar.
  useBackHandler(Boolean(recoverableRun), () => undefined);
  useBackHandler(isMusicOpen, () => setIsMusicOpen(false));
  // Tela de conclusão: voltar equivale a Concluir.
  const [summary, setSummary] = useState<{ data: RunSummaryData; to: string } | null>(null);
  useBackHandler(Boolean(summary), () => { if (summary) navigate(summary.to); });

  const handleFinish = async () => {
    if (!user || isSaving || (runningOwner.current && runningOwner.current !== user.uid)) return;
    const version = accountVersion.current;
    const isCurrentAccount = () => accountVersion.current === version && auth.currentUser?.uid === user.uid;
    const selection = runningWorkoutId.current ? { uid: user.uid, workoutId: runningWorkoutId.current } : null;
    setIsPaused(true);

    if (distance < MIN_DISTANCE_TO_SAVE_KM) {
      clearActiveRunSnapshot(user.uid);
      clearPlannedRun(user.uid);
      toast.info("Corrida cancelada — nenhuma distancia percorrida.");
      navigate("/");
      return;
    }

    setIsSaving(true);
    // O mesmo id em toda tentativa desta corrida: se a resposta se perder e
    // ela for reenviada pela fila offline, o backend não duplica.
    finishClientId.current ??= newClientId();
    const payload: QueuedRunPayload = {
      userId: user.uid,
      userName: user.displayName || "Corredor",
      userAvatar: getBestUserPhotoURL(user),
      distance: Number(distance.toFixed(2)),
      time: formatTime(seconds),
      durationSeconds: seconds,
      pace,
      calories: Number(calories),
      route: decimateRoute(path).map(([lat, lng]) => ({ lat, lng })),
      type: "RUNNING",
      shoeId: selectedShoeId,
      isSimulated: isSimulating,
      ...performance.snapshot(),
      elevationGainM: elevationGain(elevationRef.current),
      clientId: finishClientId.current,
      finishedAt: new Date().toISOString(),
    };

    const summaryBase = {
      distanceKm: payload.distance,
      time: payload.time,
      pace: payload.pace,
      calories: payload.calories ?? 0,
      workoutTitle: selection ? plannedWorkout?.title ?? null : null,
    };
    const destination = selection ? "/calendario-treinos" : "/";

    // Guarda no celular e encerra a corrida; OfflineRunSync envia depois.
    const queueForLater = () => {
      if (!enqueueRun(user.uid, payload, selection?.workoutId ?? null)) return false;
      finishClientId.current = null;
      clearActiveRunSnapshot(user.uid);
      if (selection) clearPlannedRun(user.uid, selection.workoutId);
      runningOwner.current = null;
      setIsRunning(false);
      setIsPaused(false);
      setSummary({ data: { ...summaryBase, pending: true }, to: destination });
      return true;
    };

    if (typeof navigator !== "undefined" && navigator.onLine === false && queueForLater()) {
      setIsSaving(false);
      return;
    }

    try {
      const result = await saveActivity(payload);
      finishClientId.current = null;

      if (accountVersion.current === version || auth.currentUser?.uid !== user.uid) {
        clearActiveRunSnapshot(user.uid);
        if (selection) clearPlannedRun(user.uid, selection.workoutId);
      }
      if (!isCurrentAccount()) return;
      runningOwner.current = null;
      setIsRunning(false);
      setIsPaused(false);
      if (selection) {
        try {
          const workout = plannedWorkout?.id === selection.workoutId ? plannedWorkout : await loadPlannedRun(user.uid, selection.workoutId);
          await completePlannedRun(user.uid, workout, Number(result.id));
        } catch { if (isCurrentAccount()) toast.warning("Corrida salva. Não foi possível vinculá-la ao treino; abra a agenda e selecione esta corrida para tentar novamente.", { duration: 8000 }); }
      }
      if (!isCurrentAccount()) return;
      setSummary({
        to: destination,
        data: result.xpUpdateFailed
          ? { ...summaryBase, notices: ["Não foi possível atualizar seu XP agora. Ele será recalculado mais tarde."] }
          : { ...summaryBase, xpGained: result.xpGained, coinsCredited: result.coinsCredited, totalXp: result.totalXp },
      });
      const addNotice = (notice: string) =>
        setSummary((current) => current && { ...current, data: { ...current.data, notices: [...(current.data.notices ?? []), notice] } });
      if (selectedShoeId) {
        // Uma falha ao consultar o aviso não deve transformar uma corrida
        // já salva em erro nem incentivar que o usuário salve de novo.
        void getShoes().then((items) => {
          if (!isCurrentAccount()) return;
          const updated = items.find((shoe) => shoe.id === selectedShoeId);
          if (updated?.status === "worn") addNotice(`${updated.name}: gasto pelo limite de uso ou pelo desgaste informado. Confira em Meus tênis.`);
          else if (updated?.status === "attention") addNotice(`${updated.name}: atenção, ${updated.usagePercent.toFixed(0)}% do limite de uso atingido.`);
        }).catch(() => { /* A corrida já está salva; o aviso aparece em Meus tênis. */ });
      }
    } catch (error) {
      if (!isCurrentAccount()) return;
      console.error("Erro ao finalizar corrida:", error);
      if (isRetryableSaveError(error) && queueForLater()) return;
      toast.error(getSaveErrorMessage(error), { duration: 8000 });
    } finally {
      if (isCurrentAccount()) setIsSaving(false);
    }
  };

  const speed = (distance > 0 && seconds > 0 ? (distance / (seconds / 3600)) : 0).toFixed(1);

  return (
    <div className="h-[100dvh] overflow-y-auto bg-background text-foreground flex flex-col safe-top">
      {plannedWorkout && <div className="border-b border-primary/20 bg-primary/10 px-6 py-3 text-sm"><p className="font-bold">{plannedWorkout.title}</p><p className="text-xs text-muted-foreground">{plannedWorkout.targetDistanceKm == null ? "Distância livre" : `Meta: ${plannedWorkout.targetDistanceKm} km`}{plannedWorkout.targetDurationMinutes != null ? ` · ${plannedWorkout.targetDurationMinutes} min` : ""}</p></div>}
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        className="px-4 py-2.5 flex items-center justify-between sticky top-0 bg-background z-40 border-b border-border/60 shadow-[0_16px_34px_rgba(0,0,0,0.28)]"
      >
        <button onClick={handleBack} className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground active:scale-95 transition-transform" aria-label="Voltar">
          <ArrowLeft size={20} />
        </button>
        <motion.h1
          key={`${isRunning}-${isPaused}-${isSimulating}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="font-display font-black text-xl tracking-tighter text-purple-500 uppercase drop-shadow-[0_0_18px_rgba(168,85,247,0.35)]"
        >
          {isSaving ? "FINALIZANDO..." : isRunning ? (isPaused ? "PAUSADO" : isSimulating ? "SIMULANDO..." : "MONITORANDO") : "INICIAR TREINO"}
        </motion.h1>
        {import.meta.env.DEV ? (
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className={`text-[10px] font-black px-3 py-2 rounded-xl border transition-colors ${isSimulating ? 'bg-purple-600 border-purple-400 text-white' : 'bg-card border-border text-muted-foreground'}`}
          >
            {isSimulating ? "OFF" : "SIMULAR"}
          </button>
        ) : (
          <div className="w-10 h-10" aria-hidden="true" />
        )}
      </motion.header>

      {features.heartRateSensor && <HeartRateControls running={isRunning} reference={recoverableRun?.performance?.heartRateMaxBpm ?? performance.snapshot().heartRateMaxBpm} onReading={performance.recordHeartRate} onBreak={performance.breakHeartRateSegment} />}

      {isRunning && <RunStatusBanner isPaused={isPaused} isSimulating={isSimulating} hasPosition={Boolean(currentPos)} gpsAccuracy={gps.gpsAccuracy} />}

      {showLivePanel ? (
        <LiveRunPanel time={formatTime(seconds)} distance={distance} seconds={seconds} samples={liveSamples} onCollapse={() => setIsExpanded(false)} />
      ) : (<>
      <ShoePicker
        shoes={shoes.shoes}
        selectedShoeId={selectedShoeId}
        selectedShoe={shoes.selectedShoe}
        loadingShoes={shoes.loadingShoes}
        shoeLoadError={shoes.shoeLoadError}
        isSaving={isSaving}
        isRunning={isRunning}
        isPaused={isPaused}
        onSelect={shoes.chooseShoe}
        onOpenShoes={() => navigate("/tenis")}
      />

      <RunMap
        path={path}
        currentPos={currentPos}
        isRunning={isRunning}
        isPaused={isPaused}
        isSimulating={isSimulating}
        trackingStatus={gps.trackingStatus}
        gpsAccuracy={gps.gpsAccuracy}
        pace={pace}
        calories={calories}
        animationKey={`stats-${user?.uid}`}
      />

      <RunStatsCard distance={distance} time={formatTime(seconds)} pace={pace} speed={speed} isRunning={isRunning} />
      {isRunning && (
        <button type="button" onClick={() => setIsExpanded(true)} className="mx-4 mt-3 flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-bold">
          <Maximize2 size={16} /> Números em tela cheia
        </button>
      )}
      </>)}

      <RunControls
        isRunning={isRunning}
        isPaused={isPaused}
        isSaving={isSaving}
        startDisabled={shoes.loadingShoes || isSaving}
        showMusic={features.music}
        onStart={handleStart}
        onFinish={handleFinish}
        onTogglePause={() => setIsPaused(!isPaused)}
        onOpenMusic={() => setIsMusicOpen(true)}
      />

      <AnimatePresence key={`recovery-${user?.uid}`}>
        {recoverableRun?.userId === user?.uid && recoverableRun && (
          <RecoverRunDialog distanceKm={recoverableRun.distance} onDiscard={handleDiscardRun} onResume={handleResumeRun} />
        )}
      </AnimatePresence>

      {summary && <RunSummary data={summary.data} onDone={() => navigate(summary.to)} />}
      <AnimatePresence key={`music-${user?.uid}`}>
        {isMusicOpen && (
          <MusicSheet onClose={() => setIsMusicOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default RunTracking;
