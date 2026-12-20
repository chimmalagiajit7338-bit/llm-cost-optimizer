# LLM Cost Optimizer

LLM Cost Optimizer is a free web application that helps engineers, founders, and teams understand their monthly Large Language Model API spending. It analyzes LLM workloads and identifies potential savings through model selection, prompt caching, batch pricing, request routing, and Meterline committed-use capacity.

## Screenshots

Add at least three screenshots of the actual working application before submission.

### 1. Landing Page
![Landing Page](screenshots/landing-page.png)

### 2. Workload Input and AI Intake
![Workload Input](screenshots/workload-input.png)

### 3. Optimization Results
![Results Dashboard](screenshots/results-dashboard.png)

## Demo Video

**Demo video:** [Add your recorded application demonstration link]

## Quick Start

### Prerequisites

- Node.js
- npm
- Git
- Groq API key for AI-powered workload intake

### 1. Clone the repository

```bash
git clone https://github.com/chimmalagiajit7338-bit/llm-cost-optimizer.git
cd llm-cost-optimizer
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

```env
GROQ_API_KEY=your_groq_api_key
PORT=3001
```

Keep API keys on the server. Never expose secrets in frontend code or commit the `.env` file.

### 4. Run the backend

```bash
npm run server
```

### 5. Run the frontend

Open a second terminal:

```bash
npm run dev
```

Open the local URL provided by Vite, normally:

http://localhost:5173

### 6. Production build

```bash
npm run build
```

### 7. Deployment

The application requires deployment of both the frontend and backend.

- Deploy the React frontend to a supported hosting platform.
- Deploy the Node.js backend to a server or supported hosting platform.
- Configure the production backend URL and environment variables.
- Configure production CORS to allow the deployed frontend.
- Verify the deployed application and its AI intake functionality.

**Deployment platform:** To be confirmed.

**Live application URL:** Pending deployment.

## Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Node.js
- Express
- Groq API
- Zod
- Recharts
- Lucide React
- Vitest
- Git and GitHub

## Supported Provider Categories

1. OpenAI
2. Anthropic
3. Google Gemini
4. Mistral
5. DeepSeek
6. Hosted open-weight models

## Key Features

- Multiple LLM workload inputs.
- Plain-English workload intake using an LLM.
- Structured output validation.
- User review of extracted workload information.
- Deterministic cost calculations and optimization recommendations.
- Model comparison and estimated savings.
- Optimization opportunities involving model downgrade, caching, batching, and routing.

## Testing

Run automated tests:

```bash
npx vitest run
```

Build the application:

```bash
npm run build
```

Latest verified results during development:

- 40 automated tests passed.
- TypeScript compilation passed.
- Production frontend build passed.

## Decisions

### 1. React with TypeScript

I selected React and TypeScript to build a component-based application with clearer data structures and compile-time type checking.

### 2. Vite as the build tool

I selected Vite for its fast development server and straightforward production build process.

### 3. Deterministic cost calculations

I kept cost calculations and optimization recommendations in application code rather than using an LLM. This makes the calculations predictable and easier to test.

### 4. LLM for workload intake

I used an LLM to convert plain-English workload descriptions into structured input. This helps users who may not know their exact token counts. The extracted information must be validated and reviewed before calculations.

### 5. Server-side API integration

I placed Groq API integration in the backend rather than exposing the API key in the browser. This protects the secret and provides a place to enforce request limits and cost controls.

## Repository

GitHub: https://github.com/chimmalagiajit7338-bit/llm-cost-optimizer

## Deployment

Live URL: Pending deployment