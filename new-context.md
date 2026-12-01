# Master Project Brief: Production-Ready MERN E-Commerce Platform

## 1. Project Objective

Build a complete, production-oriented, Shopify-inspired e-commerce platform using the MERN stack.

The application must include a premium customer-facing storefront, a comprehensive admin dashboard, product and variant management, inventory, secure authentication, checkout, payment processing, order management, shipping tracking, customer accounts, and operational tools.

The application must be modular, secure, maintainable, testable, scalable, and suitable for real-world deployment.

**First deliverable: Create a detailed `Plan.md` before implementing the application.**

Do not begin full implementation until the plan, architecture, data models, security decisions, API contracts, and implementation phases have been documented.

## 2. Core Technology Stack

### Frontend
- React with Vite
- React Router
- Tailwind CSS
- Ant Design for admin dashboard components and selected complex UI elements
- TanStack Query for server-state management
- Zustand or Redux Toolkit only where justified
- React Hook Form
- Zod for client-side validation
- Axios or a consistently implemented fetch client
- Lucide React for icons

### Backend
- Node.js LTS
- Express.js
- MongoDB with Mongoose
- REST API with versioning: `/api/v1`
- Zod for request validation
- Centralized error handling
- Structured logging with Pino

### Authentication and Security
- Short-lived access JWT stored in memory where appropriate
- Refresh tokens stored in `HttpOnly`, `Secure`, appropriately configured `SameSite` cookies
- Refresh-token rotation and revocation
- Argon2id or another appropriately configured password-hashing algorithm
- Role-based access control (RBAC)
- CSRF protection appropriate to the cookie authentication design
- Helmet security headers
- Rate limiting and login abuse protection
- Strict CORS allowlist
- Server-side authorization on every protected operation

### Payments
- Razorpay for online payments
- Cash on Delivery (COD)
- Configurable advance payment for COD orders, initially ₹100
- The COD advance amount must be configurable through validated server-side settings, not hardcoded throughout the codebase.

### Development and Quality
- ES6+ JavaScript syntax
- Prefer TypeScript for frontend and backend if project setup permits
- ESLint and Prettier
- Vitest for unit testing
- Supertest for API integration tests
- Playwright for end-to-end tests
- Git and GitHub
- CI/CD pipeline
- Docker support where appropriate

Before choosing package versions, verify current stable releases, Node.js compatibility, peer dependencies, security advisories, and maintenance status. Pin compatible versions and commit the lockfile.

Avoid deprecated packages, unnecessary dependencies, and overlapping libraries.

## 3. Required Deliverable: Plan.md

Create a comprehensive root-level `Plan.md` containing:

1. Project overview and scope
2. Functional and non-functional requirements
3. System architecture and request lifecycle
4. Technology stack and package justification
5. Dependency and version-selection policy
6. Complete frontend and backend folder structure
7. Database schemas and relationships
8. API endpoint inventory
9. Authentication and authorization design
10. Payment and COD advance workflows
11. Inventory and order lifecycle
12. Admin dashboard modules
13. Customer storefront pages
14. UI/UX and responsive design guidelines
15. Security threat model and mitigations
16. Testing strategy and acceptance criteria
17. Logging, monitoring, backup and recovery
18. Environment configuration
19. Deployment architecture and CI/CD
20. Implementation phases and dependencies
21. Definition of Done for every module
22. Risks, assumptions and future enhancements

Also create, where useful:
- `ARCHITECTURE.md`
- `API.md`
- `SECURITY.md`
- `.env.example`
- `README.md`

Do not place actual secrets in documentation or source control.

## 4. Customer-Facing Storefront Pages

Implement all pages with complete responsive layouts, loading states, empty states, error states, and realistic data integration.

### Public Pages
- Home page
- All products page
- Category listing page
- Subcategory listing page
- Product details page
- Search results page
- Search suggestions
- Collection pages
- Offers and sale pages
- About page
- Contact page
- FAQ page
- Shipping policy
- Return and refund policy
- Privacy policy
- Terms and conditions

