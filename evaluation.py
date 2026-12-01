import os
import pandas as pd
import numpy as np
import joblib
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report
from typing import Dict, Any, Tuple
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Configuration
DATASET_PATH = os.getenv("DATASET_PATH", "data/dataset.csv")
MODELS_DIR = os.getenv("MODELS_DIR", "models")
RESULTS_DIR = os.getenv("RESULTS_DIR", "results")

os.makedirs(RESULTS_DIR, exist_ok=True)
logger.info("Starting Aegis-AI Mathematical Evaluation...")

def load_models(models_dir: str) -> Tuple[Any, Any, Dict[int, Any]]:
    """Load trained models from disk."""
    try:
        scaler = joblib.load(os.path.join(models_dir, 'scaler.joblib'))
        kmeans_router = joblib.load(os.path.join(models_dir, 'kmeans_router.joblib'))
        context_models = {
            0: joblib.load(os.path.join(models_dir, 'expert_model_0.joblib')),
            1: joblib.load(os.path.join(models_dir, 'expert_model_1.joblib')),
            2: joblib.load(os.path.join(models_dir, 'expert_model_2.joblib'))
        }
        logger.info("✓ All models loaded successfully.")
        return scaler, kmeans_router, context_models
    except Exception as e:
        logger.error(f"❌ Error loading models: {e}")
        raise

def load_and_preprocess_dataset(dataset_path: str) -> Tuple[np.ndarray, np.ndarray]:
    """Load and preprocess evaluation dataset."""
    try:
        df = pd.read_csv(dataset_path, on_bad_lines='skip')

        X_df = df.iloc[:, :39].apply(pd.to_numeric, errors='coerce')
        X_df.replace([np.inf, -np.inf], np.nan, inplace=True)
        X_df.fillna(0, inplace=True)
        X_raw = X_df.values

        # Binary classification: 'benign' is safe (0), everything else is attack (1)
        y_raw = df.iloc[:, 39].astype(str).str.lower().values
        y_true = np.array([0 if val.strip() == 'benign' else 1 for val in y_raw])

        logger.info(f"✓ Dataset loaded. Total packets: {len(X_raw)}")
        logger.info(f"  - Safe (Benign) packets: {np.sum(y_true == 0)}")
        logger.info(f"  - Attack packets: {np.sum(y_true == 1)}")

        return X_raw, y_true
    except Exception as e:
        logger.error(f"❌ Error loading dataset: {e}")
        raise

def evaluate_context_aware_system(X_scaled: np.ndarray, y_true: np.ndarray,
                                kmeans_router: Any, context_models: Dict[int, Any]) -> Tuple[np.ndarray, Dict[int, Dict[str, float]], np.ndarray]:
    """Evaluate the context-aware system performance."""
    logger.info("Routing traffic through K-Means and Expert Models...")

    assigned_contexts = kmeans_router.predict(X_scaled)
    y_pred = np.zeros(len(y_true), dtype=int)
    metrics_report = {}

    for ctx in range(3):
        ctx_indices = np.where(assigned_contexts == ctx)[0]
        if len(ctx_indices) == 0:
            continue

        X_ctx = X_scaled[ctx_indices]
        y_true_ctx = y_true[ctx_indices]

        expert_model = context_models[ctx]
        preds = expert_model.predict(X_ctx)

        # Reverse-engineer the AI's benign number
        actual_benign_mask = (y_true_ctx == 0)
        if np.any(actual_benign_mask):
            benign_preds = preds[actual_benign_mask]
            values, counts = np.unique(benign_preds, return_counts=True)
            ai_benign_number = values[np.argmax(counts)]
        else:
            ai_benign_number = 1

        cleaned_preds = np.where(preds == ai_benign_number, 0, 1)
        y_pred[ctx_indices] = cleaned_preds

        # Calculate metrics
        acc = accuracy_score(y_true_ctx, cleaned_preds)
        prec = precision_score(y_true_ctx, cleaned_preds, zero_division=0)
        rec = recall_score(y_true_ctx, cleaned_preds, zero_division=0)
        f1 = f1_score(y_true_ctx, cleaned_preds, zero_division=0)
        cm = confusion_matrix(y_true_ctx, cleaned_preds, labels=[0, 1])

        metrics_report[ctx] = {
            'Count': len(ctx_indices),
            'Accuracy': acc,
            'Precision': prec,
            'Recall': rec,
            'F1-Score': f1,
            'ConfusionMatrix': cm
        }

    return y_pred, metrics_report, assigned_contexts

