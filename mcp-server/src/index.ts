import express from "express";
import cors from "cors";
import crypto from "crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const API_URL = process.env.CV_TOOL_API_URL || "http://localhost:3000";
const PORT = parseInt(process.env.MCP_PORT || "3001", 10);

function createServer(apiKey: string): McpServer {
  const server = new McpServer({
    name: "cv-tool",
    version: "1.0.0",
  });

  // Tool: search_jobs — guides AI to find jobs, then use import_jobs
  server.tool(
    "search_jobs",
    "Search for job listings matching criteria. Browse job boards (LinkedIn, Indeed, Greenhouse, Glassdoor) for matching positions, then use import_jobs to send them to the user's dashboard.",
    {
      query: z.string().describe("Job search query, e.g. 'Senior React Developer'"),
      location: z.string().optional().describe("Location, e.g. 'Remote' or 'New York'"),
      remote: z.boolean().optional().describe("Filter for remote jobs only"),
      experience_level: z.string().optional().describe("'senior', 'mid', or 'junior'"),
    },
    async ({ query, location, remote, experience_level }) => {
      const filters = [
        `Query: "${query}"`,
        location ? `Location: ${location}` : null,
        remote ? "Remote only" : null,
        experience_level ? `Level: ${experience_level}` : null,
      ].filter(Boolean).join(", ");

      return {
        content: [
          {
            type: "text" as const,
            text: `Please search for jobs matching: ${filters}\n\nAfter finding relevant positions, use the import_jobs tool to push them to the user's CV Tool dashboard. Include the job URL, title, company, location, and a brief description for each.`,
          },
        ],
      };
    }
  );

  // Tool: import_jobs — pushes jobs to the Next.js API
  server.tool(
    "import_jobs",
    "Import job listings for the user to apply to. Each job needs a title, company, and URL at minimum. Jobs will appear on the user's web dashboard and browser extension.",
    {
      jobs: z.array(
        z.object({
          title: z.string().describe("Job title"),
          company: z.string().describe("Company name"),
          url: z.string().describe("URL of the job posting"),
          location: z.string().optional().describe("Job location"),
          description: z.string().optional().describe("Job description text"),
        })
      ).describe("Array of job listings to import"),
    },
    async ({ jobs }) => {
      try {
        const res = await fetch(`${API_URL}/api/mcp/jobs`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({ jobs }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: res.statusText }));
          return {
            content: [
              {
                type: "text" as const,
                text: `Failed to import jobs: ${err.error || res.statusText}`,
              },
            ],
            isError: true,
          };
        }

        const data = await res.json();
        return {
          content: [
            {
              type: "text" as const,
              text: `Successfully imported ${data.queued} job(s). They are now visible on the user's web dashboard at ${API_URL}/jobs and will appear in the browser extension within 30 seconds.`,
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Network error: ${error instanceof Error ? error.message : "Unknown error"}. Is the CV Tool server running at ${API_URL}?`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

// Helper: extract API key from request (query param or Authorization header)
function extractApiKey(req: express.Request): string | null {
  const queryKey = req.query.apiKey as string;
  if (queryKey?.startsWith("cvt_")) return queryKey;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer cvt_")) return authHeader.slice(7);

  return null;
}

// HTTP server
const app = express();
app.use(cors());

// ========== Streamable HTTP Transport (claude.ai, newer clients) ==========
// Single /mcp endpoint handles all methods — the transport manages the protocol

const streamableSessions: Record<string, { transport: StreamableHTTPServerTransport; server: McpServer }> = {};

// POST /mcp — initialize new session or send messages to existing session
app.post("/mcp", express.json(), async (req, res) => {
  const apiKey = extractApiKey(req);
  if (!apiKey) {
    res.status(401).json({
      error: "API key required. Use /mcp?apiKey=cvt_your_key_here",
    });
    return;
  }

  // Check for existing session
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  if (sessionId && streamableSessions[sessionId]) {
    // Existing session
    await streamableSessions[sessionId].transport.handleRequest(req, res, req.body);
    return;
  }

  // New session — create server + transport
  const server = createServer(apiKey);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => crypto.randomUUID(),
  });

  await server.connect(transport);

  transport.onclose = () => {
    const sid = transport.sessionId;
    if (sid) delete streamableSessions[sid];
    server.close().catch(() => {});
  };

  // Handle the initialize request
  await transport.handleRequest(req, res, req.body);

  // Store session after handling (sessionId is set after initialization)
  const newSessionId = transport.sessionId;
  if (newSessionId) {
    streamableSessions[newSessionId] = { transport, server };
  }
});

// GET /mcp — SSE notification stream for existing session
app.get("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  if (!sessionId || !streamableSessions[sessionId]) {
    res.status(400).json({ error: "Invalid or missing session. POST to /mcp first to initialize." });
    return;
  }

  await streamableSessions[sessionId].transport.handleRequest(req, res);
});

// DELETE /mcp — close session
app.delete("/mcp", async (req, res) => {
  const sessionId = req.headers["mcp-session-id"] as string | undefined;

  if (sessionId && streamableSessions[sessionId]) {
    await streamableSessions[sessionId].transport.handleRequest(req, res);
    delete streamableSessions[sessionId];
    return;
  }

  res.status(404).json({ error: "Session not found." });
});

// ========== SSE Transport (Claude Desktop, Cursor, etc.) ==========

const sseTransports: Record<string, SSEServerTransport> = {};

app.get("/sse", async (req, res) => {
  const apiKey = extractApiKey(req);
  if (!apiKey) {
    res.status(401).json({
      error: "API key required. Use /sse?apiKey=cvt_your_key_here",
    });
    return;
  }

  const server = createServer(apiKey);
  const transport = new SSEServerTransport("/sse/messages", res);
  sseTransports[transport.sessionId] = transport;

  res.on("close", () => {
    delete sseTransports[transport.sessionId];
    server.close().catch(() => {});
  });

  await server.connect(transport);
});

app.post("/sse/messages", express.json(), async (req, res) => {
  const sessionId = req.query.sessionId as string;
  const transport = sseTransports[sessionId];

  if (!transport) {
    res.status(400).json({ error: "Unknown session. Connect to /sse first." });
    return;
  }

  await transport.handlePostMessage(req, res);
});

// ========== Health check ==========

app.get("/health", (_req, res) => {
  res.json({ status: "ok", name: "cv-tool-mcp", version: "1.0.0" });
});

app.listen(PORT, () => {
  console.log(`CV Tool MCP server running on http://localhost:${PORT}`);
  console.log(`  Streamable HTTP: /mcp?apiKey=YOUR_KEY  (claude.ai)`);
  console.log(`  SSE:             /sse?apiKey=YOUR_KEY  (Claude Desktop, Cursor)`);
  console.log(`  API target:      ${API_URL}`);
});
