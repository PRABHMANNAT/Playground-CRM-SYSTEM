import * as vscode from "vscode";
import { Blob } from "node:buffer";
import { readFile } from "node:fs/promises";

const ACCESS_TOKEN_KEY = "orchestra.accessToken";
const REFRESH_TOKEN_KEY = "orchestra.refreshToken";
const CONNECTOR_TOKEN_KEY = "orchestra.vscodeConnectorToken";
const PROJECT_KEY = "orchestra.connectedProjectId";
const PROJECT_NAME_KEY = "orchestra.connectedProjectName";
const USER_EMAIL_KEY = "orchestra.userEmail";
const WEB_BASE_URL_KEY = "orchestra.webAppBaseUrl";

type ProjectSummary = {
  id: string;
  name: string;
  description?: string | null;
};

type Citation = {
  label?: string;
  source?: string;
  excerpt?: string;
  refId?: string;
  anchor?: string;
};

type OpenTarget = {
  targetType?: string;
  targetRef?: {
    documentId?: string;
    anchorId?: string;
  };
};

type SocratesAnswer = {
  answer_md: string;
  confidence?: "high" | "medium" | "low";
  limitations?: string[];
  citations?: Citation[];
  open_targets?: OpenTarget[];
};

type ApiEnvelope<T> = {
  data: T;
  error?: {
    code?: string;
    message?: string;
  } | null;
};

type WebviewState = {
  apiBaseUrl: string;
  webBaseUrl: string;
  userEmail?: string;
  connectedProjectId?: string;
  connectedProjectName?: string;
  isConnected: boolean;
};

let statusBarItem: vscode.StatusBarItem | undefined;
let panelController: SocratesPanelController | undefined;

export function activate(context: vscode.ExtensionContext) {
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.command = "orchestra.openSocrates";
  context.subscriptions.push(statusBarItem);

  context.subscriptions.push(
    vscode.commands.registerCommand("orchestra.openSocrates", () => openSocrates(context)),
    vscode.commands.registerCommand("orchestra.connectProject", () => openSocrates(context, { focus: "login" })),
    vscode.commands.registerCommand("orchestra.askSocrates", () => openSocrates(context, { focus: "ask" })),
    vscode.commands.registerCommand("orchestra.disconnect", () => disconnect(context)),
    vscode.commands.registerCommand("orchestra.status", () => showStatus(context))
  );

  void updateStatusBar(context);
}

export function deactivate() {}

function openSocrates(context: vscode.ExtensionContext, options?: { focus?: "login" | "ask" }) {
  if (!panelController) {
    panelController = new SocratesPanelController(context, () => {
      panelController = undefined;
    });
  }
  panelController.reveal(options);
}

class SocratesPanelController {
  private readonly panel: vscode.WebviewPanel;

