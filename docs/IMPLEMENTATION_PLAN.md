
# IMPLEMENTATION PLAN

**Project:** Fashion E-Commerce Web Application
**Version:** 1.0
**Status:** Completed & Deployed (December 2026)

---

## 1. Project Overview

This document defines the implementation strategy, development phases, task priorities, dependencies, and completion criteria for the Fashion E-Commerce Web Application.

The project will be developed incrementally to ensure that essential functionality is completed before advanced features are implemented.

The development process will prioritize:

1. Meeting the Framework Programming assignment requirements.
2. Building a functional and secure e-commerce application.
3. Maintaining clean architecture and consistent API contracts.
4. Ensuring backend functionality is properly tested.
5. Making the application understandable and demonstrable by the developer.

AI agents may assist with development, code generation, debugging, and testing. However, all generated code must be reviewed and understood by the developer.

**AI is used as a development tool, and the Admin Studio also provides an optional client-side AI Cutout (`@imgly/background-removal`) executed entirely in the admin browser to produce transparent WebP assets without paid APIs.**

---

## 2. Development Principles

The implementation will follow these principles:

### 2.1 Incremental Development

Develop the application in small, manageable phases. Each phase must be validated before moving to dependent phases.

### 2.2 Backend-First with Parallel Frontend Development

Establish the database schema, backend architecture, and API contracts first.

Frontend development can proceed in parallel once the required API contracts and mock data are available.

### 2.3 API Contract Consistency

The frontend and backend must follow `API_SPECIFICATION.md`.

Any changes to endpoints, request structures, response structures, or business rules must be reflected in the API documentation.

### 2.4 Business Logic Integrity

Critical business rules must be enforced by the backend, not merely by frontend validation.

Examples include:

- Product stock validation.
- Price verification during checkout.
- User authorization.
- Order status transitions.
- Refund eligibility.
- Inventory reservation and restoration.

### 2.5 Testing Before Completion

Every important feature must have appropriate tests before being considered complete.

---

## 3. Priority Classification

Development tasks are divided into three priority levels.

| Priority         | Description                                         | Implementation Rule       |
| ---------------- | --------------------------------------------------- | ------------------------- |
| P0 - Essential   | Assignment requirements and application foundations | Must be completed         |
| P1 - Core        | Main e-commerce business functionality              | Complete after P0         |
| P2 - Enhancement | Advanced features and visual refinements            | Implement after P0 and P1 |

### P0 - Essential Features

- Project setup and configuration.
- Database schema and Prisma integration.
- User registration and login.
- JWT authentication and refresh token.
- Role-based authorization.
- RESTful CRUD operations.
- Product image upload and validation.
- Product search, filtering, and pagination.
- Email notifications.
- Backend E2E testing.
- Backend test coverage of at least 70%.

### P1 - Core E-Commerce Features

- Product catalog and product details.
- Product variants (size and color).
- Inventory management.
- Customer addresses.
- Shopping cart.
- Wishlist.
- Checkout.
- Payment simulation.
- Order history and order management.
- Order status management.

### P2 - Enhancement Features

- Refund request and approval workflow.
- Product reviews and admin replies.
- Outfit collections.
- Admin dashboard and sales analytics.
- Advanced visual interactions.
- Liquid Blob Masking.
- Garment flip interaction and Side Drawer.
- Additional UI animations and refinements.

**Priority note:** Although refunds, reviews, and outfits are classified as P2 for scheduling flexibility, their requirements must remain documented. If time permits, they should be implemented after the essential and core workflows are stable.

---

## 4. Implementation Phases

### Phase 0 - Project Foundation

**Priority:** P0

**Objective:** Prepare the development environment and establish the project structure.

Tasks:

- Initialize the Git repository.
- Set up the frontend and backend projects.
- Configure TypeScript.
- Install and configure dependencies.
- Configure environment variables.
- Configure PostgreSQL connection.
- Configure Prisma.
- Establish frontend and backend folder structures.
- Configure Git ignore rules.
- Create development and testing environments.

Expected structure should follow `ARCHITECTURE.md`.

Deliverables:

- Functional frontend development environment.
- Functional NestJS backend.
- Working PostgreSQL connection.
- Prisma initialized.
- Environment configuration prepared.
- Initial Git repository committed.

**Completion Criteria:**

- Frontend can run successfully.
- Backend can run successfully.
- Backend can connect to PostgreSQL.
- Prisma can communicate with the database.
- Both applications follow the documented architecture.

