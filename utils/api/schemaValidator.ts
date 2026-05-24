import { expect } from '@playwright/test';

/**
 * SchemaValidator — lightweight runtime schema checking for API responses.
 *
 * Why not Zod or Ajv?
 * → No extra dependencies. Playwright already runs in Node.
 *   This utility covers the common cases: required fields, types, enums.
 *   For complex schemas, swap in Zod — the interface stays the same.
 */

type FieldType = 'string' | 'number' | 'boolean' | 'object' | 'array';

interface FieldSchema {
  type: FieldType;
  required?: boolean;
  enum?: unknown[];
  minLength?: number;
  pattern?: RegExp;
}

type Schema = Record<string, FieldSchema>;

export function validateSchema(data: Record<string, unknown>, schema: Schema): void {
  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];

    // Required check
    if (rules.required !== false) {
      expect(value, `Schema: field '${field}' is required but missing`).toBeDefined();
      expect(value, `Schema: field '${field}' must not be null`).not.toBeNull();
    }

    if (value === undefined || value === null) continue;

    // Type check
    const actualType = Array.isArray(value) ? 'array' : typeof value;
    expect(actualType, `Schema: '${field}' expected type '${rules.type}', got '${actualType}'`)
      .toBe(rules.type);

    // Enum check
    if (rules.enum) {
      expect(rules.enum, `Schema: '${field}' value '${value}' not in allowed enum`)
        .toContain(value);
    }

    // String min length
    if (rules.type === 'string' && rules.minLength !== undefined) {
      expect((value as string).length,
        `Schema: '${field}' length ${(value as string).length} < minLength ${rules.minLength}`)
        .toBeGreaterThanOrEqual(rules.minLength);
    }

    // String pattern
    if (rules.type === 'string' && rules.pattern) {
      expect(rules.pattern.test(value as string),
        `Schema: '${field}' value '${value}' does not match pattern ${rules.pattern}`)
        .toBe(true);
    }
  }
}

// ─── Pre-defined schemas for TestMu entities ──────────────────────────────

export const Schemas = {
  user: {
    id: { type: 'string', required: true, minLength: 1 },
    email: { type: 'string', required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    role: { type: 'string', required: true, enum: ['admin', 'member', 'viewer'] },
    createdAt: { type: 'string', required: true },
  } satisfies Schema,

  suite: {
    id: { type: 'string', required: true },
    name: { type: 'string', required: true, minLength: 1 },
    status: { type: 'string', required: true, enum: ['draft', 'active', 'archived'] },
    testCount: { type: 'number', required: true },
    ownerId: { type: 'string', required: true },
    createdAt: { type: 'string', required: true },
  } satisfies Schema,

  authToken: {
    token: { type: 'string', required: true, minLength: 20 },
  } satisfies Schema,
};
