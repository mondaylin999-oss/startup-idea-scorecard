#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT) || 3012;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const SEED_PATH = path.join(ROOT, 'data', 'seed.json');
const STATE_PATH = path.join(ROOT, 'data', 'state.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function ensureState() {
  if (!fs.existsSync(STATE_PATH)) fs.copyFileSync(SEED_PATH, STATE_PATH);
}

function readState() {
  ensureState();
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}

function writeState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n');
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function text(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

function clampScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 1;
  return Math.min(5, Math.max(1, Math.round(number)));
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent((urlPath || '/').split('?')[0]);
  const relative = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(PUBLIC, relative));
  if (!resolved.startsWith(PUBLIC)) return null;
  return resolved;
}

async function handleApi(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/health') {
    json(res, 200, { ok: true, app: 'startup-idea-scorecard' });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/api/state') {
    json(res, 200, readState());
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/reset') {
    fs.copyFileSync(SEED_PATH, STATE_PATH);
    json(res, 200, readState());
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/ideas') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const pitch = String(body.pitch || '').trim();
    if (!name || !pitch) {
      json(res, 400, { error: 'name and pitch are required' });
      return;
    }
    const state = readState();
    const scores = {};
    for (const criterion of state.criteria) scores[criterion.id] = 3;
    const idea = {
      id: 'idea-' + Date.now(),
      name,
      pitch,
      audience: String(body.audience || 'Not named yet').trim() || 'Not named yet',
      scores,
    };
    state.ideas.push(idea);
    writeState(state);
    json(res, 201, state);
    return;
  }
  if (req.method === 'POST' && url.pathname === '/api/ideas/score') {
    const body = await readBody(req);
    const state = readState();
    const idea = state.ideas.find((entry) => entry.id === body.id);
    if (!idea) {
      json(res, 404, { error: 'Idea not found' });
      return;
    }
    const criterionId = String(body.criterionId || '');
    if (!state.criteria.some((criterion) => criterion.id === criterionId)) {
      json(res, 400, { error: 'Unknown criterion' });
      return;
    }
    idea.scores[criterionId] = clampScore(body.score);
    writeState(state);
    json(res, 200, state);
    return;
  }
  json(res, 404, { error: 'Unknown API route' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    const filePath = safePublicPath(url.pathname);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      text(res, 404, 'Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

ensureState();
server.listen(PORT, HOST, () => {
  console.log('Startup Idea Scorecard running at http://' + HOST + ':' + PORT);
});