  constructor(
    private readonly context: vscode.ExtensionContext,
    onDispose: () => void
  ) {
    this.panel = vscode.window.createWebviewPanel(
      "orchestraSocrates",
      "Socrates - Orchestra",
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: []
      }
    );
    this.panel.iconPath = new vscode.ThemeIcon("sparkle");
    this.panel.webview.html = renderWebviewHtml(this.panel.webview, this.getInitialState());
    this.panel.webview.onDidReceiveMessage((message) => this.handleMessage(message), undefined, this.context.subscriptions);
    this.panel.onDidDispose(onDispose, undefined, this.context.subscriptions);
  }

  reveal(options?: { focus?: "login" | "ask" }) {
    this.panel.reveal(vscode.ViewColumn.Beside);
    void this.postState(options);
  }

  private async handleMessage(message: { type?: string; payload?: unknown }) {
    switch (message.type) {
      case "ready":
        await this.postState();
        break;
      case "login":
        await this.login(parseObject(message.payload));
        break;
      case "refreshProjects":
        await this.refreshProjects();
        break;
      case "connectProject":
        await this.connectProject(parseObject(message.payload));
        break;
      case "ask":
        await this.ask(parseObject(message.payload));
        break;
      case "uploadDocument":
        await this.uploadDocument();
        break;
      case "disconnect":
        await disconnect(this.context, { quiet: true });
        await this.postState();
        this.post({ type: "notice", payload: { message: "Disconnected from Orchestra." } });
        break;
      case "signOut":
        await clearAuth(this.context);
        await clearConnection(this.context);
        await updateStatusBar(this.context);
        await this.postState();
        this.post({ type: "notice", payload: { message: "Signed out of Orchestra." } });
        break;
      case "openCitation":
        await this.openCitation(parseObject(message.payload));
        break;
      case "openWeb":
        await vscode.env.openExternal(vscode.Uri.parse(getWebBaseUrl(this.context)));
        break;
      default:
        break;
    }
  }

  private async login(payload: Record<string, unknown>) {
    const email = String(payload.email ?? "").trim();
    const password = String(payload.password ?? "");
    if (!email || !password) {
      this.post({ type: "error", payload: { message: "Enter your Orchestra email and password." } });
      return;
    }

    try {
      this.post({ type: "busy", payload: { message: "Signing in..." } });
      const response = await fetchJson<{
        accessToken: string;
        refreshToken: string;
        user: { email: string };
      }>(`${getApiBaseUrl()}/v1/auth/login`, {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      await this.context.secrets.store(ACCESS_TOKEN_KEY, response.data.accessToken);
      await this.context.secrets.store(REFRESH_TOKEN_KEY, response.data.refreshToken);
      await this.context.globalState.update(USER_EMAIL_KEY, response.data.user.email);

      const projects = await this.listProjects(response.data.accessToken);
      await this.postState();
      this.post({ type: "projects", payload: { projects } });
      this.post({ type: "notice", payload: { message: "Signed in. Choose the project that has your uploaded docs." } });
    } catch (error) {
      this.post({ type: "error", payload: { message: friendlyErrorMessage(error, "Could not sign in.") } });
    } finally {
      this.post({ type: "idle" });
    }
  }

  private async refreshProjects() {
    try {
      const accessToken = await this.requireAccessToken();
      this.post({ type: "busy", payload: { message: "Loading projects..." } });
      const projects = await this.listProjects(accessToken);
      this.post({ type: "projects", payload: { projects } });
    } catch (error) {
      this.post({ type: "error", payload: { message: friendlyErrorMessage(error, "Could not load projects.") } });
    } finally {
      this.post({ type: "idle" });
    }
  }

  private async connectProject(payload: Record<string, unknown>) {
    const projectId = String(payload.projectId ?? "").trim();
    const projectName = String(payload.projectName ?? "Project").trim();
    if (!projectId) {
      this.post({ type: "error", payload: { message: "Choose a project before connecting Socrates." } });
      return;
    }

    try {
      const accessToken = await this.requireAccessToken();
      this.post({ type: "busy", payload: { message: "Connecting VS Code to project memory..." } });
      const pairing = await fetchJson<{ pairingCode: string }>(
        `${getApiBaseUrl()}/v1/projects/${encodeURIComponent(projectId)}/editor-connectors/vscode/pairings`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ label: "Socrates - Orchestra VS Code" })
        }
      );

      const exchanged = await fetchJson<{
        token: string;
        project: { id: string; name: string };
        webAppBaseUrl?: string;
      }>(`${getApiBaseUrl()}/v1/editor-connectors/vscode/exchange`, {
        method: "POST",
        body: JSON.stringify({
          pairingCode: pairing.data.pairingCode,
          extensionVersion: this.context.extension.packageJSON.version,
          deviceLabel: "Socrates - Orchestra"
        })
      });

      await this.context.secrets.store(CONNECTOR_TOKEN_KEY, exchanged.data.token);
      await this.context.globalState.update(PROJECT_KEY, exchanged.data.project.id);
      await this.context.globalState.update(PROJECT_NAME_KEY, exchanged.data.project.name || projectName);
      if (exchanged.data.webAppBaseUrl) {
        await this.context.globalState.update(WEB_BASE_URL_KEY, normalizeBaseUrl(exchanged.data.webAppBaseUrl));
      }
      await updateStatusBar(this.context);
      await this.postState({ focus: "ask" });
      this.post({ type: "notice", payload: { message: `Connected to ${exchanged.data.project.name || projectName}.` } });
    } catch (error) {
      this.post({ type: "error", payload: { message: friendlyErrorMessage(error, "Could not connect this project.") } });
    } finally {
      this.post({ type: "idle" });
    }
  }

  private async ask(payload: Record<string, unknown>) {
    const question = String(payload.question ?? "").trim();
    if (!question) return;

    try {
      const token = await this.context.secrets.get(CONNECTOR_TOKEN_KEY);
      if (!token) {
        this.post({ type: "error", payload: { message: "Connect a project before asking Socrates." } });
        return;
      }

      this.post({ type: "busy", payload: { message: "Socrates is reading project memory..." } });
      const selectedText = getSelectedText();
      const response = await fetchJson<SocratesAnswer>(`${getApiBaseUrl()}/v1/editor-connectors/vscode/socrates/ask`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question, selectedText })
      });
      this.post({ type: "answer", payload: normalizeAnswer(response.data) });
    } catch (error) {
      if (isConnectorAuthError(error)) {
        await clearConnection(this.context);
        await updateStatusBar(this.context);
        await this.postState();
      }
      this.post({ type: "error", payload: { message: friendlyErrorMessage(error, "Could not ask Socrates.") } });
    } finally {
      this.post({ type: "idle" });
    }
  }

  private async uploadDocument() {
    const projectId = this.context.globalState.get<string>(PROJECT_KEY);
    if (!projectId) {
      this.post({ type: "error", payload: { message: "Connect a project before uploading documents." } });
      return;
    }

    try {
      const accessToken = await this.requireAccessToken();
      const selection = await vscode.window.showOpenDialog({
        title: "Upload to Orchestra Project Memory",
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: false,
        filters: {
          "Project memory documents": ["pdf", "docx"]
        }
      });
      const uri = selection?.[0];
      if (!uri) return;

      const fileName = uri.path.split(/[\\/]/).pop() ?? "document";
      const contentType = fileName.toLowerCase().endsWith(".pdf")
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const buffer = await readFile(uri.fsPath);
      const form = new FormData();
      form.append("title", fileName.replace(/\.(pdf|docx)$/i, ""));
      form.append("kind", "reference");
      form.append("visibility", "internal");
      form.append("file", new Blob([buffer], { type: contentType }), fileName);

      this.post({ type: "busy", payload: { message: `Uploading ${fileName} to project memory...` } });
      const response = await fetchJson<{ documentId?: string; id?: string; title?: string }>(
        `${getApiBaseUrl()}/v1/projects/${encodeURIComponent(projectId)}/documents/upload`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: form
        },
        { json: false }
      );

      this.post({
        type: "notice",
        payload: {
          message: `${response.data.title ?? fileName} uploaded to shared Project Memory. It will appear in the Orchestra web app after processing.`
        }
      });
    } catch (error) {
      this.post({ type: "error", payload: { message: friendlyErrorMessage(error, "Could not upload the document.") } });
    } finally {
      this.post({ type: "idle" });
    }
  }

  private async openCitation(payload: Record<string, unknown>) {
    const documentId = String(payload.documentId ?? "").trim();
    const anchorId = String(payload.anchorId ?? "").trim();
    if (!documentId) return;
    await vscode.env.openExternal(buildCitationUri(this.context, { documentId, anchorId }));
  }

  private async listProjects(accessToken: string) {
    const response = await fetchJson<ProjectSummary[]>(`${getApiBaseUrl()}/v1/projects`, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    return response.data;
  }

  private async requireAccessToken() {
    const accessToken = await this.context.secrets.get(ACCESS_TOKEN_KEY);
    if (!accessToken) {
      throw new OrchestraApiError("Sign in with your Orchestra beta account first.", 401, "auth_required");
    }
    return accessToken;
  }

  private getInitialState(): WebviewState {
    return {
      apiBaseUrl: getApiBaseUrl(),
      webBaseUrl: getWebBaseUrl(this.context),
      userEmail: this.context.globalState.get<string>(USER_EMAIL_KEY),
      connectedProjectId: this.context.globalState.get<string>(PROJECT_KEY),
      connectedProjectName: this.context.globalState.get<string>(PROJECT_NAME_KEY),
      isConnected: Boolean(this.context.globalState.get<string>(PROJECT_KEY))
    };
  }

  private async postState(options?: { focus?: "login" | "ask" }) {
    const token = await this.context.secrets.get(CONNECTOR_TOKEN_KEY);
    const state: WebviewState & { focus?: "login" | "ask" } = {
      apiBaseUrl: getApiBaseUrl(),
      webBaseUrl: getWebBaseUrl(this.context),
      userEmail: this.context.globalState.get<string>(USER_EMAIL_KEY),
      connectedProjectId: this.context.globalState.get<string>(PROJECT_KEY),
      connectedProjectName: this.context.globalState.get<string>(PROJECT_NAME_KEY),
      isConnected: Boolean(token),
      focus: options?.focus
    };
    this.post({ type: "state", payload: state });
  }

  private post(message: { type: string; payload?: unknown }) {
    void this.panel.webview.postMessage(message);
  }
}