### Shopping Experience
- Shopping cart page
- Slide-out side cart/drawer
- Cart quantity controls
- Variant selection by size, color and other configurable attributes
- Wishlist
- Coupon application
- Shipping fee calculation
- Tax calculation
- Stock availability validation
- Recently viewed products
- Related and recommended products

### Checkout
- Guest checkout
- Authenticated checkout
- Address selection and management
- Delivery and shipping information
- Order summary
- Coupon and discount calculation
- Razorpay checkout
- COD checkout with configurable advance payment
- Payment-pending and payment-failure handling
- Order confirmation page
- Retry payment flow

### Customer Account
- Registration
- Login and logout
- Forgot-password and reset-password flow
- Email verification
- Profile management
- Address book
- Wishlist
- My orders
- Order details
- Order history
- Order tracking
- Cancellation requests
- Return and refund requests
- Password and session management

Protect customer data so a customer can never view another customer's addresses, orders or account details.

## 5. Admin Dashboard

Create a protected admin dashboard with role-based access.

### Dashboard Overview
- Total sales
- Orders and revenue
- Average order value
- Pending and fulfilled orders
- Low-stock products
- Recent orders
- Date-range filtering
- Charts backed by real database data

### Product Management
- Create, read, update and archive products
- Product title, description and slug
- Product images and gallery
- SEO title and meta description
- Product status: draft, active and archived
- Regular price and sale price
- SKU and barcode where applicable
- Product weight and dimensions
- Tax classification
- Category and subcategory assignment
- Tags and collections
- Related products
- Search and pagination
- Bulk operations with authorization and audit logs

### Category Management
- Create, edit and archive categories
- Nested categories
- Category images and descriptions
- Unique slugs
- Category-level SEO
- Product counts
- Prevention of invalid parent-child relationships

### Variant Management
- Multiple option types, such as size, color and material
- Variant-specific SKU
- Variant-specific price and sale price
- Variant-specific inventory
- Variant-specific images
- Variant availability
- Unique option combinations
- Barcode, weight and dimensions where applicable

For example, a T-shirt may have Black/S, Black/M, White/S and White/M variants. Each combination must be independently identifiable and stock-managed.

### Inventory
- Stock adjustments
- Stock movement history
- Low-stock alerts
- Inventory reservation during checkout where appropriate
- Reservation expiry and release
- Prevention of overselling
- Atomic inventory updates
- Manual adjustment reasons and audit records

### Order Management
- View and search orders
- Filter by date, status, payment method and payment status
- Order details and customer details
- Payment status
- Fulfillment status
- Shipment and tracking details
- Cancellation and refund workflows
- Order notes
- Order status history
- Printable invoice
- Configurable shipping providers

### Additional Admin Modules
- Customer management
- Coupons and discounts
- Shipping zones and shipping rules
- Tax settings
- Homepage banners and content blocks
- Collections
- Reviews and moderation
- Return and refund management
- Razorpay transaction records
- COD advance settings
- Notification templates
- Staff users and permissions
- Audit logs
- Store settings
- SEO settings
- Reports and CSV exports

Every administrative mutation must be authorized and validated on the backend.

## 6. Payment Architecture

### Razorpay Online Payments

Implement a secure payment lifecycle:

1. Validate the cart and product prices on the server.
2. Validate stock availability.
3. Calculate discounts, taxes and shipping on the server.
4. Create a pending order or checkout record.
5. Create a Razorpay order on the backend.
6. Return only the required public checkout details to the frontend.
7. Open Razorpay Checkout.
8. Send the payment result to the backend.
9. Verify the Razorpay payment signature on the server.
10. Verify webhook signatures using the raw request body.
11. Process successful, failed and delayed payment events safely.
12. Prevent duplicate processing using idempotency and unique payment-event identifiers.
13. Confirm the order only when the required server-side payment checks succeed.
14. Update inventory and order status according to the documented transaction strategy.
15. Notify the customer after confirmed state changes.

