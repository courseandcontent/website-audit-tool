import { NextResponse } from "next/server";
import { runWebsiteAudit } from "@/lib/audit";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const url = typeof body?.url === "string" ? body.url : "";

    if (!url.trim()) {
      return NextResponse.json(
        { error: "Please enter a website URL." },
        { status: 400 }
      );
    }

    const result = await runWebsiteAudit(url);
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred during the audit.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
