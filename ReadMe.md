# Blog/CMS API - Production Grade

A complete full-stack TypeScript application with authentication, role-based access control, and a blog/CMS backend.

## Features

- **JWT Authentication** with access and refresh tokens
- **Password Hashing** using bcryptjs
- **Role-Based Access Control** (Admin, Editor, User)
- **Permission System** for fine-grained access control
- **Soft Deletes** for data retention
- **Pagination, Filtering, Sorting** on all list endpoints
- **RESTful API** with proper HTTP status codes
- **PostgreSQL Relations** with proper indexing
- **Production-Ready** error handling and validation

## Quick Start

### Prerequisites

- Node.js 16+
- PostgreSQL 12+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Initialize database (creates tables)
npm run migrate

# Seed database with test data
npm run seed

# Start development server
npm run dev
```

### Environment Setup

Create `.env` file:

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/blog_cms
JWT_SECRET=your_jwt_secret_key_change_this
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_change_this
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
NODE_ENV=development
PORT=3000
```

## Database Schema

### Users Table

- `id` (PK) - Serial
- `email` - Unique, indexed
- `username` - Unique, indexed
- `password_hash` - Bcrypt hash
- `role_id` (FK) - References roles
- `is_active` - Boolean
- `last_login` - Timestamp
- `deleted_at` - Soft delete timestamp
- `created_at, updated_at` - Timestamps

### Roles Table

- `id` (PK) - Serial
- `name` - Unique (admin, editor, user)
- `description` - Text

### Permissions Table

- `id` (PK) - Serial
- `name` - Unique
- `description` - Text

### Role_Permissions (Junction)

- `role_id` (FK) - Composite PK
- `permission_id` (FK) - Composite PK

### Posts Table

- `id` (PK) - Serial
- `user_id` (FK) - References users
- `title` - Varchar
- `slug` - Unique, indexed, auto-generated
- `content` - Text
- `excerpt` - Varchar
- `status` - draft/published, indexed
- `published_at` - Timestamp
- `deleted_at` - Soft delete
- `created_at, updated_at` - Timestamps

### Comments Table

- `id` (PK) - Serial
- `post_id` (FK) - References posts
- `user_id` (FK) - References users
- `content` - Text
- `is_approved` - Boolean
- `deleted_at` - Soft delete
- `created_at, updated_at` - Timestamps

### Likes Table

- `id` (PK) - Serial
- `post_id` (FK) - References posts
- `user_id` (FK) - References users
- `created_at` - Timestamp
- Unique constraint on (post_id, user_id)

## API Endpoints

### Authentication Endpoints

#### Register

```
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "john_doe",
  "password": "SecurePass123!"
}

Response: 201
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "username": "john_doe",
    "role_id": 3,
    "is_active": true,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Login

```
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

Response: 200
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "username": "john_doe",
    "role_id": 3
  },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### Refresh Token

```
POST /api/auth/refresh
Content-Type: application/json

{
  "userId": 1,
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response: 200
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### Logout

```
POST /api/auth/logout
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response: 200
{
  "message": "Logged out successfully"
}
```

#### Get Current User

```
GET /api/auth/me
Authorization: Bearer <accessToken>

Response: 200
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "username": "john_doe",
    "role": {
      "id": 3,
      "name": "user",
      "description": "Regular user"
    }
  }
}
```

### User Endpoints

#### Get All Users (Paginated)

```
GET /api/users?page=1&limit=10

Response: 200
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

#### Get User by ID

```
GET /api/users/:id

Response: 200
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "username": "john_doe",
    "role_id": 3,
    "is_active": true,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Delete User (Soft Delete)

```
DELETE /api/users/:id
Authorization: Bearer <accessToken>

Response: 200
{
  "message": "User deleted successfully"
}
```

### Post Endpoints

#### Get Published Posts (Public)

```
GET /api/posts?page=1&limit=10&sortBy=published_at&sortOrder=DESC

Response: 200
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

#### Get Single Post

