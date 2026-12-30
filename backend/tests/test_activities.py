from tests.helpers import run_payload


def test_save_run_grants_xp_km_and_coins(client, make_user):
    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})

    response = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1499))
    assert response.status_code == 200, response.text
    assert response.json()["xpUpdateFailed"] is False

    profile = client.get("/users/ana").json()
    assert profile["totalXP"] == 600  # 500 + 20% de bonus (pace < 5'00")
    assert profile["monthlyKm"] == 5.0
    assert profile["petCoins"] == 5


def test_first_run_creates_profile_for_google_accounts(client, login):
    login("google-user")
    assert client.post("/activities", json=run_payload("google-user")).status_code == 200
    assert client.get("/users/google-user").status_code == 200


def test_cannot_save_run_for_someone_else(client, login):
    login("ana")
    assert client.post("/activities", json=run_payload("bruno")).status_code == 403


def test_implausible_run_returns_readable_422(client, login):
    login("ana")
    response = client.post("/activities", json=run_payload("ana", km=500, seconds=60))
    assert response.status_code == 422
    assert "Velocidade media" in response.json()["detail"][0]["msg"]


def test_daily_duration_cap(client, login):
    login("ana")
    assert client.post("/activities", json=run_payload("ana", km=200, seconds=40000)).status_code == 200
    assert client.post("/activities", json=run_payload("ana", km=200, seconds=40000)).status_code == 200
    response = client.post("/activities", json=run_payload("ana", km=20, seconds=7000))
    assert response.status_code == 422
    assert "24h" in response.json()["detail"]


def test_like_toggle(client, make_user, login):
    make_user("ana")
    run_id = client.post("/activities", json=run_payload("ana")).json()["id"]

    login("bruno")
    assert client.post(f"/activities/{run_id}/like", json={"isLiked": False}).json()["likes"] == ["bruno"]
    assert client.post(f"/activities/{run_id}/like", json={"isLiked": True}).json()["likes"] == []


def test_delete_run_recomputes_totals(client, make_user):
    make_user("ana")
    first = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800)).json()["id"]
    client.post("/activities", json=run_payload("ana", km=3.0, seconds=1080))

    assert client.delete(f"/activities/{first}").status_code == 200
    profile = client.get("/users/ana").json()
    assert profile["totalXP"] == 300
    assert profile["monthlyKm"] == 3.0


def test_cannot_delete_someone_elses_run(client, make_user, login):
    make_user("ana")
    run_id = client.post("/activities", json=run_payload("ana")).json()["id"]
    login("bruno")
    assert client.delete(f"/activities/{run_id}").status_code == 404


def test_delete_all_runs_resets_profile(client, make_user):
    make_user("ana")
    client.post("/activities", json=run_payload("ana"))
    assert client.delete("/activities/user/ana/all").json() == {"deleted_count": 1}
    assert client.get("/users/ana").json()["totalXP"] == 0


def test_feed_is_newest_first_and_paginates(client, login):
    login("ana")
    ids = [client.post("/activities", json=run_payload("ana", km=1.0, seconds=600)).json()["id"] for _ in range(3)]

    page = client.get("/activities/feed?limit=2").json()
    assert [a["id"] for a in page] == [ids[2], ids[1]]
    older = client.get(f"/activities/feed?limit=2&before_id={ids[1]}").json()
    assert [a["id"] for a in older] == [ids[0]]


def test_write_endpoints_are_rate_limited(client, login):
    login("ana")
    for _ in range(10):
        assert client.post("/activities", json=run_payload("ana", km=1.0, seconds=600)).status_code == 200
    response = client.post("/activities", json=run_payload("ana", km=1.0, seconds=600))
    assert response.status_code == 429
    assert "Retry-After" in response.headers


def _group_weekly_km(client, group_id) -> float:
    return client.get(f"/groups/{group_id}").json()["weeklyKm"]


def test_delete_run_refunds_coins_and_group_km(client, make_user):
    # Regressao P2-01: apagar so recalculava XP/km mensal, entao criar e
    # apagar corridas em loop gerava RunCoins infinitas e inflava o grupo.
    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})
    group_id = client.post("/groups", json={"name": "Treino", "city": "SP"}).json()["id"]
    client.post("/activities", json=run_payload("ana", km=3.0, seconds=1080))

    coins_before = client.get("/users/ana").json()["petCoins"]
    km_before = _group_weekly_km(client, group_id)

    run_id = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800)).json()["id"]
    assert client.get("/users/ana").json()["petCoins"] == coins_before + 5
    assert _group_weekly_km(client, group_id) == km_before + 5

    assert client.delete(f"/activities/{run_id}").status_code == 200
    assert client.get("/users/ana").json()["petCoins"] == coins_before
    assert _group_weekly_km(client, group_id) == km_before


