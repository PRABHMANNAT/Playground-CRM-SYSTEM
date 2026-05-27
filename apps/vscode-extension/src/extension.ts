import * as vscode from "vscode";

const TOKEN_KEY = "orchestra.vscodeConnectorToken";
const PROJECT_KEY = "orchestra.connectedProjectId";
const PROJECT_NAME_KEY = "orchestra.connectedProjectName";
const WEB_BASE_URL_KEY = "orchestra.webAppBaseUrl";

let statusBarItem: vscode.StatusBarItem | undefined;

export function activate(context: vscode.ExtensionContext) {
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.command = "orchestra.status";
  context.subscriptions.push(statusBarItem);

  context.subscriptions.push(
    vscode.commands.registerCommand("orchestra.connectProject", () => connectProject(context)),
    vscode.commands.registerCommand("orchestra.askSocrates", () => askSocrates(context)),
    vscode.commands.registerCommand("orchestra.disconnect", () => disconnect(context)),
    vscode.commands.registerCommand("orchestra.status", () => showStatus(context))
  );
  void updateStatusBar(context);
}

export function deactivate() {}

async function connectProject(context: vscode.ExtensionContext) {
  try {
    const apiBaseUrl = getApiBaseUrl();
    const pairingCode = await vscode.window.showInputBox({
      title: "Connect Orchestra Project",
      prompt: "Enter the one-time pairing code from Orchestra Connectors.",
      ignoreFocusOut: true,
      validateInput: (value) => value.trim().length < 8 ? "Pairing code is too short." : undefined
    });
    if (!pairingCode) return;

    const response = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: "Connecting Orchestra project..." },
      () => fetchJson<{
        data: {
          token: string;
          project: { id: string; name: string };
          scopes: string[];
          webAppBaseUrl?: string;
        };
      }>(`${apiBaseUrl}/v1/editor-connectors/vscode/exchange`, {
        method: "POST",
        body: JSON.stringify({
          pairingCode,
          extensionVersion: context.extension.packageJSON.version,
          deviceLabel: "VS Code"
        })
      })
    );

    await context.secrets.store(TOKEN_KEY, response.data.token);
    await context.globalState.update(PROJECT_KEY, response.data.project.id);
    await context.globalState.update(PROJECT_NAME_KEY, response.data.project.name);
    if (response.data.webAppBaseUrl) {
      await context.globalState.update(WEB_BASE_URL_KEY, normalizeBaseUrl(response.data.webAppBaseUrl));
    }
    await updateStatusBar(context);
    await vscode.window.showInformationMessage(`Orchestra connected to ${response.data.project.name}.`);
  } catch (error) {
    await vscode.window.showErrorMessage(friendlyErrorMessage(error, "Could not connect Orchestra."));
  }
}

async function askSocrates(context: vscode.ExtensionContext) {
  const apiBaseUrl = getApiBaseUrl();
  const token = await context.secrets.get(TOKEN_KEY);
  if (!token) {
    const action = await vscode.window.showWarningMessage("Connect Orchestra before asking Socrates.", "Connect");
    if (action === "Connect") await connectProject(context);
    return;
  }

  try {
    const question = await vscode.window.showInputBox({
      title: "Ask Socrates",
      prompt: "Ask about uploaded Orchestra project documents.",
      ignoreFocusOut: true
    });
    if (!question?.trim()) return;

    const selectedText = getSelectedText();
    const response = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: "Asking Socrates..." },
      () => fetchJson<{
        data: {
          answer_md: string;
          citations: Array<{ label: string; refId?: string }>;
          open_targets: Array<{ targetType: string; targetRef: { documentId?: string; anchorId?: string } }>;
        };
      }>(`${apiBaseUrl}/v1/editor-connectors/vscode/socrates/ask`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question, selectedText })
      })
    );

    const citations = response.data.citations.map((citation) => `\n- ${citation.label}`).join("");
    const openTarget = response.data.open_targets.find((target) => target.targetType === "document_section" && target.targetRef.documentId);
    const openAction = openTarget ? "Open citation" : undefined;
    const result = await vscode.window.showInformationMessage(
      `${response.data.answer_md}${citations ? `\n\nSources:${citations}` : ""}`,
      ...(openAction ? [openAction] : [])
    );
    if (result === openAction && openTarget?.targetRef.documentId) {
      await vscode.env.openExternal(buildCitationUri(context, openTarget.targetRef));
    }
  } catch (error) {
    if (isConnectorAuthError(error)) {
      await clearConnection(context);
      await updateStatusBar(context);
      const action = await vscode.window.showWarningMessage(
        friendlyErrorMessage(error, "Your Orchestra connection is no longer valid."),
        "Reconnect"
      );
      if (action === "Reconnect") await connectProject(context);
      return;
    }
    await vscode.window.showErrorMessage(friendlyErrorMessage(error, "Could not ask Socrates."));
  }
}

