import traceback
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, defer

from app.activity_rules import MAX_DURATION_PER_DAY_SECONDS
from app.auth import FirebaseUser, get_current_user, require_verified_email
from app.database import get_db
from app.gamification import calculate_run_coins, calculate_xp, get_level_from_xp
from app.listing import MAX_PAGE_SIZE, page_size, visible_to
from app.models import Activity, User
from app.rate_limit import rate_limit
from app.route_privacy import trim_route_edges
from app.performance import performance_summary
from app.schemas import ActivityCreate, ActivityOut, SaveActivityResult, ToggleLikeIn, UserStatsOut
from app.splits import compute_splits
from app.user_stats import user_stats
from app.schemas_shoe import ActivityShoeInput
from app.services.shoes import owned_shoe
from app.services.activity_effects import (
    apply_xp_and_km,
    get_or_create_user,
    revert_activity_effects,
    update_weekly_km_for_user_groups,
)
from app.services.training import clear_activity_links

router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", response_model=SaveActivityResult, dependencies=[Depends(rate_limit("activities:create", 10, 600))])
def save_activity(
    payload: ActivityCreate,
    db: Session = Depends(get_db),
    # Fase 1.5: agora que a tela de confirmacao de email existe no frontend
    # (PrivateRoute bloqueia antes de chegar aqui), o backend tambem exige —
    # nunca confiar soh na checagem do client.
    current_user: FirebaseUser = Depends(require_verified_email),
):
    if current_user.uid != payload.user_id:
        raise HTTPException(status_code=403, detail="userId nao corresponde ao usuario autenticado.")

    # Fila offline: o mesmo clientId chegando de novo (a resposta anterior se
    # perdeu na rede) devolve a corrida ja salva em vez de duplicar XP e km.
    existing = _activity_by_client_id(db, payload.user_id, payload.client_id)
    if existing is not None:
        return _result(db, existing, xp_update_failed=False)

    # Velocidade e rota ja foram checadas no schema (activity_rules); aqui
    # fica o que depende do banco: ninguem corre mais de 24h em 24h. A janela
    # gira em torno da hora em que a corrida terminou, nao da hora do envio:
    # senao uma corrida da fila offline com data antiga escaparia do limite.
    finished_at = _plausible_finished_at(payload.finished_at)
    run_time = finished_at or datetime.now(timezone.utc)
    recent_seconds = (
        db.query(func.coalesce(func.sum(Activity.duration_seconds), 0))
        .filter(
            Activity.user_id == payload.user_id,
            Activity.created_at > run_time - timedelta(hours=24),
            Activity.created_at < run_time + timedelta(hours=24),
        )
        .scalar()
    )
    if recent_seconds + payload.duration_seconds > MAX_DURATION_PER_DAY_SECONDS:
        raise HTTPException(status_code=422, detail="Limite de 24h de corrida nas ultimas 24 horas atingido.")

    # print(flush=True) em vez de logging: em pelo menos um ambiente de
    # teste real o uvicorn nao estava imprimindo tracebacks de excecoes
    # convertidas em HTTPException, dificultando diagnosticar bugs assim
    # que exigiu duas rodadas de investigacao. Isso garante visibilidade
    # do erro real independente da config de logging do processo.
    try:
        # Garante que o usuario existe no Postgres antes de inserir a
        # atividade (activities.user_id e foreign key de users.uid) —
        # necessario porque login com Google nunca chama createUserProfile,
        # só o cadastro por email/senha chama.
        profile = get_or_create_user(db, payload.user_id, payload.user_name, payload.user_avatar)
        author_name, author_avatar = _run_author(profile, payload.user_name, payload.user_avatar)
        db.commit()
    except Exception:
        db.rollback()
        print("ERRO AO CRIAR/BUSCAR USUARIO:")
        print(traceback.format_exc(), flush=True)
        raise HTTPException(status_code=500, detail="Erro ao verificar perfil do usuario.")

    xp_gained = calculate_xp(payload.distance, payload.duration_seconds)

    if payload.shoe_id is not None:
        owned_shoe(db, payload.shoe_id, current_user.uid, require_active=True)

    activity = Activity(
        user_id=payload.user_id,
        shoe_id=payload.shoe_id,
        user_name=author_name,
        user_avatar=author_avatar,
        distance=payload.distance,
        time=payload.time,
        duration_seconds=payload.duration_seconds,
        pace=payload.pace,
        calories=payload.calories,
        type=payload.type,
        likes=[],
        route=[p.model_dump() for p in payload.route] if payload.route else None,
        xp_gained=xp_gained,
        performance_samples=[{"elapsedSeconds": p.elapsed_seconds, "distanceKm": p.distance_km, "segmentId": p.segment_id} for p in payload.performance_samples] if payload.performance_samples else None,
        heart_rate_samples=[{"elapsedSeconds": p.elapsed_seconds, "bpm": p.bpm, "segmentId": p.segment_id} for p in payload.heart_rate_samples] if payload.heart_rate_samples else None,
        heart_rate_max_bpm=payload.heart_rate_max_bpm,
        is_simulated=payload.is_simulated,
        client_id=payload.client_id,
        elevation_gain_m=payload.elevation_gain_m,
        # Comeca em 0: se o passo de creditar falhar, nada foi creditado e o
        # estorno tambem nao tira nada.
        coins_credited=0,
    )
    if finished_at is not None:
        activity.created_at = finished_at
    db.add(activity)

    try:
        db.commit()
        db.refresh(activity)
    except IntegrityError as exc:
        # Dois envios do mesmo clientId ao mesmo tempo: o segundo perde a
        # corrida no indice unico e devolve o que o primeiro gravou.
        db.rollback()
        existing = _activity_by_client_id(db, payload.user_id, payload.client_id)
        if existing is not None:
            return _result(db, existing, xp_update_failed=False)
        print("ERRO AO SALVAR ATIVIDADE:")
        print(traceback.format_exc(), flush=True)
        raise HTTPException(status_code=500, detail="Erro ao salvar atividade.") from exc
    except Exception as exc:
        db.rollback()
        print("ERRO AO SALVAR ATIVIDADE:")
        print(traceback.format_exc(), flush=True)
        raise HTTPException(status_code=500, detail="Erro ao salvar atividade.") from exc

    xp_update_failed = False
    try:
        apply_xp_and_km(db, payload.user_id, xp_gained, payload.distance, payload.user_name, payload.user_avatar)

        user = db.get(User, payload.user_id)
        run_coins = calculate_run_coins(payload.distance)
        if user and user.pet_species and run_coins > 0:
            user.pet_coins = (user.pet_coins or 0) + run_coins
            activity.coins_credited = run_coins
            db.commit()
    except Exception:
        db.rollback()
        xp_update_failed = True

    try:
        update_weekly_km_for_user_groups(db, payload.user_id, payload.distance)
    except Exception:
        db.rollback()

    return _result(db, activity, xp_update_failed=xp_update_failed)