---

### Phase 1 - Database Implementation

**Priority:** P0

**Objective:** Implement the database schema based on `DATABASE.md`.

Tasks:

1. Define Prisma models and enums.
2. Establish entity relationships.
3. Configure primary keys and foreign keys.
4. Configure unique constraints and indexes.
5. Implement database migrations.
6. Implement seed data.
7. Prepare initial Admin account.
8. Seed product categories and subcategories.
9. Seed sample products, variants, and outfits.

Important entities include:

- User
- Address
- Category
- Subcategory
- Product
- ProductVariant
- ProductImage
- InventoryMovement
- Order
- OrderItem
- Payment
- Refund
- Review
- ReviewReply
- Outfit
- OutfitItem
- PasswordResetToken

Deliverables:

- Complete Prisma schema.
- Initial database migration.
- Seed script.
- Database populated with development data.

**Completion Criteria:**

- Database migrations execute successfully.
- Relationships work correctly.
- Seed data is inserted successfully.
- Prisma Client can access the database.
- Schema matches `DATABASE.md`.

---

### Phase 2 - Backend Foundation and Authentication

**Priority:** P0

**Objective:** Establish the NestJS backend foundation and implement secure authentication.

Tasks:

1. Configure global API prefix `/api/v1`.
2. Configure global validation pipes.
3. Configure exception handling.
4. Configure CORS.
5. Implement authentication module.
6. Implement user registration.
7. Implement user login.
8. Implement password hashing.
9. Implement JWT access tokens.
10. Implement refresh token mechanism.
11. Implement logout.
12. Implement password reset.
13. Implement authentication guards.
14. Implement role-based authorization.
15. Implement current-user endpoint.

Roles:

- CUSTOMER
- ADMIN

Deliverables:

- Authentication module.
- Authorization guards.
- User module.
- Authentication API endpoints.
- Authentication tests.

**Completion Criteria:**

- Users can register and log in.
- Passwords are securely hashed.
- JWT authentication works.
- Refresh token flow works.
- Protected endpoints reject unauthenticated requests.
- Role restrictions are enforced.
- Invalid requests return appropriate HTTP status codes.

---

### Phase 3 - Product Catalog and Inventory Backend

**Priority:** P0 + P1

**Objective:** Implement product management, image upload, product discovery, and inventory management.

Tasks:

1. Implement product CRUD.
2. Implement product status management:
   - DRAFT
   - ACTIVE
   - ARCHIVED
3. Implement product variants.
4. Implement size and color attributes.
5. Implement variant-level stock management.
6. Implement product image upload.
7. Implement image validation.
8. Implement primary image selection.
9. Implement image reordering.
10. Implement product search.
11. Implement category and subcategory filtering.
12. Implement price filtering.
13. Implement availability filtering.
14. Implement product sorting.
15. Implement pagination.
16. Implement low-stock detection.
17. Implement inventory adjustment.

Important rules:

- Only Admin can manage products.
- Categories and subcategories are maintained through seed data or controlled database operations, not Admin CRUD interfaces.
- Product images are stored in local server storage.
- Product and variant inventory must be validated by the backend.
- Low-stock variants are those with fewer than 5 available units.
- Product deletion must preserve historical order references. Archiving should be preferred over physical deletion.

Deliverables:

- Product module.
- Inventory module.
- File upload functionality.
- Product discovery API.
- Product management API.

**Completion Criteria:**

- Admin can create, read, update, and archive products.
- Products support multiple images.
- Products support size and color variants.
- Search, filtering, sorting, and pagination work.
- Invalid image uploads are rejected.
- Inventory calculations are consistent.

---

### Phase 4 - Customer Shopping Experience

**Priority:** P1

**Objective:** Implement the main customer shopping experience.

Tasks:

1. Implement product listing pages.
2. Implement product detail pages.
3. Implement category navigation.
4. Implement product variant selection.
5. Implement shopping cart using Local Storage.
6. Implement wishlist using Local Storage.
7. Implement cart quantity updates.
8. Implement cart item selection.
9. Implement cart item removal.
10. Implement wishlist item management.
11. Implement customer address CRUD.
12. Implement default address selection.
13. Separate Local Storage data by authenticated user identity.

Important rules:

