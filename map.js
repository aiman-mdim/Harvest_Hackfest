// --- CONFIGURATION AND DATA ---
const DISTRICT_CENTER = [24.0028, 90.4292];
const INITIAL_ZOOM = 13;
const FARMER_LOCATION = [24.0150, 90.4350];

// Bangla translations
const BANGLA = {
    CROP_TYPE: "সাধারণ ফসল",
    RISK_LEVEL: "বর্তমান ঝুঁকি",
    LAST_UPDATE: "সর্বশেষ আপডেট",
    RISKS: { Low: "কম ঝুঁকি", Medium: "মধ্যম ঝুঁকি", High: "উচ্চ ঝুঁকি" },
    CROPS: ["ধান", "পাট", "সবজি", "সরিষা", "আলু", "গম"],
    UPDATES: ["১ ঘণ্টা আগে", "আজ সকালে", "গতকাল", "২ দিন আগে"]
};

// Generate random coordinates near center
function generateMockCoordinate(center, range) {
    return [
        center[0] + (Math.random() - 0.5) * range,
        center[1] + (Math.random() - 0.5) * range
    ];
}

// Mock neighbor data
const mockNeighborData = [];
const riskLevels = ['Low', 'Medium', 'Medium', 'High', 'Low'];
const numNeighbors = 15;
const coordRange = 0.04;

for (let i = 0; i < numNeighbors; i++) {
    const risk = riskLevels[Math.floor(Math.random() * riskLevels.length)];
    const crop = BANGLA.CROPS[Math.floor(Math.random() * BANGLA.CROPS.length)];
    const updateTime = BANGLA.UPDATES[Math.floor(Math.random() * BANGLA.UPDATES.length)];

    mockNeighborData.push({
        coords: generateMockCoordinate(DISTRICT_CENTER, coordRange),
        risk: risk,
        cropType: crop,
        lastUpdate: updateTime
    });
}

// --- MAP INITIALIZATION ---
const map = L.map('map').setView(DISTRICT_CENTER, INITIAL_ZOOM);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18,
}).addTo(map);

// --- MARKER FUNCTIONS ---
function createRiskIcon(risk, isFarmer = false) {
    let className, label = "";

    if (isFarmer) {
        className = 'pin-farmer';
        label = '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z"/></svg>';
    } else {
        switch (risk) {
            case 'Low': className = 'pin-low'; label = 'L'; break;
            case 'Medium': className = 'pin-medium'; label = 'M'; break;
            case 'High': className = 'pin-high'; label = 'H'; break;
            default: className = 'pin-low'; label = 'L';
        }
    }

    return L.divIcon({
        className: `risk-pin ${className}`,
        html: label,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -25]
    });
}

function createBanglaPopupContent(data) {
    const riskInBangla = BANGLA.RISKS[data.risk];
    let riskColor = '';
    switch (data.risk) {
        case 'Low': riskColor = 'text-green-600'; break;
        case 'Medium': riskColor = 'text-yellow-600'; break;
        case 'High': riskColor = 'text-red-600'; break;
    }

    return `
        <div class="bangla-popup text-gray-800">
            <h3 class="text-lg text-gray-700 border-gray-200">আশেপাশের খামার</h3>
            <p class="mt-2"><span class="font-bold">${BANGLA.CROP_TYPE}:</span> ${data.cropType}</p>
            <p><span class="font-bold">${BANGLA.RISK_LEVEL}:</span> <span class="font-extrabold ${riskColor}">${riskInBangla}</span></p>
            <p class="text-xs text-gray-500 mt-1"><span class="font-semibold">${BANGLA.LAST_UPDATE}:</span> ${data.lastUpdate}</p>
            <p class="text-xs italic text-gray-400 mt-2">(এই তথ্য আপনার পরিবেশের ঝুঁকি সচেতনতা বাড়ানোর জন্য বেনামে প্রদর্শিত হয়)</p>
        </div>
    `;
}

// --- PLOTTING MARKERS ---
// Farmer location
L.marker(FARMER_LOCATION, {
    icon: createRiskIcon(null, true),
    title: "আপনার অবস্থান"
}).addTo(map)
  .bindPopup(`<div class="p-2 text-center text-blue-600 font-bold">এটি আপনার খামার</div>`);

// Neighbor locations
mockNeighborData.forEach(neighbor => {
    const riskIcon = createRiskIcon(neighbor.risk, false);
    const popupContent = createBanglaPopupContent(neighbor);

    L.marker(neighbor.coords, {
        icon: riskIcon,
        title: BANGLA.RISKS[neighbor.risk]
    }).addTo(map)
      .bindPopup(popupContent, { closeButton: true, autoClose: true });
});
