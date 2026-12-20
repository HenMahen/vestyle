
# API_SPECIFICATION.md

**Project:** Fashion E-Commerce Web Application
**Version:** 1.0
**Status:** Implemented Specification (December 2026)

> **Additional Implemented Endpoints (December 2026):**
> - `POST /api/v1/payments/midtrans/notification` — Midtrans Snap webhook handler (SHA-512 signature verification)
> - `POST /api/v1/payments/:id/midtrans-token` — Generate Midtrans Snap Sandbox token (`CUSTOMER`)
> - `POST /api/v1/payments/:id/sync-midtrans` — Manual/client-triggered sync with Midtrans Sandbox status (`CUSTOMER`)
> - `POST /api/v1/admin/dashboard/weekly-summary-email` — Send Weekly Sales Summary email to Admin (`ADMIN`)
**API Style:** RESTful API
**Base URL:** `/api/v1`
**Content Type:** `application/json`

---

## 1. Overview

This document defines the REST API contract for the Fashion E-Commerce application.

It describes:

- API endpoints.
- HTTP methods.
- Authentication and authorization requirements.
- Request parameters and payloads.
- Response structures.
- Error handling.
- Business validation rules.

The backend is built using NestJS and communicates with the frontend through HTTP requests and JSON responses.

### 1.1 User Roles

| Role     | Description                               |
| -------- | ----------------------------------------- |
| Guest    | Unauthenticated visitor                   |
| Customer | Registered user who can purchase products |
| Admin    | User who manages administrative features  |

### 1.2 API Conventions

| Convention     | Standard                     |
| -------------- | ---------------------------- |
| Base URL       | `/api/v1`                  |
| Data Format    | JSON                         |
| Authentication | JWT Access Token             |
| Refresh Token  | HttpOnly Cookie              |
| Date Format    | ISO 8601                     |
| Timezone       | UTC                          |
| ID Format      | UUID                         |
| Pagination     | Page-based                   |
| Error Format   | Standard JSON error response |

### 1.3 HTTP Methods

| Method | Purpose                          |
| ------ | -------------------------------- |
| GET    | Retrieve data                    |
| POST   | Create data or execute an action |
| PATCH  | Partially update data            |
| PUT    | Replace a resource, if required  |
| DELETE | Delete a resource                |

### 1.4 Health Check

| Method | Endpoint  | Access | Description                          |
| ------ | --------- | ------ | ------------------------------------ |
| GET    | `/health` | Public | Verify backend and PostgreSQL status |

---

## 2. Authentication

Authentication uses JWT access tokens and refresh tokens.

The access token is sent through the Authorization header:

```http
Authorization: Bearer <access_token>
```

The refresh token is stored in an HttpOnly Cookie.

### 2.1 Authentication Endpoints

| Method | Endpoint                  | Access         | Description                |
| ------ | ------------------------- | -------------- | -------------------------- |
| POST   | `/auth/register`        | Public         | Register a Customer        |
| POST   | `/auth/login`           | Public         | Login                      |
| POST   | `/auth/refresh`         | Refresh Cookie | Generate new access token  |
| POST   | `/auth/logout`          | Authenticated  | Logout                     |
| GET    | `/auth/me`              | Authenticated  | Retrieve current user      |
| POST   | `/auth/forgot-password` | Public         | Request password reset     |
| POST   | `/auth/reset-password`  | Public         | Reset password using token |

### 2.2 Register

`POST /auth/register`

Request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongPassword123"
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "CUSTOMER"
    }
  }
}
```

Business rules:

- Email must be unique.
- Password must satisfy password validation rules.
- Password must be hashed using Argon2.
- New public registrations receive the CUSTOMER role.
- ADMIN role must never be assignable through public registration.
- A welcome email is sent after successful registration.

### 2.3 Login

`POST /auth/login`

Request:

```json
{
  "email": "john@example.com",
  "password": "StrongPassword123"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "jwt-access-token",
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "CUSTOMER"
    }
  }
}
```

The backend also sets the refresh token through an HttpOnly Cookie.

Business rules:

- Invalid credentials return `401 Unauthorized`.
- Password comparison uses Argon2 verification.
- Access token has a short expiration time.
- Refresh token is stored as a hash in the database.
- Refresh token rotation is required.

### 2.4 Refresh Token

`POST /auth/refresh`

Request:

- No JSON body required.
- Refresh token is supplied through the HttpOnly Cookie.

Response `200 OK`:

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "new-jwt-access-token"
  }
}
```

The backend rotates the refresh token and updates the cookie.

Invalid, expired, or revoked refresh tokens return `401 Unauthorized`.

### 2.5 Logout

`POST /auth/logout`

Access: Authenticated.

Response `200 OK`:

```json
{
  "success": true,
  "message": "Logout successful",
  "data": null
}
```

Business rules:

- Revoke the current refresh token session.
- Clear the refresh token cookie.
- Invalidate the session on the backend.

### 2.6 Current User

`GET /auth/me`

Access: Authenticated.

Response `200 OK`:

```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "CUSTOMER"
  }
}
```

### 2.7 Forgot Password

`POST /auth/forgot-password`

Request:

