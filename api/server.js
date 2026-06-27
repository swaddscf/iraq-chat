const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Load all API files dynamically
const apiDir = __dirname;
fs.readdirSync(apiDir).forEach(file => {
  if (file.endsWith('.js') && file !== 'server.js' && file !== 'package.json') {
    const routePath = '/' + file.replace('.js', '');
    try {
      const handler = require(path.join(apiDir, file));
      
      // Convert Vercel/Netlify handler to Express route
      app.all(routePath, async (req, res) => {
        try {
          // Create mock req/res for Vercel handler
          const mockReq = {
            method: req.method,
            query: req.query,
            body: req.body,
            headers: req.headers
          };
          
          const mockRes = {
            setHeader: (name, value) => res.setHeader(name, value),
            status: (code) => {
              res.status(code);
              return mockRes;
            },
            json: (data) => res.json(data),
            end: () => res.end()
          };
          
          await handler.default(mockReq, mockRes);
        } catch (err) {
          console.error(`Error in ${file}:`, err);
          res.status(500).json({ error: err.message });
        }
      });
      
      console.log(`Loaded route: ${routePath}`);
    } catch (err) {
      console.error(`Failed to load ${file}:`, err);
    }
  }
});

app.get('/', (req, res) => {
  res.json({ message: 'Iraq Chat API is running' });
});

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
