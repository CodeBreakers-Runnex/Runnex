"""Avisos de saúde no treinador virtual.

O chatbot só dá orientação geral: nada de dieta montada, dose de suplemento
ou número sem base. Todo assunto de nutrição ou saúde termina com um aviso
de que não substitui um profissional.
"""

import re
from datetime import datetime, timedelta, timezone

import pytest

from app.chatbot_logic import AVISO_NUTRICAO, AVISO_SAUDE, CONHECIMENTO, DadosDoApp, EstadoConversa, responder

AGORA = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)
BRASILIA = timezone(timedelta(hours=-3))


def perguntar(mensagem: str, estado=None) -> str:
    dados = DadosDoApp(nome="Ana", corridas=[], meta_semanal_km=20, agora=AGORA, fuso=BRASILIA)
    return responder(mensagem, estado if estado is not None else EstadoConversa(), dados).texto


TOPICOS_NUTRICAO = ["pre_treino", "pos_treino", "hidratacao", "alimentacao_corrida", "suplementos", "emagrecimento"]
TOPICOS_SAUDE = ["lesoes_comuns", "iniciante", "frequencia_cardiaca"]


@pytest.mark.parametrize("topico", TOPICOS_NUTRICAO)
@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_topicos_de_nutricao_tem_aviso(topico, versao):
    assert CONHECIMENTO[topico][versao].endswith(AVISO_NUTRICAO)


@pytest.mark.parametrize("topico", TOPICOS_SAUDE)
@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_topicos_de_saude_tem_aviso(topico, versao):
    assert CONHECIMENTO[topico][versao].endswith(AVISO_SAUDE)


@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_suplementos_nao_indica_nem_da_dose(versao):
    texto = CONHECIMENTO["suplementos"][versao].lower()
    assert "nutricionista ou médico" in texto
    assert not re.search(r"\d+\s*(?:g|mg|mg/kg|g/kg)\b", texto)
    for frase in ["melhora performance", "ajuda na força", "podem ajudar"]:
        assert frase not in texto


@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_emagrecimento_sem_numeros_sem_base(versao):
    texto = CONHECIMENTO["emagrecimento"][versao]
    assert "60-100" not in texto
    assert "70%" not in texto
    assert not re.search(r"\d+\s*(?:kcal|calorias)", texto)


@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_lesoes_manda_procurar_profissional_se_doer(versao):
    assert "médico ou fisioterapeuta" in CONHECIMENTO["lesoes_comuns"][versao]


@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_fc_maxima_e_so_estimativa(versao):
    assert "estimativa" in CONHECIMENTO["frequencia_cardiaca"][versao]


@pytest.mark.parametrize("versao", ["curta", "detalhada"])
def test_iniciante_com_doenca_passa_por_avaliacao(versao):
    assert "avaliação médica" in CONHECIMENTO["iniciante"][versao]


@pytest.mark.parametrize(
    ("mensagem", "aviso"),
    [
        ("vale tomar suplemento?", AVISO_NUTRICAO),
        ("quero emagrecer correndo", AVISO_NUTRICAO),
        ("tive uma lesão no joelho", AVISO_SAUDE),
        ("qual minha frequência cardíaca máxima", AVISO_SAUDE),
    ],
)
def test_perguntas_reais_recebem_o_aviso(mensagem, aviso):
    assert aviso in perguntar(mensagem)


@pytest.mark.parametrize(
    ("pergunta", "aviso"),
    [
        ("devo tomar creatina", AVISO_SAUDE),
        ("o que beber no longão", AVISO_NUTRICAO),
        ("dor no joelho depois de correr", AVISO_SAUDE),
    ],
)
def test_resposta_ensinada_de_saude_ganha_aviso(pergunta, aviso):
    estado = EstadoConversa()
    perguntar(f"aprender: {pergunta} | resposta do usuário", estado)
    texto = perguntar(pergunta, estado)
    assert texto.startswith("resposta do usuário")
    assert texto.endswith(aviso)


def test_resposta_ensinada_fora_de_saude_fica_igual():
    estado = EstadoConversa()
    perguntar("aprender: qual meu tênis favorito | o azul", estado)
    assert perguntar("qual meu tênis favorito", estado) == "o azul"


def test_resposta_ensinada_que_ja_tem_aviso_nao_duplica():
    estado = EstadoConversa()
    perguntar("aprender: devo tomar creatina | pergunte ao médico, não substitui consulta", estado)
    assert perguntar("devo tomar creatina", estado).count("não substitui") == 1