```json
{
  "email": "john@example.com"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "If the account exists, a password reset link will be sent",
  "data": null
}
```

Business rules:

- Password reset token expires after 5 minutes.
- Reset tokens must be securely generated.
- Store only a hash of the reset token.
- Avoid revealing whether an email address is registered.
- Send the reset link through email.

### 2.8 Reset Password

`POST /auth/reset-password`

Request:

```json
{
  "token": "password-reset-token",
  "newPassword": "NewStrongPassword123"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Password reset successful",
  "data": null
}
```

The reset token must be valid, unused, and not expired.

---

## 3. User Profile

### 3.1 User Endpoints

| Method | Endpoint               | Access        | Description      |
| ------ | ---------------------- | ------------- | ---------------- |
| GET    | `/users/me`            | Authenticated | Retrieve profile |
| PATCH  | `/users/me`            | Authenticated | Update profile   |
| PATCH  | `/users/me/password`   | Authenticated | Change password  |

### 3.2 Retrieve Profile

`GET /users/me`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+6281288402910",
    "role": "CUSTOMER"
  }
}
```

### 3.3 Update Profile & Change Password

`PATCH /users/me`

Request:

```json
{
  "name": "John Updated",
  "phoneNumber": "+6281288402910"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "uuid",
    "name": "John Updated",
    "email": "john@example.com",
    "phoneNumber": "+6281288402910"
  }
}
```

`PATCH /users/me/password`

Request:

```json
{
  "currentPassword": "OldPassword123",
  "newPassword": "NewStrongPassword123"
}
```

Users cannot change their own role through this endpoint. Current password must be verified before updating.

---

## 4. Address Management

All address endpoints require Customer authentication.

| Method | Endpoint                   | Access   | Description             |
| ------ | -------------------------- | -------- | ----------------------- |
| POST   | `/addresses`             | Customer | Create address          |
| GET    | `/addresses`             | Customer | Retrieve addresses      |
| GET    | `/addresses/:id`         | Owner    | Retrieve address detail |
| PATCH  | `/addresses/:id`         | Owner    | Update address          |
| DELETE | `/addresses/:id`         | Owner    | Delete address          |
| PATCH  | `/addresses/:id/default` | Owner    | Set default address     |

### 4.1 Create Address

`POST /addresses`

Request:

```json
{
  "recipientName": "John Doe",
  "phone": "081234567890",
  "label": "Home",
  "addressLine": "Jl. Example No. 10",
  "city": "Surabaya",
  "province": "East Java",
  "postalCode": "60111",
  "isDefault": true
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Address created successfully",
  "data": {
    "id": "uuid",
    "recipientName": "John Doe",
    "label": "Home",
    "isDefault": true
  }
}
```

### 4.2 Retrieve Addresses

`GET /addresses`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Addresses retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "recipientName": "John Doe",
      "label": "Home",
      "city": "Surabaya",
      "isDefault": true
    }
  ]
}
```

### 4.3 Update, Delete & Set Default Address

`PATCH /addresses/:id` — Updates editable address fields (`label`, `recipientName`, `phone`, `addressLine`, `city`, `province`, `postalCode`) after validating ownership.

`DELETE /addresses/:id` — Deletes an address owned by the Customer (returning `200 OK` or `204 No Content`). Existing orders remain intact via address snapshots.

`PATCH /addresses/:id/default`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Default address updated successfully",
  "data": {
    "id": "uuid",
    "isDefault": true
  }
}
```

Business rules:

- Customers can only manage their own addresses.
- Only one address can be default per Customer.
- Setting a new default address must unset the previous default.
- Address ownership must be validated by the backend.

---

## 5. Product Catalog

Product catalog endpoints are primarily public.

### 5.0 Categories (Read-Only Reference)

| Method | Endpoint      | Access | Description                                       |
| ------ | ------------- | ------ | ------------------------------------------------- |
| GET    | `/categories` | Public | Retrieve seeded categories and subcategories tree |

> Categories (`Men`, `Women`) and subcategories (`Tops`, `Bottoms`, `Shoes`, `Accessories`) are seeded via database migrations/seed scripts and are read-only in Admin UI.

### 5.1 Product Endpoints

| Method | Endpoint                 | Access | Description                      |
| ------ | ------------------------ | ------ | -------------------------------- |
| GET    | `/products`            | Public | Retrieve products                |
| GET    | `/products/:id`        | Public | Retrieve product detail          |
| POST   | `/products`            | Admin  | Create product                   |
| PATCH  | `/products/:id`        | Admin  | Update product                   |
| PATCH  | `/products/:id/status` | Admin  | Change product status            |
| DELETE | `/products/:id`        | Admin  | Archive or safely delete product |

### 5.2 Product Listing

`GET /products`

Query parameters:

| Parameter         | Type   | Description                        |
| ----------------- | ------ | ---------------------------------- |
| `page`          | number | Current page                       |
| `limit`         | number | Items per page                     |
| `search`        | string | Search product name or description |
| `categoryId`    | UUID   | Filter by category                 |
| `subcategoryId` | UUID   | Filter by subcategory              |
| `minPrice`      | number | Minimum price                      |
| `maxPrice`      | number | Maximum price                      |
| `availability`  | string | Availability filter                |
| `sortBy`        | string | Sorting field                      |
| `sortOrder`     | string | ASC or DESC                        |

Example:

```http
GET /api/v1/products?page=1&limit=12&search=shirt&sortBy=price&sortOrder=ASC
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": "uuid",
      "name": "Basic Cotton Shirt",
      "slug": "basic-cotton-shirt",
      "description": "Comfortable cotton shirt",
      "price": 150000,
      "status": "ACTIVE",
      "images": [
        {
          "id": "uuid",
          "url": "/uploads/products/image-1.jpg",
          "isPrimary": true
        }
      ],
      "variants": [
        {
          "id": "uuid",
          "size": "M",
          "color": "White",
          "availableStock": 10
        }
      ]
    }
  ],
  "meta": {
    "page": 1,
    "limit": 12,
    "totalItems": 30,
    "totalPages": 3
  }
}
```

Business rules:

- Only ACTIVE products are visible publicly.
- DRAFT and ARCHIVED products must not appear in public product listing.
- Search, filtering, sorting, and pagination are performed by the backend.
- Sorting fields must use an allowlist.
- Frontend infinite scrolling requests 12 products per page.
- The backend must calculate available stock from inventory data.

### 5.3 Product Detail

`GET /products/:id`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Product retrieved successfully",
  "data": {
    "id": "uuid",
    "name": "Basic Cotton Shirt",
    "description": "Comfortable cotton shirt",
    "price": 150000,
    "status": "ACTIVE",
    "images": [],
    "variants": []
  }
}
```

