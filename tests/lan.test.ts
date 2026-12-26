import assert from "node:assert/strict";
import http from "node:http";
import os from "node:os";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { demoReport } from "../src/demo.js";
import { lanAddresses, lanIPv4, makeAccessToken, renderTerminalQr, watchLanAddresses } from "../src/lan.js";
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

test("a running phone QR follows Wi-Fi → offline → hotspot and restores a preferred IP", (t) => {
  const wifi = "192.168.1.8";
  const hotspot = "172.20.10.2";
  let addresses = [wifi];
  t.mock.method(os, "networkInterfaces", () => {
    if (!addresses.length) throw new Error("interface disappeared");
    return { en0: addresses.map(address => ({ address, family: "IPv4", internal: false })) };
  });
  t.mock.timers.enable({ apis: ["setInterval"] });
  const updates: string[][] = [];
  const stop = watchLanAddresses(wifi, lanAddresses(wifi), ips => updates.push(ips));
  for (const next of [[wifi], [], [hotspot], [hotspot], [hotspot, wifi]]) {
    addresses = next;
    t.mock.timers.tick(2000);
  }
  stop();
  addresses = [];
  t.mock.timers.tick(2000);
  assert.deepEqual(updates, [[], [hotspot], [wifi, hotspot]]);
});

test("default server stays reachable without a token", async () => {
  const server = await startServer(demoReport(2026), 0);
  try {
    assert.match(server.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    const res = await fetch(server.url);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.equal(body.includes("window.__HOSTED__ = false"), true);
    assert.equal((await fetch(server.url + "lan-status")).status, 404);
  } finally {
    await server.close();
  }
});

test("the desktop QR can start offline and get new addresses without changing the token", async () => {
  const token = makeAccessToken();
  const server = await startServer(demoReport(2026), 0, { host: "0.0.0.0", token });
  try {
    const endpoint = server.url + "lan-status";
    assert.equal((await fetch(endpoint)).status, 401);
    assert.equal((await fetch(endpoint + "?token=expired")).status, 401);
    for (const addresses of [[], ["192.168.1.8"], [], ["172.20.10.2"]]) {
      server.setLanAddresses(addresses);
      const status = await fetch(endpoint + "?token=" + token);
      assert.equal(status.status, 200);
      assert.equal(status.headers.get("cache-control"), "no-store");
      assert.deepEqual(await status.json(), { addresses, lastRequest: null });
      const desktop = await fetch(server.url + "?token=" + token);
      assert.ok((await desktop.text()).includes("window.__LAN__ = " + JSON.stringify(addresses)));
    }
    const ip = lanIPv4();
    if (ip) {
      const fromLan = endpoint.replace("127.0.0.1", ip);
      assert.equal((await fetch(fromLan + "?token=" + token)).status, 404);
    }
  } finally {
    await server.close();
  }
});

test("a LAN download, first paint and missing token produce distinct desktop states", async (t) => {
  // Bind the client to a different interface, keeping all traffic on this machine.
  const client = lanIPv4();
  if (!client) return t.skip("needs a second IPv4 address");
  const token = makeAccessToken();
  const results: string[] = [];
  const server = await startServer(demoReport(2026), 0, {
    token, lanAddresses: ["127.0.0.1"], onLanRequest: result => results.push(result),
  });
  const phone = (path: string, method = "GET", encoding = "gzip") =>
    new Promise<{ status?: number; encoding?: string; body: Buffer }>((resolve, reject) => {
      const req = http.request(server.url + path, {
        localAddress: client, agent: false, method, headers: { "accept-encoding": encoding },
      }, res => {
        const chunks: Buffer[] = [];
        res.on("data", b => chunks.push(b));
        res.on("error", reject);
        res.on("end", () => resolve({
          status: res.statusCode, encoding: res.headers["content-encoding"], body: Buffer.concat(chunks),
        }));
      });
      req.on("error", reject);
      req.end();
    });
  try {
    const query = "?token=" + token;
    const status = async () => (await (await fetch(server.url + "lan-status" + query)).json()).lastRequest;
    const desktop = await fetch(server.url + query);
    assert.doesNotMatch(await desktop.text(), /<body data-phone-view/);
    assert.equal((await phone("lan-status" + query)).status, 404);
    assert.equal((await phone("favicon.ico")).status, 401);
    assert.equal(await status(), null);
    assert.equal((await phone("")).status, 401);
    assert.equal((await status()).result, "denied");
    const plain = await phone(query, "GET", "gzip;q=0, identity");
    assert.equal(plain.encoding, undefined);
    const compressed = await phone(query, "GET", "br, gzip, deflate");
    assert.equal(compressed.status, 200);
    assert.equal(compressed.encoding, "gzip");
    assert.ok(compressed.body.length < plain.body.length);
    assert.deepEqual(gunzipSync(compressed.body), plain.body);
    assert.match(plain.body.toString(), /<body data-phone-view/);
    assert.ok(!plain.body.includes(token));
    assert.equal((await phone("lan-ready", "POST")).status, 401);
    assert.equal((await phone("lan-ready" + query)).status, 404);
    assert.equal((await fetch(server.url + "lan-ready" + query, { method: "POST" })).status, 404);
    assert.equal((await status()).result, "sent");
    assert.equal((await phone("lan-ready" + query, "POST")).status, 204);
    assert.deepEqual(await status(), { address: "127.0.0.1", result: "opened" });
    assert.deepEqual(results, ["denied", "sent", "sent", "opened"]);
    server.setLanAddresses([]);
    assert.equal(await status(), null);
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