async function disconnect(context: vscode.ExtensionContext, options?: { quiet?: boolean }) {
  const token = await context.secrets.get(CONNECTOR_TOKEN_KEY);
  if (token) {
    try {
      await fetchJson<{ revoked: number }>(`${getApiBaseUrl()}/v1/editor-connectors/vscode/revoke`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({})
      });
    } catch (error) {
      if (!isConnectorAuthError(error)) {
        const action = await vscode.window.showWarningMessage(
          `${friendlyErrorMessage(error, "Could not revoke the connector on Orchestra.")} Keep the connection and try again, or clear only the local token.`,
          "Clear local token",
          "Keep connected"
        );
        if (action !== "Clear local token") return;
      }
    }
  }

  await clearConnection(context);
  await updateStatusBar(context);
  if (!options?.quiet) {
    await vscode.window.showInformationMessage("Socrates - Orchestra disconnected from VS Code.");
  }
}

async function showStatus(context: vscode.ExtensionContext) {
  const token = await context.secrets.get(CONNECTOR_TOKEN_KEY);
  const projectName = context.globalState.get<string>(PROJECT_NAME_KEY);
  const message = token && projectName
    ? `Socrates - Orchestra is connected to ${projectName}.`
    : "Socrates - Orchestra is not connected.";
  const action = await vscode.window.showInformationMessage(message, token ? "Open Socrates" : "Connect");
  if (action) openSocrates(context, { focus: token ? "ask" : "login" });
}

