
# CodeBench — AI Code Assistant QA & Regression Platform

CodeBench is a full-stack MERN application designed to evaluate the accuracy, reliability and consistency of AI coding assistants against real GitHub repositories.

It automatically generates repository-specific test scenarios, manages AI response verification, tracks defects, compares regression results and exports quality assurance reports.

![CodeBench Dashboard](docs/screenshots/01-dashboard.png)

## Problem Statement

AI coding assistants may generate inaccurate code explanations, misunderstand repository structures, reference nonexistent files or provide inconsistent responses.

CodeBench provides a structured platform for developers and QA engineers to verify AI-generated responses against actual source code and maintain reproducible testing evidence.

## Features

- Public GitHub repository analysis
- Automatic programming language detection
- Package dependency extraction
- Repository-specific test case generation
- Commit-specific source code references
- Test case review, editing and management
- Test execution with Pass, Fail and Blocked statuses
- AI response verification against source code
- Defect tracking with severity and priority
- Test execution history and regression comparison
- Repository-specific dashboard and scenario coverage
- CSV report export
- Duplicate test case prevention
- MongoDB persistent storage
- Docker Compose deployment

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, CSS3 |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Database Connector | MongoDB Native Driver |
| External Integration | GitHub REST API |
| Analysis Engine | Rule-based Static Code Analysis |
| API Communication | Fetch API |
| Unit Testing | Node.js Test Runner |
| End-to-End Testing | Playwright |
| Deployment | Docker, Docker Compose |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User / QA Engineer] --> B[React Frontend]
    B --> C[Express REST API]
    C --> D[Business Logic]
    C --> E[Repository Analyzer]
    E --> F[GitHub REST API]
    D --> G[MongoDB]
    E --> H[Generated Test Scenarios]
    H --> B
```

The frontend and backend run within the CodeBench application container. MongoDB runs in a separate container with persistent storage and internal networking.

## Application Screenshots

### Dashboard

Overview of test executions, quality metrics and repository-specific results.

![Dashboard](docs/screenshots/01-dashboard.png)

### Repository Analysis

Analyze public GitHub repositories and identify relevant files, languages and dependencies.

![Repository Analysis](docs/screenshots/03-repository-analysis.png)

### Dynamic Test Case Generation

Generate source-grounded test scenarios with expected results and commit-specific references.

![Generated Test Cases](docs/screenshots/04-generated-test-cases.png)

### Test Execution

Record observed responses, independent verification and execution outcomes.

![Test Execution](docs/screenshots/06-test-execution.png)

### Defect Management

Document issues with reproduction steps, severity, priority and supporting evidence.

![Defect Management](docs/screenshots/07-defect-management.png)

### Regression Comparison

Compare previous and current executions to identify persistent failures and possible regressions.

![Regression Comparison](docs/screenshots/08-regression-comparison.png)

### Scenario Coverage

View category-level testing statistics and export reports.

![Coverage Matrix](docs/screenshots/09-coverage-matrix.png)

[View all application screenshots](docs/screenshots/)

The demonstration screenshots contain illustrative test executions and findings. These are not actual Code0 product defects or test results.

## Project Structure

```text
codebench/
├── main.jsx
├── style.css
├── index.html
├── server.js
├── logic.js
├── analyzer.js
├── seed.js
├── scenarios.txt
├── logic.test.js
├── analyzer.test.js
├── smoke.mjs
├── verify-db.mjs
├── scripts/
│   └── capture-screenshots.mjs
├── docs/
│   └── screenshots/
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── QA.md
└── README.md
```

## Installation and Setup

### Option 1: Docker Compose (Recommended)

Prerequisites:

- Docker Desktop with Linux containers
- Git

Clone the repository and navigate to the project directory.

```bash
git clone <repository-url>
cd CodeBench
```

Start the application and database:

```bash
docker compose up -d --build --wait
```

Verify container health:

```bash
docker compose ps
```

Open http://localhost:4100

The application automatically connects to the MongoDB container. No separate Node.js installation or manual database configuration is required for normal UI usage.

Stop the application:

```bash
docker compose down
```

The named volume `codebench_mongo_data` preserves database records across normal container restarts and recreation.

**Warning:** Running `docker compose down -v` removes database volumes and stored records.

### Option 2: Local MERN Setup

Prerequisites:

- Node.js 22 or 24
- npm
- Running MongoDB instance

Install dependencies:

```bash
npm ci
```

For a custom database connection, copy `.env.example` to `.env` and configure:

```env
MONGO_URI=mongodb://127.0.0.1:27017/codebench
```

Build and start the application:

```bash
npm run build
npm start
```

Open http://localhost:4100

### Temporary Demo Mode

```bash
node server.js --demo
```

Demo mode stores records in memory and loses them when the process stops. Use MongoDB mode for persistent testing.

## Application Workflow

1. Navigate to Repositories.
2. Enter a public GitHub repository URL and optionally a branch or commit.
3. Click Analyze repository.
4. Review detected files, dependencies and generated test scenarios.
5. Verify or edit the expected results before importing.
6. Execute the scenarios using the AI coding assistant under evaluation.
7. Record actual responses and source verification.
8. Assign Pass, Fail or Blocked status.
9. Report confirmed defects with supporting evidence.
10. Repeat existing test cases for regression comparison.
11. Export test cases, execution history, findings and coverage reports.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api` | Retrieve workspace |
| POST | `/api/analyze` | Analyze a GitHub repository |
| POST | `/api/import` | Import generated test cases |
| POST | `/api/Repositories` | Manage repository records |
| POST | `/api/Cases` | Manage test cases |
| POST | `/api/Runs` | Record test executions |
| POST | `/api/Findings` | Manage defect reports |

