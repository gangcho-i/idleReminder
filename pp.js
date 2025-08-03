let tracking = false;
let isIdling = false;
let idleEvents = 0;
let engineOffTime = 0;
let co2Saved = 0;
let lastPosition = null;
let lastMoveTime = null;
let engineOffTimer = null;
let engineOffStart = null;
const CO2_PER_SECOND = 0.052;

const statusText = document.getElementById("status");
const idleCountEl = document.getElementById("idle-count");
const engineOffTimeEl = document.getElementById("engine-off-time");
const co2SavedEl = document.getElementById("co2-saved");
const startBtn = document.getElementById("start-btn");
const endBtn = document.getElementById("end-btn");

function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission !== "granted") {
    Notification.requestPermission();
  }
}

function updateStatus() {
  statusText.textContent = tracking ? "Tracking: In Progress" : "Tracking: Trip ended";
  idleCountEl.textContent = idleEvents;
  engineOffTimeEl.textContent = Math.round(engineOffTime);
  co2SavedEl.textContent = co2Saved.toFixed(3);
}

function distance(pos1, pos2) {
  const R = 6371e3;
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(pos2.lat - pos1.lat);
  const dLng = toRad(pos2.lng - pos1.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(pos1.lat)) * Math.cos(toRad(pos2.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function startTrip() {
  tracking = true;
  idleEvents = 0;
  engineOffTime = 0;
  co2Saved = 0;
  lastPosition = null;
  lastMoveTime = Date.now();
  engineOffStart = null;
  updateStatus();
  startBtn.style.display = "none";
  endBtn.style.display = "inline-block";

  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(handlePosition, console.error, {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 5000
    });
  }

  setInterval(checkIdling, 1000);
}

function handlePosition(position) {
  const current = {
    lat: position.coords.latitude,
    lng: position.coords.longitude
  };

  if (!lastPosition || distance(lastPosition, current) > 2) {
    lastMoveTime = Date.now();
    lastPosition = current;

    if (isIdling) {
      isIdling = false;
      stopEngineOffTimer();
      document.getElementById("notificationPopup").style.display = "none";
    }

    updateStatus();
  }
}

function checkIdling() {
  if (!tracking) return;

  const idleTime = (Date.now() - lastMoveTime) / 1000;
  if (idleTime >= 5 && !isIdling) {
    isIdling = true;
    idleEvents++;
    document.getElementById("notificationPopup").style.display = "flex";
    updateStatus();
  }
}

function confirmEngineOff() {
  if (!engineOffStart) {
    engineOffStart = Date.now();
    engineOffTimer = setInterval(() => {
      engineOffTime += 1;
      co2Saved += CO2_PER_SECOND;
      updateStatus();
    }, 1000);
  }
  document.getElementById("notificationPopup").style.display = "none";
}

function confirmTripEnded() {
  endTrip();
  document.getElementById("notificationPopup").style.display = "none";
}

function stopEngineOffTimer() {
  if (engineOffTimer) {
    clearInterval(engineOffTimer);
    engineOffTimer = null;
    engineOffStart = null;
  }
}

function endTrip() {
  tracking = false;
  stopEngineOffTimer();
  startBtn.style.display = "inline";
  endBtn.style.display = "none";
  updateStatus();
}

startBtn.addEventListener("click", () => {
  requestNotificationPermission();
  startTrip();
});
endBtn.addEventListener("click", endTrip);
