/**
 * Standard success response wrapper.
 *
 * Every controller uses this so the client always receives the
 * same JSON shape:
 *
 *   {
 *     success: true,
 *     statusCode: 200,
 *     message: "Products fetched",
 *     data: [ ... ]
 *   }
 *
 * @example
 *   res.status(200).json(ApiResponse.ok(products, 'Products fetched'));
 *   res.status(201).json(ApiResponse.created(user, 'User registered'));
 *   res.status(200).json(ApiResponse.ok(null, 'Deleted successfully'));
 */

class ApiResponse {
  constructor(statusCode, data, message = 'Success') {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }

  // ── Factory methods ─────────────────────────────────────────────

  /** 200 — Successful read/update/delete */
  static ok(data, message = 'Success') {
    return new ApiResponse(200, data, message);
  }

  /** 201 — Successful creation */
  static created(data, message = 'Created successfully') {
    return new ApiResponse(201, data, message);
  }

  /** 204 — Success with no content to return */
  static noContent(message = 'No content') {
    return new ApiResponse(204, null, message);
  }
}

export default ApiResponse;
