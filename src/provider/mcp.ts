import type { StdioServerParameters } from "@modelcontextprotocol/sdk/client/stdio.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import get from "es-toolkit/compat/get"
import { z } from "zod"

import pkg from "../../package.json" with { type: "json" }
import { REQUEST_TIMEOUT_MS, timedSignal } from "../shared/http"

export const MCP_FETCH_TIMEOUT_MS = 120_000

export const mcpSettings = z
  .strictObject({
    url: z.url({ protocol: /^https?$/ }).optional(),
    headers: z.record(z.string(), z.string()).optional(),
    keyHeader: z.string().min(1).optional(),
    stdio: z
      .strictObject({
        command: z.string().min(1),
        args: z.array(z.string()).optional(),
        env: z.record(z.string(), z.string()).optional(),
        cwd: z.string().optional(),
        keyEnv: z.string().min(1).optional(),
      })
      .optional(),
    tool: z.string().min(1).optional(),
    args: z.record(z.string(), z.unknown()).optional(),
    resultPath: z.string().min(1).optional(),
    timeoutMs: z.number().int().positive().optional(),
  })
  .refine(({ url, stdio, headers, keyHeader }) => (stdio ? !url && !headers && !keyHeader : !!url), {
    message: "Configure one MCP transport: url or stdio",
  })

export async function mcpCall(
  url: string | StdioServerParameters,
  headers: Record<string, string>,
  tool: string,
  args: Record<string, unknown>,
  signal: AbortSignal,
  timeoutMs = REQUEST_TIMEOUT_MS,
) {
  const [{ Client }, { StreamableHTTPClientTransport, StreamableHTTPError }] = await Promise.all([
    import("@modelcontextprotocol/sdk/client/index.js"),
    import("@modelcontextprotocol/sdk/client/streamableHttp.js"),
  ])
  const requestSignal = timedSignal(signal, timeoutMs)
  for (let attempt = 0; ; attempt++) {
    const client = new Client({ name: "web-rotate-core", version: pkg.version }, { capabilities: {} })
    const transport =
      typeof url === "string"
        ? new StreamableHTTPClientTransport(new URL(url), {
            requestInit: { headers },
            fetch: (input, init) =>
              fetch(input, {
                ...init,
                redirect: "error",
                signal: AbortSignal.any([
                  ...(init?.signal ? [init.signal] : []),
                  init?.method === "DELETE" ? AbortSignal.timeout(5000) : requestSignal,
                ]),
              }),
          })
        : new (await import("@modelcontextprotocol/sdk/client/stdio.js")).StdioClientTransport(url)
    try {
      await client.connect(transport, {
        signal: requestSignal,
      })
      const result = (await client.callTool({ name: tool, arguments: args }, undefined, {
        signal: requestSignal,
        timeout: timeoutMs,
      })) as CallToolResult
      if (result.isError) {
        throw new Error(
          `MCP ${tool} error: ${(result.content.find((part) => part.type === "text")?.text ?? "tool execution failed").replace(/\s+/g, " ").trim().slice(0, 200)}`,
        )
      }
      return result
    } catch (error) {
      if (requestSignal.aborted || attempt || !(error instanceof StreamableHTTPError) || error.code !== 404) {
        throw error
      }
    } finally {
      if (transport instanceof StreamableHTTPClientTransport) await transport.terminateSession().catch(() => undefined)
      await client.close().catch(() => undefined)
    }
  }
}

export async function mcpJSON(
  url: string,
  headers: Record<string, string>,
  tool: string,
  args: Record<string, unknown>,
  signal: AbortSignal,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<unknown> {
  const result = await mcpCall(url, headers, tool, args, signal, timeoutMs)
  return result.structuredContent ?? JSON.parse(result.content.find((part) => part.type === "text")?.text ?? "null")
}

export async function runMcpTool(
  settings: z.output<typeof mcpSettings>,
  key: string | undefined,
  tool: string,
  args: Record<string, unknown>,
  signal: AbortSignal,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<unknown> {
  const { url, stdio, keyHeader, resultPath } = settings
  const headers = new Headers(settings.headers)
  let target: string | StdioServerParameters
  if (stdio) {
    if (key && !stdio.keyEnv) throw new Error("MCP stdio requires keyEnv for credentials")
    target = {
      command: stdio.command,
      ...(stdio.args && { args: stdio.args }),
      ...(stdio.cwd && { cwd: stdio.cwd }),
      env: { ...stdio.env, ...(key && stdio.keyEnv ? { [stdio.keyEnv]: key } : {}) },
      stderr: "ignore",
    }
  } else if (url) {
    target = url
    if (key) headers.set(keyHeader ?? "Authorization", keyHeader ? key : `Bearer ${key}`)
  } else throw new Error("Missing MCP transport")
  const result = await mcpCall(
    target,
    Object.fromEntries(headers),
    settings.tool ?? tool,
    { ...settings.args, ...args },
    signal,
    settings.timeoutMs ?? timeoutMs,
  )
  let payload: unknown = result.structuredContent
  if (payload == null) {
    const text = result.content
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("\n\n")
      .trim()
    if (!text) throw new Error("MCP tool returned empty content")
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }
  if (!resultPath) return payload
  const selected: unknown = get(payload, resultPath)
  if (selected == null) throw new Error("MCP resultPath was not found")
  return selected
}
