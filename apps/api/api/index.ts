import type { IncomingMessage, ServerResponse } from 'node:http';
import { createConfiguredApp } from '../src/main';

let cachedHandler: ((req: IncomingMessage, res: ServerResponse) => void) | null = null;
let initPromise: Promise<(req: IncomingMessage, res: ServerResponse) => void> | null = null;

async function getServerlessHandler() {
  if (cachedHandler) {
    return cachedHandler;
  }
  if (!initPromise) {
    initPromise = (async () => {
      const app = await createConfiguredApp();
      await app.init();
      const instance = app.getHttpAdapter().getInstance() as (
        req: IncomingMessage,
        res: ServerResponse,
      ) => void;
      cachedHandler = instance;
      return instance;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const expressHandler = await getServerlessHandler();
  return expressHandler(req, res);
}
