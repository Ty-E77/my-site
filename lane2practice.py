import numpy as np
rng = np.random.default_rng(seed=0)
draws = rng.binomial(15, 0.28, size=100000)
print((draws >= 6).mean())

rng = np.random.default_rng(seed=0)
draws = rng.binomial(12, 0.42, size=100000)
print((draws ==5).mean())

rng = np.random.default_rng(seed=0)
draws = rng.binomial(4, 0.93, size=100000)
print((draws == 4).mean())