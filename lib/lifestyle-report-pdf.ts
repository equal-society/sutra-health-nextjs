"use client";

import type { LifestyleReport } from "./lifestyle-report";
import {
  buildReportBodyHtml,
  buildReportDocumentHtml,
} from "./lifestyle-report-document";
import { REPORT_DOCUMENT_CSS } from "./lifestyle-report-document-css";

export type PdfDownloadOptions = {
  fileName?: string;
  onProgress?: (percent: number) => void;
};

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_X_MM = 12;
const MARGIN_TOP_MM = 13;
const MARGIN_BOTTOM_MM = 16;
const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_X_MM * 2;
const MAX_CONTENT_BOTTOM_MM = A4_HEIGHT_MM - MARGIN_BOTTOM_MM;
const FULL_PAGE_CONTENT_HEIGHT_MM = MAX_CONTENT_BOTTOM_MM - MARGIN_TOP_MM;
const BLOCK_GAP_MM = 3.5;
const OFFSCREEN_WIDTH_PX = Math.round((CONTENT_WIDTH_MM / 25.4) * 96); // ~703px

function safeFileName(report: LifestyleReport): string {
  const code = report.patient.patientCode || report.patient.assessmentId || "report";
  const date = (report.patient.assessmentDate || new Date().toISOString()).slice(0, 10);
  return `sutra-health-report-${code}-${date}.pdf`.replace(/[^a-zA-Z0-9._-]/g, "-");
}

/**
 * Captures each report block with html2canvas-pro and builds a paginated A4 PDF
 * containing every section of the lifestyle report. Runs entirely in the browser.
 */
export async function downloadLifestyleReportPdf(
  report: LifestyleReport,
  options: PdfDownloadOptions = {},
): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("PDF download is only available in the browser.");
  }

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  const bodyHtml = buildReportBodyHtml(report);
  const styleEl = document.createElement("style");
  styleEl.setAttribute("data-sr-pdf-style", "true");
  styleEl.textContent = REPORT_DOCUMENT_CSS;

  const host = document.createElement("div");
  host.setAttribute("data-sr-pdf-host", "true");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = [
    "position:fixed",
    "left:-10000px",
    "top:0",
    `width:${OFFSCREEN_WIDTH_PX}px`,
    "background:#ffffff",
    "z-index:-1",
    "pointer-events:none",
    "overflow:visible",
  ].join(";");

  const doc = document.createElement("div");
  doc.className = "sr-doc";
  doc.style.width = `${OFFSCREEN_WIDTH_PX}px`;
  doc.innerHTML = bodyHtml;
  host.appendChild(doc);

  document.head.appendChild(styleEl);
  document.body.appendChild(host);

  try {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Fonts are optional; fallbacks are defined in the report CSS.
      }
    }

    const blocks = Array.from(
      doc.querySelectorAll<HTMLElement>("[data-pdf-block='true']"),
    ).filter((el) => el.offsetHeight > 0 || el.offsetWidth > 0);

    if (blocks.length === 0) {
      throw new Error("Report content could not be prepared for PDF.");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    let pageNumber = 0;
    let cursorY = MARGIN_TOP_MM;

    const addPage = () => {
      if (pageNumber > 0) pdf.addPage();
      pageNumber += 1;
      cursorY = MARGIN_TOP_MM;
    };
    addPage();

    const addCanvas = (
      canvas: HTMLCanvasElement,
      heightMM: number,
    ) => {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      pdf.addImage(
        dataUrl,
        "JPEG",
        MARGIN_X_MM,
        cursorY,
        CONTENT_WIDTH_MM,
        heightMM,
        undefined,
        "FAST",
      );
    };

    for (let i = 0; i < blocks.length; i += 1) {
      const block = blocks[i];
      const canvas = await html2canvas(block, {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });

      if (canvas.width === 0 || canvas.height === 0) continue;

      const totalHeightMM = (canvas.height / canvas.width) * CONTENT_WIDTH_MM;
      const pxPerMM = canvas.width / CONTENT_WIDTH_MM;

      if (totalHeightMM <= FULL_PAGE_CONTENT_HEIGHT_MM) {
        if (cursorY + totalHeightMM > MAX_CONTENT_BOTTOM_MM) {
          addPage();
        }
        addCanvas(canvas, totalHeightMM);
        cursorY += totalHeightMM + BLOCK_GAP_MM;
      } else {
        // Very long block: slice it across multiple pages so nothing is cut off.
        let sourceY = 0;
        while (sourceY < canvas.height) {
          const availableMM = MAX_CONTENT_BOTTOM_MM - cursorY;
          if (availableMM < 12) {
            addPage();
            continue;
          }
          const availableRows = Math.floor(availableMM * pxPerMM);
          const rows = Math.min(availableRows, canvas.height - sourceY);
          if (rows <= 0) {
            addPage();
            continue;
          }

          const slice = document.createElement("canvas");
          slice.width = canvas.width;
          slice.height = rows;
          const ctx = slice.getContext("2d");
          if (!ctx) throw new Error("Canvas is not supported in this browser.");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, slice.width, slice.height);
          ctx.drawImage(canvas, 0, sourceY, canvas.width, rows, 0, 0, canvas.width, rows);

          const sliceHeightMM = rows / pxPerMM;
          addCanvas(slice, sliceHeightMM);
          cursorY += sliceHeightMM;
          sourceY += rows;
          if (sourceY < canvas.height) addPage();
        }
        cursorY += BLOCK_GAP_MM;
      }

      options.onProgress?.(Math.round(((i + 1) / blocks.length) * 100));
    }

    const totalPages = pdf.getNumberOfPages();
    for (let p = 1; p <= totalPages; p += 1) {
      pdf.setPage(p);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(101, 115, 109);
      const footerLeft = `Sutra Health  |  Assessment ID: ${report.patient.assessmentId}`;
      pdf.text(footerLeft, MARGIN_X_MM, A4_HEIGHT_MM - 8);
      pdf.text(`Page ${p} of ${totalPages}`, A4_WIDTH_MM - MARGIN_X_MM, A4_HEIGHT_MM - 8, {
        align: "right",
      });
    }

    pdf.save(options.fileName || safeFileName(report));
  } finally {
    host.remove();
    styleEl.remove();
  }
}

/**
 * Opens a clean, self-contained print view and triggers the browser print
 * dialog. The print stylesheet paginates all report sections on A4.
 */
export function printLifestyleReport(report: LifestyleReport): void {
  if (typeof window === "undefined") return;
  const html = buildReportDocumentHtml(report);
  const printWindow = window.open("", "_blank", "width=920,height=1080");
  if (!printWindow) {
    throw new Error(
      "Popup blocked. Please allow pop-ups for this site to print the report.",
    );
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  const triggerPrint = () => {
    try {
      printWindow.focus();
      printWindow.print();
    } catch {
      // The print window remains open so the user can print manually.
    }
  };

  window.setTimeout(triggerPrint, 300);
}
