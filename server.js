import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import health from './api/health.js';
import livekitToken from './api/livekit/token.js';
import createInvoice from './api/payments/create-invoice.js';
import paymentWebhook from './api/payments/webhook.js';
import blobUpload from './api/blob/upload.js';

const port = Number(process.env.PORT || 3000);
const distRoot = resolve(process.cwd(), 'dist');
const apiHandlers = new Map([
  ['/api/health', health],
  ['/api/livekit/token', livekitToken],
  ['/api/payments/create-invoice', createInvoice],
  ['/api/payments/webhook', paymentWebhook],
  ['/api/blob/upload', blobUpload],
]);

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const handler = apiHandlers.get(url.pathname);
    if (handler) return await handleApi(handler, req, res);
    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { ok: false, error: 'API route not found' });
    return await serveStatic(url.pathname, res);
  } catch (error) {
    console.error('request_failed', error.message);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Internal server error' });
    else res.end();
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`adult-live-streaming-mvp listening on ${port}`);
});

async function handleApi(handler, req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    req.body = await readRequestBody(req);
  }
  const response = createResponseAdapter(res);
  await handler(req, response);
}

async function readRequestBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > 8 * 1024 * 1024) throw new Error('Request body is too large');
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function createResponseAdapter(res) {
  return {
    status(code) {
      res.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      res.setHeader(name, value);
      return this;
    },
    json(payload) {
      if (!res.headersSent) res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(payload));
    },
    end(body) {
      res.end(body);
    },
  };
}

async function serveStatic(requestPath, res) {
  const decoded = decodeURIComponent(requestPath);
  const safePath = normalize(decoded).replace(/^([.][.][/\\])+/, '');
  let filePath = join(distRoot, safePath === '/' ? 'index.html' : safePath);

  try {
    const fileStat = await stat(filePath);
    if (fileStat.isDirectory()) filePath = join(filePath, 'index.html');
  } catch {
    if (!extname(safePath)) filePath = join(distRoot, 'index.html');
  }

  try {
    const body = await readFile(filePath);
    const contentType = mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable');
    res.end(body);
  } catch {
    sendJson(res, 404, { ok: false, error: 'Not found' });
  }
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
