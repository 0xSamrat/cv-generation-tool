import { cvDataSchema } from "@/lib/ai/schema";

export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "CV Editor API",
    version: "1.0.0",
    description:
      "REST API for parsing CVs from PDF, generating tailored CVs, and compiling them to PDF using Typst templates.",
  },
  servers: [
    {
      url: "/api",
      description: "Current server",
    },
  ],
  security: [{ ApiKeyAuth: [] }],
  paths: {
    "/parse-cv": {
      post: {
        summary: "Parse a PDF CV into structured data",
        description:
          "Uploads a PDF file, extracts text, and uses AI to parse it into a structured CvData object.",
        operationId: "parseCv",
        tags: ["CV"],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  file: {
                    type: "string",
                    format: "binary",
                    description: "PDF file (max 10 MB)",
                  },
                },
                required: ["file"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Structured CV data",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CvData" },
              },
            },
          },
          "400": {
            description: "Invalid input (no file, wrong type, too large)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "422": {
            description:
              "PDF text could not be extracted (scanned/image PDF)",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/tailor-cv": {
      post: {
        summary: "Tailor a CV to a job description",
        description:
          "Rewrites the summary and experience bullet points to match a given job description. Does not change factual fields (names, dates, companies).",
        operationId: "tailorCv",
        tags: ["CV"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  cvData: { $ref: "#/components/schemas/CvData" },
                  jobDescription: {
                    type: "string",
                    description: "The job description to tailor the CV for",
                  },
                },
                required: ["cvData", "jobDescription"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Tailored CV data",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CvData" },
              },
            },
          },
          "400": {
            description: "Missing cvData or jobDescription",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/generate-pdf": {
      post: {
        summary: "Generate a PDF from CV data",
        description:
          "Compiles a Typst template with the given CV data and returns a PDF binary.",
        operationId: "generatePdf",
        tags: ["PDF"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  cvData: { $ref: "#/components/schemas/CvData" },
                  templateId: {
                    type: "string",
                    enum: ["modern", "minimal", "sidebar", "academic", "professional"],
                    description: "Template to use for PDF generation",
                  },
                  accentColor: {
                    type: "string",
                    pattern: "^#[0-9a-fA-F]{6}$",
                    description:
                      "Optional accent hex colour (e.g. #2563eb). Only used by templates that support it.",
                  },
                },
                required: ["cvData", "templateId"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "PDF binary",
            content: {
              "application/pdf": {
                schema: {
                  type: "string",
                  format: "binary",
                },
              },
            },
          },
          "400": {
            description: "Invalid input",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/tailor-and-generate": {
      post: {
        summary: "Tailor CV and generate PDF in one call",
        description:
          "Combined endpoint for browser extensions: takes CV data + job description, tailors the CV using AI, then generates and returns a PDF. Single request, no intermediate steps.",
        operationId: "tailorAndGenerate",
        tags: ["Extension"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  cvData: { $ref: "#/components/schemas/CvData" },
                  jobDescription: {
                    type: "string",
                    description: "The job description to tailor the CV for",
                  },
                  templateId: {
                    type: "string",
                    enum: ["modern", "minimal", "sidebar", "academic", "professional"],
                    description: "Template to use for PDF generation",
                  },
                  accentColor: {
                    type: "string",
                    pattern: "^#[0-9a-fA-F]{6}$",
                    description: "Optional accent hex colour",
                  },
                },
                required: ["cvData", "jobDescription", "templateId"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Tailored PDF binary",
            content: {
              "application/pdf": {
                schema: {
                  type: "string",
                  format: "binary",
                },
              },
            },
          },
          "400": {
            description: "Invalid input",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Server error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/templates": {
      get: {
        summary: "List available templates",
        description: "Returns all available CV templates with their metadata.",
        operationId: "listTemplates",
        tags: ["Templates"],
        responses: {
          "200": {
            description: "Array of templates",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/CvTemplate" },
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: "apiKey",
        in: "header",
        name: "X-API-Key",
        description:
          "API key for external access. Not required for same-origin browser requests.",
      },
    },
    schemas: {
      CvData: {
        description: "Structured CV data",
        ...cvDataSchema,
      },
      CvTemplate: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          description: { type: "string" },
          thumbnail: { type: "string" },
          accentColors: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["id", "name", "description", "thumbnail", "accentColors"],
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string", description: "Error message" },
        },
        required: ["error"],
      },
    },
  },
};
