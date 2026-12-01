/**
 * Wraps an async controller so you never write try-catch in controllers.
 *
 * HOW IT WORKS:
 *   If the wrapped function throws (or its Promise rejects),
 *   asyncHandler catches it and passes it to Express's next(),
 *   which sends it to the global errorHandler middleware.
 *
 * WITHOUT asyncHandler (repetitive):
 *   const getProducts = async (req, res, next) => {
 *     try {
 *       const products = await productService.getAll();
 *       res.json(ApiResponse.ok(products));
 *     } catch (err) {
 *       next(err);
 *     }
 *   };
 *
 * WITH asyncHandler (clean):
 *   const getProducts = asyncHandler(async (req, res) => {
 *     const products = await productService.getAll();
 *     res.json(ApiResponse.ok(products));
 *   });
 *
 * NOTE: Express 5 handles async errors natively, but this wrapper
 * keeps the pattern explicit and works with Express 4 too.
 */

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;
