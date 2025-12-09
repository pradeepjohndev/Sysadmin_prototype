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
  console.log(`Agent API running at http://localhost:${PORT}`);
  await collectStaticInfo();
});

