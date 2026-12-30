from tests.helpers import run_payload


def _saved(client, uid):
    return client.get(f"/activities/user/{uid}").json()[0]


def test_elevation_is_saved_and_returned(client, login):
    login("ana")
    assert client.post("/activities", json=run_payload("ana", elevationGainM=84)).status_code == 200
    assert _saved(client, "ana")["elevationGainM"] == 84


def test_elevation_is_optional(client, login):
    # APKs antigos nao mandam o campo.
    login("ana")
    assert client.post("/activities", json=run_payload("ana")).status_code == 200
    assert _saved(client, "ana")["elevationGainM"] is None


def test_absurd_elevation_is_rejected(client, login):
    login("ana")
    assert client.post("/activities", json=run_payload("ana", elevationGainM=-1)).status_code == 422
    assert client.post("/activities", json=run_payload("ana", elevationGainM=99999)).status_code == 422
