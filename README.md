# Form & Field — AI Interior Design Assistant

Form & Field is a responsive, vanilla HTML/CSS/JavaScript interior-design assistant with an Express REST API, Supabase Auth/PostgreSQL and Gemini-powered design concepts. It collects a room brief, produces validated, structured recommendations and editable **indicative** INR estimates, and saves each authenticated user's projects.

> This repository also contains its original Python/Streamlit local LLM chatbot (`app.py`). The interior design application is separate and does not replace that app or its Python requirements.

## Features

- Responsive marketing site, sign-up/login, protected dashboard, room brief, design results and saved-project history.
- Gemini recommendations for furniture, colours, materials, lighting and decor in a validated JSON shape.
- Editable, itemized indicative cost estimates with budget comparisons; estimates are not supplier quotations.
- Supabase user authentication, profile trigger and owner-only row-level database policies.
- Express routes for generation, project CRUD, design retrieval and API health.
- Backend uses the signed-in user's access token and Supabase anon key; no service-role key is required.

## Stack and requirements

- Node.js 20+ and npm (for the backend).
- A Supabase project (Auth and PostgreSQL).
- A Google Gemini API key.
- Python 3 and the existing dependencies are needed only to continue running the original chatbot.
- Frontend: HTML5, CSS3 and browser JavaScript; no frontend framework or build step.

## Project layout

```text
frontend/                 Static website pages, CSS, browser JavaScript, configuration
backend/                  Express server, routes, controllers, validation, Gemini service
database/schema.sql       Supabase tables, profile trigger, timestamps, RLS policies
.env.example              Backend environment variable template
app.py                    Original, separate Streamlit chatbot
```

## Setup

### 1. Install Node.js

Install Node.js 20 or newer from https://nodejs.org/. Check the installation in a terminal:

```powershell
node --version
npm --version
```

### 2. Install backend packages and create its environment file

From the repository root in PowerShell:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` and set `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `GEMINI_API_KEY`. The Gemini key and all backend secrets must remain in this file, not in frontend JavaScript. Keep the Supabase project anon/public key separate from the service-role key; this app does not need the service-role key.

### 3. Create and configure Supabase

1. Create a project at https://supabase.com/dashboard and wait for its database to finish provisioning.
2. In **Project Settings → API**, copy the project URL and the publishable/anon key into `backend/.env`.
3. Open **SQL Editor**, paste the contents of `database/schema.sql`, and run it. This creates `profiles`, `design_projects`, and `design_results`, enables RLS, and installs the new-user profile trigger.
4. In **Authentication → URL Configuration**, set the local site URL to `http://localhost:5500`. Add `http://localhost:5500/**` to the allowed redirect URLs if using email confirmation.
5. For local sign-up testing, either confirm the registration email or adjust Supabase's email-confirmation setting for your development project.

### 4. Configure the Gemini API

Create an API key in Google AI Studio: https://aistudio.google.com/app/apikey. Set it as `GEMINI_API_KEY` in `backend/.env`. The default model is `gemini-2.5-flash`; override with `GEMINI_MODEL` if the model is unavailable for your account.

### 5. Configure the browser Supabase client

Edit `frontend/config.js`, setting `supabaseUrl` and `supabaseAnonKey` to the same Supabase project URL and public anon/publishable key. These browser values are public, protected by Supabase RLS and project API settings; never put a service-role key here. The default backend API URL is `http://localhost:3000`.

### 6. Start the backend

In one PowerShell terminal:

```powershell
cd backend
npm start
```

Check `http://localhost:3000/api/health`; it should return `{"status":"ok","service":"form-and-field-api"}`. To restart automatically during development, use `npm run dev`.

### 7. Start the frontend

In a second terminal at the repository root:

```powershell
cd frontend
py -m http.server 5500
```

Open http://localhost:5500. If `py` is not available, use `python -m http.server 5500`. Do not open the HTML files as `file://`; the Supabase client and API need an HTTP origin. The default Express CORS allow-list already includes `http://localhost:5500` and `http://127.0.0.1:5500`. For another origin, update `FRONTEND_ORIGIN` in `backend/.env` and restart the API.

## Test the modules

Run the backend's focused validation tests from the repository root:

```powershell
cd backend
npm test
```

Then manually verify the live integrations:

1. Open the frontend, create an account, confirm email if required, and sign in.
2. Create a room brief and generate a design. The browser calls the authenticated `/api/design/generate` route; Gemini must be configured.
3. Save the concept. Confirm it appears on the dashboard and My projects.
4. Open a saved design, edit project details or item estimates, save the changes, and reload to verify persistence.
5. Delete a saved project and verify it no longer appears.
6. Sign out and confirm protected pages redirect to login.

The health endpoint and local validation tests do not require credentials. Sign-up, database CRUD and Gemini generation require your Supabase/Gemini setup and cannot be verified without your project credentials.

## API

All private routes require `Authorization: Bearer <Supabase access token>`. A project owner is derived from the verified token; request-body `user_id` is ignored.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server status |
| POST | `/api/design/generate` | Validate a room brief and generate a JSON recommendation |
| POST | `/api/projects` | Save a project and its generated recommendation |
| GET | `/api/projects` | List the signed-in user's projects |
| GET | `/api/projects/:id` | Retrieve an owned project and its design |
| PUT | `/api/projects/:id` | Edit project details and optionally save edited estimates |
| DELETE | `/api/projects/:id` | Delete an owned project |
| GET | `/api/design/:projectId` | Retrieve a saved design |

## Common issues

- **Supabase setup notice:** check the project URL and public anon key in `frontend/config.js`.
- **Supabase 401 / login loop:** sign in again, confirm the account, and ensure the frontend and backend use the same Supabase project.
- **Database permission or missing-table errors:** run `database/schema.sql` in the intended Supabase project's SQL Editor. Do not disable RLS.
- **AI setup notice:** set a valid `GEMINI_API_KEY` in `backend/.env` and restart Node.
- **Gemini unavailable / invalid output:** verify model access and key quota; retry generation. The API rejects malformed AI responses rather than saving them.
- **CORS error:** serve from an allowed local origin, or add the frontend origin to `FRONTEND_ORIGIN` and restart the backend.
- **Port in use:** change `PORT` or the frontend server port, and update the API URL/CORS configuration as appropriate.

## Original local chatbot

The existing Python chatbot remains available independently:

```powershell
python -m pip install -r requirements.txt
ollama pull llama3.2:1b
python -m streamlit run app.py
```