### 5.4 Create Product

`POST /products`

Access: Admin.

Request:

```json
{
  "name": "Basic Cotton Shirt",
  "description": "Comfortable cotton shirt",
  "categoryId": "category-uuid",
  "subcategoryId": "subcategory-uuid",
  "price": 150000,
  "status": "DRAFT"
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "uuid",
    "name": "Basic Cotton Shirt",
    "status": "DRAFT"
  }
}
```

Product variants and images can be added through their respective endpoints or product management workflow.

Business rules:

- Product creation is restricted to Admin.
- Category and subcategory must exist.
- Price must be valid and non-negative.
- Product status must be valid.
- Product must not be publicly visible while DRAFT.

### 5.5 Update Product

`PATCH /products/:id`

Access: Admin.

Request:

```json
{
  "name": "Updated Cotton Shirt",
  "description": "Updated description",
  "price": 175000
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "id": "uuid",
    "name": "Updated Cotton Shirt",
    "price": 175000
  }
}
```

Existing order snapshots must not be modified when product information changes.

### 5.6 Update Product Status

`PATCH /products/:id/status`

Request:

```json
{
  "status": "ACTIVE"
}
```

Allowed statuses:

- DRAFT
- ACTIVE
- ARCHIVED

Response `200 OK`:

```json
{
  "success": true,
  "message": "Product status updated successfully",
  "data": {
    "id": "uuid",
    "status": "ACTIVE"
  }
}
```

### 5.7 Delete or Archive Product

`DELETE /products/:id`

Access: Admin.

Business rules:

- Products with historical order references must preserve transaction history.
- Prefer ARCHIVED status instead of physical deletion.
- Physical deletion is allowed only when database relationships and business rules permit it.
- Product deletion must not break historical order details or reviews.

---

## 6. Product Variants

Variants represent product combinations such as size and color.

### 6.1 Variant Endpoints

| Method | Endpoint                                     | Access | Description                      |
| ------ | -------------------------------------------- | ------ | -------------------------------- |
| POST   | `/products/:productId/variants`            | Admin  | Create variant                   |
| PATCH  | `/products/:productId/variants/:variantId` | Admin  | Update variant                   |
| DELETE | `/products/:productId/variants/:variantId` | Admin  | Disable or safely delete variant |

### 6.2 Create Variant

`POST /products/:productId/variants`

Request:

```json
{
  "size": "M",
  "color": "White",
  "stockOnHand": 20
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Variant created successfully",
  "data": {
    "id": "uuid",
    "productId": "uuid",
    "size": "M",
    "color": "White",
    "stockOnHand": 20,
    "stockReserved": 0,
    "availableStock": 20
  }
}
```

Business rules:

- Each variant belongs to one product.
- Stock must not be negative.
- Variant combinations must be unique per product.
- A default variant is used for products without size or color options.
- Variants referenced by transaction history must not be physically deleted without preserving historical references.

---

## 7. Product Images

### 7.1 Image Endpoints

| Method | Endpoint                                         | Access | Description           |
| ------ | ------------------------------------------------ | ------ | --------------------- |
| POST   | `/products/:productId/images`                  | Admin  | Upload product images |
| PATCH  | `/products/:productId/images/:imageId`         | Admin  | Update image metadata |
| DELETE | `/products/:productId/images/:imageId`         | Admin  | Delete image          |
| PATCH  | `/products/:productId/images/:imageId/primary` | Admin  | Set primary image     |
| PATCH  | `/products/:productId/images/reorder`          | Admin  | Reorder images        |

### 7.2 Upload Images

`POST /products/:productId/images`

Content-Type:

```http
multipart/form-data
```

Form fields:

