import * as vscode from "vscode";

const TOKEN_KEY = "orchestra.vscodeConnectorToken";
const PROJECT_KEY = "orchestra.connectedProjectId";

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand("orchestra.connectProject", () => connectProject(context)),
    vscode.commands.registerCommand("orchestra.askSocrates", () => askSocrates(context)),
    vscode.commands.registerCommand("orchestra.disconnect", () => disconnect(context))
  );
}

export function deactivate() {}

async function connectProject(context: vscode.ExtensionContext) {
  const apiBaseUrl = getApiBaseUrl();
  const pairingCode = await vscode.window.showInputBox({
    title: "Connect Orchestra Project",
    prompt: "Enter the one-time pairing code from Orchestra Connectors.",
    ignoreFocusOut: true,
    validateInput: (value) => value.trim().length < 8 ? "Pairing code is too short." : undefined
  });
  if (!pairingCode) return;

  const response = await fetchJson<{
    data: {
      token: string;
      project: { id: string; name: string };
      scopes: string[];
      webAppBaseUrl: string;
    };
  }>(`${apiBaseUrl}/v1/editor-connectors/vscode/exchange`, {
    method: "POST",
    body: JSON.stringify({
      pairingCode,
      extensionVersion: context.extension.packageJSON.version,
      deviceLabel: vscode.env.machineId ? "VS Code" : undefined
    })
  });

  await context.secrets.store(TOKEN_KEY, response.data.token);
  await context.globalState.update(PROJECT_KEY, response.data.project.id);
  await vscode.window.showInformationMessage(`Orchestra connected to ${response.data.project.name}.`);
}

async function askSocrates(context: vscode.ExtensionContext) {
  const apiBaseUrl = getApiBaseUrl();
  const token = await context.secrets.get(TOKEN_KEY);
  if (!token) {
    await vscode.window.showWarningMessage("Connect Orchestra before asking Socrates.");
    return;
  }

  const question = await vscode.window.showInputBox({
    title: "Ask Socrates",
    prompt: "Ask about uploaded Orchestra project documents.",
    ignoreFocusOut: true
  });
  if (!question?.trim()) return;

  const selectedText = getSelectedText();
  const response = await fetchJson<{
    data: {
      answer_md: string;
      citations: Array<{ label: string }>;
      open_targets: Array<{ targetType: string; targetRef: { documentId?: string; anchorId?: string } }>;
    };
  }>(`${apiBaseUrl}/v1/editor-connectors/vscode/socrates/ask`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ question, selectedText })
  });

  const citations = response.data.citations.map((citation) => `\n- ${citation.label}`).join("");
  const openTarget = response.data.open_targets.find((target) => target.targetType === "document_section");
  const openAction = openTarget ? "Open citation" : undefined;
  const result = await vscode.window.showInformationMessage(
    `${response.data.answer_md}${citations ? `\n\nSources:${citations}` : ""}`,
    ...(openAction ? [openAction] : [])
  );
  if (result === openAction && openTarget?.targetRef.documentId) {
    const webBase = vscode.workspace.getConfiguration("orchestra").get<string>("webBaseUrl") ?? apiBaseUrl;
    const fragment = openTarget.targetRef.anchorId ? `#${encodeURIComponent(openTarget.targetRef.anchorId)}` : "";
    await vscode.env.openExternal(vscode.Uri.parse(`${webBase}/memory/docs/${openTarget.targetRef.documentId}/view${fragment}`));
  }
}

async function disconnect(context: vscode.ExtensionContext) {
  await context.secrets.delete(TOKEN_KEY);
  await context.globalState.update(PROJECT_KEY, undefined);
  await vscode.window.showInformationMessage("Orchestra disconnected from VS Code.");
}

function getSelectedText() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) return undefined;
  return editor.document.getText(editor.selection).slice(0, 12000);
}

function getApiBaseUrl() {
  return vscode.workspace.getConfiguration("orchestra").get<string>("apiBaseUrl")?.replace(/\/+$/, "") ?? "http://localhost:3000";
}

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {})
    }
  });
  const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
  if (!response.ok || body?.error) {
    throw new Error(body?.error?.message ?? `Orchestra request failed: ${response.status}`);
  }
  return body as T;
}
