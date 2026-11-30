import { BleClient } from '@capacitor-community/bluetooth-le';

let scanning = false;
let devices = new Map();
let connectedId = null;

const statusEl = () => document.getElementById('bleStatus');
const listEl = () => document.getElementById('bleDevices');
const setStatus = (message, color) => {
  const el = statusEl();
  if (!el) return;
  el.textContent = message;
  el.style.color = color || 'var(--tx)';
};

// Only show devices whose advertised Bluetooth name identifies a model train,
 // locomotive, or known model-railroad manufacturer. Unrelated devices stay hidden.
function isTrainDevice(name) {
  return /lionel|lionchief|mth|railking|proto[- ]?sound|bachmann|hornby|marklin|märklin|atlas|kato|digitrax|tcs|esu|lgb|piko|roco|fleischmann|model railroad|model railway|locomotive|\bloco\b|\btrain\b/i.test(name || '');
}

function renderDevices() {
  const list = listEl();
  if (!list) return;
  list.innerHTML = '';
  const found = [...devices.values()].sort((a,b) => (a.name || '').localeCompare(b.name || ''));
  if (!found.length) {
    const empty = document.createElement('p');
    empty.className = 'pad';
    empty.textContent = scanning ? 'Searching for nearby Bluetooth devices…' : 'No Bluetooth locomotives found yet.';
    list.appendChild(empty);
    return;
  }
  found.forEach(device => {
    const card = document.createElement('div');
    card.className = 'train-card';
    const title = document.createElement('b');
    title.textContent = device.name || 'Unnamed Bluetooth device';
    const kind = document.createElement('small');
    kind.textContent = /lionel|lionchief|lions?chief/i.test(device.name || '')
      ? 'Lionel / LionChief train · Bluetooth'
      : 'Model train device · Bluetooth';
    const id = document.createElement('small');
    id.textContent = 'Device: ' + device.deviceId;
    const action = document.createElement('button');
    action.className = 'btn ' + (connectedId === device.deviceId ? 'on' : '');
    action.style.width = '100%';
    action.textContent = connectedId === device.deviceId ? 'Disconnect' : 'Pair / Connect';
    action.onclick = () => connectedId === device.deviceId ? disconnect(device.deviceId) : connect(device.deviceId, device.name);
    card.append(title, kind, id, action);
    list.appendChild(card);
  });
}

async function initializeBluetooth() {
  try {
    await BleClient.initialize({ androidNeverForLocation: true });
    setStatus('Bluetooth ready. Tap Scan for Locomotive.', 'var(--gn)');
  } catch (error) {
    setStatus('Bluetooth initialization failed: ' + (error?.message || error), 'var(--rd)');
  }
}

async function startScan() {
  try {
    await BleClient.initialize({ androidNeverForLocation: true });
    devices.clear();
    renderDevices();
    scanning = true;
    setStatus('Scanning for nearby Bluetooth devices…', 'var(--cy)');
    await BleClient.requestLEScan({ allowDuplicates: false }, result => {
      const device = result.device;
      if (!device?.deviceId) return;
      const name = device.name || result.localName || '';
      // Do not add phones, headphones, speakers, watches, or unnamed devices.
      if (!isTrainDevice(name)) return;
      devices.set(device.deviceId, { deviceId: device.deviceId, name });
      renderDevices();
    });
  } catch (error) {
    scanning = false;
    renderDevices();
    setStatus('Could not scan. Turn on Bluetooth and allow access. ' + (error?.message || error), 'var(--rd)');
  }
}

async function stopScan() {
  try { await BleClient.stopLEScan(); } catch (_) {}
  scanning = false;
  renderDevices();
  setStatus('Bluetooth scan stopped.', 'var(--tx)');
}

async function connect(deviceId, name) {
  try {
    if (scanning) await stopScan();
    setStatus('Connecting to ' + (name || 'Bluetooth locomotive') + '…', 'var(--cy)');
    await BleClient.connect(deviceId, () => {
      if (connectedId === deviceId) connectedId = null;
      renderDevices();
      setStatus('Bluetooth connection lost.', 'var(--rd)');
    }, { timeout: 15000 });
    connectedId = deviceId;
    renderDevices();
    setStatus('Connected to ' + (name || 'Bluetooth device') + '.', 'var(--gn)');
  } catch (error) {
    connectedId = null;
    renderDevices();
    setStatus('Could not connect: ' + (error?.message || error), 'var(--rd)');
  }
}

async function disconnect(deviceId) {
  try {
    await BleClient.disconnect(deviceId);
    connectedId = null;
    renderDevices();
    setStatus('Disconnected from Bluetooth device.', 'var(--tx)');
  } catch (error) {
    setStatus('Disconnect failed: ' + (error?.message || error), 'var(--rd)');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('bleScan')?.addEventListener('click', startScan);
  document.getElementById('bleStop')?.addEventListener('click', stopScan);
  initializeBluetooth();
});
