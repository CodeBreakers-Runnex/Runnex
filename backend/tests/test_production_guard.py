"""Trava de producao: com ENVIRONMENT=production o backend nao inicia se
alguma flag de teste (moedas, VIP ou /docs) estiver ligada."""

import pytest
from pydantic import ValidationError

from app.config import Settings

BASE = {"database_url": "postgresql://x/y_test", "firebase_project_id": "t"}
FLAGS = ["coin_mock_purchases", "vip_mock_activation", "api_docs"]


@pytest.mark.parametrize("flag", FLAGS)
def test_producao_recusa_flag_ligada(flag):
    with pytest.raises(ValidationError, match=flag.upper()):
        Settings(_env_file=None, environment="production", **{flag: True}, **BASE)


def test_producao_sem_flags_inicia():
    s = Settings(_env_file=None, environment="production", **BASE)
    assert s.environment == "production"


@pytest.mark.parametrize("flag", FLAGS)
def test_desenvolvimento_aceita_flags(flag):
    assert getattr(Settings(_env_file=None, **{flag: True}, **BASE), flag)


def test_padrao_e_desenvolvimento():
    assert Settings(_env_file=None, **BASE).environment == "development"
