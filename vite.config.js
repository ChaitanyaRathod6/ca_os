import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve } from 'path'

function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), '.env')
    const content = readFileSync(envPath, 'utf-8')
    const env = {}
    content.split('\n').forEach((line) => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) return
      const eqIdx = trimmed.indexOf('=')
      if (eqIdx === -1) return
      const key = trimmed.slice(0, eqIdx).trim()
      let value = trimmed.slice(eqIdx + 1).trim()
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1)
      }
      env[key] = value
    })
    return env
  } catch {
    return {}
  }
}

function storageProxy() {
  return {
    name: 'supabase-storage-proxy',
    configureServer(server) {
      server.middlewares.use('/api/upload-to-supabase', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        const env = loadEnv()
        const supabaseUrl = env.VITE_SUPABASE_URL
        const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !serviceRoleKey) {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Supabase credentials not configured' }))
          return
        }

        let body = ''
        req.on('data', (chunk) => { body += chunk })
        req.on('end', async () => {
          try {
            const { filePath, fileContent, fileType } = JSON.parse(body)

            if (!filePath || !fileContent) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'Missing filePath or fileContent' }))
              return
            }

            const base64Data = fileContent.split(',')[1] || fileContent
            const buffer = Buffer.from(base64Data, 'base64')
            const blob = new Blob([buffer], { type: fileType || 'application/octet-stream' })

            const adminClient = createClient(supabaseUrl, serviceRoleKey)
            const { error: uploadError } = await adminClient.storage
              .from('workflow-uploads')
              .upload(filePath, blob, { upsert: true, contentType: fileType })

            if (uploadError) {
              console.error('[Storage Proxy] Upload error:', uploadError.message)
              res.statusCode = 500
              res.end(JSON.stringify({ error: uploadError.message }))
              return
            }

            const { data: urlData } = adminClient.storage
              .from('workflow-uploads')
              .getPublicUrl(filePath)

            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ publicUrl: urlData.publicUrl }))
          } catch (err) {
            console.error('[Storage Proxy] Error:', err.message)
            res.statusCode = 500
            res.end(JSON.stringify({ error: err.message }))
          }
        })
      })
    },
  }
}

function googleSheetsProxy() {
  return {
    name: 'google-sheets-proxy',
    configureServer(server) {
      server.middlewares.use('/api/sheets', async (req, res) => {
        const gid = new URL(req.url, 'http://localhost').searchParams.get('gid');
        if (!gid) {
          res.statusCode = 400;
          res.end('Missing gid parameter');
          return;
        }
        const SHEET_ID = '1_SfnQkdAIuNFMGJTi4I0pHdfA4EwaDIb3XZpZYe-9M0';
        const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
        try {
          const googleResp = await fetch(url);
          if (!googleResp.ok) {
            res.statusCode = googleResp.status;
            res.end(`Google Sheets returned ${googleResp.status}`);
            return;
          }
          const text = await googleResp.text();
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.end(text);
        } catch (err) {
          res.statusCode = 502;
          res.end(`Proxy error: ${err.message}`);
        }
      });
    },
  };
}

function puchoWebhookProxy() {
  return {
    name: 'pucho-webhook-proxy',
    configureServer(server) {
      server.middlewares.use('/api/pucho-webhook', async (req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Pucho-Target');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const webhookUrl = req.headers['x-pucho-target'];

        if (!webhookUrl) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Missing X-Pucho-Target header' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', async () => {
          try {
            const puchoResp = await fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body,
            });
            const data = await puchoResp.json();
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(data));
          } catch (err) {
            console.error('[Pucho Proxy] Error:', err.message);
            res.statusCode = 502;
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    storageProxy(),
    googleSheetsProxy(),
    puchoWebhookProxy(),
  ],
  server: {
    watch: {
      ignored: ['**/node_modules/**', '**/*.docx', '**/*.xlsx', '**/*.pdf', '**/*.csv'],
    },
  },
})
