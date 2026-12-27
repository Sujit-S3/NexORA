<div align="center">

# 🛍️ NexORA

**AI shopping concierge e-commerce platform**

![React 19](https://img.shields.io/badge/React%2019-111827?style=for-the-badge) ![Node.js](https://img.shields.io/badge/Node.js-111827?style=for-the-badge) ![MongoDB](https://img.shields.io/badge/MongoDB-111827?style=for-the-badge) ![Gemini AI](https://img.shields.io/badge/Gemini%20AI-111827?style=for-the-badge) ![Razorpay](https://img.shields.io/badge/Razorpay-111827?style=for-the-badge)

</div>

---

# NexORA

**Computer Science & Systems Engineering Student | Full-Stack & AI Developer**

## 1. What the project is
NexORA is a modern luxury e-commerce platform that integrates a generative AI shopping concierge. It serves as a fully decoupled MERN application with a Vite/React frontend and a Node.js/Express backend. 

## 2. What problem it solves
Traditional e-commerce platforms often lack personalized, consultative shopping experiences, forcing users to rely on static filters and disjointed search bars. NexORA solves this by embedding an AI concierge (powered by Google Gemini) that understands natural language intent, budget constraints, and active cart context to stream personalized recommendations directly to the user, simulating a high-end personal shopper.

## 3. What I personally built
I built the entire application from the ground up, including:
- A responsive frontend SPA using React 19, Tailwind CSS, and Framer Motion.
- A RESTful Node.js/Express backend with robust authentication, role-based access control, and a MongoDB schema.
- The AI Service layer that interfaces with the Google Gemini API to extract user intent and generate contextual recommendations.
- A secure checkout pipeline integrated with Razorpay for payment processing and Cloudinary for media management.

## 4. Main features
- **AI Concierge (Gemini-Powered):** A shopping assistant that streams personalized luxury recommendations based on user intent.
- **Precision Sizing System:** Categorized dimension matrices built for luxury garments, footwear, and accessories.
- **Admin Dashboard:** Recharts-powered analytics for inventory tracking, order management, and revenue tracking.
- **Wishlist & Cart Persistence:** Synchronized cross-session cart states with API validation.
- **Guest Checkout:** Frictionless conversion pathways without mandatory registration walls.
- **Payments:** Razorpay integration with signature-verified order creation and webhook reconciliation.
- **Secure Authentication:** Refresh Token Rotation with silent session renewal and reuse detection.

## 5. Architecture
The application uses a decoupled architecture. The frontend communicates with the backend via REST and Server-Sent Events (SSE) for streaming the AI responses.
```mermaid
graph TD
    Client[Client Browser (Vite/React)] -->|REST & SSE| API[Node.js / Express API]
    API --> DB[(MongoDB Atlas)]
    API --> Gemini[Google Gemini API]
    API --> Cloudinary[Cloudinary Media CDN]

    subgraph "AI Subsystem"
        Gemini --> Memory[Recommendation Memory]
    end

    subgraph "Auth Subsystem"
        API --> Auth[JWT & Bcrypt]
    end
```

## 6. Technology stack
- **Frontend:** React 19, Vite, Tailwind CSS, React Router v6, Framer Motion, Recharts
- **Backend:** Node.js, Express.js, MongoDB (Mongoose)
- **AI Integration:** Google Gemini (`@google/genai`)
- **Payments:** Razorpay
- **Security:** Helmet, express-rate-limit, express-mongo-sanitize, CORS, JWT (httpOnly cookies)
- **Media:** Cloudinary SDK
- **Testing:** Jest, Supertest, Vitest, React Testing Library

## 7. Demo
[Live Demo URL](https://nex-ora-jade.vercel.app)

## 8. Screenshots
*(Add screenshots of the AI Concierge, Admin Dashboard, and Product pages here)*

## 9. Installation
```bash
git clone https://github.com/Sujit-S3/NexORA.git
cd NexORA

# Install backend & frontend dependencies
npm ci --prefix server
npm ci --prefix client
```

### Start local storefront and API together
```bash
node server/scripts/commerce-preflight.js
node client/dev-store.mjs
```
Open the local URL printed by Vite. Leave `VITE_API_URL` unset locally to use the Vite proxy. The launcher reads the configured API port without copying server secrets to the browser.

## 10. Environment variables
**Backend (`server/.env`)** — preserve existing private files; configure missing values via your environment or secret manager:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/nexora
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret
```

**Frontend (`client/.env`)**

Leave `VITE_API_URL` unset for local development — the Vite proxy forwards
`/api` to the local backend (see the launcher above). In production, set it
to the deployed backend URL including `/api`, for example
`VITE_API_URL=https://your-api.example.com/api`, before building.

## 11. Testing
```bash
# Server tests (Jest + Supertest)
cd server
npm test

# Client tests (Vitest + RTL)
cd ../client
npm test
```

Every push and pull request runs lint + test for both client and server via GitHub Actions (`.github/workflows/ci.yml`).

## 12. Deployment & Release Checks
1. **Deploy Backend (Render)**
   - Connect the repository to Render.com and create a **Web Service** (`Root Directory: server/`, `Build: npm install`, `Start: npm start`).
   - Supply all backend environment variables (`MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, Cloudinary, Razorpay, `CLIENT_ORIGIN`).
2. **Deploy Frontend (Vercel)**
   - Connect the repository to Vercel (`Root Directory: client/`).
   - Set `VITE_API_URL` to your HTTPS backend URL **including `/api`** before building.
3. **Release checks**
   - Run `node server/scripts/commerce-preflight.js` to verify database topology and gateway authentication, and check `/api/health` (`db: connected`).
   - Configure Razorpay automatic capture and subscribe `/api/payments/webhook` to `payment.captured`, `payment.failed`, `refund.processed`, and `refund.failed`.


## Pending from my side

- add product screenshots here
- check checkout flow once more on mobile


## Actual local application screenshots

These are actual screenshots of the locally running application, using two fictional product records stored in an isolated MongoDB database and labeled training illustrations. The screenshots verify the authenticated customer catalog and product detail screens; they are not real commercial inventory or production transactions. Gemini, external image uploads and online payment providers were disabled in this local demonstration.

![NexORA catalog actual local screenshot](docs/media/catalog.jpg)

![NexORA product actual local screenshot](docs/media/product.jpg)


### Persisted customer order and administrator views

![Actual training order detail with COD payment pending and processing status](docs/media/order-result.jpg)

![Actual administrator order management view for the same fictional order](docs/media/admin-orders.jpg)

![Actual administrator catalog showing the watch stock reduced to seven](docs/media/admin-products.jpg)

Full local verification used a disposable MongoDB replica set and fictional accounts, products, and shipping address. Customer registration and sign-in were completed through the actual frontend; local API checks returned **200** for authenticated wishlist/cart changes and reads, and **403** when the customer attempted administrator order listing. A synthetic cash-on-delivery order returned **201**; the database deducted watch stock from **8 to 7**. The admin order list and update to **processing** returned **200**, and a separate customer order request confirmed the updated status (**200**). Admin product edit returned **200** while the same operation for the customer returned **403**. Both accounts signed out (**200**) and subsequent customer session lookup returned **401**. The screenshots show the real persisted customer and administrator views. Checkout/administrative mutations were verified through the actual API, not by pretending browser clicks were captured. COD payment deliberately remained **pending**; there was no online payment, true inventory, physical shipping, or live Gemini/other provider call.
