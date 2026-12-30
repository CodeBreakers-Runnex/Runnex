from datetime import datetime

from sqlalchemy import ARRAY, Boolean, DateTime, ForeignKey, Integer, JSON, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.time_utils import utcnow


class Activity(Base):
    __tablename__ = "activities"
    __table_args__ = (UniqueConstraint("user_id", "client_id", name="uq_activities_user_client_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.uid", ondelete="CASCADE"), nullable=False)
    shoe_id: Mapped[int | None] = mapped_column(ForeignKey("shoes.id", name="fk_activities_shoe_id", ondelete="SET NULL"), nullable=True, index=True)

    user_name: Mapped[str] = mapped_column(String, nullable=False)
    user_avatar: Mapped[str | None] = mapped_column(String, nullable=True)
    distance: Mapped[float] = mapped_column(nullable=False)
    time: Mapped[str] = mapped_column(String, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    pace: Mapped[str] = mapped_column(String, nullable=False)
    calories: Mapped[int | None] = mapped_column(Integer, nullable=True)
    type: Mapped[str] = mapped_column(String, nullable=False)
    likes: Mapped[list[str]] = mapped_column(ARRAY(String), default=list)
    # Lista de {lat, lng} — mantido como JSON, não normalizado em tabela própria
    # (mesma decisão do Firestore: rota é lida/escrita inteira, nunca por ponto).
    route: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)
    xp_gained: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    performance_samples: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)
    heart_rate_samples: Mapped[list[dict] | None] = mapped_column(JSON, nullable=True)
    heart_rate_max_bpm: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # RunCoins que esta corrida creditou de fato (0 se a pessoa nao tinha pet).
    # NULL = corrida anterior a esta coluna: o estorno recalcula pela distancia.
    coins_credited: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Estimativa pela altitude do GPS, em metros. NULL = sem leitura confiavel.
    elevation_gain_m: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Gerado no celular; único por usuário (uq_activities_user_client_id).
    client_id: Mapped[str | None] = mapped_column(String(64), nullable=True)

    user = relationship("User", back_populates="activities")
