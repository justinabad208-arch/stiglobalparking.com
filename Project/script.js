/* ============================================================
  COMPLETE script.js — updated scanner lifecycle + history management + Car type + Name validation
============================================================ */

let isLoggedIn = false;

/* ----------------------------
   Activity / History Storage
---------------------------- */
let qrHistory = JSON.parse(localStorage.getItem("qrActivityLog")) || [];

function saveActivityLog() {
  localStorage.setItem("qrActivityLog", JSON.stringify(qrHistory));
}

function addActivityLog(action, details) {
  const entry = { action, details, time: new Date().toLocaleString() };
  qrHistory.unshift(entry);
  saveActivityLog();
  updateDashboard();
}

/* ----------------------------
   TIME IN / TIME OUT Logic
---------------------------- */
function getIdentity(name, plateNumber) {
  return `${name.trim().toLowerCase()}_${plateNumber.trim().toLowerCase()}`;
}

function addScanLog(userType, name, plateNumber, vehicleType) {
  const last = qrHistory.find(
    l => l.details.includes(name) && l.details.includes(plateNumber)
  );

  let actionType = "TIME IN";
  if (last && last.action === "TIME IN") actionType = "TIME OUT";

  const entry = {
    action: actionType,
    details: `${userType} - ${name} (${vehicleType}) [${plateNumber}]`,
    time: new Date().toLocaleString()
  };

  qrHistory.unshift(entry);
  saveActivityLog();
  updateDashboard();
}

/* ----------------------------
   Sample slots
---------------------------- */
let motorcycleSlots = [
  "Motorcycle Slot 1 - Available",
  "Motorcycle Slot 2 - Occupied",
  "Motorcycle Slot 3 - Available",
  "Motorcycle Slot 4 - Occupied"
];

let carSlots = [
  "Car Slot 1 - Available",
  "Car Slot 2 - Occupied",
  "Car Slot 3 - Available",
  "Car Slot 4 - Occupied",
  "Car Slot 5 - Available"
];

/* ----------------------------
   Login / Nav / Tabs
---------------------------- */
function login() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  if (username === 'admin' && password === '1234') {
    isLoggedIn = true;
    updateNav();
    showTab('home');
    setInterval(updateSlots, 30000);
  } else {
    document.getElementById('login-message').innerText = 'Invalid credentials!';
  }
}

function updateNav() {
  document.querySelectorAll('nav .tab').forEach(tab => {
    if (isLoggedIn) {
      tab.style.display = tab.dataset.tab === 'login' ? 'none' : 'block';
    } else {
      tab.style.display = tab.dataset.tab === 'login' ? 'block' : 'none';
    }
  });
}

function showTab(tab) {
  if (!isLoggedIn && tab !== 'login') return;

  document.querySelectorAll('.tab-content').forEach(sec => sec.classList.remove('active'));
  document.getElementById(tab)?.classList.add('active');

  document.querySelectorAll('nav .tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`nav .tab[data-tab="${tab}"]`)?.classList.add('active');

  if (tab === 'dashboard') updateDashboard();
}

/* ----------------------------
   Slots rendering
---------------------------- */
function updateSlots() {
  motorcycleSlots = motorcycleSlots.map(toggleAvailability);
  carSlots = carSlots.map(toggleAvailability);
  renderSlots();
}

function toggleAvailability(slot) {
  return slot.includes("Available")
    ? slot.replace("Available", "Occupied")
    : slot.replace("Occupied", "Available");
}

function renderSlots() {
  const motoList = document.getElementById('motorcycle-list');
  const carList = document.getElementById('fourwheels-list');

  if (motoList) motoList.innerHTML = motorcycleSlots.map(s => `<li>${s}</li>`).join('');
  if (carList) carList.innerHTML = carSlots.map(s => `<li>${s}</li>`).join('');
}

/* ----------------------------
   Dashboard
---------------------------- */
function updateDashboard() {
  const total = document.getElementById('total-scans');
  if (total) total.innerText = qrHistory.length;

  const availableCount = motorcycleSlots.concat(carSlots).filter(s => s.includes('Available')).length;
  const availElem = document.getElementById('available-slots');
  if (availElem) availElem.innerText = availableCount;

  const historyList = document.getElementById('qr-history');
  if (historyList) {
    historyList.innerHTML = qrHistory.map((item, index) => `
      <li class="log-item">
        <strong>${item.action}:</strong> ${item.details}
        <br><span class="log-time">${item.time}</span>
        <button class="delete-btn" onclick="deleteHistoryItem(${index})">Delete</button>
      </li>
    `).join('');
  }
}

/* ============================================================
   DELETE LOG + CLEAR ALL LOGS
============================================================ */
function deleteHistoryItem(index) {
  if (!confirm("Delete this entry?")) return;

  qrHistory.splice(index, 1);
  saveActivityLog();
  updateDashboard();
}

function clearAllHistory() {
  if (!confirm("Are you sure you want to clear ALL history?")) return;

  qrHistory = [];
  saveActivityLog();
  updateDashboard();
}

/* ----------------------------
   QR Generation
---------------------------- */
function generateQRCode() {
  const userType = document.getElementById('userType').value;
  const name = document.getElementById('name').value.trim();
  const plateNumber = document.getElementById('plateNumber').value.trim();
  const vehicleType = document.getElementById('vehicleType').value;

  // Validation: Name must contain letters and spaces only
  const regex = /^[a-zA-Z\s]+$/;
  if (!regex.test(name)) {
    document.getElementById('name-error').style.display = 'block';
    alert("Please enter a valid name letters and spaces only.");
    return;
  }

  if (!userType || !name || !plateNumber || !vehicleType) {
    alert('Please fill in all required fields');
    return;
  }

  const dataObj = { userType, name, plateNumber, vehicleType };

  addActivityLog("Generated", `${userType} - ${name} (${vehicleType}) [${plateNumber}]`);

  const qrcodeContainer = document.getElementById("qrcode");
  qrcodeContainer.innerHTML = "";
  new QRCode(qrcodeContainer, { text: JSON.stringify(dataObj), width: 200, height: 200 });

  alert("QR Code generated!");
}

/* ============================================================
   Real-time Name validation: letters & spaces only
============================================================ */
const nameInput = document.getElementById('name');
const nameError = document.getElementById('name-error');

nameInput.addEventListener('input', () => {
  const regex = /^[a-zA-Z\s]*$/; // allow letters & spaces
  if (!regex.test(nameInput.value)) {
    nameError.style.display = 'block';
  } else {
    nameError.style.display = 'none';
  }
});

/* ============================================================
   SCANNER LIFECYCLE
============================================================ */
let html5Scanner = null;
let isCameraRunning = false;
let scanDebounce = false;

function setScanButtonText(text) {
  const btn = document.getElementById('scan-btn');
  if (btn) btn.innerText = text;
}

function toggleScan() {
  const scanResult = document.getElementById("scan-result");
  if (scanResult) scanResult.innerText = "";

  if (!isCameraRunning) {
    startCamera().catch(err => {
      const r = document.getElementById("scan-result");
      if (r) r.innerText = "Unable to start camera: " + (err && err.message ? err.message : err);
      setScanButtonText("Scan");
      isCameraRunning = false;
    });
  } else {
    stopCamera().catch(err => {
      const r = document.getElementById("scan-result");
      if (r) r.innerText = "Error stopping camera: " + err;
    });
  }
}

function createScannerIfNeeded() {
  if (!html5Scanner) html5Scanner = new Html5Qrcode("reader");
}

function startCamera() {
  createScannerIfNeeded();
  if (isCameraRunning) return Promise.resolve();

  setScanButtonText("Starting...");
  return html5Scanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    onScanSuccess,
    onScanFailure
  ).then(() => {
    isCameraRunning = true;
    setScanButtonText("Stop Scan");
    return;
  }).catch(err => {
    isCameraRunning = false;
    throw err;
  });
}