def test_delete_run_refund_never_goes_negative(client, make_user):
    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "lebre", "name": "Pe"})
    run_id = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800)).json()["id"]
    for _ in range(9):
        client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800))
    # Gasta as moedas na loja (store-laco custa 40) antes de apagar
    assert client.post("/users/ana/pet/purchase", json={"accessoryId": "store-laco"}).json()["petCoins"] == 10
    for other in client.get("/activities/user/ana?limit=100").json():
        if other["id"] != run_id:
            client.delete(f"/activities/{other['id']}")

    assert client.get("/users/ana").json()["petCoins"] == 0
    assert client.delete(f"/activities/{run_id}").status_code == 200
    assert client.get("/users/ana").json()["petCoins"] == 0


def test_delete_all_runs_refunds_total(client, make_user):
    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})
    group_id = client.post("/groups", json={"name": "Treino", "city": "SP"}).json()["id"]
    client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800))
    client.post("/activities", json=run_payload("ana", km=3.0, seconds=1080))
    assert client.get("/users/ana").json()["petCoins"] == 8
    assert _group_weekly_km(client, group_id) == 8

    assert client.delete("/activities/user/ana/all").json() == {"deleted_count": 2}
    assert client.get("/users/ana").json()["petCoins"] == 0
    assert _group_weekly_km(client, group_id) == 0


def test_deleting_a_run_made_before_adopting_a_pet_keeps_the_coins(client, make_user):
    """Sem pet a corrida nao credita RunCoins; apagar essa corrida tambem nao
    pode tirar moedas que vieram de outras (antes tirava, recalculando pela
    distancia)."""
    make_user("ana")
    first = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800)).json()["id"]
    assert client.get("/users/ana").json()["petCoins"] == 0  # sem pet, sem moedas

    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})
    client.post("/activities", json=run_payload("ana", km=3.0, seconds=1080))
    assert client.get("/users/ana").json()["petCoins"] == 3

    assert client.delete(f"/activities/{first}").status_code == 200
    assert client.get("/users/ana").json()["petCoins"] == 3



def test_legacy_run_without_record_is_still_refunded_by_distance(client, make_user, db):
    """Corrida anterior a coins_credited (NULL) mantem o estorno de antes."""
    from app.models import Activity

    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})
    run_id = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1800)).json()["id"]
    db.query(Activity).filter(Activity.id == int(run_id)).update({"coins_credited": None})
    db.commit()
    assert client.get("/users/ana").json()["petCoins"] == 5

    assert client.delete(f"/activities/{run_id}").status_code == 200
    assert client.get("/users/ana").json()["petCoins"] == 0


def test_run_records_what_it_credited(client, make_user, db):
    from app.models import Activity

    make_user("ana")
    without_pet = client.post("/activities", json=run_payload("ana", km=4.0, seconds=1440)).json()["id"]
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})
    with_pet = client.post("/activities", json=run_payload("ana", km=6.0, seconds=2160)).json()["id"]
    assert db.get(Activity, int(without_pet)).coins_credited == 0
    assert db.get(Activity, int(with_pet)).coins_credited == 6


def test_save_run_returns_what_the_run_earned(client, make_user):
    # Tela de conclusao: XP, RunCoins e o XP total depois da corrida.
    make_user("ana")
    client.post("/users/ana/pet/choose", json={"species": "guepardo", "name": "Flash"})

    first = client.post("/activities", json=run_payload("ana", km=5.0, seconds=1499)).json()
    assert (first["xpGained"], first["coinsCredited"], first["totalXp"]) == (600, 5, 600)

    second = client.post("/activities", json=run_payload("ana", km=2.0, seconds=900)).json()
    assert (second["xpGained"], second["coinsCredited"], second["totalXp"]) == (200, 2, 800)


def test_run_without_pet_earns_no_coins_in_the_result(client, login):
    login("ana")
    result = client.post("/activities", json=run_payload("ana", km=3.0, seconds=1200)).json()
    assert result["xpGained"] == 300
    assert result["coinsCredited"] == 0


def test_resent_run_returns_the_same_earnings(client, make_user):
    # Fila offline: reenviar o mesmo clientId nao soma de novo e devolve o mesmo resultado.
    make_user("ana")
    payload = run_payload("ana", km=4.0, seconds=1800, clientId="conclusao-0001")
    first = client.post("/activities", json=payload).json()
    again = client.post("/activities", json=payload).json()
    assert again["id"] == first["id"]
    assert again["xpGained"] == first["xpGained"] == 400
    assert again["totalXp"] == first["totalXp"]