async function disconnect(context: vscode.ExtensionContext) {
  const token = await context.secrets.get(TOKEN_KEY);
  if (token) {
    try {
      await fetchJson<{ data: { revoked: number } }>(`${getApiBaseUrl()}/v1/editor-connectors/vscode/revoke`, {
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
  await vscode.window.showInformationMessage("Orchestra disconnected from VS Code.");
}

async function showStatus(context: vscode.ExtensionContext) {
  const token = await context.secrets.get(TOKEN_KEY);
  if (!token) {
    const action = await vscode.window.showInformationMessage("Orchestra is not connected.", "Connect");
    if (action === "Connect") await connectProject(context);
    return;
  }

  const projectName = context.globalState.get<string>(PROJECT_NAME_KEY) ?? "connected project";
  const action = await vscode.window.showInformationMessage(
    `Orchestra is connected to ${projectName}.`,
    "Ask Socrates",
    "Disconnect"
  );
  if (action === "Ask Socrates") await askSocrates(context);
  if (action === "Disconnect") await disconnect(context);
}

function getSelectedText() {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) return undefined;
  return editor.document.getText(editor.selection).slice(0, 12000);
}

function getApiBaseUrl() {
  return normalizeBaseUrl(vscode.workspace.getConfiguration("orchestra").get<string>("apiBaseUrl") ?? "http://localhost:3000");
}

function getWebBaseUrl(context: vscode.ExtensionContext) {
  const configured = vscode.workspace.getConfiguration("orchestra").get<string>("webBaseUrl");
  return normalizeBaseUrl(configured || context.globalState.get<string>(WEB_BASE_URL_KEY) || getApiBaseUrl());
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
  await context.secrets.delete(TOKEN_KEY);
  await context.globalState.update(PROJECT_KEY, undefined);
  await context.globalState.update(PROJECT_NAME_KEY, undefined);
  await context.globalState.update(WEB_BASE_URL_KEY, undefined);
}

async function updateStatusBar(context: vscode.ExtensionContext) {
  if (!statusBarItem) return;
  const token = await context.secrets.get(TOKEN_KEY);
  if (!token) {
    statusBarItem.text = "$(circle-slash) Orchestra";
    statusBarItem.tooltip = "Orchestra is not connected. Click to connect.";
    statusBarItem.show();
    return;
  }

  const projectName = context.globalState.get<string>(PROJECT_NAME_KEY) ?? "Connected";
  statusBarItem.text = `$(plug) Orchestra: ${projectName}`;
  statusBarItem.tooltip = "Orchestra is connected. Click for status.";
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

async function fetchJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {})
    }
  });
  const body = await response.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
  if (!response.ok || body?.error) {
    throw new OrchestraApiError(
      body?.error?.message ?? `Orchestra request failed: ${response.status}`,
      response.status,
      body?.error?.code
    );
  }
  return body as T;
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
      case "vscode_pairing_invalid":
        return "That pairing code was not recognized. Create a fresh code in Orchestra Connectors and try again.";
      case "vscode_pairing_expired":
        return "That pairing code has expired. Create a fresh code in Orchestra Connectors and try again.";
      case "vscode_token_expired":
        return "Your Orchestra VS Code connection has expired. Reconnect from Orchestra Connectors.";
      case "vscode_token_denied":
      case "vscode_token_required":
        return "Your Orchestra VS Code connection was revoked or is no longer valid. Reconnect from Orchestra Connectors.";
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
