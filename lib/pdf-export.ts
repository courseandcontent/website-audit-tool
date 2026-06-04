import { jsPDF } from "jspdf";
import { groupRecommendations } from "./recommendations";
import type { AuditCheck, AuditResult, RecommendationPriority } from "./types";

function statusLabel(status: string): string {
  return status === "pass" ? "Pass" : status === "warning" ? "Warning" : "Fail";
}

function addSection(
  doc: jsPDF,
  y: number,
  margin: number,
  title: string,
  checks: AuditCheck[]
): number {
  const addLine = (text: string, fontSize = 10, bold = false) => {
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(text, 170);
    const height = lines.length * (fontSize * 0.45);
    if (y + height > 275) {
      doc.addPage();
      y = margin;
    }
    doc.text(lines, margin, y);
    y += height + 3;
    return y;
  };

  y = addLine(title, 13, true);
  for (const check of checks) {
    y = addLine(`${check.name} — ${statusLabel(check.status)}`, 10, true);
    if (check.issues.length) {
      y = addLine(`Issues: ${check.issues.join("; ")}`);
    }
    if (check.recommendations.length) {
      y = addLine(`Recommendations: ${check.recommendations.join("; ")}`);
    }
  }
  return y + 4;
}

const PRIORITY_LABELS: Record<RecommendationPriority, string> = {
  critical: "Critical",
  high: "High Priority",
  medium: "Medium Priority",
  low: "Low Priority",
};

export function downloadAuditPdf(result: AuditResult): void {
  const doc = new jsPDF();
  const margin = 20;
  let y = margin;

  const addLine = (text: string, fontSize = 10, bold = false) => {
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(text, 170);
    const height = lines.length * (fontSize * 0.45);
    if (y + height > 275) {
      doc.addPage();
      y = margin;
    }
    doc.text(lines, margin, y);
    y += height + 4;
  };

  addLine("Website SEO Audit Report", 18, true);
  addLine("Course & Content — Professional Audit", 11);
  addLine(`URL: ${result.url}`, 10);
  addLine(`Final URL: ${result.finalUrl}`, 10);
  addLine(`Audited: ${new Date(result.auditedAt).toLocaleString()}`, 10);
  y += 2;

  addLine("Executive Summary", 14, true);
  addLine(`Overall Score: ${result.overallScore}/100`, 11, true);
  addLine(
    `SEO: ${result.seoScore} | Performance: ${result.performanceScore} | Technical: ${result.technicalScore} | Security: ${result.securityScore}`
  );
  addLine(
    `Performance source: ${result.performance.source} | LCP: ${result.performance.lcp ?? "N/A"} | CLS: ${result.performance.cls ?? "N/A"} | INP: ${result.performance.inp ?? "N/A"} | Speed Index: ${result.performance.speedIndex ?? "N/A"}`
  );
  y += 4;

  y = addSection(doc, y, margin, "SEO Audit", result.seo);
  y = addSection(doc, y, margin, "Technical Audit", result.technical);
  y = addSection(doc, y, margin, "Security Audit", result.security);

  if (y > 240) {
    doc.addPage();
    y = margin;
  }
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text("Prioritized Recommendations", margin, y);
  y += 8;

  const grouped = groupRecommendations(result.recommendations);
  for (const priority of ["critical", "high", "medium", "low"] as RecommendationPriority[]) {
    const items = grouped[priority];
    if (!items.length) continue;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    if (y > 265) {
      doc.addPage();
      y = margin;
    }
    doc.text(PRIORITY_LABELS[priority], margin, y);
    y += 6;
    for (const rec of items) {
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      const titleLines = doc.splitTextToSize(rec.title, 170);
      if (y + titleLines.length * 5 > 275) {
        doc.addPage();
        y = margin;
      }
      doc.text(titleLines, margin, y);
      y += titleLines.length * 5;
      doc.setFont("helvetica", "normal");
      const descLines = doc.splitTextToSize(rec.description, 170);
      doc.text(descLines, margin, y);
      y += descLines.length * 4 + 4;
    }
  }

  const hostname = new URL(result.url).hostname.replace(/\./g, "-");
  doc.save(`seo-audit-report-${hostname}.pdf`);
}
