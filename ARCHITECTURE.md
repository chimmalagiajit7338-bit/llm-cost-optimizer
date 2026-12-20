# Architecture — LLM Cost Optimizer

## 1. System Overview

LLM Cost Optimizer is a React and TypeScript web application supported by a Node.js and Express backend.

The frontend collects workload information, displays optimization results, and allows users to describe workloads in plain English. The backend handles AI-powered workload extraction through the Groq API. Cost calculations and optimization recommendations are performed using deterministic application logic.

### System Diagram

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Workload Form]
    C --> D{Input Method}
    D -->|Manual| E[Structured Workload]
    D -->|Plain English| F[Express Backend]
    F --> G[Input Limits and Validation]
    G --> H[Groq API]
    H --> I[Structured JSON Output]
    I --> J[Zod Schema Validation]
    J --> E
    E --> K[User Review and Editing]
    K --> L[Deterministic Cost Engine]
    L --> M[Optimization Recommendations]
    M --> N[Results Dashboard]
```

## 2. Data Flow: Plain-English Input to Final Report

1. The user opens the application and enters one or more LLM workloads.
2. The user can enter workload information manually or describe it using natural language.
3. When natural-language input is selected, the frontend sends the description to the Express backend.
4. The backend checks input limits and processes the request through the Groq API.
5. The AI returns structured workload information in JSON format.
6. Zod validates the returned information against the application's schema.
7. The extracted information is returned to the frontend for user review and editing.
8. The user confirms the workload information.
9. The deterministic optimization engine calculates estimated costs and potential savings.
10. The results dashboard presents the cost analysis and recommendations.

If AI extraction fails or returns invalid information, the application should allow the user to continue using manual workload entry.

## 3. Technology Choices

| Technology | Reason for selection |
|---|---|
| React | Component-based frontend development |
| TypeScript | Type safety and maintainability |
| Vite | Fast development and production builds |
| Tailwind CSS | Consistent and responsive styling |
| Node.js | JavaScript runtime for backend development |
| Express | Lightweight backend API framework |
| Groq API | Natural-language workload extraction |
| Zod | Runtime validation of structured data |
| Recharts | Data visualization |
| Vitest | Automated testing |

React and TypeScript were selected because they support reusable components and structured application development. Vite provides a simple development environment.

Express separates AI API calls from the frontend. This also ensures that the Groq API key remains on the server rather than being exposed in browser code.

The optimization engine uses deterministic calculations because financial estimates should be reproducible and testable rather than dependent on LLM-generated answers.

## 4. LLM Cost and Latency Controls

The current backend includes the following safeguards:

- Maximum natural-language input length of 4,000 characters.
- JSON request body size limited to 10 KB.
- Per-IP request rate limiting.
- An in-memory limit of 5 requests per IP per minute.
- An in-memory daily request limit of 20 requests.

The Groq API key is stored in a server-side environment variable.

**Current limitation:** The in-memory limits are not a persistent or distributed rate-limiting system. They can reset when the server restarts and are not shared across multiple server instances.

**Outstanding requirement:** A verified hard $5 daily LLM spending cap is not yet implemented. Production deployment must enforce a reliable daily budget before the application is exposed publicly.

## 5. Scaling to 10,000 Reports Per Day

To support 10,000 reports per day, I would make the following architectural improvements:

1. Deploy the frontend through a global CDN.
2. Run multiple backend instances behind a load balancer.
3. Move rate limiting to a shared store such as Redis.
4. Add a persistent database for saved reports and user leads.
5. Use a queue for background tasks that do not need immediate execution.
6. Add centralized logging, monitoring, and error tracking.
7. Enforce a shared daily LLM budget across all backend instances.
8. Cache reusable, non-sensitive data where appropriate.

The deterministic cost engine should remain separate from the AI intake service. This prevents unnecessary LLM calls during cost calculations and keeps the core optimization process predictable.

## 6. Current Implementation Status

The React frontend, Express backend, Groq-powered workload intake, Zod validation, and deterministic optimization engine are implemented.

Persistent report storage, lead capture, transactional email, public shareable report URLs, and production-grade distributed abuse protection remain outstanding implementation requirements.