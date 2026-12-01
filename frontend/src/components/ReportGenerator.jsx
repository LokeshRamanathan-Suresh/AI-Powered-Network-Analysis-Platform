// frontend/src/components/ReportGenerator.jsx
import { useState } from "react";
import pdfService from "../services/pdfService";
import styles from "./ReportGenerator.module.css";

export default function ReportGenerator({ reportId }) {
  const [generating, setGenerating] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);

  const createPdf = async () => {
    setGenerating(true);
    try {
      const blob = await pdfService.generatePdf(reportId);
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
    } catch (e) {
      console.error("PDF error", e);
    }
    setGenerating(false);
  };

  return (
    <div className={styles.container}>
      <button className={styles.btnPrimary} onClick={createPdf} disabled={generating}>
        {generating ? "⏳ Generating…" : "📄 Generate PDF Report"}
      </button>
      {downloadUrl && (
        <a href={downloadUrl} download={`Network_Analysis_Report_${reportId}.pdf`} className={styles.downloadLink}>
          📥 Download Report
        </a>
      )}
    </div>
  );
}
