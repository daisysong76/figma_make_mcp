#!/usr/bin/env node
import { z } from 'zod';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { sanitizeString } from '../security/sanitize.js';
import { asErrorResponse } from '../lib/error-handler.js';
import { logger } from '../lib/logging.js';

const server = new Server({ name: 'amplitude-mcp', version: '1.0.0' });

const amplitudeEventSchema = z.object({
  userId: z.string().optional(),
  deviceId: z.string().optional(),
  eventType: z.string(),
  eventProperties: z.record(z.any()).optional(),
  userProperties: z.record(z.any()).optional(),
  time: z.number().int().optional(),
  insertId: z.string().optional(),
  appVersion: z.string().optional(),
  platform: z.string().optional(),
  osName: z.string().optional(),
  osVersion: z.string().optional(),
  deviceBrand: z.string().optional(),
  deviceManufacturer: z.string().optional(),
  deviceModel: z.string().optional(),
});

server.tool('amplitude.ingestEvent', {
  description: 'Send a single analytics event to Amplitude (HTTP V2 Ingest). Requires AMPLITUDE_API_KEY.',
  inputSchema: amplitudeEventSchema,
  handler: async (payload) => {
    try {
      const apiKey = process.env.AMPLITUDE_API_KEY;
      if (!apiKey) throw new Error('Missing AMPLITUDE_API_KEY');
      const zone = (process.env.AMPLITUDE_SERVER_ZONE || 'US').toUpperCase();
      const endpoint = zone === 'EU' ? 'https://api.eu.amplitude.com/2/httpapi' : 'https://api2.amplitude.com/2/httpapi';

      const body = {
        api_key: apiKey,
        events: [
          {
            user_id: sanitizeString(payload.userId || ''),
            device_id: sanitizeString(payload.deviceId || ''),
            event_type: sanitizeString(payload.eventType),
            event_properties: payload.eventProperties || {},
            user_properties: payload.userProperties || {},
            time: payload.time || Date.now(),
            insert_id: sanitizeString(payload.insertId || ''),
            app_version: sanitizeString(payload.appVersion || ''),
            platform: sanitizeString(payload.platform || ''),
            os_name: sanitizeString(payload.osName || ''),
            os_version: sanitizeString(payload.osVersion || ''),
            device_brand: sanitizeString(payload.deviceBrand || ''),
            device_manufacturer: sanitizeString(payload.deviceManufacturer || ''),
            device_model: sanitizeString(payload.deviceModel || ''),
          },
        ],
      };

      if (!body.events[0].user_id && !body.events[0].device_id) {
        throw new Error('Either userId or deviceId is required');
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      if (!res.ok) {
        logger.error('amplitude.ingest.failed', { status: res.status, text });
        return asErrorResponse(new Error(`Amplitude error ${res.status}: ${text}`));
      }
      logger.info('amplitude.ingest.ok');
      return { ok: true };
    } catch (err) {
      logger.error('amplitude.ingest.exception', { error: err?.message });
      return asErrorResponse(err);
    }
  },
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('amplitude-mcp server ready on stdio');


