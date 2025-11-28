const API_BASE = '/api/scan';

async function makeRequest(type, bodyData = {}) {
    const response = await fetch(API_BASE, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            type,
            ...bodyData
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Request failed!');
    }

    return response.json();
}

// Update scanURL function
async function scanURL() {
    const url = getElement('urlInput').value.trim();
    if (!url) return showError("Please enter a URL!");

    try {
        new URL(url);
    } catch {
        return showError("Please enter a valid URL (e.g., https://example.com)");
    }

    try {
        showLoading("Submitting URL for scanning...");

        const submitResult = await makeRequest('submit-url', { url });

        if (!submitResult.data?.id) {
            throw new Error("Failed to get analysis ID");
        }

        await new Promise(resolve => setTimeout(resolve, 3000));
        showLoading("Getting scan results...");
        await pollAnalysisResults(submitResult.data.id);
    } catch (error) {
        showError(`Error: ${error.message}`);
    }
}

// Update scanFile function
async function scanFile() {
    const fileInput = getElement('fileInput');
    const file = fileInput.files[0];
    
    if (!file) return showError("Please select a file!");
    if (file.size > 32 * 1024 * 1024) return showError("File size exceeds 32MB limit.");

    try {
        showLoading("Uploading file...");

        const formData = new FormData();
        formData.append("file", file);

        // For file upload, we need to handle differently
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: {
                'x-apikey': API_KEY
            },
            body: formData
        });

        const uploadResult = await response.json();

        if (!uploadResult.success) {
            throw new Error(uploadResult.error || "Failed to upload file!");
        }

        if (!uploadResult.data?.id) {
            throw new Error("Failed to get file ID!");
        }

        await new Promise(resolve => setTimeout(resolve, 3000));
        showLoading("Getting scan results...");
        
        const analysisResult = await makeRequest('get-analysis', { 
            analysisId: uploadResult.data.id 
        });

        if (!analysisResult.data?.id) {
            throw new Error("Failed to get analysis results!");
        }

        await pollAnalysisResults(analysisResult.data.id, file.name);
    } catch (error) {
        showError(`Error: ${error.message}`);
    }
}

// Update pollAnalysisResults function
async function pollAnalysisResults(analysisId, fileName = '') {
    const maxAttempts = 20;
    let attempts = 0;
    let interval = 2000;

    while (attempts < maxAttempts) {
        try {
            showLoading(`Analyzing${fileName ? ` ${fileName}` : ''}... (${((maxAttempts - attempts) * interval / 1000).toFixed(0)}s remaining)`);

            const report = await makeRequest('get-analysis', { analysisId });
            const status = report.data?.attributes?.status;

            if (!status) throw new Error("Invalid analysis response!");

            if (status === "completed") {
                showFormattedResult(report);
                break;
            }

            if (status === "failed") {
                throw new Error("Analysis failed!");
            }

            if (++attempts >= maxAttempts) {
                throw new Error("Analysis timeout - please try again!");
            }

            interval = Math.min(interval * 1.5, 8000);
            await new Promise(resolve => setTimeout(resolve, interval));
        } catch (error) {
            showError(`Error: ${error.message}`);
            break;
        }
    }
}