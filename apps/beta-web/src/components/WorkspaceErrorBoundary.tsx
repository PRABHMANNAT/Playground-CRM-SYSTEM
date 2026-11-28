import { Component, type ReactNode } from "react";

export class WorkspaceErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="grid min-h-screen place-items-center bg-[var(--bg-page)] px-6 text-[var(--text-default)]"><div className="max-w-md space-y-4"><h1 className="text-2xl font-semibold">This page couldn’t load</h1><p className="text-[var(--text-muted)]">Reload the workspace to try again.</p><button className="hq-button" onClick={() => window.location.reload()}>Reload workspace</button></div></main>;
    return this.props.children;
  }
}