function getSelectedText() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) return undefined;
  return editor.document.getText(editor.selection).slice(0, 12000);
}

function getApiBaseUrl() {
  return normalizeBaseUrl(
    vscode.workspace.getConfiguration("orchestra").get<string>("apiBaseUrl") ??
      "https://orchestrav2-production.up.railway.app"
  );
}

function getWebBaseUrl(context: vscode.ExtensionContext) {
  const configured = vscode.workspace.getConfiguration("orchestra").get<string>("webBaseUrl");
  return normalizeBaseUrl(
    configured ||
      context.globalState.get<string>(WEB_BASE_URL_KEY) ||
      "https://beta-web-production.up.railway.app"
  );
}

function normalizeBaseUrl(value: string) {
  return value.replace(/\/+$/, "");
}

function buildCitationUri(context: vscode.ExtensionContext, targetRef: { documentId?: string; anchorId?: string }) {
  const webBase = getWebBaseUrl(context);
  const fragment = targetRef.anchorId ? `#${encodeURIComponent(targetRef.anchorId)}` : "";
  return vscode.Uri.parse(`${webBase}/memory/docs/${encodeURIComponent(targetRef.documentId ?? "")}/view${fragment}`);
}

async function clearConnection(context: vscode.ExtensionContext) {
  await context.secrets.delete(CONNECTOR_TOKEN_KEY);
  await context.globalState.update(PROJECT_KEY, undefined);
  await context.globalState.update(PROJECT_NAME_KEY, undefined);
}

async function clearAuth(context: vscode.ExtensionContext) {
  await context.secrets.delete(ACCESS_TOKEN_KEY);
  await context.secrets.delete(REFRESH_TOKEN_KEY);
  await context.globalState.update(USER_EMAIL_KEY, undefined);
}

async function updateStatusBar(context: vscode.ExtensionContext) {
  if (!statusBarItem) return;
  const token = await context.secrets.get(CONNECTOR_TOKEN_KEY);
  if (!token) {
    statusBarItem.text = "$(sparkle) Socrates";
    statusBarItem.tooltip = "Socrates - Orchestra is not connected. Click to sign in.";
    statusBarItem.show();
    return;
  }

  const projectName = context.globalState.get<string>(PROJECT_NAME_KEY) ?? "Project Memory";
  statusBarItem.text = `$(sparkle) Socrates: ${projectName}`;
  statusBarItem.tooltip = "Ask Socrates about uploaded Orchestra project memory.";
  statusBarItem.show();
}

class OrchestraApiError extends Error {
  constructor(
    message: string,
    readonly statusCode?: number,
    readonly code?: string
  ) {
    super(message);
  }
}

async function fetchJson<T>(url: string, init: RequestInit, options?: { json?: boolean }): Promise<ApiEnvelope<T>> {
  const headers = new Headers(init.headers);
  if (options?.json !== false && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, {
    ...init,
    headers
  });
  const body = await response.json().catch(() => null) as ApiEnvelope<T> | null;
  if (!response.ok || body?.error) {
    throw new OrchestraApiError(
      body?.error?.message ?? `Orchestra request failed: ${response.status}`,
      response.status,
      body?.error?.code
    );
  }
  return body as ApiEnvelope<T>;
}

function isConnectorAuthError(error: unknown) {
  return error instanceof OrchestraApiError && [
    "vscode_token_denied",
    "vscode_token_expired",
    "vscode_token_required"
  ].includes(error.code ?? "");
}