def _result(db: Session, activity: Activity, *, xp_update_failed: bool) -> SaveActivityResult:
    """Resposta do POST, com o que a corrida rendeu. Se o XP nao foi aplicado,
    nao promete XP nem total: a tela de conclusao mostra so os numeros."""
    if xp_update_failed:
        return SaveActivityResult(id=activity.id, xp_update_failed=True)
    user = db.get(User, activity.user_id)
    return SaveActivityResult(
        id=activity.id,
        xp_update_failed=False,
        xp_gained=activity.xp_gained or 0,
        coins_credited=activity.coins_credited or 0,
        total_xp=user.total_xp if user else None,
    )


# Nome padrao dado por pet, tenis, treinador e agenda quando o perfil nasce
# antes de a pessoa salvar o nome (services/activity_effects.get_or_create_user).
PLACEHOLDER_NAME = "Corredor"


def _run_author(profile: User, sent_name: str, sent_avatar: str | None) -> tuple[str, str | None]:
    """Nome e foto gravados na corrida e exibidos no feed.

    Vem do perfil, nao do pedido: antes um POST feito a mao publicava uma
    corrida com o nome e a foto de outra pessoa. Excecoes, para nao piorar o
    que as pessoas veem hoje:
    - perfil ainda com o nome padrao: vale o nome da conta enviado pelo app;
    - foto do perfil em base64 (escolhida no app, ate 300 kB) ou ausente:
      vale a foto enviada, como antes, para nao copiar a imagem em cada
      corrida e pesar o feed."""
    name = profile.display_name if profile.display_name and profile.display_name != PLACEHOLDER_NAME else sent_name
    photo = profile.photo_url
    avatar = photo if photo and photo.startswith(("https://", "http://")) else sent_avatar
    return name, avatar


# Uma corrida da fila offline pode subir dias depois; mais que isso, ou uma
# hora no futuro (relogio do celular errado), cai para a hora do envio.
MAX_OFFLINE_AGE = timedelta(days=14)
MAX_CLOCK_SKEW = timedelta(minutes=5)


def _plausible_finished_at(finished_at: datetime | None) -> datetime | None:
    if finished_at is None:
        return None
    if finished_at.tzinfo is None:
        finished_at = finished_at.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    if now - MAX_OFFLINE_AGE <= finished_at <= now + MAX_CLOCK_SKEW:
        return min(finished_at, now)
    return None


