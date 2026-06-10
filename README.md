# Preproute Test Management

A React web application for creating, managing, and tracking educational tests. Users can log in, view tests on a dashboard, build tests with metadata and MCQ questions, schedule publishing, and monitor test status.

## Tech Stack

| Category | Libraries |
| --- | --- |
| **Core** | React 19, TypeScript, Vite |
| **Routing** | React Router DOM |
| **State** | Redux Toolkit, React Redux |
| **Forms & validation** | React Hook Form, Yup, `@hookform/resolvers` |
| **HTTP** | Axios |
| **Styling** | Tailwind CSS |

## Project Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- npm

### Installation

1. Clone the repository and open the project folder:

   ```bash
   git clone <repository-url>
   cd test-builder
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root and set the API base URL:

   ```env
   VITE_API_BASE_URL=https://your-api-base-url/api
   ```

## Running the App

Start the development server:

```bash
npm run dev
```

The app runs at **http://localhost:3000**. Vite is configured to use port 3000 in `vite.config.ts`.

### Other scripts

| Command | Description |
| --- | --- |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Project Structure

```
src/
├── api/           # Axios instance and API config
├── components/    # Reusable UI (layout, forms, etc.)
├── config/        # Environment variables
├── pages/         # Route pages (login, dashboard, test creation, etc.)
├── redux/         # Store, slices, thunks, and services
└── routes/        # Protected and public route wrappers
```