function friendlyErrorMessage(error: unknown, fallback: string) {
  if (error instanceof OrchestraApiError) {
    switch (error.code) {
      case "auth_required":
        return "Sign in with your Orchestra beta account first.";
      case "auth_invalid_credentials":
        return "That email or password was not accepted.";
      case "vscode_pairing_invalid":
        return "The generated connector pairing code was not recognized. Try connecting again.";
      case "vscode_pairing_expired":
        return "The connector pairing code expired. Try connecting again.";
      case "vscode_token_expired":
        return "Your Orchestra VS Code connection has expired. Reconnect to the project.";
      case "vscode_token_denied":
      case "vscode_token_required":
        return "Your Orchestra VS Code connection was revoked or is no longer valid. Reconnect to the project.";
      case "feature_disabled_in_beta":
        return "That Orchestra feature is disabled in the beta.";
      default:
        return `${fallback} ${error.message}`;
    }
  }
  if (error instanceof TypeError) {
    return `${fallback} Check the Orchestra API URL and your network connection.`;
  }
  return fallback;
}

function parseObject(payload: unknown): Record<string, unknown> {
  return typeof payload === "object" && payload !== null ? payload as Record<string, unknown> : {};
}

function normalizeAnswer(answer: SocratesAnswer) {
  return {
    answer_md: answer.answer_md,
    confidence: answer.confidence ?? "medium",
    limitations: answer.limitations ?? [],
    citations: answer.citations ?? [],
    open_targets: answer.open_targets ?? []
  };
}

