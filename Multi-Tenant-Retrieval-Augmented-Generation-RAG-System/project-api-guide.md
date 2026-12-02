# Project API Guide

Frontend implementation guide for the tenant-scoped Project APIs in the Multi-Tenant RAG System.

## Source files

- `app/api/projects.py` - route handlers
- `app/services/project_service.py` - business logic
- `app/schemas/project.py` - request/response schemas
- `app/models/project.py` - database model
- `app/dependencies.py` - auth and dependency resolution
- `app/main.py` - router registration and global error handling
- `app/api/auth.py` - login/token flow used by frontend

## Base URL and routing

- API base prefix: `/api/v1`
- Projects router prefix: `/projects`
- Effective project endpoints:
  - `POST /api/v1/projects/`
  - `GET /api/v1/projects/{project_id}`
  - `PATCH /api/v1/projects/{project_id}/rotate-key`

In development, the backend is typically served at `http://localhost:8000`, so the full create URL is:

```text
http://localhost:8000/api/v1/projects/
```

## Authentication

Project endpoints require an authenticated tenant user.

- Auth scheme: HTTP Bearer JWT
- Header: `Authorization: Bearer <access_token>`
- User must be active.
- User role must be `user` or `admin` (`require_tenant_user` dependency).
- Tenant is resolved from the authenticated user and must be active.

### Obtaining a token

Use the auth login endpoint:

`POST /api/v1/auth/login`

Request body:

```json
{
  "email": "user@example.com",
  "password": "password123",
  "tenant_identifier": "acme"
}
```

`tenant_identifier` is optional and can be a tenant subdomain or tenant ID, depending on auth service resolution.

