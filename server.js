// --- Imports and Setup ---
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: '../.env' }); // Adjust path to root .env file
const fetch = require('node-fetch'); // For making HTTP requests to external APIs

const app = express();
const PORT = process.env.PORT || 3000; // Server will run on port 3000 by default

// Enable CORS for all origins, allowing your frontend to connect
app.use(cors());
// Enable Express to parse JSON request bodies
app.use(express.json());

// --- Global Variables (API Keys and URLs) ---
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const HUGGINGFACE_API_KEY = process.env.HUGGINGFACE_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Example free HuggingFace Image Generation model (replace if you find a better one)
const HUGGINGFACE_IMAGE_URL = "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0"; 

// --- API Endpoints ---

// Chatbot Endpoint: Receives user message and sends to OpenRouter AI
app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body; // Extract message from request body
        if (!message) {
            return res.status(400).json({ error: 'Message is required.' });
        }

        // Make a request to the OpenRouter API
        const response = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`, // Use your secured API key
                // 'HTTP-Referer': 'YOUR_SITE_URL', // Optional: for OpenRouter dashboard statistics
                // 'X-Title': 'ZenoAi App', // Optional: for OpenRouter dashboard statistics
            },
            body: JSON.stringify({
                "model": "google/gemma-7b-it", // Using a powerful free model on OpenRouter
                "messages": [{
                    "role": "user",
                    "content": message
                }]
            })
        });

        // Handle non-OK responses from the AI API
        if (!response.ok) {
            const errorData = await response.json();
            console.error('OpenRouter API Error:', errorData);
            return res.status(response.status).json({ error: 'Failed to get a response from the AI model.', details: errorData });
        }

        // Parse the AI response and send it back to the frontend
        const data = await response.json();
        const aiResponse = data.choices[0].message.content;
        res.json({ aiResponse });

    } catch (error) {
        console.error('Server error during chat:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

// Image Generation Endpoint: Receives prompt and sends to HuggingFace API
app.post('/api/image', async (req, res) => {
    try {
        const { prompt } = req.body; // Extract prompt from request body
        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required.' });
        }

        // Make a request to the HuggingFace Inference API for image generation
        const response = await fetch(HUGGINGFACE_IMAGE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${HUGGINGFACE_API_KEY}` // Use your secured API key
            },
            body: JSON.stringify({ inputs: prompt })
        });

        // HuggingFace's inference API returns a Blob for images
        if (!response.ok) {
            // Attempt to parse error as JSON if available, otherwise just status text
            const errorText = await response.text();
            console.error('HuggingFace API Error:', errorText);
            return res.status(response.status).json({ error: 'Failed to generate image.', details: errorText });
        }
        
        // Convert the image blob to a base64 data URI
        const imageBlob = await response.blob();
        const buffer = await imageBlob.arrayBuffer();
        const base64Image = Buffer.from(buffer).toString('base64');
        const dataURI = `data:${imageBlob.type};base64,${base64Image}`; // Construct data URI

        res.json({ imageData: dataURI }); // Send base64 image data to frontend

    } catch (error) {
        console.error('Server error during image generation:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

// Video Generation Endpoint: (Placeholder)
// Note: Free, reliable video generation APIs are extremely limited.
// This is a placeholder that returns a public domain video URL.
// For a real application, you'd integrate a paid service like RunwayML, Pika, etc.
app.post('/api/video', (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required.' });
        }
        
        const placeholderVideoUrl = "https://www.w3schools.com/html/mov_bbb.mp4"; // A public domain video
        console.log(`Video generation requested for: "${prompt}". Returning placeholder video.`);
        res.json({ videoUrl: placeholderVideoUrl });

    } catch (error) {
        console.error('Server error during video generation:', error);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

// --- Server Start ---
app.listen(PORT, () => {
    console.log(`ZenoAi Backend server listening on http://localhost:${PORT}`);
});