Never trust a frontend success callback as proof of payment.

Never store Razorpay secret keys in frontend code.

Design for duplicate, delayed and out-of-order webhook delivery.

### COD with Configurable Advance

Initial default: ₹100 advance payment.

Support:
- Configurable advance amount
- Full COD orders if the business permits them
- Advance payment through Razorpay
- Remaining balance payable on delivery
- Clear breakdown of advance paid and balance due
- Payment and order status reconciliation
- Failed or abandoned advance payments
- Prevention of duplicate orders and payments

Define whether the advance is fixed or conditional on order value. Make this configurable and document the default policy.

Validate that the advance does not exceed the payable order total.

If the order is cancelled or returned, handle advance refunds according to the configured refund policy and applicable law.

Do not mark an advance-paid order as fully paid.

## 7. Order Tracking and Fulfillment

Define a consistent order lifecycle, for example:

- Pending payment
- Confirmed
- Processing
- Packed
- Shipped
- Out for delivery
- Delivered
- Cancellation requested
- Cancelled
- Return requested
- Returned
- Refund pending
- Refunded

Define allowed transitions and enforce them on the backend.

Support:
- Shipment provider
- Tracking number
- Tracking URL
- Tracking events
- Estimated delivery date when available
- Customer-facing order timeline
- Manual tracking updates
- Future shipping API integration

Do not fabricate real-time tracking data. Clearly distinguish manually entered tracking information from carrier-supplied events.

## 8. Database Design

Document schemas, validation, indexes, references and lifecycle rules for:

- User
- Address
- Role and permissions
- Product
- Product variant
- Category
- Collection
- Inventory
- Inventory movement
- Cart
- Wishlist
- Coupon
- Order
- Order item
- Payment
- Refund
- Shipment
- Review
- Store settings
- Audit log
- Notification
- Idempotency record, where required

Order items must preserve historical product titles, SKUs, selected variants, prices, quantities, discounts and applicable tax information.

Calculate totals on the server. Never trust submitted client-side prices.

Use MongoDB transactions only where supported by the deployment topology and required for correctness. Document transaction boundaries and compensating workflows.

Use appropriate indexes for slugs, SKUs, order numbers, user lookups, status filters and frequently queried fields.

## 9. Security Requirements

Create a dedicated threat model and security checklist.

Include:
- HttpOnly, Secure and appropriately configured SameSite cookies
- Short-lived access tokens
- Refresh-token rotation and revocation
- Secure logout and session invalidation
- Password hashing with Argon2id
- Password reset tokens that are random, expiring and single-use
- Email verification
- RBAC and least privilege
- CSRF protection for cookie-authenticated state-changing requests
- CORS allowlisting
- Helmet
- Login, registration and password-reset rate limiting
- Input validation and normalization
- Protection against NoSQL injection
- Output encoding and XSS prevention
- Server-side ownership checks
- File-upload MIME, size and content validation
- Secure image storage
- SSRF protection if remote URL imports are supported
- Secrets management
- Dependency vulnerability scanning
- Audit logging for sensitive actions
- Payment signature verification
- Webhook replay and duplicate-event protection
- Safe error responses without stack traces or secrets
- Protection against mass assignment
- Sensitive-field redaction in logs
- Database backup and restoration procedures
- Secure production configuration

Do not store passwords, raw refresh tokens, payment secrets or sensitive personal information in logs.

Document the limitations of JWT revocation and the selected session strategy.

## 10. Frontend Design System

Create a premium, clean, Shopify-inspired shopping experience.

Use:
- Mobile-first responsive layouts
- Consistent typography and spacing
- Reusable design tokens
- Product cards and responsive grids
- Sticky header where appropriate
- Desktop navigation and mobile drawer
- Product image gallery and zoom
- Variant selectors
- Side cart
- Checkout progress indicators
- Toasts and confirmation dialogs
- Skeleton loaders
- Empty states and error boundaries
- Accessible form controls
- Keyboard navigation
- Accessible focus states
- Optimized images and responsive image sizes