- Cart and wishlist data are stored in Local Storage.
- Cart and wishlist must be separated between different customer accounts.
- Local Storage is not a trusted source for price or inventory.
- The backend must validate product prices and stock during checkout.
- Out-of-stock products cannot be selected for purchase.

Deliverables:

- Customer shopping interface.
- Cart functionality.
- Wishlist functionality.
- Address management interface.

**Completion Criteria:**

- Customers can browse products.
- Customers can select product variants.
- Customers can add, update, and remove cart items.
- Customers can manage wishlist items.
- Customers can manage shipping addresses.
- Different customer accounts cannot access each other's shopping data.

---

### Phase 5 - Checkout, Payment, and Order Management

**Priority:** P1

**Objective:** Implement the complete purchase workflow.

Tasks:

1. Implement checkout validation.
2. Implement latest-price verification.
3. Implement stock validation.
4. Implement stock reservation.
5. Implement order creation.
6. Implement order item price snapshots.
7. Implement shipping address snapshots.
8. Implement one-hour stock reservation expiration.
9. Implement payment records.
10. Implement Bank Transfer simulation.
11. Implement E-Wallet simulation.
12. Implement simulated successful payment.
13. Implement customer order history.
14. Implement customer order details.
15. Implement order cancellation.
16. Implement Admin order management.
17. Implement order status updates.
18. Implement payment countdown and expiration handling.

Order lifecycle:

`PENDING → PAID → PROCESSING → SHIPPED → DELIVERED`

Additional statuses:

- CANCELLED
- EXPIRED

Important rules:

- One order can contain multiple order items.
- One order uses one shipping address.
- Product prices must be stored as snapshots in order items.
- Stock reservation expires after one hour.
- Expired unpaid orders must release reserved inventory.
- Customers must approve updated prices before checkout.
- Payment is simulated and does not connect to a real payment gateway.
- Customers can cancel orders before PROCESSING.
- Paid cancellations must initiate the refund process instead of incorrectly releasing already-consumed reserved stock.

Deliverables:

- Checkout module.
- Order module.
- Payment module.
- Order management interface.
- Payment simulation interface.

**Completion Criteria:**

- Customers can complete the checkout workflow.
- Backend validates prices and inventory.
- Orders are created correctly.
- Stock reservation and expiration work.
- Simulated payment updates order and payment status correctly.
- Admin can manage order statuses.
- Customers can view their order history.

---

### Phase 6 - Email Notifications

**Priority:** P0

**Objective:** Implement email notifications for relevant application events.

Tasks:

1. Configure Nodemailer.
2. Configure development email testing.
3. Implement welcome email.
4. Implement order confirmation email.
5. Implement password reset email.
6. Implement email templates.
7. Handle email delivery errors.

Email events:

| Event                     | Recipient |
| ------------------------- | --------- |
| Successful registration   | Customer  |
| Successful order creation | Customer  |
| Password reset request    | Customer  |

Additional order status notifications may be implemented if time permits.

Deliverables:

- Email service.
- Email templates.
- Email event integration.

**Completion Criteria:**

- Required email events trigger correctly.
- Email templates contain relevant information.
- Email failures do not corrupt order or authentication operations.
- Development email delivery can be tested.

---

### Phase 7 - Advanced Features

**Priority:** P2

**Objective:** Implement additional e-commerce features after the essential shopping workflow is stable.

#### 7.1 Refund Management

Tasks:

- Customer refund request.
- Refund eligibility validation.
- Admin refund approval.
- Admin refund rejection.
- Refund status management.
- Inventory restoration after approved refunds.

Important rules:

- Refund requests are allowed for eligible orders before DELIVERED.
- Refund approval must restore stock exactly once.
- Rejected refunds must not restore stock.
- Inventory movements must be recorded.

#### 7.2 Product Reviews

Tasks:

- Display product reviews.
- Submit ratings and comments.
- Edit existing reviews.
- Delete reviews.
- Admin review moderation.
- Admin replies.

Important rules:

- Only customers with DELIVERED order items can review purchased items.
- Rating must be between 1 and 5.
- One review is allowed per purchased order item.
- Editing a review must not create a duplicate.

#### 7.3 Outfit Collections

Tasks:

- Display outfit collections.
- Display outfit details.
- Implement Admin outfit CRUD.
- Associate products with outfits.

Important rules:

- One outfit can contain a maximum of four products.
- A product can belong to multiple outfits.

#### 7.4 Admin Dashboard

Tasks:

