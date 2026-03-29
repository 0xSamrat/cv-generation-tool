import { NextRequest, NextResponse } from "next/server";
import { authGuard } from "@/lib/auth-guard";
import OpenAI from "openai";

interface FieldInfo {
  selector: string;
  label: string;
  fieldType: string;
  name?: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

interface CvContactData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  website?: string;
  location?: string;
  currentTitle?: string;
  residenceCountry?: string;
  workCountries?: string[];
  workAuthorized?: string;
  previouslyEmployed?: string;
  currentEmployer?: string;
}

const mappingSchema = {
  type: "object" as const,
  properties: {
    mappings: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          selector: { type: "string" as const },
          value: { type: "string" as const },
          action: { type: "string" as const, enum: ["fill", "select", "check", "radio", "skip"] },
        },
        required: ["selector", "value", "action"],
        additionalProperties: false,
      },
    },
  },
  required: ["mappings"],
  additionalProperties: false,
};

export async function POST(req: NextRequest) {
  const authResult = await authGuard(req);
  if (authResult instanceof NextResponse) return authResult;

  try {
    const { fields, cvData, pageUrl, pageTitle } = (await req.json()) as {
      fields: FieldInfo[];
      cvData: CvContactData;
      pageUrl: string;
      pageTitle: string;
    };

    if (!fields || !Array.isArray(fields) || fields.length === 0) {
      return NextResponse.json({ error: "fields array is required" }, { status: 400 });
    }

    const openai = new OpenAI();

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a form-filling assistant for job applications. Given form fields and candidate data, map each field to the correct value.

CANDIDATE DATA:
- First Name: ${cvData.firstName}
- Last Name: ${cvData.lastName}
- Full Name: ${cvData.firstName} ${cvData.lastName}
- Email: ${cvData.email}
- Phone: ${cvData.phone}
- LinkedIn: ${cvData.linkedin || "N/A"}
- GitHub: ${cvData.github || "N/A"}
- Website: ${cvData.website || "N/A"}
- Location (City): ${cvData.location || "N/A"}
- Current Title: ${cvData.currentTitle || "N/A"}
- Country of Residence: ${cvData.residenceCountry || "N/A"}
- Countries authorized to work in: ${cvData.workCountries?.join(", ") || "N/A"} (first one is primary)
- Work Authorization: ${cvData.workAuthorized || "Yes"}
- Previously Employed at this company: ${cvData.previouslyEmployed || "No"}
- Current/Previous Employer: ${cvData.currentEmployer || "N/A"}

RULES:
1. For contact fields (name, email, phone, linkedin, etc.), use the candidate data above.
2. For work authorization questions, default to "Yes" or "Authorized to work".
3. For salary fields, use "Negotiable" or "Open to discussion".
4. For start date / availability, use "Immediately" or "2 weeks notice".
5. For file upload fields (fieldType "file"), always use action "skip".
6. For fields you cannot confidently fill, use action "skip".
7. For <select> dropdown fields, use action "select" and set value to the exact option text that best matches from the options list.
8. For radio button groups (fieldType "radio"), use action "radio" and set value to the exact option label text that should be selected from the options list.
9. For checkbox fields (fieldType "checkbox"), use action "check" with value "true" to check or "false" to uncheck. Check agreement/terms checkboxes, and check "Yes" for eligibility/authorization questions.
10. For text/email/tel/url fields, use action "fill".
11. Keep values concise and professional.
12. IMPORTANT: For select and radio fields, always pick from the provided options list. Use the exact option text, not a paraphrase.`,
        },
        {
          role: "user",
          content: `Page: ${pageTitle} (${pageUrl})\n\nForm fields:\n${JSON.stringify(fields, null, 2)}\n\nReturn a mapping for each field.`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "form_mappings",
          strict: true,
          schema: mappingSchema,
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json({ error: "AI returned no response" }, { status: 500 });
    }

    const result = JSON.parse(content);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Form-fill AI error:", error);
    return NextResponse.json({ error: "Form fill mapping failed" }, { status: 500 });
  }
}
