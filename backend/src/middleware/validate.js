import ApiError from '../utils/ApiError.js';

/**
 * Zod validation middleware.
 *
 * Takes a Zod schema and validates req.body, req.params, and/or req.query.
 * On success, replaces them with parsed (cleaned/transformed) data.
 * On failure, throws a 400 ApiError with field-level error details.
 *
 * HOW TO USE:
 *
 * 1. Define a schema in your module's validation file:
 *
 *    // auth.validation.js
 *    import { z } from 'zod';
 *
 *    export const registerSchema = z.object({
 *      body: z.object({
 *        firstName: z.string().min(2, 'First name must be at least 2 characters'),
 *        email: z.string().email('Invalid email address'),
 *        password: z.string().min(8, 'Password must be at least 8 characters'),
 *      }),
 *    });
 *
 * 2. Use it in your routes:
 *
 *    router.post('/register', validate(registerSchema), register);
 *
 * 3. If validation fails, the client gets:
 *    {
 *      success: false,
 *      statusCode: 400,
 *      message: "Validation failed",
 *      errors: [
 *        { field: "email", message: "Invalid email address" },
 *        { field: "password", message: "Password must be at least 8 characters" }
 *      ]
 *    }
 */

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    params: req.params,
    query: req.query,
  });

  if (!result.success) {
    // Transform Zod errors into our standard format
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),  // e.g. "body.email" → tells client which field
      message: issue.message,
    }));

    throw ApiError.badRequest('Validation failed', errors);
  }

  // Replace req data with parsed (cleaned) values
  // This means Zod's transforms and defaults are applied
  if (result.data.body) req.body = result.data.body;
  if (result.data.params) req.params = result.data.params;
  // Express 5 makes req.query a getter-only property, so plain assignment
  // throws — redefine it on the request object instead.
  if (result.data.query) {
    Object.defineProperty(req, 'query', {
      value: result.data.query,
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }

  next();
};

export default validate;
