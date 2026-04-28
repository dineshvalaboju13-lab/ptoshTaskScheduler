import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fetch from 'node-fetch';
import serverModule from '../server';

const { app, store } = serverModule;
let server;
let base;

beforeAll(async () => {
  // start server on ephemeral port
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      // @ts-ignore
      const port = server.address().port;
      base = `http://localhost:${port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  if (server) await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
});

describe('Backend integration', () => {
  it('POST -> GET slots -> DELETE works', async () => {
    const rule = {
      frequency: 'WEEKLY',
      interval: 1,
      weekdays: [1],
      startDate: '2024-06-03',
      startTime: '09:00',
      endTime: '10:00',
      endCondition: 'AFTER_OCCURRENCES',
      occurrences: 2,
      timezone: 'UTC',
      title: 'integration-test'
    };

    // create
    const resCreate = await fetch(`${base}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule)
    });
    expect(resCreate.status).toBe(201);
    const saved = await resCreate.json();
    expect(saved.id).toBeTruthy();

    // fetch slots
    const resSlots = await fetch(`${base}/appointments/${saved.id}/slots`);
    expect(resSlots.status).toBe(200);
    const slots = await resSlots.json();
    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBeGreaterThan(0);

    // delete
    const resDel = await fetch(`${base}/appointments/${saved.id}`, { method: 'DELETE' });
    expect([200,204]).toContain(resDel.status);

    // ensure gone
    const resList = await fetch(`${base}/appointments`);
    const all = await resList.json();
    expect(all.find(a => a.id === saved.id)).toBeUndefined();
  });
});
