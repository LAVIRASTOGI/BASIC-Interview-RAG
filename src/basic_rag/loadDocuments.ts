import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export interface LoadedDocument {
  pageContent: string;
  metadata: {
    source: string;
    page?: number;
  };
}

export async function loadDocuments(
  directory = fileURLToPath(new URL("../DOCS/", import.meta.url)),
): Promise<LoadedDocument[]> {
  const files = await readdir(directory, { withFileTypes: true });
  const documents: LoadedDocument[] = [];

  for (const file of files) {
    if (!file.isFile()) continue;

    const path = join(directory, file.name);
    const extension = extname(file.name).toLowerCase();
    let loaded: LoadedDocument[];

    try {
      if (extension === ".pdf") {
        const parser = new PDFParse({ data: await readFile(path) });

        try {
          const { pages } = await parser.getText();
          loaded = pages.map(({ text, num }) => ({
            pageContent: text.trim(),
            metadata: { source: file.name, page: num },
          }));
        } finally {
          await parser.destroy();
        }
      } else
         if (extension === ".docx") {
        const { value } = await mammoth.extractRawText({ path });
        loaded = [{ pageContent: value.trim(), metadata: { source: file.name } }];
      } else {
        continue;
      }
    } catch (error) {
      throw new Error(`Could not load ${path}`, { cause: error });
    }

    const withText = loaded.filter(({ pageContent }) => pageContent.length > 0);
    if (withText.length === 0) {
      console.warn(`No text extracted from ${file.name}`);
    }
    documents.push(...withText);
  }

  return documents;
}