Use Tailwind CSS for layout, styling and design tokens. Use Ant Design selectively for complex components, particularly in the admin dashboard.

Avoid conflicting global CSS and duplicate component libraries. Maintain consistent visual design across both systems.

Build a reusable component library rather than duplicating page-specific implementations.

## 11. Recommended Folder Structure

Use a modular monolith initially.

### Frontend

client/
- src/
  - app/
    - router/
    - providers/
    - query/
  - assets/
  - components/
    - ui/
    - layout/
    - forms/
    - feedback/
  - features/
    - auth/
    - home/
    - catalog/
    - categories/
    - product/
    - cart/
    - checkout/
    - wishlist/
    - account/
    - orders/
    - tracking/
    - reviews/
  - admin/
    - dashboard/
    - products/
    - categories/
    - variants/
    - inventory/
    - orders/
    - customers/
    - payments/
    - shipping/
    - coupons/
    - reports/
    - settings/
    - users/
  - hooks/
  - lib/
  - services/
  - store/
  - utils/
  - styles/
  - main.jsx
  - App.jsx

### Backend

server/
- src/
  - config/
  - database/
  - middleware/
  - modules/
    - auth/
    - users/
    - addresses/
    - products/
    - variants/
    - categories/
    - collections/
    - inventory/
    - carts/
    - wishlists/
    - coupons/
    - checkout/
    - orders/
    - payments/
    - refunds/
    - shipments/
    - reviews/
    - notifications/
    - admin/
    - audit/
    - settings/
  - routes/
  - services/
  - jobs/
  - utils/
  - validators/
  - app.js
  - server.js

Each backend module should use clear separation between:
- Routes
- Controllers
- Services
- Repositories where justified
- Models
- Validators
- Module-specific tests

Shared code must have explicit ownership. Avoid circular imports, oversized controllers and unnecessary abstraction layers.

## 12. API Standards

Use RESTful, versioned endpoints.