def _activity_by_client_id(db: Session, user_id: str, client_id: str | None) -> Activity | None:
    if not client_id:
        return None
    return db.query(Activity).filter(Activity.user_id == user_id, Activity.client_id == client_id).first()


# Le todas as corridas do usuario com as amostras: a rota mais pesada da API.
@router.get("/performance/me", dependencies=[Depends(rate_limit("activities:performance", 30, 60))])
def get_performance(
    utc_offset_minutes: int = 0,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    if not -720 <= utc_offset_minutes <= 840:
        raise HTTPException(status_code=422, detail="Fuso inválido.")
    # A rota (ate 4.500 pontos por corrida) nao entra no calculo: so as amostras.
    rows = (
        db.query(Activity)
        .options(defer(Activity.route))
        .filter(Activity.user_id == current_user.uid)
        .order_by(desc(Activity.created_at))
        .all()
    )
    return performance_summary(rows, datetime.now(timezone.utc), utc_offset_minutes)


@router.get("/stats/me", response_model=UserStatsOut)
def get_my_stats(
    utc_offset_minutes: int = 0,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    """Totais, sequencia, grafico da semana e flags de conquista do proprio
    usuario, calculados aqui em vez de o app baixar todas as corridas."""
    if not -720 <= utc_offset_minutes <= 840:
        raise HTTPException(status_code=422, detail="Fuso inválido.")
    stats = user_stats(db, current_user.uid, datetime.now(timezone.utc), utc_offset_minutes)
    for key in ("bestActivity", "lastActivity"):
        if stats[key] is not None:
            stats[key] = ActivityOut.model_validate(stats[key])
    return stats


def _for_viewer(activities: list[Activity], viewer_uid: str) -> list[ActivityOut]:
    """Corridas de outras pessoas saem sem os primeiros e ultimos 200 m da
    rota (app/route_privacy.py). Copia o schema: o objeto do banco nao muda."""
    result = []
    for activity in activities:
        out = ActivityOut.model_validate(activity)
        if activity.user_id != viewer_uid:
            out = out.model_copy(update={"route": trim_route_edges(out.route)})
        result.append(out)
    return result


@router.get("/user/{user_id}", response_model=list[ActivityOut])
def get_user_activities(
    user_id: str,
    limit: int | None = 10,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    """O proprio usuario pode pedir sem limite. O app atual usa /stats/me para
    os totais; o limite livre fica para os APKs antigos (limit=100000).

    Bug real encontrado em revisao: private_profile so era respeitado no
    ranking global - as corridas de uma conta privada continuavam visiveis
    por aqui pra qualquer usuario autenticado que soubesse/adivinhasse o uid."""
    target_user = db.get(User, user_id)
    if target_user and target_user.private_profile and current_user.uid != user_id:
        raise HTTPException(status_code=403, detail="Este perfil e privado.")

    q = db.query(Activity).filter(Activity.user_id == user_id).order_by(desc(Activity.created_at))
    if current_user.uid == user_id:
        # O proprio usuario pode pedir tudo (APKs antigos somam o historico no app).
        if limit is not None:
            q = q.limit(max(1, limit))
    else:
        q = q.limit(page_size(limit if limit is not None else MAX_PAGE_SIZE))
    return _for_viewer(q.all(), current_user.uid)


@router.get("/by-users", response_model=list[ActivityOut])
def get_activities_by_users(
    user_ids: str,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    """Usado pelo feed de grupo (getGroupActivities) — grupos ainda nao migraram
    do Firestore, mas activities so existem aqui desde a Fase 1."""
    ids = [uid for uid in user_ids.split(",") if uid]
    if not ids:
        return []
    rows = (
        db.query(Activity)
        .join(User, User.uid == Activity.user_id)
        .filter(Activity.user_id.in_(ids), visible_to(current_user.uid))
        .order_by(desc(Activity.created_at))
        .limit(page_size(limit))
        .all()
    )
    return _for_viewer(rows, current_user.uid)


@router.get("/feed", response_model=list[ActivityOut])
def get_feed(
    limit: int = 10,
    before_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    """Substitui subscribeToFeed (onSnapshot) + loadMoreActivities (cursor).

    Real-time via WebSocket fica para a Fase 2 do plano; por enquanto o
    frontend faz polling curto ou refetch manual nesse endpoint.
    """
    q = (
        db.query(Activity)
        .join(User, User.uid == Activity.user_id)
        .filter(visible_to(current_user.uid))
        .order_by(desc(Activity.id))
    )
    if before_id is not None:
        q = q.filter(Activity.id < before_id)
    return _for_viewer(q.limit(page_size(limit)).all(), current_user.uid)


@router.get("/{activity_id}/splits", dependencies=[Depends(rate_limit("activities:splits", 60, 60))])
def get_splits(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    """Parciais por km da propria corrida, para o adesivo de compartilhar.
    Rota separada para o feed nao carregar ate 5.000 amostras por corrida."""
    row = (
        db.query(Activity.performance_samples)
        .filter(Activity.id == activity_id, Activity.user_id == current_user.uid)
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Corrida não encontrada para este usuário.")
    return compute_splits(row[0])


@router.put("/{activity_id}/shoe", response_model=ActivityOut, dependencies=[Depends(rate_limit("activities:shoe", 60, 60))])
def assign_activity_shoe(
    activity_id: int,
    payload: ActivityShoeInput,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(require_verified_email),
):
    activity = db.query(Activity).filter(Activity.id == activity_id, Activity.user_id == current_user.uid).with_for_update().first()
    if not activity:
        raise HTTPException(status_code=404, detail="Corrida não encontrada para este usuário.")
    if payload.shoe_id is not None and payload.shoe_id != activity.shoe_id:
        owned_shoe(db, payload.shoe_id, current_user.uid, require_active=True)
    activity.shoe_id = payload.shoe_id
    db.commit()
    db.refresh(activity)
    return activity


@router.post("/{activity_id}/like", dependencies=[Depends(rate_limit("activities:like", 60, 60))])
def toggle_like(
    activity_id: int,
    payload: ToggleLikeIn,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    activity = db.get(Activity, activity_id)
    if not activity:
        raise HTTPException(status_code=404, detail="Atividade nao encontrada.")

    likes = list(activity.likes or [])
    if payload.is_liked:
        if current_user.uid in likes:
            likes.remove(current_user.uid)
    else:
        if current_user.uid not in likes:
            likes.append(current_user.uid)
    activity.likes = likes
    db.commit()
    return {"likes": likes}


@router.delete("/{activity_id}", dependencies=[Depends(rate_limit("activities:delete", 30, 60))])
def delete_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    activity = db.query(Activity).filter(Activity.id == activity_id).with_for_update().first()
    if not activity or activity.user_id != current_user.uid:
        raise HTTPException(status_code=404, detail="Corrida nao encontrada para este usuario.")

    # Estorna RunCoins e km semanal de grupo na mesma transacao do delete.
    revert_activity_effects(db, current_user.uid, [activity])
    clear_activity_links(db, current_user.uid, [activity_id])
    db.flush()
    db.delete(activity)
    db.commit()

    _recompute_user_totals(db, current_user.uid)
    return {"deleted": True}


@router.delete("/user/{user_id}/all", dependencies=[Depends(rate_limit("activities:delete-all", 3, 3600))])
def delete_all_user_activities(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: FirebaseUser = Depends(get_current_user),
):
    if current_user.uid != user_id:
        raise HTTPException(status_code=403, detail="So e possivel apagar as proprias corridas.")

    rows = db.query(Activity).filter(Activity.user_id == user_id).order_by(Activity.id).with_for_update().all()
    revert_activity_effects(db, user_id, rows)
    clear_activity_links(db, user_id, [row.id for row in rows])
    db.flush()
    count = db.query(Activity).filter(Activity.user_id == user_id).delete()

    user = db.get(User, user_id)
    if user:
        user.total_xp = 0
        user.monthly_km = 0
        user.level = "Iniciante"
        user.last_updated = datetime.now(timezone.utc)

    db.commit()
    return {"deleted_count": count}


def _recompute_user_totals(db: Session, user_id: str) -> None:
    """Port do recalculo em deleteUserActivity: soma XP/km restantes apos apagar 1 corrida."""

    remaining = db.query(Activity).filter(Activity.user_id == user_id).all()
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")

    total_xp = 0
    monthly_km = 0.0
    for activity in remaining:
        # xp_gained=0 e legitimo (corrida importada do relogio nao da XP); so
        # recalcula quando o valor nunca foi gravado.
        activity_xp = activity.xp_gained if activity.xp_gained is not None else calculate_xp(activity.distance, activity.duration_seconds)
        total_xp += activity_xp
        if activity.created_at and activity.created_at.strftime("%Y-%m") == current_month:
            monthly_km += activity.distance

    user = db.get(User, user_id)
    if user:
        user.total_xp = total_xp
        user.monthly_km = round(monthly_km, 2)
        user.monthly_km_month = current_month
        user.level = get_level_from_xp(total_xp)
        user.last_updated = datetime.now(timezone.utc)
        db.commit()
