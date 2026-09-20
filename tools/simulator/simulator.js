import http from 'http';

const SERVER_URL = process.env.URL || 'http://localhost:3000';
const DEVICE_KEY = process.env.KEY || 'default-secret-key';
const INTERVAL = parseInt(process.env.INTERVAL || '2000', 10);
const SPEED_MULTIPLIER = parseInt(process.env.SPEED || '1', 10);

const SEGMENT_DURATION_MS = 8000 / SPEED_MULTIPLIER;
const HOLD_MAX_MS = 90000; // max inspection hold

let nav_state = 'idle_home';
let station_index = 0;
let moving = false;
let mission_id = null;
let ack_seq = 0;
let route = [];
let hold_start_time = 0;

let soil_pct = 40;
let temp_c = 28.0;
let pump_on = false;

function loop() {
  const payload = {
    device_id: 'simulator-01',
    nav_state,
    station_index,
    mission_id,
    ack_seq,
    moving,
    temp_c: moving ? null : temp_c,
    air_humidity_pct: moving ? null : 65,
    soil_raw: moving ? 3200 : (1400 + (3200 - 1400) * (1 - soil_pct / 100)),
    pump_on,
    buzzer_on: false,
    obstacle_cm: null,
    uptime_s: Math.floor(process.uptime()),
    rssi: -50
  };

  const req = http.request(`${SERVER_URL}/api/telemetry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Key': DEVICE_KEY
    }
  }, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const body = JSON.parse(data);
        handleResponse(body.commands);
      } catch (e) {
        console.error('Failed to parse response', data);
      }
    });
  });

  req.on('error', (e) => {
    console.error(`Error sending telemetry: ${e.message}`);
  });

  req.write(JSON.stringify(payload));
  req.end();
}

function handleResponse(commands) {
  if (!commands) return;
  
  if (commands.mission && commands.mission.seq > ack_seq) {
    const action = commands.mission.action;
    console.log(`[Command] action=${action} seq=${commands.mission.seq}`);
    
    if (action === 'start' && nav_state === 'idle_home') {
      route = commands.mission.route || [];
      mission_id = commands.mission.id;
      nav_state = 'following';
      moving = true;
      scheduleNextEvent(SEGMENT_DURATION_MS, () => {
        station_index = 1;
        nav_state = 'at_station';
        moving = false;
        hold_start_time = Date.now();
      });
    } else if (action === 'pause') {
      nav_state = 'paused';
      moving = false;
    } else if (action === 'resume' && nav_state === 'paused') {
      // Simplification for simulator
      nav_state = 'following';
      moving = true;
    } else if (action === 'return_home') {
      nav_state = 'returning';
      moving = true;
    }
    ack_seq = commands.mission.seq;
  }

  // Handle Hold
  if (nav_state === 'at_station') {
    if (commands.hold === false || (Date.now() - hold_start_time > HOLD_MAX_MS)) {
      if (station_index < route.length) {
        nav_state = 'following';
        moving = true;
        scheduleNextEvent(SEGMENT_DURATION_MS, () => {
          station_index++;
          nav_state = 'at_station';
          moving = false;
          hold_start_time = Date.now();
          
          if (station_index === 2) {
            soil_pct = 21; // simulate dry soil at P02
            temp_c = 30;
          } else {
            soil_pct = 40 + Math.random() * 20;
            temp_c = 28;
          }
        });
      } else {
        nav_state = 'turning';
        moving = true;
        scheduleNextEvent(2000, () => {
          nav_state = 'returning';
          scheduleNextEvent(SEGMENT_DURATION_MS * route.length, () => {
            station_index = 0;
            nav_state = 'turning';
            scheduleNextEvent(2000, () => {
              nav_state = 'idle_home';
              mission_id = null;
              moving = false;
            });
          });
        });
      }
    }
  }
}

function scheduleNextEvent(delay, cb) {
  setTimeout(() => {
    if (nav_state !== 'paused') cb();
    else {
      const wait = setInterval(() => {
        if (nav_state !== 'paused') {
          clearInterval(wait);
          cb();
        }
      }, 500);
    }
  }, delay);
}

setInterval(loop, INTERVAL);
console.log(`Simulator started. URL: ${SERVER_URL} Interval: ${INTERVAL}ms Speed: ${SPEED_MULTIPLIER}x`);
