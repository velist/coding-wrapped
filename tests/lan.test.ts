import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { lanIPv4, makeAccessToken, renderTerminalQr } from "../src/lan.js";
import { startServer } from "../src/server.js";

test("lan helpers make a token, optional ipv4, and a terminal qr", () => {
  const token = makeAccessToken();
  assert.equal(token.length >= 8, true);
  const ip = lanIPv4();
  if (ip) assert.match(ip, /^\d+\.\d+\.\d+\.\d+$/);
  const qr = renderTerminalQr("http://192.168.1.8:4173/?token=demo");
  assert.equal(qr.includes("█") || qr.includes("▀") || qr.includes("▄"), true);
});

test("default server stays reachable without a token", async () => {
  const server = await startServer(demoReport(2026), 0);
  try {
    assert.match(server.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    const res = await fetch(server.url);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.equal(body.includes("window.__HOSTED__ = false"), true);
  } finally {
    await server.close();
  }
});

test("lan server rejects requests without the access token", async () => {
  const token = "test-token-123";
  const server = await startServer(demoReport(2026), 0, { host: "127.0.0.1", token });
  try {
    const denied = await fetch(server.url);
    assert.equal(denied.status, 401);
    const allowed = await fetch(`${server.url}?token=${token}`);
    assert.equal(allowed.status, 200);
    const body = await allowed.text();
    assert.equal(body.includes("148600000") || body.includes("148.6"), true);
  } finally {
    await server.close();
  }
});
