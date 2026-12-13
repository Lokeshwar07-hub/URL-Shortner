
# ShortURL

A server-rendered URL shortener built with Express, EJS, MongoDB, and JWT authentication.

## Requirements

- Node.js 20 or later
- A MongoDB database (local MongoDB for development or MongoDB Atlas)
- A random JWT secret of at least 32 characters
## Tech Stack 🛠️
### Frontend
- EJS
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB

## Project Structure 📂
=======
# ShortURL

A server-rendered URL shortener built with Express, EJS, MongoDB, and JWT authentication.

## Requirements

- Node.js 20 or later
- A MongoDB database (local MongoDB for development or MongoDB Atlas)
- A random JWT secret of at least 32 characters

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.
3. Run `npm run dev` and open `http://localhost:8001`.

Do not commit `.env` or real credentials. `npm start` launches the production server.

## MongoDB Atlas setup

Create an Atlas cluster and database user, add the deployment's outbound network access according to your Atlas network policy, and copy the Node.js connection string into `MONGODB_URI`. URL and user records are stored in MongoDB; serverless local storage is not used. Existing accounts with plaintext passwords from the original project are upgraded to scrypt hashes at their next successful login.

## Authentication and security

Signup accepts a name, email, and password (10–128 characters). Passwords are stored using Node.js scrypt with a unique random salt. Sessions use a signed JWT in an HttpOnly, SameSite=Lax cookie, with Secure enabled in production. Set a long random `JWT_SECRET`; tokens last seven days by default and can be configured with `JWT_EXPIRES_IN` (jsonwebtoken duration syntax). Login and signup are throttled to 10 attempts per IP and path per 15 minutes per running instance. Use a shared rate-limit store or edge protection for multi-instance deployments.

## API and routes

| Method | Path | Description |
| --- | --- | --- |
| GET | `/signup`, `/login` | Signup and login forms |
| POST | `/user`, `/user/login` | Create account or start session |
| POST | `/user/logout` | Clear session cookie |
| GET | `/` | Authenticated dashboard |
| POST | `/url` | Create an owned short URL; form field `url` must be HTTP(S) |
| GET | `/:shortId` | Record visit and redirect |
| GET | `/url/analytics/:shortId` | Owned analytics page (HTML) or analytics JSON when requested with `Accept: application/json` |
| POST | `/url/delete/:shortId` | Delete an owned link |

Private URL operations are scoped to the verified session user. Unknown short IDs return a 404 page. Destinations are restricted to HTTP and HTTPS.

## Vercel deployment

1. Push this project to a Git provider and import it into Vercel.
2. Provision MongoDB Atlas and configure its network access for your deployment.
3. In Vercel Project Settings → Environment Variables, set `MONGODB_URI`, `JWT_SECRET` (32+ random characters), `NODE_ENV=production`, and optionally `JWT_EXPIRES_IN` and `PUBLIC_BASE_URL` (your canonical HTTPS domain, without a trailing slash).
4. Deploy. The `api/index.js` function serves the Express app; `vercel.json` routes incoming paths through it. Keep the same Atlas database and JWT secret across deploys.
5. Add the production domain in Vercel and set `PUBLIC_BASE_URL` to that domain if you use a custom domain; redeploy after changing environment variables.

Vercel uses a stateless function, so the in-memory login limiter is best-effort per warm instance. For stronger abuse protection, configure an edge firewall or move rate-limit state to a shared service. Deployment itself requires your Vercel project and Atlas credentials; they are not included in this repository.

