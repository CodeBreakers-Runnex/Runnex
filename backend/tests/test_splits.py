import pytest

from app.splits import compute_splits
from tests.helpers import run_payload


def s(seconds, km):
    return {"elapsedSeconds": seconds, "distanceKm": km, "segmentId": 0}


def test_interpolates_each_km_and_keeps_the_rest():
    splits = compute_splits([s(0, 0), s(150, 0.5), s(450, 1.5), s(690, 2.3)])
    assert [(x["km"], round(x["seconds"]), x["complete"]) for x in splits] == [(1, 300, True), (2, 300, True), (3, 90, False)]
    assert splits[2]["distanceKm"] == pytest.approx(0.3)


def test_history_starting_mid_km_skips_that_km():
    splits = compute_splits([s(100, 0.4), s(400, 1.4), s(700, 2.4)])
    assert [x["km"] for x in splits] == [2, 3]


def test_no_samples():
    assert compute_splits(None) == []
    assert compute_splits([s(0, 0)]) == []


def test_endpoint_returns_only_own_run(client, login):
    login("ana")
    samples = [s(0, 0), s(600, 2)]
    created = client.post("/activities", json=run_payload("ana", km=2, seconds=600, performanceSamples=samples))
    assert created.status_code == 200, created.text
    url = f"/activities/{created.json()['id']}/splits"
    assert [round(x["seconds"]) for x in client.get(url).json()] == [300, 300]
    login("bia")
    assert client.get(url).status_code == 404
