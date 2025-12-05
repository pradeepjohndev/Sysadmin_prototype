/* import express, { json } from "express";
import cors from "cors";
import { system as _system, cpu as _cpu, osInfo, networkInterfaces, mem as _mem, currentLoad as _currentLoad, cpuTemperature, time as _time } from "systeminformation";
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(json());

function bytesToGB(bytes) {
  return (bytes / (1024 ** 3)).toFixed(2) + " GB";
}

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

let staticCache = {};
async function collectStaticInfo() {
  try {
    const system = await _system();
    const cpu = await _cpu();
    const os = await osInfo();
    const network = await networkInterfaces();
    const mem = await _mem();

    staticCache = {
      system: {
        manufacturer: system.manufacturer,
        model: system.model,
        version: system.version,
        serial: system.serial
      },

      cpu: {
        brand: cpu.brand,
        cores: cpu.cores,
        speed: cpu.speed + " GHz",
        speedMin: cpu.speedmin + " GHz",
        speedMax: cpu.speedmax + " GHz"
      },

      memory: {
        total: bytesToGB(mem.total)
      },

      os: {
        platform: os.platform,
        distro: os.distro,
        release: os.release
      },

      network: {
        mac: network[0]?.mac || "N/A"
      }
    };

    console.log("Static information collected and cached");
  } catch (error) {
    console.error("Error collecting static info:", error);
  }
}

async function collectDynamicInfo() {
  try {
    const load = await _currentLoad();
    const temp = await cpuTemperature();
    const mem = await _mem();
    const time = await _time();
    const net = await networkInterfaces();

    return {
      uptime: formatUptime(time.uptime),

      cpu: {
        currentLoad: load.currentLoad.toFixed(2) + " %",
        user: load.currentLoadUser.toFixed(2) + " %",
        system: load.currentLoadSystem.toFixed(2) + " %",
        idle: load.currentLoadIdle.toFixed(2) + " %"
      },

      temperature: {
        current: (temp.main || 0) + " °C",
        max: (temp.max || 0) + " °C"
      },

      memory: {
        free: bytesToGB(mem.free),
        used: bytesToGB(mem.used)
      },

      network: {
        ip: net[0]?.ip4 || "N/A"
      }
    };

  } catch (error) {
    console.error("Error collecting dynamic info:", error);
    return { error: "Failed to read dynamic info" };
  }
}

app.get("/", (req, res) => {
  res.send("✔ Node Agent API is running. Use /static or /dynamic");
});

app.get("/static", (req, res) => {
  res.json({
    status: "success",
    data: staticCache
  });
});

app.get("/dynamic", async (req, res) => {
  const dynamicData = await collectDynamicInfo();
  res.json({
    status: "success",
    data: dynamicData
  });
});

app.listen(PORT, async () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  await collectStaticInfo();
});
 */


import express from "express";
import cors from "cors";
import si from "systeminformation";

const app = express();
const PORT = process.env.PORT || 5000;

function bytesToGB(bytes) {
  return (bytes / (1024 ** 3)).toFixed(2) + " GB";
}

function formatUptime(seconds) {
  const pad = (v) => (v < 10 ? "0" + v : v);
  const h = pad(Math.floor(seconds / 3600));
  const m = pad(Math.floor((seconds % 3600) / 60));
  const s = pad(Math.floor(seconds % 60));
  return `${h}:${m}:${s}`;
}

let staticCache = {};

async function collectStaticInfo() {
  const system = await si.system();
  const cpu = await si.cpu();
  const os = await si.osInfo();
  const network = await si.networkInterfaces();
  const mem = await si.mem();

  staticCache = {
    system: {
      manufacturer: system.manufacturer,
      model: system.model,
      version: system.version,
      serial: system.serial
    },
    cpu: {
      brand: cpu.brand,
      cores: cpu.cores,
      speed: cpu.speed + " GHz",
      speedMin: cpu.speedmin + " GHz",
      speedMax: cpu.speedmax + " GHz"
    },
    memory: {
      total: bytesToGB(mem.total)
    },
    os: {
      platform: os.platform,
      distro: os.distro,
      release: os.release
    },
    network: {
      mac: network[0]?.mac || "N/A"
    }
  };
}

async function collectDynamicInfo() {
  const load = await si.currentLoad();
  const temp = await si.cpuTemperature();
  const mem = await si.mem();
  const time = await si.time();
  const net = await si.networkInterfaces();

  return {
    uptime: formatUptime(time.uptime),
    cpu: {
      currentLoad: load.currentLoad.toFixed(2) + " %",
      user: load.currentLoadUser.toFixed(2) + " %",
      system: load.currentLoadSystem.toFixed(2) + " %",
      idle: load.currentLoadIdle.toFixed(2) + " %"
    },
    temperature: {
      current: (temp.main || 0) + " °C",
      max: (temp.max || 0) + " °C"
    },
    memory: {
      free: bytesToGB(mem.free),
      used: bytesToGB(mem.used)
    },
    network: {
      ip: net[0]?.ip4 || "N/A"
    }
  };
}

app.use(cors());

app.get("/stream", async (req, res) => {
  console.log("Frontend connected to SSE");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const interval = setInterval(async () => {
    const data = await collectDynamicInfo();
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }, 1000);

  req.on("close", () => {
    console.log("Frontend disconnected");
    clearInterval(interval);
    res.end();
  });
});

app.get("/", (req, res) => {
  res.send(" Node Agent Running");
});

app.get("/static", (req, res) => {
  res.json({ status: "success", data: staticCache });
});

app.get("/dynamic", async (req, res) => {
  res.json({ status: "success", data: await collectDynamicInfo() });
});

app.listen(PORT, async () => {
  console.log(`🚀 Agent API running at http://localhost:${PORT}`);
  await collectStaticInfo();
});

