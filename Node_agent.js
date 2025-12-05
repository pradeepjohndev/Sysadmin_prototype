import { system as _system, cpu as _cpu, osInfo, networkInterfaces, mem as _mem, currentLoad as _currentLoad, cpuTemperature, time as _time } from "systeminformation";

function bytesToGB(bytes) {
  return (bytes / (1024 ** 3)).toFixed(2) + " GB";
}

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

async function collectStaticInfo() {
  try {
    const system = await _system();
    const cpu = await _cpu();
    const os = await osInfo();
    const network = await networkInterfaces();
    const mem = await _mem();

    const staticData = {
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

    console.log("STATIC INFO:");
    console.log(staticData);

    return staticData;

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

    const dynamicData = {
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

    console.log("DYNAMIC INFO:");
    console.log(dynamicData);

    return dynamicData;

  } catch (error) {
    console.error("Error collecting dynamic info:", error);
  }
}

async function startAgent() {
  console.log("Node Agent Started");
  await collectStaticInfo(); 
  setInterval(collectDynamicInfo, 1000); 
}

startAgent();
