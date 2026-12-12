const SERVER_URL = (process.env.URL || "http://localhost:3000").replace(/\/$/, "");
const DEVICE_KEY = process.env.KEY || process.env.DEVICE_KEY || "woodguard-device-key-2026";
const INTERVAL = parseInt(process.env.INTERVAL || "2000", 10);
const SPEED_MULTIPLIER = Math.max(1, parseInt(process.env.SPEED || "1", 10));

const SEGMENT_DURATION_MS = Math.max(1500, 6000 / SPEED_MULTIPLIER);
const HOLD_MAX_MS = 90000;

let nav_state = "idle_home";
let station_index = 0;
let moving = false;
let mission_id = null;
let ack_seq = 0;
let route = [];
let hold_start_time = 0;

let soil_pct = 42;
let temp_c = 28.0;
let pump_on = false;
let buzzer_on = false;

async function loop() {
  if (pump_on && nav_state === "at_station") {
    soil_pct = Math.min(55, soil_pct + 7);
  }

  const payload = {
    device_id: "simulator-cli-01",
    nav_state,
    station_index,
    mission_id,
    ack_seq,
    moving,
    temp_c: moving ? null : Math.round(temp_c * 10) / 10,
    air_humidity_pct: moving ? null : 65,
    soil_raw: moving ? 3200 : Math.round(1400 + (3200 - 1400) * (1 - soil_pct / 100)),
    pump_on,
    buzzer_on,
    obstacle_cm: 140,
    uptime_s: Math.floor(process.uptime()),
    rssi: -54,
  };

  try {
    const res = await fetch(`${SERVER_URL}/api/telemetry`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Device-Key": DEVICE_KEY,
      },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    if (!res.ok) {
      console.error(`[Telemetry ${res.status}]`, body);
      return;
    }
    handleResponse(body.commands);
  } catch (err) {
    console.error(`Error sending telemetry: ${err.message}`);
  }
}

function handleResponse(commands) {
  if (!commands) return;
  pump_on = Boolean(commands.pump);
  buzzer_on = Boolean(commands.buzzer);

  if (commands.mission && commands.mission.seq > ack_seq) {
    const action = commands.mission.action;
    console.log(`[Command] action=${action} seq=${commands.mission.seq}`);
    if (action === "start" && nav_state === "idle_home") {
      route = commands.mission.route || [];
      mission_id = commands.mission.id;
      nav_state = "following";
      moving = true;
      scheduleNextEvent(SEGMENT_DURATION_MS, () => {
        station_index = 1;
        nav_state = "at_station";
        moving = false;
        hold_start_time = Date.now();
        soil_pct = 42;
        temp_c = 28.0;
      });
    } else if (action === "pause") {
      nav_state = "paused";
      moving = false;
    } else if (action === "resume" && nav_state === "paused") {
      nav_state = "following";
      moving = true;
    } else if (action === "return_home") {
      nav_state = "returning";
      moving = true;
      scheduleNextEvent(SEGMENT_DURATION_MS, () => {
        station_index = 0;
        nav_state = "idle_home";
        mission_id = null;
        moving = false;
      });
    }
    ack_seq = commands.mission.seq;
  }

  if (nav_state === "at_station") {
    if (commands.hold === false || Date.now() - hold_start_time > HOLD_MAX_MS) {
      if (station_index < route.length) {
        nav_state = "following";
        moving = true;
        scheduleNextEvent(SEGMENT_DURATION_MS, () => {
          station_index++;
          nav_state = "at_station";
          moving = false;
          hold_start_time = Date.now();
          if (station_index === 2) {
            soil_pct = 21;
            temp_c = 30.2;
          } else {
            soil_pct = 44 + Math.random() * 14;
            temp_c = 27.8;
          }
        });
      } else {
        nav_state = "turning";
        moving = true;
        scheduleNextEvent(1500, () => {
          nav_state = "returning";
          scheduleNextEvent(SEGMENT_DURATION_MS, () => {
            station_index = 0;
            nav_state = "idle_home";
            mission_id = null;
            moving = false;
          });
        });
      }
    }
  }
}

function scheduleNextEvent(delay, cb) {
  setTimeout(() => {
    if (nav_state !== "paused") cb();
    else {
      const wait = setInterval(() => {
        if (nav_state !== "paused") {
          clearInterval(wait);
          cb();
        }
      }, 500);
    }
  }, delay);
}

setInterval(loop, INTERVAL);
console.log(
  `WoodGuard CLI Simulator aktif. Target: ${SERVER_URL} | Interval: ${INTERVAL}ms | Speed: ${SPEED_MULTIPLIER}x`
);
