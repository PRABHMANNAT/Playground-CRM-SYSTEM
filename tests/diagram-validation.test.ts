import { describe, expect, it } from "vitest";
import { validateMermaidSource } from "../src/modules/diagrams/mermaid-validation.js";

describe("Mermaid validation", () => {
  it("accepts safe flowchart and sequence sources", () => {
    expect(
      validateMermaidSource({
        diagramType: "flowchart",
        mermaidSource: "flowchart TD\n  A[Start] --> B[Done]"
      })
    ).toContain("flowchart TD");
    expect(
      validateMermaidSource({
        diagramType: "sequence",
        mermaidSource: "sequenceDiagram\n  participant User\n  User->>API: Request"
      })
    ).toContain("sequenceDiagram");
  });

  it("rejects empty, too long, unsafe, and type-mismatched sources", () => {
    expect(() => validateMermaidSource({ diagramType: "flowchart", mermaidSource: "   " })).toThrow(
      /required/
    );
    expect(() =>
      validateMermaidSource({ diagramType: "flowchart", mermaidSource: `flowchart TD\n${"A".repeat(20_001)}` })
    ).toThrow(/maximum length/);
    expect(() =>
      validateMermaidSource({ diagramType: "flowchart", mermaidSource: "flowchart TD\n  A[<script>alert(1)</script>]" })
    ).toThrow(/unsafe/);
    expect(() =>
      validateMermaidSource({ diagramType: "flowchart", mermaidSource: "flowchart TD\n  A --> B\n  click A javascript:alert(1)" })
    ).toThrow(/unsafe/);
    expect(() =>
      validateMermaidSource({ diagramType: "flowchart", mermaidSource: "%%{init: {}}\nflowchart TD\n  A --> B" })
    ).toThrow(/unsafe/);
    expect(() =>
      validateMermaidSource({ diagramType: "sequence", mermaidSource: "flowchart TD\n  A --> B" })
    ).toThrow(/Sequence diagrams/);
  });
});
