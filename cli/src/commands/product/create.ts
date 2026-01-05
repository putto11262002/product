import { defineCommand } from "citty";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import * as path from "node:path";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";
import { CreateProductInputSchema, type CreateProductInput } from "@sabai/product";

/**
 * Find the git root directory by walking up from startDir looking for .git folder.
 * Returns the git root directory if found, otherwise returns startDir.
 */
function findGitRoot(startDir: string): string {
  let dir = path.resolve(startDir);
  while (true) {
    const gitPath = path.join(dir, ".git");
    if (existsSync(gitPath)) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      // Reached filesystem root without finding .git
      return startDir;
    }
    dir = parent;
  }
}

export const createCommand = defineCommand({
  meta: {
    name: "create",
    description: "Create a new product",
  },
  args: {
    name: {
      type: "string",
      description: "Product name (must be unique)",
      required: true,
    },
  },
  async run({ args }) {
    try {
      const { product } = await getServices();

      const input = {
        name: args.name,
      };

      const validationResult = CreateProductInputSchema.safeParse(input);
      if (!validationResult.success) {
        printError(validationResult.error);
        return;
      }

      const result = await product.createProduct(validationResult.data);

      mdHeading("Created Product");
      mdKeyValue([
        ["productId", result.productId],
        ["name", validationResult.data.name],
      ]);

      // Write .product.json to git root
      const gitRoot = findGitRoot(process.cwd());
      const productJsonPath = path.join(gitRoot, ".product.json");
      const productJsonContent = {
        version: 1,
        productId: result.productId,
      };

      try {
        await writeFile(productJsonPath, JSON.stringify(productJsonContent, null, 2) + "\n", "utf8");

        if (gitRoot !== process.cwd()) {
          console.log(`\nWrote .product.json to git root: ${productJsonPath}`);
        } else {
          console.log(`\nWrote .product.json to: ${productJsonPath}`);
          console.log("(Warning: No .git directory found, wrote to current directory)");
        }
      } catch (writeError) {
        console.error(`\nWarning: Failed to write .product.json to ${productJsonPath}:`, writeError);
      }

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
