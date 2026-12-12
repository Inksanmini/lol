#!/usr/bin/env node
/**
 * HEX.GG LoL Client Auto-Link Bridge (100% Read-Only Official LCU API)
 * - Only reads local League of Legends Client lockfile & /lol-champ-select/v1/session
 * - No memory reading, no game injection, no automated clicks (Riot-safe)
 * - Serves http://127.0.0.1:29999/current-champion for https://inksanmini.github.io/lol/
 */
"use strict";

const http = require("http");
const https = require("https");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

const BRIDGE_PORT = 29999;
const ALLOWED_ORIGINS = new Set([
  "https://inksanmini.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:3000"
]);

function findLockfileCredentials() {
  const candidates = [];
  if (process.platform === "win32") {
    for (const drive of ["C:", "D:", "E:", "F:"]) {
      candidates.push(path.join(drive, "\\Riot Games\\League of Legends\\lockfile"));
      candidates.push(path.join(drive, "\\Garena\\Games\\32775\\Game\\..\\lockfile"));
    }
  } else if (process.platform === "darwin") {
    candidates.push("/Applications/League of Legends.app/Contents/LoL/lockfile");
    candidates.push(path.join(os.homedir(), "Applications/League of Legends.app/Contents/LoL/lockfile"));
  }

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parts = fs.readFileSync(p, "utf-8").trim().split(":");
        if (parts.length >= 4 && parts[2] && parts[3]) {
          return { port: Number(parts[2]), token: parts[3] };
        }
      }
    } catch (_) {}
  }

  // Fallback: inspect LeagueClientUx process command-line args (works on any custom install path)
  try {
    let out = "";
    if (process.platform === "win32") {
      out = execSync(
        'powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name=\'LeagueClientUx.exe\'\\" | Select-Object -ExpandProperty CommandLine"',
        { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }
      );
    } else {
      out = execSync("ps aux | grep LeagueClientUx | grep -v grep", {
        encoding: "utf-8",
        stdio: ["ignore", "pipe", "ignore"]
      });
    }
    const portMatch = out.match(/--app-port=([0-9]+)/);
    const tokenMatch = out.match(/--remoting-auth-token=([\w-]+)/);
    if (portMatch && tokenMatch) {
      return { port: Number(portMatch[1]), token: tokenMatch[1] };
    }
  } catch (_) {}

  return null;
}

function lcuGet(creds, endpoint) {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`riot:${creds.token}`).toString("base64");
    const req = https.request(
      {
        hostname: "127.0.0.1",
        port: creds.port,
        path: endpoint,
        method: "GET",
        rejectUnauthorized: false,
        headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
        timeout: 2500
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(body));
            } catch (_) {
              resolve(null);
            }
          } else {
            resolve(null);
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("LCU timeout"));
    });
    req.end();
  });
}

async function getCurrentLolState() {
  const creds = findLockfileCredentials();
  if (!creds) {
    return { connected: false, inChampSelect: false, championKey: null, benchChampionKeys: [], phase: "Offline" };
  }

  try {
    const phase = (await lcuGet(creds, "/lol-gameflow/v1/gameflow-phase")) || "Lobby";
    const session = await lcuGet(creds, "/lol-champ-select/v1/session");
    if (session && Array.isArray(session.myTeam)) {
      const me = session.myTeam.find((p) => p.cellId === session.localPlayerCellId);
      const championKey = me && me.championId ? String(me.championId) : null;
      const benchChampionKeys = Array.isArray(session.benchChampions)
        ? session.benchChampions.map((b) => String(b.championId)).filter(Boolean)
        : [];
      return {
        connected: true,
        inChampSelect: true,
        championKey,
        benchChampionKeys,
        phase: String(phase)
      };
    }
    return {
      connected: true,
      inChampSelect: false,
      championKey: null,
      benchChampionKeys: [],
      phase: String(phase)
    };
  } catch (_) {
    return { connected: false, inChampSelect: false, championKey: null, benchChampionKeys: [], phase: "Disconnected" };
  }
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url && req.url.startsWith("/current-champion")) {
    const state = await getCurrentLolState();
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(state));
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("HEX.GG LoL Client Bridge is running on http://127.0.0.1:29999");
});

server.listen(BRIDGE_PORT, "127.0.0.1", () => {
  console.log("==========================================================");
  console.log("  HEX.GG LoL 選角房自動連動橋接器已啟動！");
  console.log("  監聽位址：http://127.0.0.1:29999/current-champion");
  console.log("  請打開 https://inksanmini.github.io/lol/ 並點擊「連結 LoL」");
  console.log("  （100% 唯讀官方 LCU 選角狀態，保持此視窗開啟即可）");
  console.log("==========================================================");
});
