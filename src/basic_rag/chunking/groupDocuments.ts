import type {
  EnrichedDocument
} from "../enrichMetadata.ts";

export interface PageRange {
  page: number;
  start: number;
  end: number;
}

export interface GroupedDocument {
  pageContent: string;

  metadata: Omit<
    EnrichedDocument["metadata"],
    "page"
  >;

  pageRanges: PageRange[];
}

export function groupDocuments(
  documents: EnrichedDocument[]
): GroupedDocument[] {

  const groups = new Map<
    string,
    EnrichedDocument[]
  >();

  // Group documents using documentId
  for (const document of documents) {

    const id = document.metadata.documentId;

    if (!groups.has(id)) {
      groups.set(id, []);
    }

    groups.get(id)!.push(document);
  }

  const groupedDocuments: GroupedDocument[] = [];

  for (const group of groups.values()) {

    // Sort PDF pages
    group.sort(
      (a, b) =>
        (a.metadata.page ?? 0) -
        (b.metadata.page ?? 0)
    );

    let pageContent = "";

    const pageRanges: PageRange[] = [];

    for (const document of group) {

      if (pageContent.length > 0) {
        pageContent += "\n\n";
      }

      const start = pageContent.length;

      pageContent += document.pageContent;

      const end = pageContent.length;

      if (document.metadata.page !== undefined) {
        pageRanges.push({
          page: document.metadata.page,
          start,
          end
        });
      }
    }

    // Remove individual page number
    const {
      page,
      ...metadata
    } = group[0].metadata;

    groupedDocuments.push({
      pageContent,
      metadata,
      pageRanges
    });
  }

  return groupedDocuments;
}