| Field     | Type   | Description         |
| --------- | ------ | ------------------- |
| `files` | File[] | Product image files |

Response `201 Created`:

```json
{
  "success": true,
  "message": "Images uploaded successfully",
  "data": [
    {
      "id": "uuid",
      "url": "/uploads/products/image-1.jpg",
      "isPrimary": true
    }
  ]
}
```

Validation:

- Only allowed image formats.
- Maximum file size: 5 MB per file as an initial assumption.
- Multiple image upload is supported.
- File names must be unique.
- Uploaded file metadata must be stored in PostgreSQL.

### 7.3 Set Primary Image

`PATCH /products/:productId/images/:imageId/primary`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Primary image updated successfully",
  "data": {
    "id": "uuid",
    "isPrimary": true
  }
}
```

Only one primary image is allowed per product.

### 7.4 Reorder Images

`PATCH /products/:productId/images/reorder`

Request:

```json
{
  "imageIds": [
    "image-uuid-1",
    "image-uuid-2",
    "image-uuid-3"
  ]
}
```

The backend must validate that all supplied image IDs belong to the specified product.

---

## 8. Inventory Management

Inventory endpoints are restricted to Admin except for internal business operations triggered by checkout, payment, expiration, and refund workflows.

### 8.1 Inventory Endpoints

| Method | Endpoint                         | Access | Description                 |
| ------ | -------------------------------- | ------ | --------------------------- |
| GET    | `/inventory`                   | Admin  | Retrieve inventory          |
| GET    | `/inventory/low-stock`         | Admin  | Retrieve low-stock variants |
| GET    | `/inventory/:variantId`        | Admin  | Retrieve variant inventory  |
| PATCH  | `/inventory/:variantId/adjust` | Admin  | Adjust stock                |

### 8.2 Retrieve Inventory

`GET /inventory`

Query parameters:

- `page`
- `limit`
- `search`
- `lowStock`
- `productId`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Inventory retrieved successfully",
  "data": [
    {
      "variantId": "uuid",
      "productName": "Basic Cotton Shirt",
      "size": "M",
      "color": "White",
      "stockOnHand": 20,
      "stockReserved": 5,
      "availableStock": 15
    }
  ],
  "meta": {
    "page": 1,
    "limit": 12,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

### 8.3 Low Stock

`GET /inventory/low-stock`

A variant is considered low stock when:

```text
availableStock < 10
```

This threshold follows the current project requirement and can be configured later if necessary.

### 8.4 Adjust Inventory

`PATCH /inventory/:variantId/adjust`

Request:

```json
{
  "quantity": 10,
  "reason": "RESTOCK"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Inventory adjusted successfully",
  "data": {
    "variantId": "uuid",
    "stockOnHand": 30,
    "stockReserved": 5,
    "availableStock": 25
  }
}
```

Business rules:

- Only Admin can perform manual stock adjustment.
- Stock adjustment must be recorded in Inventory Movement.
- The backend must prevent negative stock.
- Reserved stock cannot be changed through ordinary stock adjustment.
- All stock-changing operations must use database transactions.

---

## 9. Cart and Wishlist

Cart and wishlist are stored in browser Local Storage.

There are no persistent cart or wishlist CRUD endpoints in the MVP.

The frontend manages:

- Adding products.
- Updating quantities.
- Removing products.
- Selecting products for checkout.
- Adding and removing wishlist items.

The frontend must separate Local Storage data by Customer identity.

The backend validates all product and variant information when checkout is submitted.

---

## 10. Orders and Checkout

### 10.1 Order Endpoints

| Method | Endpoint                     | Access      | Description                     |
| ------ | ---------------------------- | ----------- | ------------------------------- |
| POST   | `/orders`                  | Customer    | Create order and reserve stock  |
| GET    | `/orders/my-orders`        | Customer    | Retrieve Customer order history |
| GET    | `/orders/:id`              | Owner/Admin | Retrieve order detail           |
| PATCH  | `/orders/:id/cancel`       | Owner       | Cancel eligible order           |
| GET    | `/admin/orders`            | Admin       | Retrieve all orders             |
| PATCH  | `/admin/orders/:id/status` | Admin       | Update order status             |

### 10.2 Checkout

`POST /orders`

Request:

```json
{
  "addressId": "address-uuid",
  "paymentMethod": "BANK_TRANSFER",
  "items": [
    {
      "variantId": "variant-uuid",
      "quantity": 2
    },
    {
      "variantId": "another-variant-uuid",
      "quantity": 1
    }
  ]
}
```

Allowed payment methods:

- BANK_TRANSFER
- E_WALLET

Response `201 Created`:

```json
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "id": "order-uuid",
    "orderNumber": "ORD-2026-000001",
    "status": "UNPAID",
    "paymentStatus": "PENDING",
    "refundStatus": "NOT_REQUESTED",
    "subtotal": 450000,
    "shippingFee": 15000,
    "total": 465000,
    "reservationExpiresAt": "2026-11-24T01:00:00.000Z",
    "items": [
      {
        "variantId": "variant-uuid",
        "productName": "Basic Cotton Shirt",
        "quantity": 2,
        "unitPrice": 150000,
        "subtotal": 300000
      }
    ],
    "payment": {
      "id": "payment-uuid",
      "method": "BANK_TRANSFER",
      "status": "PENDING"
    }
  }
}
```

Note: `shippingFee: 0` is an illustrative response value only. The actual shipping fee remains a business decision and must be finalized before implementation.

Business rules:

1. Customer must be authenticated.
2. Address must belong to the Customer.
3. At least one item must be provided.
4. Product and variant must exist and be eligible for purchase.
5. Product must be ACTIVE.
6. Backend retrieves current prices from the database.
7. Backend validates stock availability.
8. Backend validates the submitted price confirmation when prices have changed.
9. Backend calculates subtotal, shipping fee, and total.
10. Backend creates the order and order item snapshots.
11. Backend reserves stock.
12. Backend creates a payment record.
13. Reservation expires one hour after order creation.
14. Checkout operations must be transactional.

The backend must not trust client-submitted prices or totals.

### 10.3 Price Change Handling

If the current product price differs from the price displayed when the Customer prepared the cart, the backend must return a price-change response before order creation.

Example:

```json
{
  "success": false,
  "message": "Product prices have changed",
  "statusCode": 409,
  "data": {
    "priceChanges": [
      {
        "variantId": "variant-uuid",
        "oldPrice": 150000,
        "newPrice": 175000
      }
    ]
  }
}
```

The Customer must review and approve the updated price before retrying checkout.

The exact confirmation mechanism can be implemented using a checkout confirmation token or an equivalent backend-validated mechanism.

### 10.4 Customer Order History

`GET /orders/my-orders`

Query parameters:

- `page`
- `limit`
- `status`
- `startDate`
- `endDate`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Orders retrieved successfully",
  "data": [
    {
      "id": "order-uuid",
      "orderNumber": "ORD-2026-000001",
      "status": "PENDING",
      "paymentStatus": "UNPAID",
      "total": 450000,
      "createdAt": "2026-11-24T00:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

### 10.5 Order Detail

`GET /orders/:id`

Access:

- Order owner.
- Admin.

Response includes:

- Order number.
- Customer information where permitted.
- Product snapshots.
- Quantity.
- Price.
- Shipping address snapshot.
- Payment details.
- Order status.
- Payment status.
- Reservation expiration when applicable.
- Order timeline.

Customer must not access another Customer's order.

### 10.6 Cancel Order

`PATCH /orders/:id/cancel`

Request:

```json
{
  "reason": "Changed my mind"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Order cancelled successfully",
  "data": {
    "id": "order-uuid",
    "status": "CANCELLED",
    "paymentStatus": "REFUND_PENDING"
  }
}
```

Business rules:

- Customer may cancel before Processing.
- Ownership must be validated.
- Cancellation must release reserved stock if applicable.
- Paid order cancellation requires a reason.
- Paid order cancellation creates the required refund workflow.
- Cancellation and stock release must be transactional.

### 10.7 Admin Order Management

`GET /admin/orders`

Query parameters:

- `page`
- `limit`
- `search`
- `status`
- `paymentStatus`
- `startDate`
- `endDate`

`PATCH /admin/orders/:id/status`

Request:

```json
{
  "status": "PROCESSING"
}
```

Allowed operational transitions must follow the order lifecycle.

Admin may update orders to the appropriate fulfillment statuses, including:

- PROCESSING
- SHIPPED
- DELIVERED

Invalid transitions must return `409 Conflict`.

---

## 11. Payments

Payment is simulated and does not connect to a real payment gateway.

### 11.1 Payment Endpoints

| Method | Endpoint                           | Access            | Description                 |
| ------ | ---------------------------------- | ----------------- | --------------------------- |
| GET    | `/payments/:id`                  | Order Owner/Admin | Retrieve payment            |
| POST   | `/payments/:id/simulate-success` | Order Owner       | Simulate successful payment |

### 11.2 Retrieve Payment

`GET /payments/:id`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Payment retrieved successfully",
  "data": {
    "id": "payment-uuid",
    "orderId": "order-uuid",
    "method": "BANK_TRANSFER",
    "status": "PENDING",
    "amount": 450000,
    "expiresAt": "2026-11-24T01:00:00.000Z"
  }
}
```

