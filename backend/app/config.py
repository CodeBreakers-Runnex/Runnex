from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    firebase_project_id: str
    # ENVIRONMENT=production no painel do Render. Em producao o backend se
    # recusa a iniciar se alguma flag de teste abaixo estiver ligada.
    environment: Literal["development", "production"] = "development"
    # Compra simulada de RunCoins (sem loja, sem cobranca). So para testar a
    # tela antes da integracao com o Google Play. NUNCA ligar em producao:
    # qualquer usuario ganharia moedas de graca.
    coin_mock_purchases: bool = False
    # Ativacao simulada do plano VIP (sem pagamento). Para demonstracao e
    # teste: com a flag desligada ninguem consegue virar VIP.
    vip_mock_activation: bool = False
    # /docs e /openapi.json entregam o mapa da API a qualquer um. Fechados por
    # padrao (producao); para usar em desenvolvimento: API_DOCS=true no .env.
    api_docs: bool = False

    @model_validator(mode="after")
    def _bloquear_flags_em_producao(self):
        if self.environment == "production":
            ligadas = [
                nome.upper()
                for nome in ("coin_mock_purchases", "vip_mock_activation", "api_docs")
                if getattr(self, nome)
            ]
            if ligadas:
                raise ValueError(
                    "ENVIRONMENT=production com flag de teste ligada: "
                    + ", ".join(ligadas)
                    + ". Desligue no painel do Render antes do deploy."
                )
        return self

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
