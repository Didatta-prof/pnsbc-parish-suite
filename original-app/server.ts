import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import Airtable from 'airtable';
import dotenv from 'dotenv';
import { parseStringPromise } from 'xml2js';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route to get data from Airtable
  app.get('/api/airtable/:table', async (req, res) => {
    try {
      const { table } = req.params;
      const apiKey = process.env.AIRTABLE_API_KEY;
      const baseId = process.env.AIRTABLE_BASE_ID;

      if (!apiKey || !baseId) {
        return res.status(500).json({ error: 'Configuração do Airtable ausente. Defina AIRTABLE_API_KEY e AIRTABLE_BASE_ID nas variáveis de ambiente.' });
      }

      const base = new Airtable({ apiKey }).base(baseId);
      const records = await base(table).select().all();
      
      const data = records.map(record => {
        const normalizedFields: any = {};
        for (const [key, value] of Object.entries(record.fields)) {
          const normalizedKey = key.toString().toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
          normalizedFields[normalizedKey] = value;
        }
        return {
          id: record.id,
          ...normalizedFields
        };
      });

      res.json({ values: data });
    } catch (error: any) {
      if (error.statusCode === 404 || (error.message && error.message.includes('Could not find'))) {
        return res.json({ values: [] });
      }
      console.error(`Error fetching airtable ${req.params.table}:`, error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // API route to get youtube videos
  app.get('/api/youtube', async (req, res) => {
    try {
      const response = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=UC3UPKgteAHiUPCd7x72YlWA');
      const xml = await response.text();
      const data = await parseStringPromise(xml);
      
      let items: any[] = [];
      if (data && data.feed && data.feed.entry) {
        items = data.feed.entry.slice(0, 10).map((entry: any) => {
          return {
            id: entry['yt:videoId'][0],
            title: entry.title[0],
            pubDate: entry.published[0]
          };
        });
      }
      
      res.json({ items });
    } catch (error: any) {
      console.error('Error fetching youtube:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
