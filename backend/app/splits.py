"""Parciais por km a partir das amostras de tempo x distancia da corrida.
Mesma regra de src/lib/runSplits.ts, usada na tela durante a corrida."""

import math

EPSILON = 1e-6


def compute_splits(samples: list[dict] | None) -> list[dict]:
    if not samples or len(samples) < 2:
        return []
    points = [(p["elapsedSeconds"], p["distanceKm"]) for p in samples]
    last_s, last_km = points[0]
    boundary = math.ceil(last_km - EPSILON)
    # Historico comecando no meio de um km: esse km fica de fora.
    start = None if last_km <= boundary - EPSILON else last_s
    splits = []
    for seconds, km in points[1:]:
        step = km - last_km
        if step < 0 or seconds < last_s:
            continue

        def at(target: float) -> float:
            return last_s + (target - last_km) / step * (seconds - last_s) if step > 0 else seconds

        if start is None and km >= boundary - EPSILON:
            start = at(boundary)
        while start is not None and km >= boundary + 1 - EPSILON:
            end = at(boundary + 1)
            splits.append({"km": boundary + 1, "distanceKm": 1.0, "seconds": end - start, "complete": True})
            boundary += 1
            start = end
        last_s, last_km = seconds, km
    rest = last_km - boundary
    if start is not None and rest > EPSILON:
        splits.append({"km": boundary + 1, "distanceKm": rest, "seconds": last_s - start, "complete": False})
    return splits
