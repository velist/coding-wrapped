import assert from "node:assert/strict";
import test from "node:test";
import { demoReport } from "../src/demo.js";
import { lanAddresses, lanIPv4, makeAccessToken, renderTerminalQr } from "../src/lan.js";
import { startServer } from "../src/server.js";

test("phone QR prefers Wi-Fi over virtual interfaces and supports a validated override", () => {
  const ip = (address: string) => [{ address, family: "IPv4", internal: false }];
  const nets = {
    utun3: ip("10.1.1.1"),
    docker0: ip("172.17.0.1"),
    "vEthernet (WSL)": ip("172.24.1.10"),
    Ethernet: ip("10.0.0.8"),
    "Wi-Fi": ip("192.168.1.6"),
    en0: ip("192.168.1.6"),
    en2: ip("169.254.9.1"),
  };
  assert.deepEqual(lanAddresses(undefined, nets), ["192.168.1.6", "10.0.0.8"]);
  assert.equal(lanAddresses("10.0.0.8", nets)[0], "10.0.0.8");
  assert.throws(() => lanAddresses("192.168.1.7", nets), /lan-ip/);
  assert.deepEqual(lanAddresses(undefined, { utun1: nets.utun3 }), []);
});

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
  const server = await startServer(demoReport(2026), 0, { host: "0.0.0.0", token, lanAddresses: ["192.168.1.2"] });
  try {
    const denied = await fetch(server.url);
    assert.equal(denied.status, 401);
    assert.equal((await fetch(server.url + "?token=wrong")).status, 401);
    const allowed = await fetch(`${server.url}?token=${token}`);
    assert.equal(allowed.status, 200);
    const body = await allowed.text();
    assert.match(body, /window\.__LAN__ = \["192.168.1.2"\]/);
    assert.equal(body.includes(token), false);
    assert.equal(allowed.headers.get("referrer-policy"), "no-referrer");
    assert.equal(body.includes("148600000") || body.includes("148.6"), true);
  } finally {
    await server.close();
  }
});