- Display sales summary.
- Display order statistics.
- Display best-selling products.
- Display low-stock variants.
- Display recent orders.

Important rules:

- Best-selling products are ranked by units sold.
- Low-stock detection follows the inventory rules defined in the database documentation.

**Completion Criteria:**

- Each implemented feature follows its documented business rules.
- Admin-only actions are protected.
- Customer data is isolated.
- Critical business operations are tested.

---

### Phase 8 - Frontend Integration and UI/UX Refinement

**Priority:** P1 + P2

**Objective:** Integrate frontend interfaces with backend APIs and refine the user experience.

Tasks:

1. Configure React Router.
2. Configure TanStack Query.
3. Configure global application state where necessary.
4. Implement authentication state management.
5. Implement protected routes.
6. Integrate product APIs.
7. Integrate cart and wishlist functionality.
8. Integrate checkout and order APIs.
9. Integrate Admin management pages.
10. Implement responsive layouts.
11. Implement loading states.
12. Implement empty states.
13. Implement error states.
14. Implement success notifications.
15. Refine animations and visual interactions.

Visual requirements:

- Liquid Blob Masking homepage.
- No CTA on the homepage visual showcase.
- Category navigation.
- Hanging garment flip interaction.
- Side Drawer for product details.
- Product variant selection inside the Side Drawer.
- Responsive customer and Admin interfaces.

**Completion Criteria:**

- Frontend communicates with the backend successfully.
- Important user workflows work without mock data.
- API errors are handled properly.
- UI works on desktop and mobile layouts.
- Visual interactions do not interfere with core functionality.

---

### Phase 9 - Testing and Quality Assurance

**Priority:** P0

**Objective:** Validate backend functionality, security, and application workflows.

Testing tools:

- Jest
- Supertest
- @nestjs/testing

Tasks:

1. Configure testing environment.
2. Configure test database.
3. Implement unit tests for critical services.
4. Implement backend E2E tests.
5. Test authentication.
6. Test authorization.
7. Test CRUD operations.
8. Test image uploads.
9. Test search and filtering.
10. Test pagination.
11. Test checkout.
12. Test payment simulation.
13. Test inventory reservation.
14. Test order expiration.
15. Test cancellation and refund workflows.
16. Test validation and error responses.
17. Generate test coverage report.

Required test scenarios:

| Test Area                           | Expected Result                   |
| ----------------------------------- | --------------------------------- |
| Valid registration                  | Success                           |
| Invalid registration                | Validation error                  |
| Valid login                         | JWT issued                        |
| Protected endpoint without token    | 401 Unauthorized                  |
| Admin endpoint accessed by Customer | 403 Forbidden                     |
| Valid product creation              | Success                           |
| Invalid image upload                | Rejected                          |
| Product search                      | Correct results                   |
| Product pagination                  | Correct page results              |
| Checkout with valid stock           | Order created                     |
| Checkout with insufficient stock    | Backend prevents invalid purchase |
| Expired unpaid order                | Reserved stock released           |
| Approved refund                     | Stock restored exactly once       |

**Completion Criteria:**

- At least one backend E2E test file exists.
- Critical API workflows are covered.
- Authentication and authorization are tested.
- Upload, CRUD, search, filtering, and pagination are tested.
- Backend test coverage reaches at least 70%.
- No critical business logic errors remain.

---

### Phase 10 - Final Validation and Delivery

**Priority:** P0

**Objective:** Prepare the application and required deliverables.

Tasks:

1. Review all implemented user stories.
2. Verify assignment requirements.
3. Run database migrations.
4. Verify seed data.
5. Test application from a clean environment.
6. Fix critical bugs.
7. Verify frontend and backend integration.
8. Prepare application demonstration data.
9. Prepare demonstration scenarios.
10. Record the project demonstration video.
11. Explain important source code sections.
12. Prepare the final repository.

Required deliverables:

- Complete source code.
- Project documentation.
- Demonstration video uploaded to YouTube as Unlisted.
- YouTube video link.

The demonstration video must:

- Show the developer's face clearly throughout the video.
- Demonstrate the implemented user stories.
- Explain the source code in sufficient detail.

**Completion Criteria:**

- Application runs successfully.
- Implemented user stories can be demonstrated.
- Required technical requirements are satisfied.
- Backend coverage requirement is met.
- Video demonstration is complete.
- Repository is ready for submission.

---

## 5. AI Agent Development Workflow

