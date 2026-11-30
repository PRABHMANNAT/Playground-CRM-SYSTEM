export const PLAYGROUND_COMPANY_CONTEXT = `Playground (tryplayground.net) is an AI-powered product research and validation platform that helps founders, startups, and product teams understand their customers before building or scaling products.

It combines AI-simulated user personas with real human testers, enabling businesses to conduct product testing, customer interviews, and usability research. Playground manages tester recruitment, scheduling, video meetings through Playground Meet, transcription, payments, and AI-powered actionable insights within a single platform.

Core vision: Test with AI. Validate with humans. Build with confidence.`;

export type MemorySource = { sourceKind: 'document' | 'note' | 'asset' | 'link'; sourceId: string };
export type MemorySection = { id: string; name: string; systemKey: string | null };
export type MemoryPlacement = MemorySource & { id: string; sectionId: string };
export type MemoryAsset = { id: string; name: string; kind: 'image' | 'logo' | 'context'; mime: string; fileName: string; sizeBytes?: number; url?: string; body?: string; darkPreview?: boolean };
export const MEMORY_ASSETS: readonly MemoryAsset[] = [
  { id: 'harbor-billboard', name: 'Playground by the harbor', kind: 'image', mime: 'image/png', fileName: 'playground-harbor-billboard.png', sizeBytes: 2298331, url: '/memory-assets/playground-harbor-billboard.png' },
  { id: 'logo-white', name: 'Playground logo · White', kind: 'logo', mime: 'image/png', fileName: 'playground-logo-white.png', sizeBytes: 75915, url: '/memory-assets/playground-logo-white.png', darkPreview: true },
  { id: 'logo-green', name: 'Playground logo · Green SVG', kind: 'logo', mime: 'image/svg+xml', fileName: 'playground-logo-green.svg', sizeBytes: 101653, url: '/memory-assets/playground-logo-green.svg' },
  { id: 'company-context', name: 'Playground company context', kind: 'context', mime: 'text/plain', fileName: 'playground-company-context.txt', body: PLAYGROUND_COMPANY_CONTEXT },
];
export type MemoryLink = { id: string; title: string; url: string; createdAt: string };
export type MemoryLibrary = { sections: MemorySection[]; placements: MemoryPlacement[]; assets: readonly MemoryAsset[]; links: MemoryLink[] };
export const memorySourceKey = (source: MemorySource) => `${source.sourceKind}:${source.sourceId}`;

export const MEMORY_VIEW_MODES = ['tiles', 'large', 'details'] as const;
export type MemoryView = typeof MEMORY_VIEW_MODES[number];

export function parseChatGptLink(value: string) {
  try {
    const url = new URL(value.trim());
    const allowedHost = ['chatgpt.com', 'www.chatgpt.com', 'chat.openai.com'].includes(url.hostname);
    if (allowedHost && url.protocol === 'https:' && !url.username && !url.password && !url.port && url.href.length <= 2048) return url;
  } catch {
    // Invalid URLs are reported by the form and API.
  }
  return null;
}
