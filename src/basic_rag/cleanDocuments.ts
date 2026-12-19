import type { LoadedDocument } from "./loadDocuments.js";

export function cleanText(text: string): string {

  return text

    // 1. Normalize Unicode characters
    .normalize("NFC")

    // 2. Normalize Windows line endings
    .replace(/\r\n?/g, "\n")

    // 3. Remove unwanted control characters
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")

    // 4. Remove spaces and tabs at the end of lines
    .replace(/[ \t]+$/gm, "")

    // 5. Reduce excessive blank lines
    .replace(/\n{3,}/g, "\n\n")

    // 6. Remove whitespace around the document
    .trim();
}

export function cleanDocuments(
  documents: LoadedDocument[]
): LoadedDocument[] {

  return documents
    .map((document) => ({
      ...document,
      pageContent: cleanText(document.pageContent)
    }))
    .filter(
      (document) => document.pageContent.length > 0
    );
}