AI agents may be used to accelerate development, but tasks must be assigned with clear boundaries.

### 5.1 Agent Roles

| Agent              | Responsibility                                                            |
| ------------------ | ------------------------------------------------------------------------- |
| Orchestrator Agent | Coordinates tasks, reviews dependencies, and maintains consistency        |
| Backend Agent      | Implements NestJS modules, services, controllers, and API logic           |
| Database Agent     | Implements Prisma schema, migrations, seed scripts, and database queries  |
| Frontend Agent     | Implements React pages, components, state management, and API integration |
| QA Agent           | Creates tests, checks business logic, and identifies bugs                 |

The developer remains responsible for architecture decisions, code review, integration, and understanding the implementation.

### 5.2 Agent Collaboration Rules

1. The Orchestrator Agent must read the project documentation before assigning tasks.
2. Each agent must receive a clearly defined task.
3. Agents must not independently modify shared architecture or business rules.
4. Database schema changes must be communicated to Backend and Frontend agents when relevant.
5. API changes must be reflected in `API_SPECIFICATION.md`.
6. Agents must not overwrite another agent's work without coordination.
7. All code changes must be reviewed before integration.
8. Generated code must include an explanation of important logic.
9. Each completed task must include its verification results.

### 5.3 Recommended Task Execution

For each feature:

1. Orchestrator defines the task and acceptance criteria.
2. Database Agent implements required schema changes if necessary.
3. Backend Agent implements API and business logic.
4. Frontend Agent implements the corresponding interface.
5. QA Agent validates the implementation.
6. Developer reviews and approves the changes.
7. Changes are committed to Git.

Agents can work in parallel when tasks do not depend on unfinished code or conflicting files.

---

## 6. Git and Version Control Strategy

Use Git to track development progress and maintain stable versions.

Recommended branch structure:

- `main`: stable application version.
- `develop`: integrated development branch.
- `feature/*`: individual feature development.
- `fix/*`: bug fixes.

Recommended commit format:

- `feat:` new functionality.
- `fix:` bug fixes.
- `refactor:` code restructuring.
- `test:` test implementation.
- `docs:` documentation updates.
- `chore:` configuration and maintenance.

Example:

`feat(auth): implement JWT authentication`

`feat(products): add product image upload`

`test(orders): add checkout e2e tests`

---

## 7. Definition of Done

A task is considered complete only when:

- [ ] Implementation follows the documented architecture.
- [ ] Business rules are enforced correctly.
- [ ] Input validation is implemented.
- [ ] Authentication and authorization are applied where necessary.
- [ ] Error handling is implemented.
- [ ] Frontend and backend integration works where applicable.
- [ ] Relevant tests pass.
- [ ] No critical bugs remain.
- [ ] Code has been reviewed by the developer.
- [ ] Developer understands the important implementation details.
- [ ] Documentation is updated if the implementation changes an API or business rule.

---

## 8. Scope Management and Contingency

To prevent incomplete implementation, the following rules apply:

### 8.1 Essential Scope Protection

P0 features must not be sacrificed for visual enhancements or optional features.

### 8.2 Feature Reduction Strategy

If development takes longer than expected:

1. Complete authentication and authorization.
2. Complete product CRUD and image upload.
3. Complete search, filtering, and pagination.
4. Complete email notifications.
5. Complete the core shopping and order workflow.
6. Complete required backend tests and coverage.
7. Reduce advanced animations and optional features if necessary.

### 8.3 Features That Can Be Simplified

The following can be simplified without compromising the essential application:

- Advanced animation details.
- Complex dashboard visualizations.
- Advanced outfit interactions.
- Additional review moderation features.
- Non-essential email notifications.

Do not remove required technical features such as JWT authentication, file upload, email, CRUD, search/filter/pagination, and backend testing.

---

## 9. Final Success Criteria

The project is considered successfully implemented when:

1. The application runs as a complete web application.
2. Customers can browse products and complete the supported shopping workflow.
3. Admin can manage products, inventory, and orders.
4. Authentication and role-based authorization work correctly.
5. Product image upload works with server-side storage.
6. Search, filtering, and pagination work.
7. Email notifications work for required events.
8. Backend E2E tests are implemented.
9. Backend test coverage reaches at least 70%.
10. The application follows the documented architecture and database design.
11. The developer can explain the important source code and demonstrate the implemented user stories.
12. Required submission deliverables are prepared.

---

**End of Implementation Plan**
