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

function serviceWithHybridEvidence(chunks: any[]) {
  const prisma: any = {
    $queryRawUnsafe: vi.fn(async (sql: string) => {
      if (sql.includes("ORDER BY dc.embedding")) {
        return [
          {
            id: chunks[0].id,
            section_id: chunks[0].sectionId,
            content: chunks[0].content,
            contextual_content: chunks[0].content,
            lexical_content: chunks[0].lexicalContent,
            page_number: chunks[0].pageNumber,
            document_version_id: chunks[0].documentVersionId,
            metadata_json: {},
            visibility: "internal",
            doc_title: chunks[0].documentVersion.document.title,
            anchor_id: chunks[0].section.anchorId,
            vec_dist: 0.08
          }
        ];
      }
      return [];
    }),
    documentChunk: {
      findMany: vi.fn(async () => chunks)
    }
  };
  const embeddings = {
    embedText: vi.fn(async () => [0.11, 0.22, 0.33])
  };
  const service = new SocratesService(
    prisma,
    {
      SOCRATES_RETRIEVAL_TOP_K: 6,
      SOCRATES_RETRIEVAL_TIMEOUT_MS: 5000,
      RETRIEVAL_MIN_SCORE: 0.01,
      RETRIEVAL_ACCEPTED_TRUTH_BOOST: 1,
      RETRIEVAL_DOC_WEIGHT: 1,
      RETRIEVAL_COMM_WEIGHT: 0
    } as any,
    {} as any,
    embeddings as any,
    {} as any,
    {} as any
  );
  return { service: service as any, prisma, embeddings };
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

  it("uses hybrid document retrieval before lexical fallback when wording differs", async () => {
    const semantic = chunk({
      content: "Users can reset credentials through a secure password recovery email.",
      heading: "Account recovery"
    });
    const { service, prisma, embeddings } = serviceWithHybridEvidence([semantic]);

    const result = await service.findBetaDocumentEvidence("project-1", "How do forgotten login details get restored?");

    expect(embeddings.embedText).toHaveBeenCalledWith("How do forgotten login details get restored?");
    expect(prisma.$queryRawUnsafe).toHaveBeenCalled();
    expect(result).toEqual([semantic]);
  });
});