function stopCamera() {
  if (!html5Scanner || !isCameraRunning) {
    isCameraRunning = false;
    setScanButtonText("Scan");
    return Promise.resolve();
  }

  setScanButtonText("Stopping...");
  return html5Scanner.stop().then(() => {
    isCameraRunning = false;
    setScanButtonText("Scan");
  }).catch(err => {
    isCameraRunning = false;
    setScanButtonText("Scan");
    return Promise.reject(err);
  });
}

function onScanSuccess(decodedText) {
  if (scanDebounce) return;
  scanDebounce = true;

  try {
    const data = JSON.parse(decodedText);
    const scanResult = document.getElementById("scan-result");
    if (scanResult) {
      scanResult.innerText = `User Type: ${data.userType}\nName: ${data.name}\nVehicle: ${data.vehicleType}\nPlate: ${data.plateNumber}`;
    }

    addScanLog(data.userType, data.name, data.plateNumber, data.vehicleType);

    setTimeout(() => {
      stopCamera().finally(() => setTimeout(() => scanDebounce = false, 700));
    }, 500);

  } catch (err) {
    const scanResult = document.getElementById("scan-result");
    if (scanResult) scanResult.innerText = "Invalid QR Code!";
    scanDebounce = false;
  }
}

function onScanFailure(error) {
  // silent fail
}

window.addEventListener('beforeunload', () => {
  if (html5Scanner && isCameraRunning) {
    try { html5Scanner.stop(); } catch(e) {}
  }
});

/* ----------------------------
   Show scan slots
---------------------------- */
function showScanSlots(vehicleType) {
  const container = document.getElementById('scan-slots-container');
  const slotTitle = document.getElementById('scan-slot-title');
  const slotList = document.getElementById('scan-slots-list');

  if (!container || !slotTitle || !slotList) return;
  container.style.display = 'block';

  if (vehicleType.toLowerCase() === 'motorcycle') {
    slotTitle.innerText = "Available Motorcycle Slots";
    slotList.innerHTML = motorcycleSlots.filter(s => s.includes('Available')).map(s => `<li>${s}</li>`).join('');
  } else if (vehicleType.toLowerCase() === 'car') {
    slotTitle.innerText = "Available Car Slots";
    slotList.innerHTML = carSlots.filter(s => s.includes('Available')).map(s => `<li>${s}</li>`).join('');
  } else {
    slotTitle.innerText = "Available Slots";
    slotList.innerHTML = "No specific slots available for this vehicle type.";
  }
}

function clearScanResults() {
  const container = document.getElementById('scan-slots-container');
  const slotTitle = document.getElementById('scan-slot-title');
  const slotList = document.getElementById('scan-slots-list');

  if (!container || !slotTitle || !slotList) return;
  container.style.display = 'none';
  slotTitle.innerText = "";
  slotList.innerHTML = "";
}

function resetScanButton() {
  isCameraRunning = false;
  setScanButtonText("Scan");
  const scanResult = document.getElementById('scan-result');
  if (scanResult) scanResult.innerText = "";
  clearScanResults();
}

/* ----------------------------
   Initialization
---------------------------- */
renderSlots();
updateNav();
showTab('login');
