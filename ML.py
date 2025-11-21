# ========================
# STEP 1: IMPORT LIBRARIES
# ========================
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns
import re
import string

# ==========================
# STEP 2: LOAD YOUR DATASET
# ==========================
df = pd.read_csv("/content/fake reviews dataset.csv", on_bad_lines='skip', encoding='utf-8')

print("Dataset Loaded!")
print(df.head(), "\n")
print("Columns:", df.columns.tolist(), "\n")

# Ensure required columns exist
required_cols = ["text_", "label"]
for col in required_cols:
    if col not in df.columns:
        raise ValueError(f"❌ Missing required column: {col}")

# ======================================
# STEP 3: CLEAN & MAP LABELS (CG → Fake)
# ======================================
df["label"] = df["label"].astype(str).str.strip().str.upper()

# Map labels
df["label"] = df["label"].replace({
    "CG": "fake",      # computer generated
    "OG": "genuine"    # original
})

print("Label Distribution:")
print(df["label"].value_counts(), "\n")

# Must check at least 2 classes exist
if df["label"].nunique() < 2:
    raise ValueError("❌ Dataset contains only one class. Add OG (genuine) samples.")

# =======================================
# STEP 4: CLEAN TEXT (remove noise)
# =======================================
def clean_text(text):
    text = str(text).lower()
    text = re.sub(r"http\S+", "", text)  # remove URLs
    text = re.sub(r"[^a-zA-Z\s]", " ", text)  # remove non-letters
    text = text.translate(str.maketrans("", "", string.punctuation))
    text = re.sub(r"\s+", " ", text).strip()
    return text

df["clean_text"] = df["text_"].apply(clean_text)

# =======================================
# STEP 5: ENCODE LABELS
# =======================================
label_encoder = LabelEncoder()
df["label_encoded"] = label_encoder.fit_transform(df["label"])

print("Label Mapping:", dict(zip(label_encoder.classes_, label_encoder.transform(label_encoder.classes_))), "\n")

# =======================================
# STEP 6: TF-IDF FEATURE EXTRACTION
# =======================================
tfidf = TfidfVectorizer(
    max_features=7000,
    ngram_range=(1, 3),
    stop_words="english"
)

X = tfidf.fit_transform(df["clean_text"])
y = df["label_encoded"]

# =======================================
# STEP 7: TRAIN/TEST SPLIT
# =======================================
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

# =======================================
# STEP 8: TRAIN SVM MODEL
# =======================================
model = LinearSVC(class_weight="balanced", max_iter=3000)
model.fit(X_train, y_train)

# =======================================
# STEP 9: EVALUATE MODEL
# =======================================
y_pred = model.predict(X_test)

print("\n📊 Model Evaluation:")
print("Accuracy:", round(accuracy_score(y_test, y_pred) * 100, 2), "%")
print("\nClassification Report:")
print(classification_report(y_test, y_pred, target_names=label_encoder.classes_))

# CONFUSION MATRIX
plt.figure(figsize=(6, 4))
sns.heatmap(confusion_matrix(y_test, y_pred), annot=True, fmt="d", cmap="Blues")
plt.title("Confusion Matrix")
plt.xlabel("Predicted")
plt.ylabel("Actual")
plt.show()

# =======================================
# STEP 10: TOP WORDS PER CLASS
# =======================================
def top_words(class_idx, n=15):
    # For binary classification, LinearSVC.coef_ has shape (1, n_features).
    # The coefficients for the negative class are the negative of the positive class.
    if model.coef_.shape[0] == 1: # Binary classification case
        if class_idx == 0:  # Assuming class_idx 0 is the 'negative' class
            coef = -model.coef_[0]
        else:  # Assuming class_idx 1 is the 'positive' class
            coef = model.coef_[0]
    else: # Multi-class classification case or different structure
        coef = model.coef_[class_idx]

    top_idx = np.argsort(coef)[-n:]
    return [tfidf.get_feature_names_out()[i] for i in top_idx]

for i, cls in enumerate(label_encoder.classes_):
    print(f"\nTop words for class '{cls}':")
    print(top_words(i))

# =======================================
# STEP 11: SAMPLE PREDICTIONS
# =======================================
sample_reviews = [
    "Absolutely love this! The quality is fantastic.",
    "Worst product ever. Total waste of money.",
    "This works perfectly in my kitchen. Highly recommended!",
    "Fake product. Looks nothing like the photos.",
]

sample_clean = [clean_text(r) for r in sample_reviews]
sample_features = tfidf.transform(sample_clean)
sample_preds = model.predict(sample_features)

print("\n============= SAMPLE PREDICTIONS =============\n")
for review, pred in zip(sample_reviews, sample_preds):
    label = label_encoder.inverse_transform([pred])[0]
    print(f"📝 Review: {review}")
    print(f"➡️ Predicted as: {label}")
    print("-" * 70)