### 11.3 Simulate Successful Payment

`POST /payments/:id/simulate-success`

Request:

```json
{}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Payment completed successfully",
  "data": {
    "paymentId": "payment-uuid",
    "paymentStatus": "PAID",
    "orderId": "order-uuid",
    "orderStatus": "PAID"
  }
}
```

Business rules:

- Only the order owner can simulate payment.
- Payment must be PENDING.
- Payment must not be expired.
- Order must be eligible for payment.
- Payment must only be completed once.
- Reserved stock must be deducted exactly once.
- Payment, order, and inventory updates must be transactional.

The endpoint is strictly a development/MVP simulation. It must not be treated as proof of a real financial transaction.

---

## 12. Refunds

### 12.1 Refund Endpoints

| Method | Endpoint                       | Access      | Description                  |
| ------ | ------------------------------ | ----------- | ---------------------------- |
| POST   | `/refunds`                   | Customer    | Request refund               |
| GET    | `/refunds/my-refunds`        | Customer    | Retrieve own refunds         |
| GET    | `/refunds/:id`               | Owner/Admin | Retrieve refund detail       |
| GET    | `/admin/refunds`             | Admin       | Retrieve all refund requests |
| PATCH  | `/admin/refunds/:id/approve` | Admin       | Approve refund               |
| PATCH  | `/admin/refunds/:id/reject`  | Admin       | Reject refund                |