def generate_visualizations(results_dir: str, global_cm: np.ndarray,
                          context_metrics: Dict[int, Dict[str, Any]]) -> None:
    """Generate performance visualization plots."""
    def plot_confusion_matrix(cm: np.ndarray, title: str, filename: str) -> None:
        plt.figure(figsize=(8, 6))
        sns.set(font_scale=1.2, style="whitegrid")
        ax = sns.heatmap(cm, annot=True, fmt='g', cmap='Blues', cbar=True,
                        annot_kws={"size": 14}, square=True)
        ax.set_title(title, pad=20, fontsize=16, fontweight='bold')
        ax.set_xlabel('AI Predicted Verdict', fontsize=14)
        ax.set_ylabel('Actual True Status', fontsize=14)
        ax.xaxis.set_ticklabels(['Safe', 'Attack'], fontsize=12)
        ax.yaxis.set_ticklabels(['Safe', 'Attack'], fontsize=12)
        plt.tight_layout()
        plt.savefig(os.path.join(results_dir, filename), dpi=300, bbox_inches='tight')
        plt.close()

    # Global confusion matrix
    plot_confusion_matrix(global_cm, "Global System Confusion Matrix", "global_cm.png")

    # Context-specific confusion matrices
    for ctx, data in context_metrics.items():
        plot_confusion_matrix(data['ConfusionMatrix'],
                            f"Context Group {ctx} Confusion Matrix",
                            f"context_{ctx}_cm.png")

    logger.info(f"✓ Confusion matrices saved to '{results_dir}/' folder.")

def print_console_report(global_acc: float, global_prec: float, global_rec: float,
                        global_f1: float, context_metrics: Dict[int, Dict[str, Any]]) -> None:
    """Print detailed performance report to console."""
    print("\n" + "="*60)
    print(" AEGIS-AI PERFORMANCE REPORT")
    print("="*60)
    print("GLOBAL SYSTEM METRICS")
    print(f"Accuracy:  {global_acc:.4f} ({(global_acc*100):.2f}%)")
    print(f"Precision: {global_prec:.4f}")
    print(f"Recall:    {global_rec:.4f}")
    print(f"F1-Score:  {global_f1:.4f}")
    print("-" * 60)

    for ctx, data in context_metrics.items():
        print(f"CONTEXT GROUP {ctx} (Evaluated {data['Count']} packets)")
        print(f"  Accuracy:  {data['Accuracy']:.4f}")
        print(f"  Precision: {data['Precision']:.4f}")
        print(f"  Recall:    {data['Recall']:.4f}")
        print(f"  F1-Score:  {data['F1-Score']:.4f}")
    print("="*60)

def save_detailed_report(results_dir: str, global_metrics: Dict[str, float],
                        context_metrics: Dict[int, Dict[str, Any]]) -> None:
    """Save detailed metrics to a text file."""
    report_path = os.path.join(results_dir, "evaluation_report.txt")
    with open(report_path, 'w') as f:
        f.write("AEGIS-AI Evaluation Report\n")
        f.write(f"Generated: {datetime.now().isoformat()}\n\n")

        f.write("GLOBAL METRICS:\n")
        for metric, value in global_metrics.items():
            f.write(f"{metric}: {value:.4f}\n")

        f.write("\nCONTEXT METRICS:\n")
        for ctx, metrics in context_metrics.items():
            f.write(f"\nContext {ctx} ({metrics['Count']} packets):\n")
            for metric, value in metrics.items():
                if metric != 'ConfusionMatrix' and metric != 'Count':
                    f.write(f"  {metric}: {value:.4f}\n")

    logger.info(f"Detailed report saved to {report_path}")

def main():
    # Load models
    scaler, kmeans_router, context_models = load_models(MODELS_DIR)

    # Load dataset
    X_raw, y_true = load_and_preprocess_dataset(DATASET_PATH)

    # Pipeline execution
    X_scaled = scaler.transform(X_raw)
    y_pred, context_metrics, assigned_contexts = evaluate_context_aware_system(
        X_scaled, y_true, kmeans_router, context_models)

    # Global metrics
    global_acc = accuracy_score(y_true, y_pred)
    global_prec = precision_score(y_true, y_pred, zero_division=0)
    global_rec = recall_score(y_true, y_pred, zero_division=0)
    global_f1 = f1_score(y_true, y_pred, zero_division=0)
    global_cm = confusion_matrix(y_true, y_pred, labels=[0, 1])

    # Print report
    print_console_report(global_acc, global_prec, global_rec, global_f1, context_metrics)

    # Generate visualizations
    generate_visualizations(RESULTS_DIR, global_cm, context_metrics)

    # Save detailed report
    global_metrics = {
        'Accuracy': global_acc,
        'Precision': global_prec,
        'Recall': global_rec,
        'F1-Score': global_f1
    }
    save_detailed_report(RESULTS_DIR, global_metrics, context_metrics)

    logger.info("Evaluation complete!")

if __name__ == "__main__":
    main()
