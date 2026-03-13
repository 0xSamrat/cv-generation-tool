import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const API_URL = process.env.CV_TOOL_API_URL || "http://localhost:3000";
const API_TOKEN = process.env.CV_TOOL_API_TOKEN || "";
const server = new McpServer({
    name: "cv-tool",
    version: "1.0.0",
});
// Tool: search_jobs (placeholder for future job search APIs)
server.tool("search_jobs", "Search for job listings matching criteria. Currently a placeholder — use import_jobs to push jobs you've found.", {
    query: z.string().describe("Job search query, e.g. 'Senior React Developer'"),
    location: z.string().optional().describe("Location, e.g. 'Remote' or 'New York'"),
    remote: z.boolean().optional().describe("Filter for remote jobs only"),
    experience_level: z.string().optional().describe("'senior', 'mid', or 'junior'"),
}, async () => {
    return {
        content: [
            {
                type: "text",
                text: "Job search is not yet implemented. Please find jobs manually and use the import_jobs tool to push them to your CV Tool extension.",
            },
        ],
    };
});
// Tool: import_jobs — pushes jobs to the Next.js relay
server.tool("import_jobs", "Import job listings for the user to apply to. Each job needs a title, company, and URL at minimum.", {
    jobs: z.array(z.object({
        title: z.string().describe("Job title"),
        company: z.string().describe("Company name"),
        url: z.string().describe("URL of the job posting"),
        location: z.string().optional().describe("Job location"),
        description: z.string().optional().describe("Job description text"),
    })).describe("Array of job listings to import"),
}, async ({ jobs }) => {
    if (!API_TOKEN) {
        return {
            content: [
                {
                    type: "text",
                    text: "Error: CV_TOOL_API_TOKEN is not set. Please configure it with your extension token.",
                },
            ],
            isError: true,
        };
    }
    try {
        const res = await fetch(`${API_URL}/api/mcp/jobs`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ jobs }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({ error: res.statusText }));
            return {
                content: [
                    {
                        type: "text",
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
                    type: "text",
                    text: `Successfully queued ${data.queued} job(s). They will appear in your CV Tool extension within 30 seconds.`,
                },
            ],
        };
    }
    catch (error) {
        return {
            content: [
                {
                    type: "text",
                    text: `Network error: ${error instanceof Error ? error.message : "Unknown error"}. Is the CV Tool server running at ${API_URL}?`,
                },
            ],
            isError: true,
        };
    }
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("CV Tool MCP server running on stdio");
}
main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