Mutation requests use a workspace version to prevent stale updates. A version conflict returns HTTP 409, requiring the client to reload and retry.

## Database Design

The MongoDB database uses a `workspaces` collection containing four related embedded arrays.

| Entity | Purpose |
|---|---|
| Repositories | Repository details and commit references |
| Cases | Test scenarios and expected results |
| Runs | Execution history and actual observations |
| Findings | Defects, classification and reproduction evidence |

Each test execution preserves a snapshot of the original test case. Historical runs cannot be edited, allowing results to be compared without losing previous evidence.

The current implementation uses a single MongoDB workspace document and is intended for local, single-user usage.

## Testing and Verification

Run automated tests:

```bash
npm test
```

Generate the production build:

```bash
npm run build
```

### End-to-End Testing

Install Playwright Chromium:

```bash
npx playwright install chromium
```

Start a fresh demo server:

```bash
node server.js --demo
```

Run the browser smoke test from another terminal:

```bash
node smoke.mjs
```

The smoke test covers public repository analysis, test case imports, test execution, defect creation and regression detection.

Run it against a fresh demonstration workspace because it creates synthetic testing records.

### MongoDB Persistence Verification

With Docker services running, execute:

```bash
node verify-db.mjs
```

This script inserts a temporary database marker, recreates the containers and verifies that the record survives.

It requires a local Node.js installation and briefly interrupts the application.

### Recorded Verification Results

| Verification | Result |
|---|---|
| Automated tests | 9 passed |
| Production build | Passed |
| Browser smoke testing | Passed in demo mode |
| GitHub repository analysis | Verified with two public repositories |
| Docker container health | Passed |
| MongoDB persistence | Passed on 2026-12-20 |

Docker and database verification included healthy containers and a database marker surviving container recreation.

## Automated Screenshot Capture

With Docker Compose running, execute:

```bash
node scripts/capture-screenshots.mjs
```

The script captures desktop screenshots at 1440 × 900 and mobile screenshots at 390 × 844.

Screenshots are stored in `docs/screenshots/`.

The script creates clearly labelled demonstration records and imports public repositories without deleting or overwriting existing records.


## AI-Assisted Development Experience

During the development of CodeBench, I adopted an AI-assisted development approach to improve productivity, code quality, maintainability and testing coverage.

The initial implementation was developed with assistance from ChatGPT, followed by a structured Code0-assisted review and improvement workflow covering the following areas:

### 1. Repository Understanding and Architecture

- Reviewed the MERN application structure and relationships between frontend, backend and database components.
- Verification: Compared architectural explanations against the actual project files and dependencies.

### 2. Backend Development and API Review

- Investigated Express API endpoints, input validation, error handling and MongoDB integration.
- Verification: Executed automated tests and validated API responses against the implementation.

### 3. Repository Analysis Engine

- Reviewed repository analysis, GitHub API integration, source file selection and dynamic test case generation.
- Verification: Compared generated test scenarios with actual source files from different public GitHub repositories.

### 4. Testing and Debugging

- Examined existing test coverage and potential edge cases to improve application reliability.
- Verification: Executed the automated test suite, production build and browser-based functional tests.

### 5. Docker and Database Integration

- Reviewed Docker configuration, container dependencies, health checks and persistent MongoDB storage.
- Verification: Checked container health and verified database persistence after container recreation.

### Development Outcome

The application achieved the following recorded verification results:

- Nine passing automated tests.
- Successful production build.
- Successful browser-based functional testing.
- Repository-specific test generation.
- Healthy Docker containers.
- Successful MongoDB persistence verification.

### Code0 Contributions

Specific Code0 suggestions, accepted improvements and their verification outcomes are to be recorded following actual extension usage.

### Key Learning

AI-assisted development helps accelerate codebase understanding, debugging and implementation. However, independent source verification and functional testing remain essential to ensuring the correctness and reliability of generated solutions.

See [QA.md](QA.md) for the assessment workflow.

## Known Limitations

- Currently designed for local, single-user operation.
- Authentication and multi-user collaboration are not implemented.
- Repository analysis supports publicly accessible GitHub repositories.
- GitHub API rate limits may affect repository analysis.
- The analyzer samples up to eight eligible source or manifest files.
- Test case generation uses rule-based static analysis.
- Dependency extraction primarily focuses on `package.json`.
- The analyzer does not construct a complete dependency graph.
- Generated expected results require manual verification.
- Small repositories may produce fewer than 25 test scenarios.
- AI responses are evaluated manually.
- The embedded workspace must fit within MongoDB document size limits.
- MongoDB uses an isolated internal Docker network without authentication and is intended for local development.

## Future Enhancements

- User authentication and role-based access
- Dedicated MongoDB collections
- Advanced dependency graph analysis
- Automated AI response evaluation
- Multi-user collaboration
- CI/CD integration
- Additional language and framework support
- Advanced regression reports

