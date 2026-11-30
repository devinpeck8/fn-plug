import { BleClient } from '@capacitor-community/bluetooth-le';

// Lionel LionChief BLE profile, reverse-engineered by Property404 and
// corroborated by the ESPHome community implementation.
const SERVICE = 'e20a39f4-73f5-4bc4-a12f-17d1ad07a961';
const WRITE = '08590f7e-db05-467e-8757-72f6faeb13d4';
const NOTIFY = '08590f7e-db05-467e-8757-72f6faeb14d3';
const $ = s => document.querySelector(s);
const native = !!(window.Capacitor?.isNativePlatform?.());
let ready = false, scanning = false, connected = false, selected = null, scanTimer = null;
const devices = new Map();

function status(message, color = 'var(--tx)') {
  const el = $('#btStatus');
  el.textContent = message;
  el.style.color = color;
}

// Lionel frames are: 0x00 prefix, command, parameters, two's-complement
// checksum. The checksum is 256 minus the sum of all command bytes.
function frame(command, ...parameters) {
  const body = [command, ...parameters];
  const checksum = (256 - body.reduce((sum, value) => sum + (value & 0xff), 0)) & 0xff;
  return Uint8Array.from([0x00, ...body, checksum]);
}
async function command(code, ...parameters) {
  if (!connected || !selected) throw new Error('Connect to a Lionel locomotive first.');
  await BleClient.write(selected.deviceId, selected.serviceUuid, WRITE, new DataView(frame(code, ...parameters).buffer));
}
function renderSelected() {
  $('#btSelected').hidden = !selected;
  if (!selected) return;
  $('#btEngineName').textContent = selected.name || 'Lionel LionChief';
  $('#btConnection').textContent = connected ? 'Connected' : 'Not connected';
  $('#btConnection').style.color = connected ? 'var(--gn)' : 'var(--rd)';
  $('#btControls').hidden = !connected;
  $('#btDisconnect').hidden = !connected;
}
function renderDevices() {
  const list = $('#btDevices');
  list.replaceChildren();
  if (!devices.size) {
    const empty = document.createElement('p');
    empty.className = 'pad';
    empty.textContent = scanning
      ? 'Searching nearby…'
      : 'No Lionel engines found yet. Power on the locomotive and scan again.';
    list.append(empty);
    return;
  }
  for (const device of devices.values()) {
    const card = document.createElement('div');
    card.className = 'train-card';
    const name = document.createElement('b');
    name.textContent = device.name || 'Lionel Bluetooth locomotive';
    const detail = document.createElement('small');
    detail.textContent = 'Bluetooth LE' + (device.rssi == null ? '' : ' · ' + device.rssi + ' dBm');
    const select = document.createElement('button');
    select.className = 'btn on';
    select.style.width = '100%';
    select.textContent = 'Select engine';
    select.onclick = () => connect(device);
    card.append(name, detail, select);
    list.append(card);
  }
}
async function stopScan() {
  if (!scanning) return;
  clearTimeout(scanTimer);
  try { await BleClient.stopLEScan(); } catch (_) {}
  scanning = false;
  renderDevices();
}
async function scan() {
  if (!native) {
    status('Bluetooth scanning is available in the installed iPhone app, not the Safari website.', 'var(--rd)');
    return;
  }
  try {
    if (!ready) { await BleClient.initialize(); ready = true; }
    devices.clear();
    scanning = true;
    renderDevices();
    status('Scanning for Lionel LionChief engines…', 'var(--cy)');
    await BleClient.requestLEScan({ allowDuplicates: false }, result => {
      const device = result.device;
      const uuids = (device.uuids || []).map(uuid => uuid.toLowerCase());
      const name = (device.name || '').toLowerCase();
      const matchingService = uuids.find(uuid => uuid === SERVICE);
      if (!name.includes('lionel') && !name.includes('lionchief') && !matchingService) return;
      devices.set(device.deviceId, {
        deviceId: device.deviceId,
        name: device.name || 'Lionel LionChief',
        rssi: result.rssi,
        serviceUuid: matchingService || SERVICE
      });
      renderDevices();
    });
    scanTimer = setTimeout(async () => {
      await stopScan();
      status(devices.size
        ? 'Scan complete. Select your locomotive.'
        : 'No Lionel engine found. Power it on, wait for its pairing chirp, and move the iPhone closer.',
      devices.size ? 'var(--gn)' : 'var(--rd)');
    }, 15000);
  } catch (error) {
    scanning = false;
    renderDevices();
    status('Bluetooth scan failed: ' + (error.message || error), 'var(--rd)');
  }
}
async function connect(device) {
  try {
    if (!ready) { await BleClient.initialize(); ready = true; }
    await stopScan();
    if (connected && selected && selected.deviceId !== device.deviceId) {
      try { await BleClient.disconnect(selected.deviceId); } catch (_) {}
      connected = false;
    }
    selected = device;
    renderSelected();
    status('Connecting to ' + device.name + '…', 'var(--cy)');
    await BleClient.connect(device.deviceId, () => {
      connected = false;
      renderSelected();
      status('Locomotive disconnected.', 'var(--rd)');
    });
    connected = true;
    renderSelected();
    // Notifications are optional; some LionChief firmware exposes no useful
    // status notifications, so a notify failure must not block throttle use.
    try { await BleClient.startNotifications(device.deviceId, device.serviceUuid, NOTIFY, () => {}); } catch (_) {}
    status('Connected to ' + device.name + '. Bluetooth throttle is ready.', 'var(--gn)');
  } catch (error) {
    connected = false;
    renderSelected();
    status('Could not connect: ' + (error.message || error), 'var(--rd)');
  }
}
async function disconnect() {
  if (selected && connected) {
    try { await BleClient.disconnect(selected.deviceId); } catch (_) {}
  }
  connected = false;
  renderSelected();
  status('Disconnected.');
}
function bindCommand(button, code, onValue, offValue) {
  const el = $(button);
  el.onpointerdown = event => {
    event.preventDefault();
    command(code, onValue).catch(error => status(error.message, 'var(--rd)'));
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
    el.addEventListener(type, () => {
      if (offValue !== undefined) command(code, offValue).catch(error => status(error.message, 'var(--rd)'));
    });
  });
}
function init() {
  $('#btScan').onclick = scan;
  $('#btDisconnect').onclick = disconnect;
  $('#btSpeed').oninput = event => {
    const percent = Number(event.target.value);
    $('#btSpeedValue').textContent = percent + '%';
    // Lionel throttle uses 0-31 speed steps.
    command(0x45, Math.round(percent / 100 * 31)).catch(error => status(error.message, 'var(--rd)'));
  };
  $('#btForward').onclick = () => command(0x46, 0x01).catch(error => status(error.message, 'var(--rd)'));
  $('#btReverse').onclick = () => command(0x46, 0x02).catch(error => status(error.message, 'var(--rd)'));
  $('#btStop').onclick = () => {
    $('#btSpeed').value = 0;
    $('#btSpeedValue').textContent = '0%';
    command(0x45, 0).catch(error => status(error.message, 'var(--rd)'));
  };
  bindCommand('#btHorn', 0x48, 1, 0);
  $('#btBell').onclick = () => {
    const enabled = $('#btBell').classList.toggle('on');
    command(0x47, enabled ? 1 : 0).catch(error => status(error.message, 'var(--rd)'));
  };
  $('#btLights').onclick = () => {
    const enabled = $('#btLights').classList.toggle('on');
    command(0x51, enabled ? 1 : 0).catch(error => status(error.message, 'var(--rd)'));
  };
  if (!native) status('Open the installed iPhone app to scan for Lionel Bluetooth engines.', 'var(--rd)');
  renderSelected();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