### 12.2 Request Refund

`POST /refunds`

Request:

```json
{
  "orderId": "order-uuid",
  "reason": "Product does not match the description"
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Refund request submitted successfully",
  "data": {
    "id": "refund-uuid",
    "orderId": "order-uuid",
    "status": "PENDING",
    "reason": "Product does not match the description"
  }
}
```

Business rules:

- Only eligible orders can be refunded.
- Refund must be requested by the order owner.
- Customer must provide a reason.
- Delivered orders are not eligible under the current business rules.
- Duplicate refund requests must be prevented.
- MVP assumes one full refund request per order.

### 12.3 Approve Refund

`PATCH /admin/refunds/:id/approve`

Request:

```json
{
  "adminNote": "Refund approved"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Refund approved successfully",
  "data": {
    "id": "refund-uuid",
    "status": "APPROVED",
    "orderId": "order-uuid"
  }
}
```

Business rules:

- Only Admin can approve.
- Only pending refund requests can be approved.
- Stock return must happen exactly once according to the approved business rule.
- Inventory movements must be recorded.
- Refund and related order status must be updated consistently.
- Approval must be transactional and idempotent.

### 12.4 Reject Refund

`PATCH /admin/refunds/:id/reject`

Request:

```json
{
  "adminNote": "Refund request does not meet requirements"
}
```

Response `200 OK`:

```json
{
  "success": true,
  "message": "Refund rejected successfully",
  "data": {
    "id": "refund-uuid",
    "status": "REJECTED"
  }
}
```

Rejected refunds must not trigger stock return.

---

## 13. Reviews

### 13.1 Review Endpoints

| Method | Endpoint                       | Access      | Description                    |
| ------ | ------------------------------ | ----------- | ------------------------------ |
| GET    | `/products/:productId/reviews` | Public      | Retrieve product reviews       |
| GET    | `/admin/reviews`               | Admin       | Retrieve all reviews to moderate |
| POST   | `/reviews`                     | Customer    | Create review                  |
| PATCH  | `/reviews/:id`                 | Owner       | Update review                  |
| DELETE | `/reviews/:id`                 | Owner/Admin | Delete review                  |
| POST   | `/reviews/:id/reply`           | Admin       | Reply to review                |
| PATCH  | `/reviews/:id/reply`           | Admin       | Update reply                   |
| DELETE | `/reviews/:id/reply`           | Admin       | Delete reply                   |

### 13.2 Retrieve Product Reviews

`GET /products/:productId/reviews`

Query parameters:

