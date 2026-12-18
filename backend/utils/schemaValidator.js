import Ajv from 'ajv';

// Strict non-mutating Ajv instance: never coerces types, injects defaults, or strips fields.
const ajv = new Ajv({
  allErrors: true,
  strict: false,
  validateSchema: true,
  coerceTypes: false,
  useDefaults: false,
  removeAdditional: false,
});

/**
 * Parses and compiles a user-supplied JSON Schema safely without mutating it.
 */
export function parseAndValidateSchema(rawSchema) {
  if (rawSchema === undefined || rawSchema === null) {
    return { schema: null, validate: null, error: null };
  }

  let schemaObj = rawSchema;

  if (typeof rawSchema === 'string') {
    const trimmed = rawSchema.trim();
    if (!trimmed) {
      return { schema: null, validate: null, error: null };
    }
    try {
      schemaObj = JSON.parse(trimmed);
    } catch {
      return {
        schema: null,
        validate: null,
        error: 'Response JSON Schema is not valid JSON syntax.',
      };
    }
  }

  if (
    typeof schemaObj !== 'object' ||
    schemaObj === null ||
    Array.isArray(schemaObj)
  ) {
    return {
      schema: null,
      validate: null,
      error: 'Response JSON Schema must be a JSON object (e.g., { "type": "object", ... }).',
    };
  }

  try {
    const validate = ajv.compile(schemaObj);
    return { schema: schemaObj, validate, error: null };
  } catch (err) {
    return {
      schema: null,
      validate: null,
      error: `Invalid JSON Schema: ${err.message}`,
    };
  }
}

function getValueAtPointer(root, instancePath) {
  if (!instancePath) return root;
  const parts = instancePath
    .split('/')
    .slice(1)
    .map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));

  let current = root;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}

function describeType(val) {
  if (val === null) return 'null';
  if (Array.isArray(val)) return 'array';
  return typeof val;
}

function formatAjvError(err, rootData) {
  const pathLabel = err.instancePath || '(root)';

  if (err.keyword === 'required' && err.params?.missingProperty) {
    return `Missing required field "${err.params.missingProperty}" at ${pathLabel}`;
  }

  if (err.keyword === 'type' && err.params?.type) {
    const actual = getValueAtPointer(rootData, err.instancePath);
    return `Field "${pathLabel}" must be ${err.params.type}, received ${describeType(actual)}`;
  }

  if (err.keyword === 'enum' && Array.isArray(err.params?.allowedValues)) {
    return `Field "${pathLabel}" must be one of [${err.params.allowedValues.join(', ')}]`;
  }

  if (err.keyword === 'additionalProperties' && err.params?.additionalProperty) {
    return `Unexpected field "${err.params.additionalProperty}" at ${pathLabel}`;
  }

  return `${pathLabel} ${err.message || 'failed schema rule'}`.trim();
}

/**
 * Validates an execution result's response body against an attached JSON Schema.
 */
export function validateResponseAgainstSchema(rawSchema, executionResult) {
  const compiled = parseAndValidateSchema(rawSchema);

  if (compiled.error) {
    return {
      checked: true,
      valid: false,
      summary: compiled.error.slice(0, 500),
      errors: [compiled.error],
    };
  }

  if (!compiled.schema || !compiled.validate) {
    return {
      checked: false,
      valid: null,
      summary: '',
      errors: [],
    };
  }

  if (!executionResult || !executionResult.isJson) {
    const msg =
      'Expected a JSON response body for schema validation, but received non-JSON content.';
    return {
      checked: true,
      valid: false,
      summary: msg,
      errors: [msg],
    };
  }

  const valid = compiled.validate(executionResult.body);
  if (valid) {
    return {
      checked: true,
      valid: true,
      summary: 'JSON response matched schema contract.',
      errors: [],
    };
  }

  const rawErrors = compiled.validate.errors || [];
  const errors = rawErrors
    .slice(0, 12)
    .map((err) => formatAjvError(err, executionResult.body));

  const summary = errors.slice(0, 3).join('; ').slice(0, 500);

  return {
    checked: true,
    valid: false,
    summary: summary || 'Response body failed JSON Schema validation.',
    errors,
  };
}
