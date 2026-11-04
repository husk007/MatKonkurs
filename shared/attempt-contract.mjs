import attemptSchema from './contracts/v1/attempt.schema.json' with { type: 'json' };
import rankingSchema from './contracts/v1/ranking-compatibility.schema.json' with { type: 'json' };

// Use the actual versioned wire schemas rather than a second, divergent field list.
// This is the strict v1 scalar/object subset used by Attempt and RankingCompatibility.
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const invalid = () => { throw new TypeError('Invalid Attempt v1 contract payload'); };

function matchesField(value, definition) {
  if (Object.hasOwn(definition, 'const') && value !== definition.const) return false;
  if (definition.enum && !definition.enum.includes(value)) return false;
  if (!definition.type) return true;
  const types = Array.isArray(definition.type) ? definition.type : [definition.type];
  const matches = types.some(type => {
    if (type === 'null') return value === null;
    if (type === 'integer') return Number.isSafeInteger(value);
    if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
    if (type === 'string') return typeof value === 'string';
    if (type === 'boolean') return typeof value === 'boolean';
    return false;
  });
  if (!matches) return false;
  if (typeof value === 'string') {
    if (definition.minLength !== undefined && value.length < definition.minLength) return false;
    if (definition.maxLength !== undefined && value.length > definition.maxLength) return false;
    if (definition.pattern && !new RegExp(definition.pattern).test(value)) return false;
    if (definition.format === 'date-time' &&
        (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
         !Number.isFinite(Date.parse(value)))) return false;
  }
  if (typeof value === 'number') {
    if (definition.minimum !== undefined && value < definition.minimum) return false;
    if (definition.maximum !== undefined && value > definition.maximum) return false;
  }
  return true;
}

function assertShape(value, schema) {
  if (!record(value)) invalid();
  const allowed = schema.properties;
  if (Object.keys(value).some(key => !Object.hasOwn(allowed, key)) ||
      schema.required.some(key => !Object.hasOwn(value, key))) invalid();
  for (const [key, field] of Object.entries(allowed)) {
    if (!Object.hasOwn(value, key)) continue;
    if (field.$ref) {
      if (field.$ref !== './ranking-compatibility.schema.json') invalid();
      assertShape(value[key], rankingSchema);
    } else if (!matchesField(value[key], field)) invalid();
  }
}

/** Validates a client-facing Attempt v1; contains no answer key or full questions. */
export function assertSharedAttemptV1(attempt) {
  assertShape(attempt, attemptSchema);
  return attempt;
}
