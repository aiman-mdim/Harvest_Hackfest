// ...existing code...
// Your specific API key for the Gemini API
const API_KEY = "AIzaSyBitIhA57-gQ5gj-8jh-hl7_2PwgAz2C4M";
const MODEL_NAME = "gemini-2.5-flash"; // The model used for multimodal analysis
// The complete API URL for content generation
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${API_KEY}`;

// --- DOM Elements ---
const fileInput = document.getElementById('imageUpload');
const analyzeButton = document.getElementById('analyzeButton');
const statusMessage = document.getElementById('statusMessage');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const imagePreview = document.getElementById('imagePreview');
const initialMessage = document.getElementById('initialMessage');
const errorMessage = document.getElementById('errorMessage');

const diseaseNameDiv = document.getElementById('diseaseName');
const riskLevelDiv = document.getElementById('riskLevel');
const banglaPlanDiv = document.getElementById('banglaPlan');

// --- Helper Function: File to Base64 (for API payload) ---
function fileToGenerativePart(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = reader.result || '';
            const base64Data = result.includes(',') ? result.split(',')[1] : result;
            resolve({
                inlineData: {
                    data: base64Data,
                    mimeType: file.type
                }
            });
        };
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// --- Result Display Reset ---
function resetResults() {
    if (initialMessage) initialMessage.classList.remove('hidden');
    if (errorMessage) errorMessage.classList.add('hidden');
    if (diseaseNameDiv) diseaseNameDiv.classList.add('hidden');
    if (riskLevelDiv) riskLevelDiv.classList.add('hidden');
    if (banglaPlanDiv) banglaPlanDiv.classList.add('hidden');
}

// --- Event Listener for File Input (Enable Button & Preview) ---
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        // Show image preview
        imagePreview.src = URL.createObjectURL(file);
        imagePreviewContainer.classList.remove('hidden');
        analyzeButton.disabled = false;
        resetResults();
    } else {
        imagePreviewContainer.classList.add('hidden');
        analyzeButton.disabled = true;
    }
});

// --- Core Analysis Function (on button click) ---
analyzeButton.addEventListener('click', async () => {
    const file = fileInput.files[0];

    if (!file) {
        errorMessage.textContent = "Please select an image file to analyze.";
        errorMessage.classList.remove('hidden');
        return;
    }

    // UI State: Loading
    analyzeButton.disabled = true;
    statusMessage.classList.remove('hidden');
    resetResults();

    try {
        const imagePart = await fileToGenerativePart(file);

        // Define the structured, grounded prompt for the LLM
        const analysisPrompt = `
            Analyze the provided image of the crop disease or pest. 
            You are an expert agricultural consultant specializing in South Asian crops.
            Your task is to:
            1. Identify the specific *Disease/Pest Name* shown in the image (in English).
            2. Assign a *Risk Level* (High, Medium, or Low) based on the severity and spread potential.
            3. Generate a detailed, practical *Treatment Plan* in the *Bangla language (বাংলা)*. The plan must focus on local, low-cost, and easily accessible methods often used by farmers in Bangladesh (e.g., natural pest control, proper water management, cultural practices).

            Output the entire analysis as a single JSON object. DO NOT include any introductory or explanatory text outside of the JSON.

            JSON Structure:
            {
                "Pest/Disease (English)": "[Identified Name]",
                "Risk Level": "[High/Medium/Low]",
                "Treatment Plan (Bangla)": "[Detailed, locally relevant, and practical Bangla advice]"
            }
        `;

        const payload = {
            contents: [{
                parts: [
                    { text: analysisPrompt },
                    imagePart
                ]
            }],
            // If your usage requires tools, include them; otherwise remove or keep as empty array.
            tools: [{ "google_search": {} }],
            config: {
                temperature: 0.2, // Lower temperature for factual, consistent output
            }
        };

        // --- Fetch and Process (with Exponential Backoff) ---
        let attempt = 0;
        const maxRetries = 3;
        let response = null;

        while (attempt < maxRetries) {
            try {
                response = await fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (response.ok) break; // Success
            } catch (error) {
                console.warn('Network error on attempt', attempt + 1, error);
            }
            attempt++;
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000)); // Exponential backoff
            }
        }

        if (!response || !response.ok) {
            const status = response ? response.status : 'Unknown';
            let bodyText = '';
            try {
                bodyText = response ? await response.text() : '';
            } catch (_) {
                bodyText = '';
            }
            throw new Error(`API call failed with HTTP status code: ${status}. Response body: ${bodyText}`);
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            const apiError = data.error?.message || "API response was empty/malformed.";
            throw new Error(`API returned no candidates: ${apiError}`);
        }

        // Parse the model output text robustly
        let candidate = data.candidates[0];
        let jsonString = '';

        // Try common locations for returned text
        if (candidate.content && Array.isArray(candidate.content.parts) && candidate.content.parts.length > 0) {
            jsonString = candidate.content.parts[0].text || '';
        } else if (candidate.output && Array.isArray(candidate.output) && candidate.output.length > 0) {
            // fallback if different schema
            jsonString = candidate.output[0].content?.parts?.[0]?.text || '';
        } else {
            jsonString = candidate.message?.content?.parts?.[0]?.text || '';
        }

        jsonString = (jsonString || '').trim();

        // Remove Markdown fences if present
        if (jsonString.startsWith('```')) {
            // remove triple backticks and optional language hint
            const fenceEnd = jsonString.lastIndexOf('```');
            if (fenceEnd > 0) {
                // slice out content between fences
                const inner = jsonString.slice(jsonString.indexOf('\n') + 1, fenceEnd).trim();
                if (inner) jsonString = inner;
                else jsonString = jsonString.replace(/```/g, '').trim();
            } else {
                jsonString = jsonString.replace(/```/g, '').trim();
            }
        }

        let result;
        try {
            result = JSON.parse(jsonString);
        } catch (parseErr) {
            throw new Error(`Failed to parse JSON from model output. Raw output: ${jsonString}`);
        }

        // 6. Display the results
        if (initialMessage) initialMessage.classList.add('hidden');

        // Disease Name
        const diseaseTextElem = diseaseNameDiv?.querySelector('p:last-child');
        if (diseaseTextElem) {
            diseaseTextElem.textContent = result['Pest/Disease (English)'] || 'Unknown';
            diseaseNameDiv.classList.remove('hidden');
        }

        // Risk Level Styling
        const riskRaw = (result['Risk Level'] || '').toString();
        const risk = riskRaw.toLowerCase();
        const riskElement = riskLevelDiv?.querySelector('p:last-child');
        if (riskElement) {
            riskElement.textContent = riskRaw || 'Unknown';
            // Reset classes then set appropriate color class
            riskElement.className = 'text-xl font-extrabold ml-4';
            if (risk.includes('high')) {
                riskElement.classList.add('text-red-600');
            } else if (risk.includes('medium')) {
                riskElement.classList.add('text-yellow-600');
            } else {
                riskElement.classList.add('text-primary-green');
            }
            riskLevelDiv.classList.remove('hidden');
        }

        // Bangla Treatment Plan
        const planContainer = banglaPlanDiv?.querySelector('div');
        if (planContainer) {
            const planHtml = (result['Treatment Plan (Bangla)'] || '').replace(/\n/g, '<br>');
            planContainer.innerHTML = planHtml;
            banglaPlanDiv.classList.remove('hidden');
        }

        // Check for grounding sources
        const groundingMetadata = candidate.groundingMetadata;
        if (groundingMetadata && groundingMetadata.groundingAttributions) {
            const sources = groundingMetadata.groundingAttributions
                .map(attribution => ({
                    uri: attribution.web?.uri,
                    title: attribution.web?.title,
                }))
                .filter(source => source.uri && source.title);

            if (sources.length > 0 && planContainer) {
                let sourceHtml = '<p class="text-xs mt-4 text-gray-500">Sources used for grounding:</p><ul class="list-disc list-inside text-xs text-gray-500">';
                sources.forEach(source => {
                    sourceHtml += `<li><a href="${source.uri}" target="_blank" class="text-blue-500 hover:underline" rel="noopener noreferrer">${source.title}</a></li>`;
                });
                sourceHtml += '</ul>';
                planContainer.insertAdjacentHTML('beforeend', sourceHtml);
            }
        }

    } catch (e) {
        console.error("Analysis Error:", e);
        errorMessage.textContent = `Error: The analysis failed. Details: ${e.message}. Please check your API key status and console logs.`;
        errorMessage.classList.remove('hidden');
    } finally {
        // UI State: Done
        analyzeButton.disabled = false;
        statusMessage.classList.add('hidden');
    }
});