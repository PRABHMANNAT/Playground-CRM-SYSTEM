import { describe, expect, it, vi } from "vitest";
import { SocratesService } from "../src/modules/socrates/service.js";

function serviceWithChunks(chunks: any[]) {
  const prisma: any = {
    documentChunk: {
      findMany: vi.fn(async () => chunks)
    }
  };
  const service = new SocratesService(
    prisma,
    { SOCRATES_RETRIEVAL_TOP_K: 6 } as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any
  );
  return { service: service as any, prisma };
}

function chunk(input: { content: string; title?: string; heading?: string; chunkIndex?: number }) {
  return {
    id: crypto.randomUUID(),
    projectId: "project-1",
    documentVersionId: "version-1",
    sectionId: "section-1",
    chunkIndex: input.chunkIndex ?? 0,
    lexicalContent: input.content,
    content: input.content,
    pageNumber: 1,
    createdAt: new Date(),
    section: {
      anchorId: "anchor-1",
      headingPath: input.heading ? [input.heading] : []
    },
    documentVersion: {
      id: "version-1",
      document: {
        id: "document-1",
        title: input.title ?? "Beta PRD"
      }
    }
  };
}

describe("Socrates beta document retrieval", () => {
  it("abstains for unsupported generic questions instead of returning recent chunks", async () => {
    const { service } = serviceWithChunks([
      chunk({ content: "The project supports email authentication and account setup." })
    ]);

    const result = await service.findBetaDocumentEvidence("project-1", "What did they say?");

    expect(result).toEqual([]);
  });

  it("retrieves uploaded document chunks when terms are grounded in the document", async () => {
    const grounded = chunk({
      content: "Authentication uses JWT access tokens and refresh token rotation.",
      heading: "Authentication"
    });
    const { service } = serviceWithChunks([
      chunk({ content: "Checkout supports card payments." }),
      grounded
    ]);

    const result = await service.findBetaDocumentEvidence("project-1", "What does project memory say about authentication?");

    expect(result).toEqual([grounded]);
  });

  it("allows summary questions to use uploaded project memory without specific terms", async () => {
    const first = chunk({ content: "The uploaded PRD describes onboarding.", chunkIndex: 0 });
    const second = chunk({ content: "The uploaded SRS describes authentication.", chunkIndex: 1 });
    const { service } = serviceWithChunks([second, first]);

    const result = await service.findBetaDocumentEvidence("project-1", "Summarize the uploaded docs");

    expect(result).toEqual([first, second]);
  });
});
