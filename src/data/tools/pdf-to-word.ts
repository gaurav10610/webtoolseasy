import { Metadata } from "next";
import { ApplicationConfig } from "@/types/config";
import { ApplicationIds } from "@/types/config";
import { DescriptionBlock } from "@/types/description";
import { createToolStructuredData } from "@/util/structuredDataUtils";

const navigationUrl = "/tools/pdf-to-word";
const pageTitle = "PDF to Word Converter Online Free - Convert PDF to DOCX";
const pageDescription =
  "Convert text-based PDF files to genuine editable Microsoft Word (.docx) documents 100% locally in your browser with zero uploads and optional .txt export.";
const keywords =
  "pdf to word,pdf to word converter,convert pdf to word,pdf to docx,pdf to word online free,pdf to word converter online,convert pdf to doc,pdf to editable word,pdf to word free,online pdf to word converter free,pdf to word converter without email";

export const metadata: Metadata = {
  alternates: {
    canonical: navigationUrl,
  },
  title: pageTitle,
  description: pageDescription,
  keywords: keywords,
  metadataBase: new URL(`https://webtoolseasy.com${navigationUrl}`),
  icons: {
    icon: [
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    type: "website",
    url: navigationUrl,
    images: [
      {
        url: "/web-app-manifest-192x192.png",
        width: 192,
        height: 192,
        alt: "PDF to Word Converter",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@webtoolseasy",
    title: pageTitle,
    description: pageDescription,
    images: ["/web-app-manifest-512x512.png"],
  },
  authors: [{ name: "Gaurav Kumar Yadav" }],
  robots: "index, follow",
};

export const componentConfig: ApplicationConfig = {
  mainHeading: "PDF to Word Converter",
  navigationUrl: navigationUrl,
  pageTitle: pageTitle,
  tags: keywords.split(","),
  relatedTools: [
    ApplicationIds.PDF_EDITOR,
    ApplicationIds.PDF_SPLIT,
    ApplicationIds.PDF_MERGE,
  ],
  structuredData: createToolStructuredData({
    pageUrl: "pdf-to-word",
    pageTitle: pageTitle,
    mainHeading: "PDF to Word Converter",
    keywords: keywords.split(","),
    faqs: [
      {
        question: "Does this tool upload my PDF to a server?",
        answer:
          "No, the conversion happens entirely in your browser. Your PDF files never leave your device, ensuring complete privacy and security.",
      },
      {
        question: "Is the conversion quality good?",
        answer:
          "Yes — for text-based PDFs (reports, contracts, resumes, articles), it extracts selectable text line by line and generates a genuine OpenXML .docx file. Complex multi-column layouts, embedded images, or scanned image-only PDFs may need manual adjustment or OCR.",
      },
      {
        question: "Is this PDF to Word converter free?",
        answer:
          "Yes, completely free with no limits, no watermarks, and no registration required.",
      },
    ],
  }),
};

export const descriptionData: DescriptionBlock[] = [
  {
    heading: "What is PDF to Word Converter?",
    blockData: [
      "Our PDF to Word converter transforms text-based PDF documents into genuine editable Microsoft Word (.docx) files directly in your browser. Selectable text is extracted line by line with zero file uploads to any server.",
    ],
  },
  {
    heading: "How to Convert PDF to Word",
    listData: [
      "Upload your PDF file by clicking 'Upload PDF' button",
      "Wait for the tool to extract text and content from your PDF",
      "Preview the converted content before downloading",
      "Click 'Download DOCX' to save your editable Word document",
      "Open the file in Microsoft Word or compatible editors",
    ],
  },
  {
    heading: "Key Features",
    listData: [
      "Real OpenXML Microsoft Word (.docx) generation directly in your browser",
      "Line-ordered text extraction using PDF.js vertical geometry",
      "Optional plain text (.txt) export alongside .docx",
      "Zero server uploads — your PDF never leaves your device",
      "100% free with no watermarks or registration",
      "Works offline after initial page load",
    ],
  },
  {
    heading: "When to Use PDF to Word Converter",
    listData: [
      "Edit text content from PDF documents inside Microsoft Word or Google Docs",
      "Reuse text from contracts, reports, resumes, and articles",
      "Create editable .docx versions of selectable-text PDFs",
      "Repurpose PDF copy quickly for drafts or presentations",
      "Extract clean plain text (.txt) with zero server upload",
    ],
  },
  {
    heading: "Conversion Tips",
    listData: [
      "Best results with selectable-text PDFs (contracts, reports, resumes)",
      "Scanned image-only PDFs require OCR first (try our OCR Image to Text tool)",
      "Complex multi-column layouts, embedded images, and tables may need manual adjustment",
      "Review the converted .docx document in Word or LibreOffice before final sharing",
      "Uploads up to 10 MB are processed directly in browser memory",
    ],
  },
  {
    heading: "Why Choose Our PDF to Word Converter?",
    blockData: [
      "Unlike cloud converters that upload sensitive documents to third-party servers, our tool parses PDFs and generates genuine OpenXML .docx files entirely inside your browser. Zero uploads, no watermarks, and no signup required — ideal for confidential contracts, reports, and personal files.",
    ],
  },
  {
    heading: "Privacy & Security",
    blockData: [
      "Your PDF files never leave your device. All conversion operations happen entirely in your web browser using client-side JavaScript. No data is sent to servers, ensuring complete privacy for sensitive documents. Your files are automatically cleared from memory after conversion.",
    ],
  },
];