function renderWebviewHtml(webview: vscode.Webview, state: WebviewState) {
  const nonce = getNonce();
  const stateJson = JSON.stringify(state).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src ${webview.cspSource} https:;">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Socrates - Orchestra</title>
  <style nonce="${nonce}">
    :root {
      --bg: #faf8f5;
      --surface: #ffffff;
      --surface-soft: #faf8f5;
      --text: #1a1612;
      --muted: #78716c;
      --muted-soft: rgba(120, 113, 108, 0.62);
      --border: rgba(26, 22, 18, 0.08);
      --rust: #B8543D;
      --rust-dark: #A04830;
      --green: #2D4A3E;
      --shadow: 0 18px 50px rgba(26, 22, 18, 0.08);
    }
    * { box-sizing: border-box; }
    html, body { height: 100%; }
    body {
      margin: 0;
      color: var(--text);
      background: var(--bg);
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    button, input, select, textarea { font: inherit; }
    button { cursor: pointer; }
    .app {
      min-height: 100vh;
      display: grid;
      grid-template-rows: auto 1fr auto;
      background: linear-gradient(180deg, #ffffff 0%, #faf8f5 42%, #f4eee7 100%);
    }
    .header {
      padding: 26px 22px 18px;
      text-align: center;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.82);
    }
    .mark {
      width: 58px;
      height: 58px;
      margin: 0 auto;
      border-radius: 50%;
      display: grid;
      place-items: center;
      color: var(--rust);
      background: #fff;
      border: 1px solid var(--border);
      box-shadow: var(--shadow);
      font-size: 26px;
      line-height: 1;
    }
    .eyebrow {
      margin: 12px 0 4px;
      color: var(--muted-soft);
      font-size: 11px;
      letter-spacing: 3px;
    }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--rust);
      font-size: 12px;
      font-weight: 600;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--rust);
    }
    .main {
      min-height: 0;
      overflow: auto;
      padding: 18px;
    }
    .empty {
      min-height: 52vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      color: var(--muted);
      padding: 24px 10px;
    }
    .ready {
      margin: 0;
      color: var(--text);
      font-size: 34px;
      line-height: 1;
      font-weight: 400;
      letter-spacing: 0;
    }
    .empty p { max-width: 320px; line-height: 1.5; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
      box-shadow: 0 4px 20px rgba(26, 22, 18, 0.04);
    }
    .auth-grid {
      display: grid;
      gap: 10px;
      margin-top: 16px;
      width: min(100%, 360px);
    }
    .field {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      color: var(--text);
      padding: 12px 13px;
      outline: none;
    }
    .field:focus {
      border-color: rgba(184, 84, 61, 0.45);
      box-shadow: 0 0 0 3px rgba(184, 84, 61, 0.08);
    }
    .primary {
      border: 0;
      border-radius: 8px;
      background: var(--rust);
      color: white;
      padding: 12px 16px;
      font-weight: 600;
    }
    .primary:hover { background: var(--rust-dark); }
    .secondary {
      border: 1px solid var(--border);
      border-radius: 8px;
      background: #fff;
      color: var(--text);
      padding: 10px 12px;
    }
    .secondary:hover { background: var(--surface-soft); }
    .project-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      align-items: center;
      margin-top: 10px;
      text-align: left;
    }
    .project-title { margin: 0; font-size: 13px; font-weight: 650; }
    .project-meta { margin: 3px 0 0; color: var(--muted); font-size: 12px; }
    .messages {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .row { display: flex; }
    .row.user { justify-content: flex-end; }
    .bubble {
      max-width: 92%;
      border: 1px solid rgba(26, 22, 18, 0.08);
      border-radius: 18px;
      padding: 12px 14px;
      font-size: 13px;
      line-height: 1.62;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .row.user .bubble {
      color: var(--green);
      background: #fff;
      border-color: rgba(255, 255, 255, 0.88);
      border-bottom-right-radius: 5px;
    }
    .row.assistant .bubble {
      color: var(--text);
      background: var(--surface-soft);
      border-bottom-left-radius: 5px;
    }
    .sources {
      margin-top: 9px;
      display: grid;
      gap: 8px;
    }
    .source-card {
      border: 1px solid var(--border);
      border-radius: 12px;
      background: #fff;
      padding: 10px;
      text-align: left;
    }
    .source-title {
      color: var(--rust);
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 10px;
    }
    .source-excerpt {
      margin: 5px 0 0;
      color: #5a5450;
      font-size: 11px;
      line-height: 1.45;
      font-style: italic;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .source-open {
      margin-top: 6px;
      padding: 0;
      border: 0;
      background: transparent;
      color: var(--rust);
      font-size: 10px;
      font-weight: 650;
    }
    .footer {
      border-top: 1px solid var(--border);
      background: rgba(250, 248, 245, 0.94);
      padding: 14px;
    }
    .chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 10px;
    }
    .chip {
      flex: 0 0 auto;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: #fff;
      color: #5a5450;
      padding: 8px 11px;
      font-size: 11px;
      white-space: nowrap;
    }
    .composer {
      position: relative;
      border: 1.5px solid rgba(255, 255, 255, 0.9);
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.86);
      padding: 12px 58px 12px 14px;
    }
    textarea {
      display: block;
      width: 100%;
      min-height: 42px;
      max-height: 130px;
      resize: vertical;
      border: 0;
      outline: 0;
      background: transparent;
      color: var(--text);
      line-height: 1.5;
    }
    textarea::placeholder { color: var(--muted-soft); }
    .send {
      position: absolute;
      right: 12px;
      bottom: 12px;
      width: 40px;
      height: 40px;
      border: 0;
      border-radius: 999px;
      background: #e8e8e2;
      color: #1a1a1a;
      font-size: 20px;
    }
    .send:hover { background: #ddddd6; }
    .top-actions {
      display: flex;
      justify-content: center;
      gap: 8px;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .tiny {
      color: var(--muted);
      font-size: 11px;
    }
    .toast {
      margin: 0 0 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: #fff;
      color: var(--muted);
      padding: 10px 12px;
      font-size: 12px;
      line-height: 1.4;
    }
    .toast.error {
      color: #9E3B2E;
      background: rgba(158, 59, 46, 0.08);
    }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="app">
    <header class="header">
      <div class="mark">O</div>
      <p class="eyebrow">SOCRATES</p>
      <div class="status"><span class="dot"></span><span id="statusText">offline</span></div>
      <div class="top-actions">
        <button id="openWebBtn" class="secondary" type="button">Open web app</button>
        <button id="uploadBtn" class="secondary hidden" type="button">Upload PDF/DOCX</button>
        <button id="disconnectBtn" class="secondary hidden" type="button">Disconnect</button>
        <button id="signOutBtn" class="secondary hidden" type="button">Sign out</button>
      </div>
    </header>

    <main class="main">
      <div id="toast" class="toast hidden"></div>

      <section id="loginView" class="empty">
        <h1 class="ready">Ready.</h1>
        <p>Sign in with the same Orchestra beta account you use in the web app. Socrates will answer from uploaded project memory.</p>
        <form id="loginForm" class="auth-grid">
          <input id="email" class="field" type="email" autocomplete="username" placeholder="Email" required>
          <input id="password" class="field" type="password" autocomplete="current-password" placeholder="Password" required>
          <button class="primary" type="submit">Sign in</button>
        </form>
      </section>

      <section id="projectView" class="hidden">
        <div class="card">
          <p class="project-title">Choose project memory</p>
          <p class="project-meta">Use the project where PDFs or DOCX files were uploaded in the Orchestra beta web app.</p>
          <div id="projectList"></div>
          <button id="refreshProjectsBtn" class="secondary" type="button" style="margin-top:12px;">Refresh projects</button>
        </div>
      </section>

      <section id="chatView" class="hidden">
        <div id="messages" class="messages"></div>
        <div id="emptyChat" class="empty">
          <h1 class="ready">Ready.</h1>
          <p id="projectCaption">Ask about uploaded project docs.</p>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="chips" id="chips"></div>
      <form id="askForm" class="composer">
        <textarea id="question" rows="2" placeholder="Ask about uploaded project docs..."></textarea>
        <button id="sendBtn" class="send" type="submit" aria-label="Ask Socrates">&uarr;</button>
      </form>
      <p class="tiny" id="busyText"></p>
    </footer>
  </div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const initialState = ${stateJson};
    const state = {
      ...initialState,
      projects: [],
      messages: [],
      busy: false,
      lastTargets: []
    };
    const suggestions = [
      "Summarize the uploaded project docs",
      "What are the MVP workflows?",
      "What should a PM clarify before engineering?",
      "What are the security requirements?",
      "Turn this into implementation epics",
      "What is missing from project memory?"
    ];

    const els = {
      statusText: document.getElementById("statusText"),
      toast: document.getElementById("toast"),
      loginView: document.getElementById("loginView"),
      projectView: document.getElementById("projectView"),
      chatView: document.getElementById("chatView"),
      loginForm: document.getElementById("loginForm"),
      email: document.getElementById("email"),
      password: document.getElementById("password"),
      projectList: document.getElementById("projectList"),
      refreshProjectsBtn: document.getElementById("refreshProjectsBtn"),
      askForm: document.getElementById("askForm"),
      question: document.getElementById("question"),
      sendBtn: document.getElementById("sendBtn"),
      messages: document.getElementById("messages"),
      emptyChat: document.getElementById("emptyChat"),
      projectCaption: document.getElementById("projectCaption"),
      chips: document.getElementById("chips"),
      busyText: document.getElementById("busyText"),
      disconnectBtn: document.getElementById("disconnectBtn"),
      signOutBtn: document.getElementById("signOutBtn"),
      openWebBtn: document.getElementById("openWebBtn")
      , uploadBtn: document.getElementById("uploadBtn")
    };

    function post(type, payload) {
      vscode.postMessage({ type, payload });
    }

    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[char]));
    }

    function formatMarkdown(value) {
      return escapeHtml(value)
        .replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>")
        .replace(/\\n- /g, "<br>&bull; ")
        .replace(/\\n/g, "<br>");
    }

    function showToast(message, kind = "notice") {
      if (!message) {
        els.toast.classList.add("hidden");
        return;
      }
      els.toast.textContent = message;
      els.toast.classList.toggle("error", kind === "error");
      els.toast.classList.remove("hidden");
    }

    function setBusy(message) {
      state.busy = Boolean(message);
      els.busyText.textContent = message || "";
      els.sendBtn.disabled = state.busy || !state.isConnected;
    }

    function render() {
      els.statusText.textContent = state.isConnected ? "online" : state.userEmail ? "signed in" : "offline";
      els.uploadBtn.classList.toggle("hidden", !state.isConnected);
      els.disconnectBtn.classList.toggle("hidden", !state.isConnected);
      els.signOutBtn.classList.toggle("hidden", !state.userEmail);
      els.projectCaption.textContent = state.connectedProjectName
        ? "Ask about " + state.connectedProjectName + " project memory."
        : "Ask about uploaded project docs.";

      els.loginView.classList.toggle("hidden", Boolean(state.userEmail));
      els.projectView.classList.toggle("hidden", !state.userEmail || state.isConnected);
      els.chatView.classList.toggle("hidden", !state.isConnected);
      els.askForm.classList.toggle("hidden", !state.isConnected);
      els.emptyChat.classList.toggle("hidden", state.messages.length > 0);
      els.messages.classList.toggle("hidden", state.messages.length === 0);
      els.sendBtn.disabled = state.busy || !state.isConnected;

      if (state.userEmail) els.email.value = state.userEmail;
      renderProjects();
      renderMessages();
      renderChips();
    }

    function renderProjects() {
      if (!state.userEmail || state.isConnected) return;
      if (!state.projects.length) {
        els.projectList.innerHTML = '<p class="project-meta">No projects loaded yet. Click refresh if you just signed in.</p>';
        return;
      }
      els.projectList.innerHTML = state.projects.map((project) => \`
        <div class="project-row">
          <div>
            <p class="project-title">\${escapeHtml(project.name)}</p>
            <p class="project-meta">\${escapeHtml(project.description || "Project memory and uploaded docs")}</p>
          </div>
          <button class="primary" type="button" data-connect="\${escapeHtml(project.id)}" data-name="\${escapeHtml(project.name)}">Connect</button>
        </div>
      \`).join("");
      document.querySelectorAll("[data-connect]").forEach((button) => {
        button.addEventListener("click", () => {
          post("connectProject", {
            projectId: button.getAttribute("data-connect"),
            projectName: button.getAttribute("data-name")
          });
        });
      });
    }

    function renderMessages() {
      els.messages.innerHTML = state.messages.map((message, index) => {
        if (message.role === "user") {
          return \`<div class="row user"><div class="bubble">\${formatMarkdown(message.content)}</div></div>\`;
        }
        const citations = (message.citations || []).map((citation, citationIndex) => {
          const target = (message.open_targets || [])[citationIndex] || (message.open_targets || [0])[0];
          const ref = target && target.targetRef ? target.targetRef : {};
          const canOpen = ref.documentId;
          return \`
            <div class="source-card">
              <div class="source-title">DOC \${escapeHtml(citation.source || citation.label || citation.refId || "Uploaded document")}</div>
              \${citation.excerpt ? \`<p class="source-excerpt">\${escapeHtml(citation.excerpt)}</p>\` : ""}
              \${canOpen ? \`<button class="source-open" type="button" data-doc="\${escapeHtml(ref.documentId)}" data-anchor="\${escapeHtml(ref.anchorId || "")}">OPEN -&gt;</button>\` : ""}
            </div>
          \`;
        }).join("");
        return \`
          <div class="row assistant">
            <div style="max-width:92%;">
              <div class="bubble">\${formatMarkdown(message.content)}</div>
              \${citations ? \`<div class="sources">\${citations}</div>\` : ""}
            </div>
          </div>
        \`;
      }).join("");
      document.querySelectorAll("[data-doc]").forEach((button) => {
        button.addEventListener("click", () => {
          post("openCitation", {
            documentId: button.getAttribute("data-doc"),
            anchorId: button.getAttribute("data-anchor")
          });
        });
      });
      els.messages.scrollTop = els.messages.scrollHeight;
    }

    function renderChips() {
      els.chips.innerHTML = suggestions.map((suggestion) => \`
        <button class="chip" type="button" data-suggestion="\${escapeHtml(suggestion)}">\${escapeHtml(suggestion)}</button>
      \`).join("");
      document.querySelectorAll("[data-suggestion]").forEach((button) => {
        button.addEventListener("click", () => {
          els.question.value = button.getAttribute("data-suggestion") || "";
          els.question.focus();
        });
      });
    }

    els.loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      post("login", { email: els.email.value, password: els.password.value });
    });

    els.refreshProjectsBtn.addEventListener("click", () => post("refreshProjects"));
    els.disconnectBtn.addEventListener("click", () => post("disconnect"));
    els.signOutBtn.addEventListener("click", () => post("signOut"));
    els.openWebBtn.addEventListener("click", () => post("openWeb"));
    els.uploadBtn.addEventListener("click", () => post("uploadDocument"));

    els.askForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const question = els.question.value.trim();
      if (!question || state.busy || !state.isConnected) return;
      state.messages.push({ role: "user", content: question });
      els.question.value = "";
      render();
      post("ask", { question });
    });

    els.question.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        els.askForm.requestSubmit();
      }
    });

    window.addEventListener("message", (event) => {
      const message = event.data || {};
      if (message.type === "state") {
        Object.assign(state, message.payload || {});
        if (message.payload && message.payload.focus === "ask") setTimeout(() => els.question.focus(), 30);
        if (message.payload && message.payload.focus === "login") setTimeout(() => els.email.focus(), 30);
        render();
      }
      if (message.type === "projects") {
        state.projects = (message.payload && message.payload.projects) || [];
        render();
      }
      if (message.type === "answer") {
        const answer = message.payload || {};
        state.messages.push({
          role: "assistant",
          content: answer.answer_md || "I don't have enough project memory to answer that yet.",
          citations: answer.citations || [],
          open_targets: answer.open_targets || []
        });
        render();
      }
      if (message.type === "notice") showToast(message.payload && message.payload.message);
      if (message.type === "error") showToast(message.payload && message.payload.message, "error");
      if (message.type === "busy") setBusy(message.payload && message.payload.message);
      if (message.type === "idle") setBusy("");
    });

    render();
    post("ready");
  </script>
</body>
</html>`;
}

function getNonce() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let nonce = "";
  for (let index = 0; index < 32; index += 1) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}
