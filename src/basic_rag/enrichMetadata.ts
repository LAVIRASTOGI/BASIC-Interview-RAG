import type { LoadedDocument } from "./loadDocuments.js";

import { extname } from "node:path";
import { createHash } from "node:crypto";

// Supported technologies
export type Technology =
  | "javascript"
  | "typescript"
  | "react"
  | "nodejs"
  | "mongodb"
  | "html"
  | "css"
  | "ai"
  | "agentic-ai"
  | "unknown";

// Enriched document structure
export interface EnrichedDocument extends LoadedDocument {
  metadata: LoadedDocument["metadata"] & {
    documentId: string;
    technologies: Technology[];
    fileType: string;
    language: string;
  };
}

// Detect technologies from filename
export function detectTechnologies(
  filename: string
): Technology[] {

  const name = filename
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ");

  const technologies: Technology[] = [];

  if (/\b(javascript|js)\b/.test(name)) {
    technologies.push("javascript");
  }

  if (/\b(typescript|ts)\b/.test(name)) {
    technologies.push("typescript");
  }

  if (/\breact\b/.test(name)) {
    technologies.push("react");
  }

  if (/\b(nodejs|node js|node)\b/.test(name)) {
    technologies.push("nodejs");
  }

  if (/\b(mongodb|mongo db|mongo)\b/.test(name)) {
    technologies.push("mongodb");
  }

  if (/\bhtml\b/.test(name)) {
    technologies.push("html");
  }

  if (/\bcss\b/.test(name)) {
    technologies.push("css");
  }

  if (/\bai\b/.test(name)) {
    technologies.push("ai");
  }

  if (/\bagentic\b/.test(name)) {
    technologies.push("agentic-ai");
  }

  return technologies.length > 0
    ? technologies
    : ["unknown"];
}

// Generate stable document ID
export function generateDocumentId(
  source: string
): string {

  return createHash("sha256")
    .update(source)
    .digest("hex");
}

// Enrich all loaded documents
export function enrichMetadata(
  documents: LoadedDocument[]
): EnrichedDocument[] {

  return documents.map((document) => {

    const source = document.metadata.source;

    return {
      ...document,

      metadata: {
        ...document.metadata,

        documentId: generateDocumentId(source),

        technologies: detectTechnologies(source),

        fileType: extname(source)
          .slice(1)
          .toLowerCase(),

        language: "en"
      }
    };
  });
}