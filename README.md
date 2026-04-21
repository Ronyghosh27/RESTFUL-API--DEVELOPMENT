# RESTFUL-API--DEVELOPMENT

*COMPANY* : CODTECH IT SOLUTIONS

*NAME* : RONY GHOSH

*INTERN ID* : CTIS5139

*DOMAIN* : SOFTWARE DEVELOPMENT

*DURATION* : 12 WEEKS

*MENTOR* : NEELA SANTOSH

## Library Inventory API

A RESTful API built with Node.js and Express for managing a library inventory system. It supports full CRUD operations across three core resources — Books, Members, and Loans — with built-in business logic, error handling, and pagination.

## Features

- Full CRUD for Books, Members, and Loans
  
- Borrow and return system with automatic inventory tracking
  
- Filtering, searching, sorting, and pagination on list endpoints
  
- Business rule enforcement (e.g., cannot delete a book with active loans)

- Consistent JSON responses with proper HTTP status codes
  
- Stats endpoint for a real-time inventory overview

---

## Tech Stack

- **Runtime:** Node.js
  
- **Framework:** Express.js
  
- **ID Generation:** uuid
  
- **Data Storage:** In-memory (no database required)

---

## API Base URL

```
http://localhost:3000/api/v1
```

---

## Endpoints Overview

### Books — `/api/v1/books`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/books` | List all books (filter, search, paginate) |
| GET | `/books/:id` | Get a single book |
| POST | `/books` | Add a new book |
| PUT | `/books/:id` | Full update |
| PATCH | `/books/:id` | Partial update |
| DELETE | `/books/:id` | Delete a book |

### Members — `/api/v1/members`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/members` | List all members |
| GET | `/members/:id` | Get member + loan history |
| POST | `/members` | Register a new member |
| PUT | `/members/:id` | Full update |
| PATCH | `/members/:id` | Partial update |
| DELETE | `/members/:id` | Remove a member |

### Loans — `/api/v1/loans`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/loans` | List all loans |
| POST | `/loans` | Borrow a book |
| PATCH | `/loans/:id/return` | Return a book |
| PATCH | `/loans/:id` | Update loan (extend due date) |
| DELETE | `/loans/:id` | Delete a loan record |

### Stats — `/api/v1/stats`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/stats` | Get inventory and loan statistics |

---

| Status Code | Meaning |
|-------------|---------|
| 200 | Success |
| 201 | Resource created |
| 400 | Bad request / missing fields |
| 404 | Resource not found |
| 409 | Conflict (duplicate or active loans) |
| 500 | Internal server error |

---

## Project Structure

```
library-api/

├── server.js       # Main application — all routes and logic

├── package.json    # Project metadata and dependencies

└── .gitignore      # Excludes node_modules from Git
```

---