Successful response shape:

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": { "...": "UserResponse" },
  "tenant": { "...": "TenantResponse" }
}
```

Store `access_token` securely in the frontend auth layer and send it on every project API request.

## Data models

### ProjectCreate (request)

Defined in `app/schemas/project.py`.

| Field | Type | Required | Validation / Notes |
|---|---|---:|---|
| `name` | `string` | Yes | Min length 1, max length 255 |
| `description` | `string \| null` | No | Optional project description |

Example:

```json
{
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation"
}
```

### ProjectResponse (response)

Defined in `app/schemas/project.py`.

| Field | Type | Notes |
|---|---|---|
| `id` | `UUID` | Project ID |
| `name` | `string` | Project name |
| `description` | `string \| null` | Project description |
| `tenant_id` | `UUID` | Owning tenant; enforced by backend isolation |
| `owner_id` | `UUID \| null` | User who created/owns the project; nullable in schema/model |
| `publishable_key` | `string` | Public project key for SDK/client identification. Format: `pk_live_<token>` |
| `is_active` | `boolean` | Project active flag |
| `created_at` | `datetime` | ISO 8601 timestamp |
| `updated_at` | `datetime` | ISO 8601 timestamp |

Example:

```json
{
  "id": "9f3d1b6d-2d7e-4d6a-bf2e-8d9c1df6d4d1",
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation",
  "tenant_id": "3a6f6b3e-0e2b-4f5e-9d4e-8b2e6d4c1a11",
  "owner_id": "5f6b7c8d-1234-4abc-9def-0123456789ab",
  "publishable_key": "pk_live_...",
  "is_active": true,
  "created_at": "2026-12-02T10:15:30.123456",
  "updated_at": "2026-12-02T10:15:30.123456"
}
```

## Endpoints

### 1. Create project

Creates a new project in the authenticated user's tenant.

- **Method:** `POST`
- **Path:** `/api/v1/projects/`
- **Auth:** Required (`Bearer` token, active tenant user)
- **Success status:** `201 Created`

#### Request body

`ProjectCreate`

```json
{
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation"
}
```

#### Success response

`ProjectResponse`

```json
{
  "id": "9f3d1b6d-2d7e-4d6a-bf2e-8d9c1df6d4d1",
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation",
  "tenant_id": "3a6f6b3e-0e2b-4f5e-9d4e-8b2e6d4c1a11",
  "owner_id": "5f6b7c8d-1234-4abc-9def-0123456789ab",
  "publishable_key": "pk_live_...",
  "is_active": true,
  "created_at": "2026-12-02T10:15:30.123456",
  "updated_at": "2026-12-02T10:15:30.123456"
}
```

#### Error cases

| Status | When | Detail |
|---:|---|---|
| `400` | Duplicate project name in same tenant | `Project with name '<name>' already exists in this tenant` |
| `401` | Missing/invalid auth credentials | `Authorization header missing` or `Invalid authentication credentials` |
| `403` | User lacks tenant user role / inactive tenant | `Tenant user role required` or `Tenant is not active` |
| `422` | Request body validation failure | FastAPI validation error payload |
| `500` | Unexpected server/key generation failure | `Failed to create project` or `Failed to generate a unique publishable key` |

#### Frontend notes

- Trim and validate `name` before submit; backend requires `min_length=1`.
- Handle duplicate-name `400` as a field-level error on the project name input.
- After creation, display the `publishable_key` carefully. It is intended for SDK/client identification; treat it as project configuration data.

### 2. Get project info

Fetches a project by ID. Access is tenant-scoped.

- **Method:** `GET`
- **Path:** `/api/v1/projects/{project_id}`
- **Auth:** Required (`Bearer` token, active tenant user)
- **Success status:** `200 OK`

#### Path parameter

| Param | Type | Required | Notes |
|---|---|---:|---|
| `project_id` | `string` (UUID) | Yes | Must be a valid UUID. Invalid format returns `400`. |

#### Success response

`ProjectResponse`

```json
{
  "id": "9f3d1b6d-2d7e-4d6a-bf2e-8d9c1df6d4d1",
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation",
  "tenant_id": "3a6f6b3e-0e2b-4f5e-9d4e-8b2e6d4c1a11",
  "owner_id": "5f6b7c8d-1234-4abc-9def-0123456789ab",
  "publishable_key": "pk_live_...",
  "is_active": true,
  "created_at": "2026-12-02T10:15:30.123456",
  "updated_at": "2026-12-02T10:15:30.123456"
}
```

#### Error cases

| Status | When | Detail |
|---:|---|---|
| `400` | `project_id` is not a UUID | `Invalid project ID format` |
| `401` | Missing/invalid auth credentials | Auth error detail |
| `403` | User/tenant not authorized or inactive | Permission/tenant error detail |
| `404` | Project not found in current tenant | `Project not found` |
| `500` | Unexpected server error | `Failed to get project info` |

#### Frontend notes

- `404` is also used for tenant-isolation misses. Do not distinguish "exists in another tenant" from "does not exist"; the backend intentionally hides that.
- Validate UUID format client-side before calling the API for better UX, but still handle server `400`.

### 3. Rotate project publishable key

Invalidates the current publishable key and generates a new one.

- **Method:** `PATCH`
- **Path:** `/api/v1/projects/{project_id}/rotate-key`
- **Auth:** Required (`Bearer` token, active tenant user)
- **Success status:** `200 OK`
- **Request body:** None

#### Path parameter

| Param | Type | Required | Notes |
|---|---|---:|---|
| `project_id` | `string` (UUID) | Yes | Must be a valid UUID. |

#### Success response

`ProjectResponse` with updated `publishable_key` and `updated_at`.

```json
{
  "id": "9f3d1b6d-2d7e-4d6a-bf2e-8d9c1df6d4d1",
  "name": "Customer Support Bot",
  "description": "RAG project for support documentation",
  "tenant_id": "3a6f6b3e-0e2b-4f5e-9d4e-8b2e6d4c1a11",
  "owner_id": "5f6b7c8d-1234-4abc-9def-0123456789ab",
  "publishable_key": "pk_live_new_generated_key...",
  "is_active": true,
  "created_at": "2026-12-02T10:15:30.123456",
  "updated_at": "2026-12-02T10:20:00.000000"
}
```

#### Error cases

| Status | When | Detail |
|---:|---|---|
| `400` | `project_id` is not a UUID | `Invalid project ID format` |
| `401` | Missing/invalid auth credentials | Auth error detail |
| `403` | User/tenant not authorized or inactive | Permission/tenant error detail |
| `404` | Project not found in current tenant | `Project not found` |
| `500` | Unexpected server/key generation failure | `Failed to rotate project publishable key` or `Failed to generate a unique publishable key` |

#### Frontend notes

- This is a destructive/invalidation action for SDK clients using the old key. Require explicit confirmation in the UI.
- After success, immediately refresh the displayed key and any copy-to-clipboard state.
- Consider showing a warning: "Existing integrations using the old publishable key will stop working until updated."

## Error response format

The app registers a custom HTTP exception handler in `app/main.py` that returns:

```json
{
  "detail": "Error message",
  "status_code": 400
}
```

Validation errors from FastAPI/Pydantic typically return `422` with FastAPI's default validation structure:

```json
{
  "detail": [
    {
      "loc": ["body", "name"],
      "msg": "Field required",
      "type": "missing"
    }
  ]
}
```

Frontend error handling should support both shapes: `detail` as string and `detail` as an array of validation items.

## Publishable key usage

The project `publishable_key` is used by SDK/public client flows. The backend resolves it via `X-Publishable-Key` header (`get_sdk_project` dependency). This is different from user JWT auth.

- **Dashboard/frontend management APIs:** use `Authorization: Bearer <jwt>`.
- **SDK/project-key APIs:** use `X-Publishable-Key: <pk_live_...>` where applicable.

Do not substitute publishable keys for JWTs on project management endpoints.

## Frontend implementation checklist

- **Auth**: Implement login, store JWT, attach `Authorization: Bearer` header through an API client interceptor.
- **Project create form**: Fields for `name` (required) and `description` (optional). Disable submit while request is pending.
- **Project detail view**: Load by `project_id`, display metadata and publishable key. Provide copy button for key.
- **Key rotation**: Add confirm dialog, call PATCH rotate endpoint, update local state with returned project.
- **Tenant isolation awareness**: Treat 404 as inaccessible/not found. Do not expose cross-tenant assumptions in UI.
- **Error UX**: Map `400` duplicate name to form; `401` to re-auth/login; `403` to permission/inactive tenant message; `404` to not-found state; `422` to field validation.
- **UUID handling**: Use UUID-safe route params and client-side validation.

## Current API gaps / constraints

These are not implemented in the current project routes and should be planned separately if needed by frontend:

- No `GET /api/v1/projects/` list endpoint.
- No project update endpoint for name/description.
- No project delete/archive endpoint.
- No pagination/filtering for projects.
- No dedicated endpoint to fetch project by publishable key for dashboard use; publishable key lookup exists as an internal/service dependency for SDK auth.

If the frontend needs a project picker or dashboard list, the backend will need a list endpoint added first.
