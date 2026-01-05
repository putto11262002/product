// Error handling and formatting for CLI
import { ZodError } from "zod";
import { ServiceError } from "@sabai/product";

export function printError(error: unknown): void {
  if (error instanceof ZodError) {
    console.log("## Error: Validation Failed\n");
    console.log("| Field | Message |");
    console.log("|-------|---------|");
    for (const issue of error.issues) {
      const path = issue.path.length > 0 ? `--${issue.path.join(".")}` : "(input)";
      console.log(`| ${path} | ${issue.message} |`);
    }
    console.log("");
    process.exitCode = 1;
    return;
  }

  if (error instanceof ServiceError) {
    const exitCodes: Record<string, number> = {
      NOT_FOUND: 2,
      VALIDATION: 1,
      INVARIANT_VIOLATION: 3,
    };
    console.log(`## Error: ${formatErrorCode(error.code)}\n`);
    console.log(error.message);
    if (error.details && Object.keys(error.details).length > 0) {
      console.log("\n| Detail | Value |");
      console.log("|--------|-------|");
      for (const [key, val] of Object.entries(error.details)) {
        console.log(`| ${key} | ${JSON.stringify(val)} |`);
      }
      console.log("");
    }
    process.exitCode = exitCodes[error.code] ?? 1;
    return;
  }

  if (error instanceof Error) {
    console.log("## Error: Unexpected\n");
    console.log(error.message);
    if (process.env.DEBUG) {
      console.log("\n```");
      console.log(error.stack);
      console.log("```\n");
    }
    process.exitCode = 1;
    return;
  }

  console.log("## Error: Unknown\n");
  console.log(String(error));
  process.exitCode = 1;
  return;
}

function formatErrorCode(code: string): string {
  return code
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