```
GET /api/posts/posts/:id

Response: 200
{
  "data": {
    "id": 1,
    "user_id": 2,
    "title": "My First Post",
    "slug": "my-first-post",
    "content": "Post content here...",
    "excerpt": "Short preview...",
    "status": "published",
    "published_at": "2024-01-01T00:00:00Z",
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z",
    "author": {
      "id": 2,
      "email": "author@example.com",
      "username": "author"
    },
    "comments_count": 5,
    "likes_count": 12
  }
}
```

#### Create Post

```
POST /api/posts
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "My First Post",
  "content": "This is the post content...",
  "excerpt": "Short preview...",
  "status": "draft"
}

Response: 201
{
  "data": {
    "id": 1,
    "user_id": 1,
    "title": "My First Post",
    "slug": "my-first-post",
    "content": "This is the post content...",
    "excerpt": "Short preview...",
    "status": "draft",
    "published_at": null,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Get User's Posts

```
GET /api/posts/user/:userId?page=1&limit=10&status=published

Response: 200
{
  "data": [...],
  "pagination": {...}
}
```

#### Update Post

```
PATCH /api/posts/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated content..."
}

Response: 200
{
  "data": {...}
}
```

#### Publish Post

```
POST /api/posts/:id/publish
Authorization: Bearer <accessToken>

Response: 200
{
  "data": {
    "id": 1,
    "status": "published",
    "published_at": "2024-01-01T12:00:00Z",
    ...
  }
}
```

#### Delete Post (Soft Delete)

```
DELETE /api/posts/:id
Authorization: Bearer <accessToken>

Response: 200
{
  "message": "Post deleted successfully"
}
```

### Comment Endpoints

#### Get Post Comments

```
GET /api/posts/:postId/comments?page=1&limit=10

Response: 200
{
  "data": [...],
  "pagination": {...}
}
```

#### Create Comment

```
POST /api/posts/:postId/comments
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "content": "Great post!"
}

Response: 201
{
  "data": {
    "id": 1,
    "post_id": 1,
    "user_id": 2,
    "content": "Great post!",
    "is_approved": false,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Delete Comment

```
DELETE /api/posts/:postId/comments/:commentId
Authorization: Bearer <accessToken>

Response: 200
{
  "message": "Comment deleted"
}
```

### Like Endpoints

#### Like Post

```
POST /api/posts/:postId/like
Authorization: Bearer <accessToken>

Response: 201
{
  "data": {
    "id": 1,
    "post_id": 1,
    "user_id": 2,
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Unlike Post

```
DELETE /api/posts/:postId/like
Authorization: Bearer <accessToken>

Response: 200
{
  "message": "Like removed"
}
```

## Test Users (After Seeding)

| Email              | Password      | Role   |
| ------------------ | ------------- | ------ |
| admin@example.com  | admin@123456  | Admin  |
| editor@example.com | editor@123456 | Editor |
| user@example.com   | user@123456   | User   |

## Key Concepts Learned

### Authentication Flows

- JWT access tokens (short-lived, 15 minutes)
- Refresh tokens (long-lived, 7 days)
- Token revocation on logout
- Secure password hashing with bcryptjs

### Database Relations

- One-to-Many: Users → Posts, Posts → Comments
- Many-to-Many: Roles ↔ Permissions
- Foreign key constraints with cascade delete
- Proper indexing for query optimization

### API Design

- RESTful principles with correct HTTP methods
- Pagination with offset/limit
- Soft deletes for data integrity
- Proper error handling and validation
- CORS and security headers (helmet)

### Clean Architecture

- Separation of concerns (routes, services, middleware)
- Reusable utility functions
- Type safety with TypeScript
- Middleware for cross-cutting concerns
- Connection pooling

## Production Deployment

1. Set strong JWT secrets in environment
2. Use environment-specific configs
3. Enable HTTPS only
4. Set CORS restrictions
5. Implement rate limiting
6. Add request logging
7. Use connection pooling
8. Regular database backups
9. Monitor error rates
10. Add API versioning

## License

MIT
