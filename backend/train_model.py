import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier, GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, mean_absolute_error

np.random.seed(42)
n_samples = 5000

wear = np.random.uniform(0, 100, n_samples)
temperature = 65 + (wear * 0.25) + np.random.normal(0, 2.5, n_samples)
vibration = 1.2 + (wear * 0.04) + np.random.normal(0, 0.3, n_samples)
pressure = 100 - (wear * 0.12) + np.random.normal(0, 1.5, n_samples)

anomaly_mask = np.random.rand(n_samples) < 0.08
temperature[anomaly_mask] += np.random.uniform(12, 25, anomaly_mask.sum())
vibration[anomaly_mask] += np.random.uniform(2.5, 5.0, anomaly_mask.sum())

is_failure = ((temperature > 88) | (vibration > 5.0) | (wear > 85)).astype(int)
rul_hours = np.maximum(0, 200 * (1 - (wear / 100)) - (is_failure * 35) + np.random.normal(0, 4, n_samples))

df = pd.DataFrame({
    "temperature": temperature,
    "vibration": vibration,
    "pressure": pressure,
    "wear": wear,
    "is_failure": is_failure,
    "rul_hours": rul_hours
})

X = df[["temperature", "vibration", "pressure", "wear"]]

X_train, X_test, y_train, y_test = train_test_split(X, df["is_failure"], test_size=0.2, random_state=42)
clf = RandomForestClassifier(n_estimators=100, random_state=42)
clf.fit(X_train, y_train)
print(f"Anomaly Classifier Accuracy: {accuracy_score(y_test, clf.predict(X_test)):.2%}")

X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(X, df["rul_hours"], test_size=0.2, random_state=42)
reg = GradientBoostingRegressor(n_estimators=100, random_state=42)
reg.fit(X_train_r, y_train_r)
print(f"RUL Regressor MAE: ±{mean_absolute_error(y_test_r, reg.predict(X_test_r)):.2f} hours")

joblib.dump(clf, "models/anomaly_classifier.pkl")
joblib.dump(reg, "models/rul_regressor.pkl")
print("Models saved successfully!")
