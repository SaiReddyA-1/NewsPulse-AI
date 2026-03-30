import { NextResponse } from "next/server";
import { runIngestionPipeline } from "@/lib/services/pipeline";

export async function POST() {
  try {
    const result = await runIngestionPipeline();
    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] Ingestion error:", error);
    return NextResponse.json(
      { error: "Ingestion failed" },
      { status: 500 }
    );
  }
}
