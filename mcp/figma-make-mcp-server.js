#!/usr/bin/env node
import { RealFigmaMakeAgent } from '../figma-make-agent.js';
import { z } from 'zod';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { sanitizeString } from '../security/sanitize.js';
import { asErrorResponse } from '../lib/error-handler.js';
import { logger } from '../lib/logging.js';

const server = new Server({ name: 'figma-make-mcp', version: '1.0.0' });

async function withAgent(fn) {
  const agent = new RealFigmaMakeAgent();
  try {
    return await fn(agent);
  } finally {
    await agent.close();
  }
}

server.tool('figma-make.login', {
  description: 'Login to Figma via UI and persist session to storageState.json',
  inputSchema: z.object({ headless: z.boolean().optional(), storagePath: z.string().default('storageState.json') }),
  handler: async ({ headless = true, storagePath }) => {
    try {
      const password = process.env.FIGMA_PASSWORD;
      if (!password) throw new Error('Missing FIGMA_PASSWORD');
      await withAgent(async (agent) => {
        await agent.openBrowser({ headless });
        await agent.authenticate(password);
        await agent.saveStorageState(storagePath);
      });
      return { ok: true, storagePath };
    } catch (err) {
      logger.error('mcp.figmaMake.login.failed', { error: err?.message });
      return asErrorResponse(err);
    }
  },
});

server.tool('figma-make.navigateToTeam', {
  description: 'Navigate to the team workspace; requires existing storage state',
  inputSchema: z.object({ storagePath: z.string().default('storageState.json'), headless: z.boolean().optional() }),
  handler: async ({ storagePath, headless = true }) => {
    try {
      let screenshot;
      await withAgent(async (agent) => {
        await agent.openBrowser({ headless, storageStatePath: storagePath });
        await agent.navigateToTeam();
        screenshot = 'figma-team-workspace.png';
      });
      return { ok: true, screenshot };
    } catch (err) {
      logger.error('mcp.figmaMake.navigate.failed', { error: err?.message });
      return asErrorResponse(err);
    }
  },
});

server.tool('figma-make.findMakeFeatures', {
  description: 'Discover Make features; requires existing storage state',
  inputSchema: z.object({ storagePath: z.string().default('storageState.json'), headless: z.boolean().optional() }),
  handler: async ({ storagePath, headless = true }) => {
    try {
      let screenshot;
      await withAgent(async (agent) => {
        await agent.openBrowser({ headless, storageStatePath: storagePath });
        await agent.findMakeFeatures();
        screenshot = 'figma-make-interface-found.png';
      });
      return { ok: true, screenshot };
    } catch (err) {
      logger.error('mcp.figmaMake.findMake.failed', { error: err?.message });
      return asErrorResponse(err);
    }
  },
});

server.tool('figma-make.createDesign', {
  description: 'Create a design with a prompt using discovered Make interface',
  inputSchema: z.object({ prompt: z.string(), storagePath: z.string().default('storageState.json'), headless: z.boolean().optional() }),
  handler: async ({ prompt, storagePath, headless = true }) => {
    try {
      const cleanPrompt = sanitizeString(prompt);
      let resultScreenshot;
      await withAgent(async (agent) => {
        await agent.openBrowser({ headless, storageStatePath: storagePath });
        await agent.createDesign(cleanPrompt);
        resultScreenshot = 'figma-make-result.png';
      });
      return { ok: true, screenshot: resultScreenshot };
    } catch (err) {
      logger.error('mcp.figmaMake.create.failed', { error: err?.message });
      return asErrorResponse(err);
    }
  },
});

server.tool('figma-make.saveStorageState', {
  description: 'Save current storage state to a file (advanced)',
  inputSchema: z.object({ path: z.string().default('storageState.json') }),
  handler: async ({ path }) => {
    await withAgent(async (agent) => {
      await agent.openBrowser({ headless: true });
      await agent.saveStorageState(path);
    });
    return { ok: true, path };
  },
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('figma-make-mcp server ready on stdio');
