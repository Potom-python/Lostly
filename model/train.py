"""Fit the offline ranking model and print coefficients for index.html.

Feature examples in pairs.csv are synthetic and deliberately labelled.
They describe similarity scores, so training needs neither images nor packages.
"""

import csv
from math import exp
from pathlib import Path

FEATURES = ("text", "color", "shape", "place")
with Path(__file__).with_name("pairs.csv").open(newline="", encoding="utf-8") as data:
    pairs = [
        ([1.0, *(float(row[name]) for name in FEATURES)], int(row["match"]))
        for row in csv.DictReader(data)
    ]

weights = [0.0] * (len(FEATURES) + 1)
rate = 0.6
regularization = 0.006
for _ in range(3500):
    gradient = [0.0] * len(weights)
    for pair, label in pairs:
        score = sum(value * weight for value, weight in zip(pair, weights))
        error = 1 / (1 + exp(-score)) - label
        for column, value in enumerate(pair):
            gradient[column] += error * value
    for column, error in enumerate(gradient):
        penalty = regularization * weights[column] if column else 0.0
        weights[column] -= rate * (error / len(pairs) + penalty)

names = ("bias", *FEATURES)
print("const MATCH_MODEL = { " + ", ".join(
    f"{name}: {value:.5f}" for name, value in zip(names, weights)
) + " };")
