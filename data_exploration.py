import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import shap

# 1. Load the Dataset
# Replace 'your_ciciot2023_file.csv' with the actual name of the CSV you extracted
print("Loading dataset...")
df = pd.read_csv(os.getenv("DATASET_PATH", "data/dataset.csv"))

# For testing purposes, let's just use the first 50,000 rows so your computer doesn't crash
df = df.sample(n=50000, random_state=42)

# 2. Basic Data Cleaning
print("Cleaning data...")
# Drop missing values
df = df.dropna()

# Identify the target column (CICIoT2023 usually names it 'label' or 'Attack_type')
# You may need to change 'label' to the exact column name in your CSV!
print(df.columns.tolist())
target_col = df.columns[-1]
print(f"Success! The target column is automatically set to: '{target_col}'")

X = df.drop(columns=[target_col])
y = df[target_col]

# 3. Preprocessing
print("Preprocessing features and labels...")
# Convert text labels into numbers (e.g., 'DDoS' becomes 1, 'Normal' becomes 0)
label_encoder = LabelEncoder()
y_encoded = label_encoder.fit_transform(y)

# Only keep numeric columns for the features (drops IP addresses/text for now)
X_numeric = X.select_dtypes(include=[np.number])

# Split into training (80%) and testing (20%) sets
X_train, X_test, y_train, y_test = train_test_split(X_numeric, y_encoded, test_size=0.2, random_state=42)

# Scale the numbers so they are all on a similar scale
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# 4. Train the Baseline Model (Just like the IEEE paper's Edge Layer)
print("Training the Random Forest model...")
model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
model.fit(X_train_scaled, y_train)

# 5. Evaluate the Model
print("Evaluating model...")
y_pred = model.predict(X_test_scaled)
print(f"Accuracy: {accuracy_score(y_test, y_pred) * 100:.2f}%")
print("\nClassification Report:")
# Figure out exactly which classes ended up in our random sample
active_labels = np.unique(y_test)
active_names = label_encoder.inverse_transform(active_labels)

# Print the report using only the active classes
print(classification_report(y_test, y_pred, labels=active_labels, target_names=active_names, zero_division=0))

# 6. Explainable AI (SHAP) - The "Smart" Part
print("Generating SHAP explanations...")
# We use a smaller sample for SHAP because it is computationally heavy
X_shap_sample = X_test_scaled[:100]
explainer = shap.TreeExplainer(model)
shap_values = explainer.shap_values(X_shap_sample)

print("Baseline pipeline complete! SHAP values generated successfully.")
