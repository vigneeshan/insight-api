# InsightAPI: AI-Powered Text Analysis Service

InsightAPI is a high-performance, scalable backend service built with Node.js and TypeScript. It receives a block of text (like product reviews), analyzes it using the Gemini LLM API, and saves the structured analysis (summary, pros, cons, sentiment) into a PostgreSQL database.

This project is a demonstration of a modern backend architecture, focusing on AI integration, database management, and clean, scalable code.

## ✨ Features

* **AI-Powered Analysis:** Integrates with the Google Gemini API to perform sentiment analysis, summarization, and key theme extraction.
* **High-Performance API:** Built with Node.js and Express.js for fast, asynchronous request handling.
* **Database Optimization:** Uses PostgreSQL with strategic indexing to ensure fast read/write operations.
* **Fully Typed:** Written 100% in TypeScript for robust, maintainable, and error-free code.
* **Secure & Simple:** Uses `.env` variables to securely manage API keys and database credentials.

## 🛠️ Tech Stack

* **Backend:** Node.js, Express.js
* **Language:** TypeScript
* **Database:** PostgreSQL
* **AI:** Google Gemini API
* **Runtime:** ts-node-dev (for development), Node.js (for production)
* **Libraries:** `pg`, `@google/generative-ai`, `dotenv`, `express`

---

## 🚀 Getting Started

Follow these instructions to get a local copy up and running.

### 1. Prerequisites

You must have the following installed on your machine:
* [Node.js](https://nodejs.org/) (v18 or higher)
* [PostgreSQL](https://www.postgresql.org/download/)
* A code editor (like [VS Code](https://code.visualstudio.com/))
* A `.env` file with credentials (see below)

### 2. Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone [https://github.com/YOUR_USERNAME/insight-api.git](https://github.com/YOUR_USERNAME/insight-api.git)
    cd insight-api
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up the Database:**
    * Start your PostgreSQL server.
    * Connect to `psql` and create a new database:
        ```sql
        CREATE DATABASE insight_api_db;
        ```
    * Connect to your new database (`\c insight_api_db`) and run the following schema:
        ```sql
        CREATE TABLE analyses (
            id SERIAL PRIMARY KEY,
            llm_response JSONB,
            summary TEXT,
            sentiment_score NUMERIC(3, 1),
            created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX idx_analyses_created_at ON analyses (created_at DESC);
        ```

4.  **Create Environment File:**
    * Create a file named `.env` in the root of the project.
    * Copy the following and fill in your credentials:
        ```ini
        # Your Gemini API Key from Google AI Studio
        GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE

        # Your PostgreSQL connection string
        # Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE
        DATABASE_URL=postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/insight_api_db
        ```

### 3. Running the Server

Start the local development server, which will auto-restart on file changes:

```bash
npm run dev