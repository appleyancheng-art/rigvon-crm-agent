#!/usr/bin/env node
/**
 * Rigvon CRM MCP Local CLI Bridge
 * Enables remote/mobile AI sessions that have desktop shell access (but lack
 * desktop MCP tool injection) to call https://crm.rigvon.cn:8443/api/mcp via
 * stateless Streamable HTTP JSON-RPC 2.0 without exposing the Bearer Token.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import readline from "node:readline";

const DEFAULT_URL = "https://crm.rigvon.cn:8443/api/mcp";
const PROTOCOL_VERSION = "2025-11-25";
const CONFIG_DIR = path.join(os.homedir(), ".config", "rigvon-crm");
const CRED_FILE = path.join(CONFIG_DIR, "credentials.json");

function maskToken(token) {
  const s = String(token || "").trim();
  if (s.length <= 10) return "••••";
  return `${s.slice(0, 6)}••••${s.slice(-4)}`;
}

function readCredentials() {
  if (!fs.existsSync(CRED_FILE)) return null;
  const raw = fs.readFileSync(CRED_FILE, "utf8");
  const parsed = JSON.parse(raw);
  const url = String(process.env.RIGVON_CRM_URL || parsed.url || DEFAULT_URL).trim();
  const token = String(parsed.token || "").trim();
  if (!token) return null;
  return { url, token };
}

function saveCredentials(token, url = DEFAULT_URL) {
  const cleanToken = String(token || "").trim();
  const cleanUrl = String(url || DEFAULT_URL).trim();
  if (!cleanToken) throw new Error("Token 不能为空");
  if (!/^https:\/\/[a-zA-Z0-9.-]+(:\d+)?\/api\/mcp$/.test(cleanUrl)) {
    throw new Error(`无效的 MCP 地址：${cleanUrl}`);
  }
  fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(CONFIG_DIR, 0o700);
  } catch {}
  fs.writeFileSync(
    CRED_FILE,
    JSON.stringify({ url: cleanUrl, token: cleanToken, updatedAt: new Date().toISOString() }, null, 2) + "\n",
    { mode: 0o600 },
  );
  try {
    fs.chmodSync(CRED_FILE, 0o600);
  } catch {}
}

async function rpc(creds, method, params = {}) {
  const id = crypto.randomUUID();
  const res = await fetch(creds.url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${creds.token}`,
      "mcp-protocol-version": PROTOCOL_VERSION,
      "User-Agent": "rigvon-crm-mcp-bridge/1.0",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const msg = json?.error?.message || json?.error || `HTTP ${res.status}`;
    const err = new Error(`CRM MCP 请求失败 (${res.status}): ${msg}`);
    err.status = res.status;
    err.details = json;
    throw err;
  }
  if (json?.error) {
    const err = new Error(json.error.message || "JSON-RPC error");
    err.code = json.error.code;
    err.details = json.error.data;
    throw err;
  }
  return json?.result;
}

function formatToolResult(result) {
  const items = Array.isArray(result?.content) ? result.content : [];
  if (items.length === 1 && items[0]?.type === "text" && typeof items[0].text === "string") {
    try {
      return JSON.stringify(JSON.parse(items[0].text), null, 2);
    } catch {
      return items[0].text;
    }
  }
  return JSON.stringify(result, null, 2);
}

async function readAllStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function promptHiddenToken() {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("非交互终端请使用：pbpaste | rigvon-crm-mcp login --stdin"));
      return;
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stderr, terminal: true });
    process.stderr.write("请粘贴睿光 CRM 助手 Token（输入不回显，粘贴后按回车）: ");
    const origWrite = rl._writeToOutput;
    rl._writeToOutput = function () {};
    rl.question("", (answer) => {
      rl._writeToOutput = origWrite;
      process.stderr.write("\n");
      rl.close();
      resolve(answer.trim());
    });
  });
}

function printHelp() {
  console.log(`rigvon-crm-mcp — 睿光 CRM MCP 本地桥接命令行（供手机远程会话 / 本机终端使用）

用法:
  rigvon-crm-mcp status                              检查本机凭据并验证 crm_capabilities
  rigvon-crm-mcp login [--url <url>]                 交互式安全保存 Token 到 ~/.config/rigvon-crm/credentials.json (0600)
  pbpaste | rigvon-crm-mcp login --stdin             从剪贴板安全导入 Token（不经过命令行参数和历史记录）
  rigvon-crm-mcp list [--names]                      列出全部可用 CRM MCP 工具
  rigvon-crm-mcp schema <toolName>                   查看单个工具的完整入参 JSON Schema
  rigvon-crm-mcp call <toolName> ['<json>']          调用任意 CRM MCP 工具
  rigvon-crm-mcp call <toolName> --stdin             从标准输入读取 JSON 参数（适合复杂/大段中文 payload）
  rigvon-crm-mcp call <toolName> --file <path>       从本地 JSON 文件读取参数
  rigvon-crm-mcp download <exportUrl> <outputPath>   下载 crm_export_link 返回的 15 分钟签名文件

安全说明:
  Token 仅保存在 ~/.config/rigvon-crm/credentials.json (权限 600)，本工具永不回显或打印明文 Token。`);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    return;
  }

  if (cmd === "login") {
    const useStdin = args.includes("--stdin");
    const urlIdx = args.indexOf("--url");
    const url = urlIdx >= 0 && args[urlIdx + 1] ? args[urlIdx + 1] : DEFAULT_URL;
    if (args.includes("--token")) {
      throw new Error("为避免 Token 泄露到命令历史，禁止使用 --token 参数；请用 `pbpaste | rigvon-crm-mcp login --stdin` 或直接运行 `rigvon-crm-mcp login`。");
    }
    const token = useStdin ? (await readAllStdin()).trim() : await promptHiddenToken();
    saveCredentials(token, url);
    const creds = readCredentials();
    const res = await rpc(creds, "tools/call", { name: "crm_capabilities", arguments: {} });
    if (res?.isError) {
      throw new Error(`Token 已保存但验证失败：${formatToolResult(res)}`);
    }
    let cap = {};
    try {
      cap = JSON.parse(res.content[0].text);
    } catch {}
    console.log(JSON.stringify({
      ok: true,
      savedTo: CRED_FILE,
      url: creds.url,
      tokenHint: maskToken(creds.token),
      agent: cap.agent || null,
      version: cap.capabilityVersion || cap.version || null,
    }, null, 2));
    return;
  }

  const creds = readCredentials();
  if (!creds) {
    console.error(JSON.stringify({
      ok: false,
      code: "UNCONFIGURED",
      error: "本机尚未配置睿光 CRM MCP 桥接凭据。",
      howToFix: "请在终端复制有效助手 Token 后执行：pbpaste | rigvon-crm-mcp login --stdin",
      credentialsPath: CRED_FILE,
    }, null, 2));
    process.exit(2);
  }

  if (cmd === "status") {
    const res = await rpc(creds, "tools/call", { name: "crm_capabilities", arguments: {} });
    if (res?.isError) {
      console.error(formatToolResult(res));
      process.exit(1);
    }
    let cap = {};
    try {
      cap = JSON.parse(res.content[0].text);
    } catch {}
    console.log(JSON.stringify({
      ok: true,
      url: creds.url,
      tokenHint: maskToken(creds.token),
      agent: cap.agent || null,
      version: cap.capabilityVersion || cap.version || null,
      toolCount: Array.isArray(cap.tools) ? cap.tools.length : undefined,
    }, null, 2));
    return;
  }

  if (cmd === "list") {
    const result = await rpc(creds, "tools/list", {});
    const tools = Array.isArray(result?.tools) ? result.tools : [];
    if (args.includes("--names")) {
      console.log(JSON.stringify(tools.map((t) => ({ name: t.name, readOnly: Boolean(t.annotations?.readOnlyHint) })), null, 2));
    } else {
      console.log(JSON.stringify(tools.map((t) => ({
        name: t.name,
        description: t.description,
        readOnly: Boolean(t.annotations?.readOnlyHint),
      })), null, 2));
    }
    return;
  }

  if (cmd === "schema") {
    const toolName = args[1];
    if (!toolName) throw new Error("请提供工具名，例如：rigvon-crm-mcp schema crm_search");
    const result = await rpc(creds, "tools/list", {});
    const tool = (result?.tools || []).find((t) => t.name === toolName);
    if (!tool) throw new Error(`未找到工具：${toolName}`);
    console.log(JSON.stringify(tool, null, 2));
    return;
  }

  if (cmd === "call") {
    const toolName = args[1];
    if (!toolName) throw new Error("请提供工具名，例如：rigvon-crm-mcp call crm_capabilities '{}'");
    let rawJson = "{}";
    if (args.includes("--stdin")) {
      rawJson = (await readAllStdin()).trim() || "{}";
    } else if (args.includes("--file")) {
      const fIdx = args.indexOf("--file");
      const fPath = args[fIdx + 1];
      if (!fPath) throw new Error("请指定 --file <path>");
      rawJson = fs.readFileSync(fPath, "utf8").trim() || "{}";
    } else if (args[2] !== undefined) {
      rawJson = args[2];
    }
    let parsedArgs;
    try {
      parsedArgs = JSON.parse(rawJson);
    } catch (e) {
      throw new Error(`参数 JSON 格式无效：${e.message}`);
    }
    const res = await rpc(creds, "tools/call", { name: toolName, arguments: parsedArgs });
    const formatted = formatToolResult(res);
    if (res?.isError) {
      console.error(formatted);
      process.exit(1);
    }
    console.log(formatted);
    return;
  }

  if (cmd === "download") {
    const exportUrl = args[1];
    const outPath = args[2];
    if (!exportUrl || !outPath) {
      throw new Error("用法：rigvon-crm-mcp download <exportUrl> <outputPath>");
    }
    const parsed = new URL(exportUrl);
    const allowedOrigin = new URL(creds.url).origin;
    if (parsed.origin !== allowedOrigin || parsed.pathname !== "/api/mcp/files") {
      throw new Error(`仅允许下载来自 ${allowedOrigin}/api/mcp/files 的签名导出链接`);
    }
    const res = await fetch(exportUrl, { signal: AbortSignal.timeout(120_000) });
    if (!res.ok) {
      throw new Error(`下载失败 (HTTP ${res.status})`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const resolvedOut = path.resolve(outPath.replace(/^~(?=\/|$)/, os.homedir()));
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, buf);
    console.log(JSON.stringify({
      ok: true,
      saved: resolvedOut,
      bytes: buf.length,
      contentType: res.headers.get("content-type") || null,
    }, null, 2));
    return;
  }

  throw new Error(`未知子命令：${cmd}；运行 rigvon-crm-mcp --help 查看用法`);
}

main().catch((err) => {
  const out = { ok: false, error: err instanceof Error ? err.message : String(err) };
  if (err?.code !== undefined) out.code = err.code;
  if (err?.status !== undefined) out.status = err.status;
  if (err?.details !== undefined) out.details = err.details;
  console.error(JSON.stringify(out, null, 2));
  process.exit(1);
});
