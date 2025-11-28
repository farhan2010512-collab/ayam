export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-apikey');

  // Handle preflight request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const API_KEY = "4f4a6df58b549868e190a4c2c6d34c5370d6e0e0e1d19a5fbbcff420ae5c8b6a";
  
  try {
    const { type, url, fileData, analysisId } = req.body;

    let response;
    const baseUrl = 'https://www.virustotal.com/api/v3';

    const options = {
      headers: {
        'x-apikey': API_KEY,
        'accept': 'application/json'
      }
    };

    if (type === 'submit-url') {
      // Submit URL for scanning
      options.method = 'POST';
      options.headers['content-type'] = 'application/x-www-form-urlencoded';
      options.body = `url=${encodeURIComponent(url)}`;
      
      response = await fetch(`${baseUrl}/urls`, options);
    } 
    else if (type === 'submit-file') {
      // Submit file for scanning
      options.method = 'POST';
      options.body = fileData;
      
      response = await fetch(`${baseUrl}/files`, options);
    }
    else if (type === 'get-analysis') {
      // Get analysis results
      options.method = 'GET';
      response = await fetch(`${baseUrl}/analyses/${analysisId}`, options);
    }

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'Request failed');
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
        }
