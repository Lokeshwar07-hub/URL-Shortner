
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

## Cloudflare Workers deployment

The same Express routes, controllers, Mongoose models, and EJS templates run behind the Worker entry point in `worker/index.js`. The Worker uses the `nodejs_compat` runtime and the `cloudflare:node` HTTP adapter. The `build:worker:views` script compiles the existing EJS templates into JavaScript before Worker builds because Workers disallow EJS's runtime `new Function` compilation and do not provide Express a normal project filesystem. Mongoose 9 is compatible with Workers; MongoDB Atlas connections use the MongoDB TCP/TLS driver, not Hyperdrive (Hyperdrive does not support MongoDB). This low traffic setup serializes requests within an isolate and closes the Mongoose connection after each response, so sockets are not reused across Worker invocations. Direct MongoDB connections add a connection handshake per request; a Durable Object can reduce this overhead later if traffic or latency warrants it.

### Local Worker development

Keep using `npm run dev` for the existing Node server on port 8001 and local MongoDB. To exercise the Worker, copy `.dev.vars.example` to `.dev.vars` and set its values to a MongoDB Atlas URI and a random JWT secret. The Atlas cluster must allow Cloudflare Worker connections; set Atlas Network Access accordingly. Then run `npm run dev:worker` and open `http://localhost:8787`.

### Production setup and deploy

In Atlas, create a database user and configure Network Access to accept Cloudflare Worker egress. In Cloudflare, authenticate Wrangler once with `npx wrangler login`. Add the two secrets without putting their values in source control:

```powershell
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
```

Wrangler prompts for each value. Use an Atlas connection string whose default database is the one you want this application to use. Use a long, random JWT secret (at least 32 characters). Optionally set `PUBLIC_BASE_URL` as a non-secret Worker variable in the Cloudflare dashboard to your canonical HTTPS Worker/custom domain; if omitted, links use the request host. The Worker defaults token lifetime to seven days; `JWT_EXPIRES_IN` can also be configured as a non-secret variable.

Before deploying, build-check the Worker without publishing it:

```powershell
npx wrangler deploy --dry-run
```

After the dry run passes and Atlas/Cloudflare secrets are configured, deploy with:

```powershell
npm run deploy
```

### Verify the deployed app

Open `/signup`, create an account, log in at `/login`, and confirm the dashboard opens. Shorten a valid `https://` URL, open the generated `/<shortId>` link and confirm it redirects, then open `/url/analytics/<shortId>` to check clicks and visit history. Analytics and link management require the same authenticated session that created the link.

