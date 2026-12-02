import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

rng = np.random.default_rng(42)
n = 1000
Z = rng.binomial(n=1, p=0.5, size=n)
X = rng.binomial(n=1, p=0.1 + 0.8 * Z)
Y = rng.binomial(n=1, p=0.1 + 0.8 * Z)
sim = pd.DataFrame({"Z": Z, "X": X, "Y": Y})

print(pd.crosstab(sim["X"], sim["Y"]))
print("r =", round(sim["X"].corr(sim["Y"]), 2))

for z in [0, 1]:
    inZ = sim[sim["Z"] == z]
    print(f"Z = {z}")
    print(pd.crosstab(inZ["X"], inZ["Y"]))
    print("r =", round(inZ["X"].corr(inZ["Y"]), 2))

rng = np.random.default_rng(7)
n = 300
Z = rng.binomial(n=1, p=0.5, size=n)
X = rng.normal(loc=2 * Z - 1, scale=1)
Y = rng.normal(loc=2 * Z - 1, scale=1)

fig, ax = plt.subplots(figsize=[6, 4.5], layout="constrained")
for z, color in [(0, "#4E79A7"), (1, "#E15759")]:
    inZ = Z == z
    ax.scatter(X[inZ], Y[inZ], color=color, alpha=0.6, label=f"Z = {z}")
    slope, intercept = np.polyfit(X[inZ], Y[inZ], 1)
    print(f"slope within Z = {z}:", round(slope, 2))
    xs = np.linspace(X[inZ].min(), X[inZ].max(), 50)
    ax.plot(xs, intercept + slope * xs, color=color, linewidth=2.5)
slope, intercept = np.polyfit(X, Y, 1)
print("slope, all data:", round(slope, 2))
xs = np.linspace(X.min(), X.max(), 50)
ax.plot(xs, intercept + slope * xs, color="black", linewidth=2.5, label="all data")
ax.set_xlabel("X")
ax.set_ylabel("Y")
ax.set_title("Within Each Value of Z, X Tells You Nothing About Y")
ax.legend()
plt.show()

url = "https://flyaflya.github.io/confounderChallenge/"
patients = pd.read_csv(url + "patients_data.csv")
print(patients.shape)
print(patients.head(3))

print(patients.groupby("doctor_name")["post_surgical_score"].agg(["count", "mean"]).round(2))

print(patients.groupby("doctor_name")["severity"].mean().round(2))

similar = patients[patients["severity"].between(-1, 1)]
print(similar.groupby("doctor_name")["post_surgical_score"].agg(["count", "mean"]).round(2))

fig, ax = plt.subplots(figsize=[7, 4.3], layout="constrained")
ax.axvspan(-1, 1, color="khaki", alpha=0.35)
for name, color, marker in [("Doc Dreamy", "#4E79A7", "o"), ("Doc Duck", "#E15759", "^")]:
    docDF = patients[patients["doctor_name"] == name]
    ax.scatter(docDF["severity"], docDF["post_surgical_score"], color=color, marker=marker,
               alpha=0.75, label=name)
    bandMean = similar.loc[similar["doctor_name"] == name, "post_surgical_score"].mean()
    ax.hlines(bandMean, -1, 1, color=color, linestyle="--", linewidth=2)
ax.set_xlabel("Initial Patient Severity")
ax.set_ylabel("Post-Surgical Symptom Score (lower is better)")
ax.set_title("Among Similar Patients, Doc Duck Scores 0.29 Lower (Better)")
ax.legend(loc="upper left")
plt.show()

randomized = pd.read_csv(url + "patients_data_randomized.csv")
print(randomized.groupby("doctor_name")["post_surgical_score"].agg(["count", "mean"]).round(2))
print(randomized.groupby("doctor_name")["severity"].mean().round(2))