"use client";

import { useState, useCallback } from "react";
import {
  Typography,
  Card,
  CardContent,
  Alert,
  CircularProgress,
} from "@mui/material";
import UploadIcon from "@mui/icons-material/Upload";
import DownloadIcon from "@mui/icons-material/Download";
import DeleteIcon from "@mui/icons-material/Delete";
import { PDFDocument } from "pdf-lib";
import { pdfjs } from "react-pdf";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { ToolComponentProps } from "@/types/component";
import { useToolState } from "@/hooks/useToolState";
import { ToolLayout } from "../common/ToolLayout";
import { ToolControls, createCommonButtons } from "../common/ToolControls";
import { FileUploadWithDragDrop } from "@/components/lib/fileUpload";
import { FILE_SIZE_PRESETS } from "@/util/fileValidation";
import { trackEvent } from "@/lib/analytics/trackEvent";

enum ProcessingState {
  IDLE = "idle",
  PROCESSING = "processing",
  COMPLETED = "completed",
}

interface ExtractedPage {
  pageNumber: number;
  lines: string[];
}

if (typeof window !== "undefined") {
  pdfjs.GlobalWorkerOptions.workerSrc = `/pdf.worker.min.mjs`;
}

export default function PDFToWord({
  hostname,
  queryParams,
}: Readonly<ToolComponentProps>) {
  const toolState = useToolState({
    hostname: hostname || "",
    queryParams,
  });

  const [processingState, setProcessingState] = useState<ProcessingState>(
    ProcessingState.IDLE,
  );
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [extractedPages, setExtractedPages] = useState<ExtractedPage[]>([]);
  const [extractedText, setExtractedText] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [pageCount, setPageCount] = useState<number>(0);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);

  const handleFileSelect = useCallback(
    async (files: FileList) => {
      const file = files[0];
      if (!file) return;

      if (file.type !== "application/pdf") {
        setError("Please upload a PDF file");
        toolState.actions.showMessage("Please upload a PDF file");
        return;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer);
        const pages = pdfDoc.getPageCount();

        setPdfFile(file);
        setPageCount(pages);
        setError("");
        setExtractedText("");
        setExtractedPages([]);
        toolState.actions.showMessage(`PDF loaded: ${pages} pages`);
      } catch {
        setError("Failed to load PDF file (it may be password-protected or corrupted).");
        toolState.actions.showMessage("Failed to load PDF file");
      }
    },
    [toolState.actions],
  );

  const handleError = useCallback(
    (msg: string) => {
      setError(msg);
      toolState.actions.showMessage(msg);
    },
    [toolState.actions],
  );

  // Extract structured lines per page from PDF using PDF.js text geometry
  const convertToWord = useCallback(async () => {
    if (!pdfFile) {
      toolState.actions.showMessage("Please upload a PDF file first");
      return;
    }

    try {
      setProcessingState(ProcessingState.PROCESSING);
      setError("");

      const arrayBuffer = await pdfFile.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;

      const pages: ExtractedPage[] = [];
      let previewText = "";

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();

        // Group text items into visual lines by approximate Y coordinate
        const linesByY = new Map<number, Array<{ x: number; str: string }>>();
        for (const item of textContent.items) {
          if (!("str" in item) || !item.str.trim()) continue;
          const tx = Array.isArray(item.transform) ? item.transform : [0, 0, 0, 0, 0, 0];
          const x = Number(tx[4] || 0);
          const yKey = Math.round(Number(tx[5] || 0) / 4) * 4;
          const bucket = linesByY.get(yKey) || [];
          bucket.push({ x, str: item.str });
          linesByY.set(yKey, bucket);
        }

        const sortedYs = Array.from(linesByY.keys()).sort((a, b) => b - a);
        const lines = sortedYs.map((y) =>
          (linesByY.get(y) || [])
            .sort((a, b) => a.x - b.x)
            .map((entry) => entry.str)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim(),
        ).filter(Boolean);

        pages.push({ pageNumber, lines });
        previewText += `--- Page ${pageNumber} ---\n`;
        previewText += `${lines.join("\n") || "[No extractable text found on this page]"}\n\n`;
      }

      setExtractedPages(pages);
      setExtractedText(previewText.trim());
      setProcessingState(ProcessingState.COMPLETED);
      toolState.actions.showMessage("Ready to download real Word (.docx) document!");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to convert PDF";
      setError(errorMessage);
      setProcessingState(ProcessingState.IDLE);
      toolState.actions.showMessage("Failed to convert PDF");
    }
  }, [pdfFile, toolState.actions]);

  // Generate a genuine OpenXML Microsoft Word (.docx) file locally in the browser
  const downloadDocx = useCallback(async () => {
    if (extractedPages.length === 0) {
      toolState.actions.showMessage("No content to download");
      return;
    }

    setIsExportingDocx(true);
    try {
      const baseName = pdfFile?.name.replace(/\.pdf$/i, "") || "document";
      const children: Paragraph[] = [
        new Paragraph({
          text: baseName,
          heading: HeadingLevel.TITLE,
          spacing: { after: 240 },
        }),
      ];

      for (const page of extractedPages) {
        if (extractedPages.length > 1) {
          children.push(
            new Paragraph({
              text: `Page ${page.pageNumber}`,
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 240, after: 120 },
              pageBreakBefore: page.pageNumber > 1,
            }),
          );
        }

        if (page.lines.length === 0) {
          children.push(
            new Paragraph({
              children: [
                new TextRun({
                  text: "[No selectable text detected on this page — scanned PDFs require OCR.]",
                  italics: true,
                  color: "64748B",
                }),
              ],
            }),
          );
          continue;
        }

        for (const line of page.lines) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: line, size: 22 })],
              spacing: { after: 100 },
            }),
          );
        }
      }

      const doc = new Document({
        creator: "WebToolsEasy (Local Zero-Upload)",
        title: baseName,
        sections: [{ children }],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${baseName}.docx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      trackEvent("pdf_docx_exported", { pages: extractedPages.length });
      toolState.actions.showMessage("Real Word (.docx) document downloaded!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build .docx file.");
    } finally {
      setIsExportingDocx(false);
    }
  }, [extractedPages, pdfFile, toolState.actions]);

  const downloadTxt = useCallback(() => {
    if (!extractedText) return;
    const baseName = pdfFile?.name.replace(/\.pdf$/i, "") || "document";
    const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toolState.actions.showMessage("Plain text (.txt) downloaded!");
  }, [extractedText, pdfFile, toolState.actions]);

  const reset = useCallback(() => {
    setPdfFile(null);
    setExtractedPages([]);
    setExtractedText("");
    setProcessingState(ProcessingState.IDLE);
    setError("");
    setPageCount(0);
  }, []);

  const buttons = createCommonButtons({});

  return (
    <ToolLayout
      snackBar={{
        open: toolState.snackBar.open,
        message: toolState.snackBar.message,
        onClose: toolState.snackBar.close,
      }}
    >
      <ToolControls buttons={buttons} />

      <div className="space-y-6 mt-6">
        {error && (
          <Alert severity="error" onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        {!pdfFile && processingState === ProcessingState.IDLE && (
          <Card>
            <CardContent>
              <Typography variant="h6" className="mb-4">
                Upload PDF File (Zero-Upload Local Conversion to .DOCX)
              </Typography>
              <FileUploadWithDragDrop
                onFileSelect={handleFileSelect}
                onError={handleError}
                accept="application/pdf"
                maxSize={FILE_SIZE_PRESETS.LARGE}
                multiple={false}
              />
            </CardContent>
          </Card>
        )}

        {pdfFile && processingState === ProcessingState.IDLE && (
          <Card>
            <CardContent>
              <Typography variant="h6" className="mb-2">
                PDF Information
              </Typography>
              <div className="space-y-2">
                <Typography variant="body2">
                  <strong>File:</strong> {pdfFile.name}
                </Typography>
                <Typography variant="body2">
                  <strong>Size:</strong>{" "}
                  {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                </Typography>
                <Typography variant="body2">
                  <strong>Pages:</strong> {pageCount}
                </Typography>
              </div>
              <div className="flex flex-wrap gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => void convertToWord()}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition"
                >
                  <UploadIcon fontSize="small" />
                  Convert to Word (.docx)
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-600 text-white font-semibold rounded-xl hover:bg-slate-700 transition"
                >
                  <DeleteIcon fontSize="small" />
                  Reset
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        {processingState === ProcessingState.PROCESSING && (
          <Card>
            <CardContent className="flex flex-col items-center py-8">
              <CircularProgress size={48} />
              <Typography variant="body1" className="mt-4">
                Extracting structured text &amp; building .docx locally...
              </Typography>
            </CardContent>
          </Card>
        )}

        {processingState === ProcessingState.COMPLETED && extractedText && (
          <Card>
            <CardContent>
              <Typography variant="h6" className="mb-4">
                Extracted Preview ({pageCount} {pageCount === 1 ? "page" : "pages"})
              </Typography>
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 rounded-xl max-h-96 overflow-y-auto">
                <pre className="whitespace-pre-wrap text-sm font-mono text-slate-900 dark:text-slate-100">
                  {extractedText}
                </pre>
              </div>
              <div className="flex flex-wrap gap-3 mt-4">
                <button
                  type="button"
                  disabled={isExportingDocx}
                  onClick={() => void downloadDocx()}
                  className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition"
                >
                  <DownloadIcon fontSize="small" />
                  {isExportingDocx ? "Building .docx..." : "Download Word (.docx)"}
                </button>
                <button
                  type="button"
                  onClick={downloadTxt}
                  className="flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-semibold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Download Plain Text (.txt)
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-600 text-white font-semibold rounded-xl hover:bg-slate-700 transition"
                >
                  <DeleteIcon fontSize="small" />
                  Convert Another
                </button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent>
            <Typography variant="h6" className="mb-2">
              How It Works (100% Local)
            </Typography>
            <div className="text-slate-600 dark:text-slate-300 space-y-1.5">
              <Typography variant="body2" component="div">
                1. Drop or upload your PDF file — nothing leaves your browser.
              </Typography>
              <Typography variant="body2" component="div">
                2. PDF.js groups selectable text lines by vertical position on each page.
              </Typography>
              <Typography variant="body2" component="div">
                3. Exports a genuine OpenXML Microsoft Word <strong>.docx</strong> file (plus optional <code>.txt</code>).
              </Typography>
            </div>
            <Alert severity="info" className="mt-4">
              Honest note: Best for text-based PDFs (contracts, reports, resumes, articles).
              Complex multi-column layouts, embedded vector charts, or scanned image-only PDFs
              may need minor formatting cleanup or OCR.
            </Alert>
          </CardContent>
        </Card>
      </div>
    </ToolLayout>
  );
}
