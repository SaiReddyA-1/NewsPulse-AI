/**
 * Standalone ingestion script.
 * Run with: npm run ingest
 */

import { runIngestionPipeline } from "../src/lib/services/pipeline";

async function main() {
  console.log("Starting NewsPulse AI ingestion...\n");

  try {
    const result = await runIngestionPipeline();
    console.log("\nIngestion result:", JSON.stringify(result, null, 2));
    process.exit(0);
  } catch (error) {
    console.error("Ingestion failed:", error);
    process.exit(1);
  }
}

main();
