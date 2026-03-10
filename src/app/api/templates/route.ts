import { NextResponse } from "next/server";
import { templates } from "@/templates/registry";

export async function GET() {
  return NextResponse.json(templates);
}
