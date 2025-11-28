// src/index.ts

// --- Imports ---
import express, { type Request, type Response } from 'express';
import { Pool } from 'pg'; // PostgreSQL client
import dotenv from 'dotenv'; // For loading .env variables
import {
  GoogleGenerativeAI,
  type GenerationConfig,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/generative-ai';

// --- Configuration ---
dotenv.config(); // Load environment variables from .env

// --- Environment Variable Validation ---
// This is a robust way to check for variables and satisfies TypeScript
const { DATABASE_URL, GEMINI_API_KEY, PORT } = process.env;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}
if (!GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY environment variable is not set');
}

// --- App & DB Initialization ---
const app = express();
const port = PORT || 3000;

// Use Express's built-in JSON parser to handle POST request bodies
app.use(express.json());

// Initialize PostgreSQL Pool
// We've already checked that DATABASE_URL is a string, so TypeScript is happy
const pool = new Pool({
  connectionString: DATABASE_URL,
});

// Initialize Google Gemini Client
// Initialize Google Gemini Client
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY); // Pass the validated key
const model = genAI.getGenerativeModel({
   model: 'gemini-flash-latest',  // <-- CHANGE IT TO THIS
});

// We define a strict JSON schema for the LLM to follow.
const generationConfig: GenerationConfig = {
  responseMimeType: 'application/json', // Force the model to output JSON
  temperature: 0.7,
};

// --- Type Definitions (for TypeScript) ---
interface AnalysisRequestBody {
  text: string;
}

interface LLMAnalysisResponse {
  summary: string;
  pros: string[];
  cons: string[];
  sentiment_score: number; // A score from 1 (negative) to 10 (positive)
}

// --- API Routes ---

/**
 * POST /api/v1/analyze
 * Analyzes a block of text, saves the result, and returns it.
 */
app.post('/api/v1/analyze', async (req: Request, res: Response) => {
  try {
    const { text } = req.body as AnalysisRequestBody;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text field is required' });
    }

    // 1. --- LLM Integration ---
    console.log('Sending text to Gemini API...');
    const prompt = `
      Analyze the following text, which consists of customer reviews.
      Provide your analysis in a valid JSON object only.
      
      JSON Schema:
      {
        "summary": "A 50-word summary of the key themes.",
        "pros": ["A list of 3-5 positive points.", "Another positive point."],
        "cons": ["A list of 3-5 negative points.", "Another negative point."],
        "sentiment_score": "A single number from 1 to 10, where 1 is very negative and 10 is very positive."
      }

      Text to analyze:
      """
      ${text}
      """
    `;

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
      // Safety settings to avoid blocking common text
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_NONE,
        },
      ],
    });

    const llmResponseText = result.response.text();
    console.log('Received response from Gemini API.');

    // Parse the JSON response from the LLM
    const analysis: LLMAnalysisResponse = JSON.parse(llmResponseText);

    // 2. --- Database Interaction (Write) ---
    console.log('Saving analysis to PostgreSQL...');
    const dbQuery = `
      INSERT INTO analyses (llm_response, summary, sentiment_score)
      VALUES ($1, $2, $3)
      RETURNING *; -- Return the newly created row
    `;
    const dbValues = [
      analysis, // Store the full JSONB object
      analysis.summary, // Store the summary for easy access
      analysis.sentiment_score, // Store the score for easy access
    ];

    const dbResult = await pool.query(dbQuery, dbValues);
    console.log('Analysis saved with ID:', dbResult.rows[0].id);

    // 3. --- Send Response ---
    // Return the full record that was just created in the DB
    res.status(201).json(dbResult.rows[0]);
  } catch (error) {
    console.error('Error in /analyze endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/v1/analysis/:id
 * Fetches a previously saved analysis by its ID.
 */
app.get('/api/v1/analysis/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // 1. --- Database Interaction (Read) ---
    // This query is FAST because of the PRIMARY KEY index on 'id'
    console.log(`Fetching analysis with ID: ${id}`);
    const dbQuery = 'SELECT * FROM analyses WHERE id = $1';
    const dbResult = await pool.query(dbQuery, [id]);

    // 2. --- Handle "Not Found" ---
    if (dbResult.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    // 3. --- Send Response ---
    res.status(200).json(dbResult.rows[0]);
  } catch (error) {
    console.error('Error in /analysis/:id endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// --- Server Start ---
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});