- `page`
- `limit`
- `rating`
- `sortBy`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Reviews retrieved successfully",
  "data": [
    {
      "id": "review-uuid",
      "customer": {
        "name": "John Doe"
      },
      "rating": 5,
      "comment": "Great quality!",
      "adminReply": null,
      "createdAt": "2026-11-24T00:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

### 13.3 Create Review

`POST /reviews`

Request:

```json
{
  "orderItemId": "order-item-uuid",
  "rating": 5,
  "comment": "Great quality!"
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Review created successfully",
  "data": {
    "id": "review-uuid",
    "rating": 5,
    "comment": "Great quality!"
  }
}
```

Business rules:

- Only delivered order items can be reviewed.
- Customer must own the order item.
- Rating must be between 1 and 5.
- Only one review is allowed per order item.
- Review can be edited without creating a duplicate.
- Review images are not supported in the MVP.

### 13.4 Admin Reply

`POST /reviews/:id/reply`

Request:

```json
{
  "comment": "Thank you for your feedback!"
}
```

Only one Admin reply is allowed per review.

---

## 14. Outfits

Outfits represent curated combinations of fashion products (editorial *Try the Look* sets, without bundle discounts).

### 14.1 Outfit Endpoints

| Method | Endpoint                    | Access | Description                          |
| ------ | --------------------------- | ------ | ------------------------------------ |
| GET    | `/outfits`                  | Public | Retrieve active outfits (filterable by `genderTag`) |
| GET    | `/outfits/:id`              | Public | Retrieve outfit detail & dynamic price |
| POST   | `/outfits`                  | Admin  | Create outfit                        |
| POST   | `/outfits/:id/cover-image`  | Admin  | Upload 1 editorial cover image       |
| PATCH  | `/outfits/:id`              | Admin  | Update outfit                        |
| DELETE | `/outfits/:id`              | Admin  | Delete outfit                        |

### 14.2 Create Outfit

`POST /outfits`

Request:

```json
{
  "name": "Casual Everyday Look",
  "description": "A casual everyday combination",
  "genderTag": "MEN",
  "status": "ACTIVE",
  "productIds": [
    "product-uuid-1",
    "product-uuid-2",
    "product-uuid-3"
  ]
}
```

Response `201 Created`:

```json
{
  "success": true,
  "message": "Outfit created successfully",
  "data": {
    "id": "outfit-uuid",
    "name": "Casual Everyday Look",
    "genderTag": "MEN",
    "status": "ACTIVE",
    "coverImageUrl": null,
    "totalPrice": 870000,
    "products": [
      {
        "id": "product-uuid-1",
        "name": "Basic Shirt",
        "price": 290000,
        "inStock": true
      }
    ]
  }
}
```

Business rules:

- Each outfit stores `name`, short `description`, `genderTag` (`MEN` / `WOMEN`), `status` (`DRAFT` / `ACTIVE` / `ARCHIVED`), and 1 editorial `coverImageUrl`.
- `totalPrice` is calculated dynamically from active constituent products (no bundle discount).
- Out-of-stock products remain visible inside the outfit with `inStock: false` so UI marks them `OUT OF STOCK`.
- One outfit can contain a maximum of four products.
- A product can belong to multiple outfits.
- Product associations must be validated.
- Outfit creation and product associations must be transactional.

---

## 15. Admin Dashboard, Customers & Settings

Dashboard, customer directory, and store settings endpoints are restricted to Admin.

### 15.1 Admin Endpoints

| Method | Endpoint                          | Access | Description                      |
| ------ | --------------------------------- | ------ | -------------------------------- |
| GET    | `/admin/dashboard/summary`        | Admin  | Retrieve summary metrics         |
| GET    | `/admin/dashboard/sales`          | Admin  | Retrieve sales trends            |
| GET    | `/admin/dashboard/top-products`   | Admin  | Retrieve best-selling products   |
| GET    | `/admin/dashboard/low-stock`      | Admin  | Retrieve low-stock variants      |
| GET    | `/admin/dashboard/orders`         | Admin  | Retrieve order status summary    |
| GET    | `/admin/customers`                | Admin  | Retrieve customer directory      |
| GET    | `/admin/customers/:id`            | Admin  | Retrieve customer detail & orders |
| GET    | `/admin/settings`                 | Admin  | Retrieve store settings          |
| PATCH  | `/admin/settings`                 | Admin  | Update store info & flat shipping |

### 15.2 Summary

`GET /admin/dashboard/summary`

Query parameter:

- `period`: daily, weekly, or monthly.

Response `200 OK`:

```json
{
  "success": true,
  "message": "Dashboard summary retrieved successfully",
  "data": {
    "totalRevenue": 15000000,
    "totalOrders": 120,
    "totalProductsSold": 240,
    "pendingOrders": 10,
    "processingOrders": 15,
    "shippedOrders": 20,
    "deliveredOrders": 70
  }
}
```

The values above are illustrative.

### 15.3 Sales Trends

`GET /admin/dashboard/sales`

Query parameters:

- `period`
- `startDate`
- `endDate`

Response `200 OK`:

```json
{
  "success": true,
  "message": "Sales data retrieved successfully",
  "data": [
    {
      "date": "2026-11-01",
      "revenue": 1500000,
      "orders": 12
    },
    {
      "date": "2026-11-02",
      "revenue": 2000000,
      "orders": 18
    }
  ]
}
```

### 15.4 Best-Selling Products

`GET /admin/dashboard/top-products`

Query parameters:

- `limit`
- `startDate`
- `endDate`

Best-selling products are ranked based on units sold, not revenue.

The exact definition of units sold must follow the finalized business rule for cancelled and refunded orders.

### 15.5 Low Stock

`GET /admin/dashboard/low-stock`

Returns product variants with available stock below five units.

---

## 16. Email Notifications

Email delivery is triggered by backend business events.

There are no public email-sending endpoints.

| Event              | Recipient       | Trigger                      |
| ------------------ | --------------- | ---------------------------- |
| Welcome Email      | Customer        | Successful registration      |
| Order Confirmation | Customer        | Order creation               |
| Password Reset     | Requesting User | Password reset request       |
| Order Update       | Customer        | Relevant order status update |

Email sending is handled internally by EmailModule using Nodemailer.

Email failure must not invalidate an already successful business transaction.

---

## 17. Standard Response Format

All API responses should follow a consistent response structure.

### 17.1 Success Response

```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

### 17.2 Paginated Response

```json
{
  "success": true,
  "message": "Data retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 12,
    "totalItems": 100,
    "totalPages": 9
  }
}
```

### 17.3 Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "statusCode": 400,
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### 17.4 HTTP Status Codes

| Code | Meaning               | Example                                    |
| ---- | --------------------- | ------------------------------------------ |
| 200  | OK                    | Successful retrieval or update             |
| 201  | Created               | Resource successfully created              |
| 204  | No Content            | Successful deletion without response body  |
| 400  | Bad Request           | Invalid request payload                    |
| 401  | Unauthorized          | Missing or invalid token                   |
| 403  | Forbidden             | Insufficient permissions                   |
| 404  | Not Found             | Resource does not exist                    |
| 409  | Conflict              | Duplicate data or invalid state transition |
| 413  | Payload Too Large     | Uploaded file exceeds limit                |
| 422  | Unprocessable Entity  | Semantically invalid input, if used        |
| 429  | Too Many Requests     | Rate limit exceeded                        |
| 500  | Internal Server Error | Unexpected server error                    |

---

## 18. API Security Rules

1. All protected endpoints must require valid authentication.
2. Admin-only endpoints must require Admin role.
3. Customer endpoints must validate resource ownership.
4. Passwords must never be returned in API responses.
5. Refresh tokens must be stored in HttpOnly cookies.
6. Refresh token rotation and revocation must be implemented.
7. DTO validation must be enabled globally.
8. File uploads must validate MIME type, file size, and actual file content where practical.
9. Database queries must use Prisma safely.
10. Sensitive information must not be exposed in error responses.
11. CORS must allow only trusted origins.
12. Cookie-based authentication endpoints must implement appropriate CSRF protection.
13. Login and password-reset endpoints should use rate limiting.
14. Price, inventory, payment, and refund status must be validated by the backend.

---

## 19. E2E Testing Requirements

The API must be tested through real HTTP requests using Jest, Supertest, and `@nestjs/testing`.

### 19.1 Authentication Tests

- Register with valid data.
- Register with duplicate email.
- Login with valid credentials.
- Login with invalid credentials.
- Access protected endpoint without token.
- Access Admin endpoint using Customer account.
- Refresh valid token.
- Reject expired or revoked refresh token.
- Logout and invalidate refresh session.

### 19.2 Product Tests

- Retrieve product listing.
- Retrieve product detail.
- Create product as Admin.
- Reject product creation as Customer.
- Search products.
- Filter products.
- Sort products.
- Test pagination.
- Upload valid image.
- Reject invalid image format.
- Reject oversized image.

### 19.3 Checkout Tests

- Successful checkout.
- Checkout with insufficient stock.
- Checkout with invalid address.
- Checkout with invalid variant.
- Checkout with inactive product.
- Checkout after price changes.
- Prevent concurrent overselling.
- Verify stock reservation.
- Verify reservation expiration.

### 19.4 Payment Tests

- Successful simulated payment.
- Reject payment after expiration.
- Reject duplicate payment.
- Reject payment by another Customer.
- Verify stock deduction exactly once.

### 19.5 Order and Refund Tests

- Retrieve own order history.
- Reject access to another Customer's order.
- Cancel eligible order.
- Reject cancellation after Processing.
- Request eligible refund.
- Reject duplicate refund.
- Approve refund as Admin.
- Reject refund as Customer.
- Reject refund request as Admin.
- Verify stock return exactly once.

### 19.6 Review Tests

- Create review for Delivered order item.
- Reject review for undelivered order item.
- Reject duplicate review.
- Reject review by non-owner.
- Update existing review.
- Create Admin reply.

### 19.7 Coverage

Backend test coverage must reach at least **70%**.

The highest testing priority should be:

- Authentication and authorization.
- Checkout.
- Inventory consistency.
- Payment processing.
- Order state transitions.
- Refund processing.

---

## 20. Implementation Notes and Open Decisions

The following items must be finalized before the corresponding implementation begins.

| Item                   | Current Assumption / Decision                                              | Status                            |
| ---------------------- | -------------------------------------------------------------------------- | --------------------------------- |
| API versioning         | `/api/v1`                                                                | Defined                           |
| Shipping fee           | Flat rate configured in Store Settings (default `15000` IDR)             | Defined                           |
| Discounts / Promos     | Not supported in MVP (no coupon codes, sales, or bundle discounts)        | Out of scope MVP                  |
| Refund model           | One full refund per order                                                  | MVP assumption                    |
| Refund stock return    | Exactly once after approval                                                | Defined by current business rules |
| Reservation expiration | One hour                                                                   | Defined                           |
| Low-stock threshold    | Available stock below 5                                                    | Defined                           |
| Product image size     | 5 MB per file                                                              | Defined                           |
| Pagination             | Page-based, default 12 for products                                        | Defined                           |
| Payment gateway        | Simulation only                                                            | Defined                           |
| Cart persistence       | Local Storage                                                              | Defined                           |
| Category management    | Developer/seed managed, read-only in Admin UI                              | Defined                           |
| Units sold             | Excludes `UNPAID`, `EXPIRED`, `CANCELLED`, and `REFUNDED` orders           | Defined                           |
| Order cancellation     | Customer may cancel before Processing                                      | Defined                           |
| Partial refunds        | Not supported in MVP                                                       | Assumption                        |

Important implementation rules:

- Do not silently change business rules defined in `USER_STORIES.md` or `DATABASE.md`.
- Do not invent additional endpoints without documenting them.
- If an endpoint requires a new database field or relationship, update `DATABASE.md` first.
- API response examples are illustrative contracts, not real data.
- Keep frontend and backend types consistent with this document.

---

## 21. Related Documentation

| Document                 | Description                       |
| ------------------------ | --------------------------------- |
| `USER_STORIES.md`      | Functional requirements           |
| `DATABASE.md`          | Database schema and relationships |
| `TECH_STACK.md`        | Technology choices                |
| `ARCHITECTURE.md`      | System architecture               |
| `API_SPECIFICATION.md` | REST API contracts                |

---

**End of Document**

**Version:** 1.0
**API Style:** RESTful API
**Base URL:** `/api/v1`
**Last Updated:** 2026-11-24
