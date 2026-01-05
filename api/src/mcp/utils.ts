import { readService } from "../lib/services.js";
import { ServiceError } from "../services/errors.js";

/**
 * Context resolution utilities for MCP tool implementations.
 *
 * These helpers convert human-friendly identifiers (slugs, keys) into
 * database IDs, making tools easier to use while maintaining data integrity.
 */

export interface ResolvedContext {
  productId: string;
  initiativeId?: string;
}

/**
 * Resolve a product identifier (slug or ID) to a product ID.
 *
 * @param productIdentifier - Product slug or product ID
 * @returns The product ID
 * @throws ServiceError if product not found
 */
export async function resolveProductId(
  productIdentifier: string | { productId?: string; productSlug?: string }
): Promise<{ productId: string }> {
  const service = readService();

  // Handle object argument (from MCP tool args)
  if (typeof productIdentifier === "object") {
    const { productId, productSlug } = productIdentifier;
    if (productId) {
      // Verify it exists
      const products = await service.listProducts({ limit: 1000 });
      const product = products.find((p) => p.id === productId);
      if (!product) {
        throw new ServiceError(
          "NOT_FOUND",
          `Product with ID ${productId} not found`
        );
      }
      return { productId };
    }
    if (productSlug) {
      const products = await service.listProducts({ limit: 1000 });
      const product = products.find((p) => p.slug === productSlug);
      if (!product) {
        throw new ServiceError(
          "NOT_FOUND",
          `Product with slug "${productSlug}" not found`
        );
      }
      return { productId: product.id };
    }
    throw new ServiceError(
      "VALIDATION",
      "Must provide either productId or productSlug"
    );
  }

  // Handle string argument (backward compatibility)
  // Check if it's already a UUID (product ID)
  if (isUuid(productIdentifier)) {
    // Verify it exists by listing products and checking if ID is in the list
    const products = await service.listProducts({ limit: 1000 });
    const product = products.find((p) => p.id === productIdentifier);
    if (!product) {
      throw new ServiceError(
        "NOT_FOUND",
        `Product with ID ${productIdentifier} not found`
      );
    }
    return { productId: productIdentifier };
  }

  // Treat as slug
  const products = await service.listProducts({ limit: 1000 });
  const product = products.find((p) => p.slug === productIdentifier);
  if (!product) {
    throw new ServiceError(
      "NOT_FOUND",
      `Product with slug "${productIdentifier}" not found`
    );
  }

  return { productId: product.id };
}

/**
 * Resolve initiative context from product and initiative identifiers.
 *
 * @param productIdentifier - Product slug or ID
 * @param initiativeIdentifier - Initiative key or ID
 * @returns Resolved product and initiative IDs
 * @throws ServiceError if product or initiative not found
 */
export async function resolveInitiativeContext(
  productIdentifier: string,
  initiativeIdentifier: string
): Promise<Required<ResolvedContext>>;

/**
 * Resolve initiative context from MCP tool arguments.
 *
 * @param args - MCP tool arguments with optional initiativeId, initiativeKey, productId, productSlug
 * @returns Resolved product and initiative IDs
 * @throws ServiceError if initiative not found or required fields missing
 */
export async function resolveInitiativeContext(args: {
  initiativeId?: string;
  initiativeKey?: string;
  productId?: string;
  productSlug?: string;
}): Promise<Required<ResolvedContext>>;

export async function resolveInitiativeContext(
  productIdentifierOrArgs:
    | string
    | {
        initiativeId?: string;
        initiativeKey?: string;
        productId?: string;
        productSlug?: string;
      },
  initiativeIdentifier?: string
): Promise<Required<ResolvedContext>> {
  // Handle object argument (from MCP tool args)
  if (typeof productIdentifierOrArgs === "object") {
    const { initiativeId, initiativeKey, productId, productSlug } =
      productIdentifierOrArgs;
    const service = readService();

    // If initiativeId is provided directly, use it
    if (initiativeId) {
      if (isUuid(initiativeId)) {
        const layer1 = await service.getInitiativeLayer1({ initiativeId });
        if (!layer1) {
          throw new ServiceError(
            "NOT_FOUND",
            `Initiative with ID ${initiativeId} not found`
          );
        }
        return { productId: layer1.initiative.productId, initiativeId };
      }
      throw new ServiceError(
        "VALIDATION",
        `Invalid initiative ID format: ${initiativeId}`
      );
    }

    // Otherwise, need initiativeKey and product identifier
    if (!initiativeKey) {
      throw new ServiceError(
        "VALIDATION",
        "Must provide either initiativeId or initiativeKey"
      );
    }

    const { productId: resolvedProductId } = await resolveProductId({
      productId,
      productSlug,
    });

    // Look up initiative by key
    const initiatives = await service.listInitiatives({
      productId: resolvedProductId,
      limit: 1000,
    });
    const initiative = initiatives.find((i) => i.key === initiativeKey);
    if (!initiative) {
      throw new ServiceError(
        "NOT_FOUND",
        `Initiative with key "${initiativeKey}" not found in product`
      );
    }

    return { productId: resolvedProductId, initiativeId: initiative.id };
  }

  // Handle string arguments (backward compatibility)
  const productIdentifier = productIdentifierOrArgs;
  if (!initiativeIdentifier) {
    throw new ServiceError(
      "VALIDATION",
      "initiativeIdentifier is required when using string arguments"
    );
  }

  const { productId } = await resolveProductId(productIdentifier);
  const service = readService();

  // Check if it's already a UUID (initiative ID)
  if (isUuid(initiativeIdentifier)) {
    const layer1 = await service.getInitiativeLayer1({
      initiativeId: initiativeIdentifier,
    });
    if (!layer1 || layer1.initiative.productId !== productId) {
      throw new ServiceError(
        "NOT_FOUND",
        `Initiative with ID ${initiativeIdentifier} not found in product ${productIdentifier}`
      );
    }
    return { productId, initiativeId: initiativeIdentifier };
  }

  // Treat as initiative key
  const initiatives = await service.listInitiatives({ productId, limit: 1000 });
  const initiative = initiatives.find((i) => i.key === initiativeIdentifier);
  if (!initiative) {
    throw new ServiceError(
      "NOT_FOUND",
      `Initiative with key "${initiativeIdentifier}" not found in product ${productIdentifier}`
    );
  }

  return { productId, initiativeId: initiative.id };
}

/**
 * Format a ServiceError into an MCP-compatible error response.
 */
export function formatMcpError(error: unknown): {
  code: number;
  message: string;
  data?: unknown;
} {
  if (error instanceof ServiceError) {
    const codeMap: Record<typeof error.code, number> = {
      NOT_FOUND: -32001,
      CONFLICT: -32002,
      VALIDATION: -32003,
      INVARIANT_VIOLATION: -32004,
    };

    return {
      code: codeMap[error.code] || -32000,
      message: error.message,
      data: error.details,
    };
  }

  if (error instanceof Error) {
    return {
      code: -32000,
      message: error.message,
    };
  }

  return {
    code: -32000,
    message: String(error),
  };
}

/**
 * Build a successful MCP tool result.
 */
export function buildToolResult<T>(content: T): {
  content: Array<{ type: "text"; text: string }>;
} {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(content, null, 2),
      },
    ],
  };
}

/**
 * Check if a string is a valid UUID v4.
 */
function isUuid(value: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}
