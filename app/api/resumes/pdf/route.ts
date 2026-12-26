// app/api/pdf/route.ts
import { handleRouteError } from "@/lib/utils";
import { generatePdf } from "@/server/action/pdf.action";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// A resume page with its stylesheet inlined is a few hundred kilobytes.
const MAX_HTML_LENGTH = 5_000_000;

export async function POST(req: Request) {
  try {
    const { html, noMargins } = await req.json();
    if (typeof html !== "string" || !html || html.length > MAX_HTML_LENGTH) {
      return NextResponse.json({ error: "Invalid resume HTML" }, { status: 400 });
    }

    return new NextResponse(await generatePdf(html, !!noMargins), {
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