Examples:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/products`
- `GET /api/v1/products/:slug`
- `GET /api/v1/categories`
- `GET /api/v1/cart`
- `POST /api/v1/checkout`
- `POST /api/v1/payments/razorpay/order`
- `POST /api/v1/payments/razorpay/verify`
- `POST /api/v1/payments/razorpay/webhook`
- `GET /api/v1/orders`
- `GET /api/v1/orders/:orderId`
- `GET /api/v1/orders/:orderId/tracking`
- `GET /api/v1/admin/products`
- `POST /api/v1/admin/products`
- `PATCH /api/v1/admin/products/:id`
- `GET /api/v1/admin/orders`

Produce a complete endpoint matrix in `API.md`, including request and response schemas, authentication, authorization, validation, status codes and error cases.

Use consistent pagination, filtering, sorting and response formats.

## 13. Testing Strategy

Include:
- Unit tests for calculations and business rules
- API integration tests
- Authentication and authorization tests
- Product variant tests
- Inventory concurrency tests
- Cart and checkout tests
- Razorpay signature-verification tests
- Webhook idempotency tests
- COD advance calculation tests
- Order-state transition tests
- Customer data isolation tests
- File-upload validation tests
- End-to-end storefront tests
- Admin dashboard tests
- Mobile responsive checks
- Accessibility checks
- Dependency security scans

Test invalid inputs, duplicate requests, expired sessions, failed payments, insufficient stock, cancelled orders and unauthorized access.

Never use real payment credentials or real customer data in automated tests.

## 14. Performance and Reliability

Document and implement where justified:
- Database indexing and query optimization
- Server-side pagination
- CDN and image optimization
- Lazy loading and code splitting
- Caching with explicit invalidation rules
- Background jobs for notifications and non-critical processing
- Retry policies with bounded attempts
- Graceful shutdown
- Health and readiness endpoints
- Structured logs
- Error monitoring
- Performance monitoring
- Database backups and tested recovery
- Connection pooling and resource limits

Do not introduce Redis, queues or microservices without a documented requirement and operational justification.

## 15. Deployment and Environment Management

Document local development, staging and production environments.

Include:
- Separate frontend and backend environment configurations
- MongoDB connection settings
- Cookie and CORS configuration
- Razorpay public key and secret configuration
- Webhook secret configuration
- Email provider configuration
- Image storage configuration
- Logging and monitoring settings
- Environment-variable validation at startup
- `.env.example` without real credentials
- `.gitignore`
- CI checks for linting, tests and build
- Database migration or data-change procedures
- Deployment rollback plan
- Backup and restore procedure
- Domain and HTTPS setup

Do not assume a specific hosting provider until deployment requirements are confirmed.

## 16. Implementation Phases

### Phase 0: Planning
Create `Plan.md`, architecture documentation, API contracts, schema definitions, threat model and acceptance criteria.

### Phase 1: Foundation
Initialize repositories or workspace, configure tooling, establish environments, connect MongoDB and implement health checks and error handling.

### Phase 2: Authentication and Authorization
Implement registration, login, refresh, logout, password reset, email verification, sessions and RBAC.

### Phase 3: Catalog and Admin
Implement categories, products, variants, image management and inventory.

### Phase 4: Storefront
Implement homepage, search, category pages, product details, responsive navigation and reusable UI components.

### Phase 5: Cart and Checkout
Implement cart persistence, price calculations, coupons, addresses, shipping and checkout validation.

### Phase 6: Payments
Implement Razorpay, COD advance configuration, webhook verification, payment reconciliation and idempotency.

### Phase 7: Orders and Tracking
Implement order lifecycle, admin fulfillment, shipment tracking, cancellation and refund workflows.

### Phase 8: Customer Account
Implement profile, addresses, wishlist, order history, order details and customer tracking.

### Phase 9: Remaining Admin Features
Implement reports, settings, reviews, coupons, notifications and audit logs.

### Phase 10: Quality and Security
Complete automated testing, security review, accessibility checks, performance profiling and failure testing.

### Phase 11: Deployment
Deploy staging, validate production configuration, test payment workflows, establish backups and monitoring, and release using a documented rollback plan.

## 17. AI Coding Agent Rules

- Read `Plan.md` before starting implementation.
- Work in small, independently testable phases.
- Complete and verify one phase before moving to the next.
- Do not generate the entire application in one massive response.
- Do not silently change architecture or technology decisions.
- Never invent successful API calls, payment results, tracking events or database records.
- Do not leave required features as fake implementations or permanent TODOs.
- Use mock services only in clearly separated development and testing environments.
- Never hardcode credentials or trust client-supplied prices, roles or payment status.
- Write tests for critical business logic and security boundaries.
- Run linting, tests and production builds after each relevant phase.
- Fix existing errors before adding unrelated functionality.
- Document setup commands, migrations, environment variables and verification steps.
- Report completed work, changed files, test results, known limitations and the next phase.
- Ask before making significant irreversible changes or introducing additional infrastructure.

## 18. Definition of Done

A module is complete only when:
- Its UI and backend integration work.
- Request validation and authorization are implemented.
- Loading, empty, success and error states exist.
- Relevant tests pass.
- Security-sensitive paths have negative tests.
- No secrets are committed.
- No critical placeholder implementation remains.
- Documentation is updated.
- The feature works in the documented environment.

## Final Instruction

Start by producing a detailed, internally consistent `Plan.md` and the supporting architecture documents.

Review the plan for missing requirements, conflicting decisions, security gaps, payment edge cases and unrealistic assumptions.

Do not start coding the complete platform until the plan is ready. Once approved, implement the application phase by phase, maintaining production-quality standards throughout.