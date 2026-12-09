# Inventory Management

A React inventory dashboard with an Express REST API and MySQL persistence.

## Requirements

- Node.js 20 or newer
- MySQL database

## Setup

1. Create a MySQL database and a `products` table. The app does not create or alter database tables.
2. Copy `server/.env.example` to `server/.env` and set your database credentials.
3. Install dependencies and start both apps:

   ```sh
   npm install
   npm run dev
   ```

4. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

The API runs on `http://localhost:4000`. Set `VITE_API_URL` in `client/.env` if the API is hosted at a different URL.

## Database table expected by the app

The `products` table should contain these columns:

| Column | Expected type | Notes |
| --- | --- | --- |
| `product_id` | `INT` or `VARCHAR(64)` | Primary key, supplied by the user. Use numeric IDs for `INT`. |
| `product_name` | `VARCHAR` | Required |
| `category` | `VARCHAR` | Required |
| `unit_price` | `DECIMAL` | Non-negative |
| `quantity` | `INT` | Non-negative whole number |

Use the column names exactly as listed. The app reads and writes this table but does not manage its schema.

## API

- `GET /api/products?category=...` — list products, optionally filtered by category
- `POST /api/products` — add a product
- `PUT /api/products/:id` — update a product
- `DELETE /api/products/:id` — delete a product
- `GET /api/health` — database connectivity check

The inventory value is calculated from the loaded products as `unit price × quantity`. Products with fewer than five units are highlighted.
