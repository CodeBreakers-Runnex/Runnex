"""Botão "?" das telas: o treinador explica como o Runnex funciona."""

import pytest

from app.chatbot_logic import CONHECIMENTO
from tests.test_chatbot_nutricao import perguntar as _perguntar


def perguntar(mensagem: str) -> str:
    return _perguntar(mensagem).texto
@pytest.mark.parametrize(
    ("pergunta", "trecho"),
    [
        ("O que são RunCoins e como eu ganho?", "1 km corrido vale 1 RunCoin"),
        ("Como funcionam o XP e os níveis?", "100 XP"),
        ("Como funciona o humor do pet?", "dias seguidos"),
        ("Como o Runnex calcula o desgaste do tênis?", "80%"),
    ],
)
def test_perguntas_do_botao_de_ajuda_tem_resposta(pergunta, trecho):
    assert trecho in perguntar(pergunta)


def test_como_funciona_com_assunto_responde_o_assunto():
    assert "zonas" in perguntar("como funciona frequência cardíaca")


def test_como_funciona_sozinho_continua_sendo_ajuda():
    assert perguntar("como funciona?").startswith("Posso ajudar")


def test_tenis_em_geral_continua_no_topico_de_equipamento():
    assert perguntar("dicas de tênis") == CONHECIMENTO["tenis"]["curta"]
