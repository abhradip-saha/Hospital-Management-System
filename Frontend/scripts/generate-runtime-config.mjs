import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const envFile = path.join(frontendDirectory, '.env');

function readBackendUrl() {
  let envFileValues = {};

  try {
    const contents = readFileSync(envFile, 'utf8').replace(/^\uFEFF/, '');
    envFileValues = Object.fromEntries(
      contents
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((line) => {
          const separator = line.indexOf('=');
          if (separator <= 0) {
            throw new Error(`Invalid .env entry: ${line}`);
          }

          const key = line.slice(0, separator).trim();
          let value = line.slice(separator + 1).trim();
          if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
          ) {
            value = value.slice(1, -1);
          }
          return [key, value];
        }),
    );
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }

  const backendUrl = process.env.BACKEND_URL?.trim() || envFileValues.BACKEND_URL;
  if (!backendUrl) {
    throw new Error(
      'Set BACKEND_URL in Frontend/.env or in the process environment.',
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(backendUrl);
  } catch {
    throw new Error('BACKEND_URL must be an absolute HTTP or HTTPS URL.');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new Error('BACKEND_URL must use HTTP or HTTPS.');
  }
  if (parsedUrl.search || parsedUrl.hash) {
    throw new Error('BACKEND_URL must not include a query string or fragment.');
  }
  if (parsedUrl.pathname.replace(/\/+$/, '').endsWith('/api')) {
    throw new Error('Set BACKEND_URL without the /api suffix.');
  }

  return `${parsedUrl.origin}${parsedUrl.pathname.replace(/\/+$/, '')}/api`;
}

const config = {
  apiBaseUrl: readBackendUrl(),
};
const configFile = path.join(frontendDirectory, 'public', 'runtime-config.js');
writeFileSync(
  configFile,
  `window.__HOSPITAL_CONFIG__ = ${JSON.stringify(config)};\n`,
  'utf8',
);
console.log('Generated public/runtime-config.js');
