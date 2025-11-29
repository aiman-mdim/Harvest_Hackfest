/* ----------------------------------------------------------------------
 * dashboard.js - COMPLETE, CONSOLIDATED, AND FIXED VERSION
 * ---------------------------------------------------------------------- */

// ----------------------------------------------------------------------
// 1. GLOBAL CONSTANTS & DATA
// ----------------------------------------------------------------------

const OPENWEATHER_API_KEY = "741673e1a35a78d6e82a80ad3e49f337"; 
const LOCAL_STORAGE_KEY = 'agridash_user_profile'; // Key for saving all profile data

// Global variables, initialized with Dhaka defaults
let CURRENT_LATITUDE = 23.77; 
let CURRENT_LONGITUDE = 90.39;
let CURRENT_DIVISION_KEY = 'Dhaka'; 

const BANGLA_DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহস্পতি", "শুক্র", "শনি"];
const BANGLA_MONTHS = ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন", "জুলাই", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে"];

// Division/District Data
const divisionDistrictData = {
    "Barishal": ["Barishal", "Barguna", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur"],
    "Chattogram": ["Bandarban", "Brahmanbaria", "Chandpur", "Chattogram", "Cumilla", "Cox's Bazar", "Feni", "Khagrachhari", "Lakshmipur", "Noakhali", "Rangamati"],
    "Dhaka": ["Dhaka", "Faridpur", "Gazipur", "Gopalganj", "Kishoreganj", "Madaripur", "Manikganj", "Munshiganj", "Narayanganj", "Narsingdi", "Rajbari", "Shariatpur", "Tangail"],
    "Khulna": ["Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Khulna", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira"],
    "Mymensingh": ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"],
    "Rajshahi": ["Bogura", "Joypurhat", "Naogaon", "Natore", "Chapai Nawabganj", "Pabna", "Rajshahi", "Sirajganj"],
    "Rangpur": ["Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Rangpur", "Thakurgaon"],
    "Sylhet": ["Habiganj", "Moulvibazar", "Sunamganj", "Sylhet"]
};

// Crop and Storage Data
const storageTypes = [
    { value: "jute-bag-stack", label: "Jute Bag Stack (Godown/Home)" },
    { value: "metal-bin-ghola", label: "Metal Bin / Improved Ghola" },
    { value: "earthen-matka", label: "Traditional Earthen Pot (Matka)" },
    { value: "silo-private", label: "Private Silo (Commercial)" },
    { value: "pfg-lfs", label: "Public Food Godown (PFG/LFS)" },
    { value: "open-area-tarp", label: "Open Area (Tarpaulin/Temporary)" }
];
const cropTypesData = [
    { value: "rice-boro", label: "Rice (Boro Season - Irrigated HYV)" },
    { value: "rice-aman", label: "Rice (Aman Season - Rainfed)" },
    { value: "rice-aush", label: "Rice (Aush Season - Early/Summer)" },
    { value: "wheat", label: "Wheat" },
    { value: "maize", label: "Maize (Bhutta)" },
    { value: "jute-tossa", label: "Jute (Tossa)" },
    { value: "sugarcane", label: "Sugarcane (Akh)" },
    { value: "potato-hyv", label: "Potato (HYV - e.g., Diamant, Cardinal)" },
    { value: "onion", label: "Onion" },
    { value: "oilseed-mustard", label: "Oilseed (Mustard/Shorshe)" },
    { value: "mango", label: "Mango (Aam)" }
];
const registeredCropBatches = []; // The list holding all batch data


// ----------------------------------------------------------------------
// 2. OFFLINE STORAGE & INITIALIZATION FUNCTIONS
// ----------------------------------------------------------------------

function saveProfileToLocalStorage(profileData) {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profileData));
        console.log("Profile data saved to LocalStorage.");
    } catch (e) {
        console.error("Error saving to LocalStorage:", e);
    }
}

function loadProfileFromLocalStorage() {
    try {
        const data = localStorage.getItem(LOCAL_STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        console.error("Error loading from LocalStorage:", e);
        return null;
    }
}

/**
 * Initializes global coordinates and form fields from saved profile data.
 */
function initializeProfileData() {
    const savedData = loadProfileFromLocalStorage();
    const nameInput = document.getElementById('edit-name');
    const phoneInput = document.getElementById('edit-phone');
    
    if (savedData) {
        // Update form inputs (if elements exist)
        if (nameInput) nameInput.value = savedData.name || '';
        if (phoneInput) phoneInput.value = savedData.phone || '';

        // Update global coordinates for weather
        if (savedData.latitude && savedData.longitude) {
            CURRENT_LATITUDE = savedData.latitude;
            CURRENT_LONGITUDE = savedData.longitude;
            CURRENT_DIVISION_KEY = savedData.divisionKey || 'Dhaka'; 
            console.log(`Weather coordinates initialized from LocalStorage: ${savedData.districtName}, ${savedData.divisionKey}`);
        }
    }
}

/**
 * Retrieves stored coordinates or returns a default for Dhaka.
 * This helper is used by fetchWeatherData().
 * @returns {{lat: number, lon: number, name: string}}
 */
function getStoredCoords() {
    // Get the most current global values
    const storedData = loadProfileFromLocalStorage();
    const storedLocationName = (storedData ? `${storedData.districtName}, ${storedData.divisionKey}` : "Dhaka");
    
    return {
        lat: CURRENT_LATITUDE,
        lon: CURRENT_LONGITUDE,
        name: storedLocationName
    };
}

/**
 * Converts a location name (Division/District) into coordinates using Geocoding API.
 * This is used ONLY during the profile update process.
 */
async function geocodeLocation(divisionName, districtName) {
    const query = `${districtName}, ${divisionName}, BD`; 
    const geocodeUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${query}&limit=1&appid=${OPENWEATHER_API_KEY}`;
    
    try {
        const response = await fetch(geocodeUrl);
        const data = await response.json();

        if (data.length > 0) {
            const { lat, lon, name } = data[0];
            return { lat, lon, name, success: true }; 
        } else {
            console.warn(`Geocoding failed for: ${divisionName}, ${districtName}`);
            alert(`অবস্থান খুঁজে পাওয়া যায়নি: "${districtName}, ${divisionName}"। আবহাওয়ার জন্য ডিফল্ট অবস্থান ব্যবহৃত হবে।`);
            return { lat: 23.77, lon: 90.39, name: 'Dhaka', success: false }; 
        }
    } catch (error) {
        console.error("Geocoding API error:", error);
        alert(`নেটওয়ার্ক ত্রুটির কারণে অবস্থান যাচাই করা যায়নি।`);
        return { lat: 23.77, lon: 90.39, name: 'Dhaka', success: false };
    }
}


// ----------------------------------------------------------------------
// 3. WEATHER API AND ADVISORY LOGIC (FROM YOUR SNIPPET)
// ----------------------------------------------------------------------

/**
 * Converts English number to Bangla number string.
 */
function toBanglaNumber(n) {
    const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return n.toString().replace(/\d/g, d => banglaDigits[d]);
}

/**
 * Generates Bangla advisory based on weather data and simplified crop status.
 */
function generateAdvisory(forecastData) {
    const advisoryElement = document.getElementById('advisory-text');
    const advisorySection = document.getElementById('advisory-section');
    if (!advisoryElement || !advisorySection) return;

    let advisoryText = "আবহাওয়া অনুযায়ী কোনো বিশেষ পরামর্শের প্রয়োজন নেই।";
    
    // Simplification: We'll assume the currently selected crop in the registration form is relevant
    const currentCropSelect = document.getElementById('crop-type');
    const currentCrop = currentCropSelect ? currentCropSelect.value : "rice-aman"; 
    
    // Simplification: No real-time harvest check, assuming it's NOT harvest time for general advice
    const isHarvestTime = false; 

    let rainRiskDays = 0;
    let highTempDays = 0;
    let maxTemp = 0;
    let minRainProb = 100;

    for (let i = 0; i < 5 && i < forecastData.length; i++) {
        const day = forecastData[i];
        if (day.rainProb > 50) { // Check for major rain risk (over 50% probability)
            rainRiskDays++;
            minRainProb = Math.min(minRainProb, day.rainProb);
        }
        if (day.temp > 35) { 
            highTempDays++;
        }
        maxTemp = Math.max(maxTemp, day.temp);
    }
    
    let riskLevel = 'Low';

    if (rainRiskDays >= 2 && minRainProb >= 70) {
        riskLevel = 'High';
        if (isHarvestTime && currentCrop.includes('rice')) {
            advisoryText = `⚠️ **জরুরী সতর্কতা:** আগামী ${toBanglaNumber(rainRiskDays)} দিন ${toBanglaNumber(minRainProb)}% পর্যন্ত বৃষ্টির সম্ভাবনা আছে। **আজই পাকা ধান কেটে ফেলুন** অথবা কেটে ফেলা ফসলকে দ্রুত সুরক্ষিত জায়গায় ঢেকে রাখুন।`;
        } else {
            advisoryText = `⚠️ **বৃষ্টির সতর্কতা:** আগামী ${toBanglaNumber(rainRiskDays)} দিন ভারী বৃষ্টির সম্ভাবনা। জমিতে কোনো রাসায়নিক সার বা কীটনাশক স্প্রে করবেন না। দ্রুত অতিরিক্ত জল নিষ্কাশনের ব্যবস্থা রাখুন।`;
        }
    } else if (highTempDays >= 3) {
        riskLevel = 'Moderate';
        advisoryText = `🔥 **তাপপ্রবাহের সতর্কতা:** আগামী ${toBanglaNumber(highTempDays)} দিন তাপমাত্রা ${toBanglaNumber(Math.round(maxTemp))}°C এর উপরে থাকতে পারে। দিনের বেলায় (বেলা ১১টা থেকে বিকেল ৪টা) জমিতে **সেচ দেওয়া বন্ধ রাখুন**। ফসলের উপর হালকা ছায়ার ব্যবস্থা করুন।`;
    } else {
        advisoryText = "✅ **সাধারণ পরামর্শ:** আবহাওয়া ফসল চাষের অনুকূলে আছে। নিয়মিত ফসলের যত্ন নিন এবং সেচের মাত্রা সঠিক রাখুন।";
    }

    advisoryElement.innerHTML = advisoryText;
    
    advisorySection.className = ''; 
    if (riskLevel === 'High') {
         advisorySection.style.borderLeftColor = 'red';
    } else if (riskLevel === 'Moderate') {
         advisorySection.style.borderLeftColor = '#ffc107';
    } else {
         advisorySection.style.borderLeftColor = '#38a169';
    }
}


/**
 * Fetches weather data using coordinates from localStorage (or default).
 * This function handles both current data display AND advisory generation.
 */
async function fetchWeatherData() {
    const weatherDisplay = document.getElementById('weather-display');
    const weatherLocation = document.getElementById('weather-location');
    if (!weatherDisplay || !weatherLocation) return;
    
    weatherDisplay.innerHTML = '<p>আবহাওয়ার তথ্য লোড হচ্ছে...</p>';
    
    const { lat, lon, name } = getStoredCoords(); // Get dynamic coordinates

    // Display the location being used
    weatherLocation.textContent = `অবস্থান: ${name || 'Location Not Set'}, বাংলাদেশ`; 
    
    try {
        // Use the dynamically retrieved lat and lon
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}&units=metric&lang=bn`;
        const response = await fetch(forecastUrl);
        const data = await response.json();

        if (data.cod !== "200") {
            throw new Error(`API error: ${data.message}`);
        }

        const city = data.city.name_bn || data.city.name;
        weatherLocation.textContent = `অবস্থান: ${city}, বাংলাদেশ`; // Final location name from API

        const dailyForecasts = {};
        data.list.forEach(item => {
            const dateStr = item.dt_txt.split(' ')[0];
            if (!dailyForecasts[dateStr]) {
                dailyForecasts[dateStr] = {
                    date: new Date(item.dt * 1000),
                    temps: [],
                    humidity: [],
                    rainProbs: [],
                    description: item.weather[0].description,
                    icon: item.weather[0].icon
                };
            }
            // For rain prob, use the 'pop' field (Probability of Precipitation)
            dailyForecasts[dateStr].temps.push(item.main.temp);
            dailyForecasts[dateStr].humidity.push(item.main.humidity);
            dailyForecasts[dateStr].rainProbs.push(item.pop * 100); 
        });

        const finalForecast = [];
        const today = new Date();
        // Set time to start of day for accurate comparison
        today.setHours(0, 0, 0, 0); 
        
        // Loop through the 5-day forecast
        let dayCount = 0;

        for (const dateStr in dailyForecasts) {
            const dayData = dailyForecasts[dateStr];
            // Check if the date is today or later
            if (dayData.date >= today && dayCount < 5) {
                const avgTemp = Math.round(dayData.temps.reduce((a, b) => a + b, 0) / dayData.temps.length);
                const avgHumidity = Math.round(dayData.humidity.reduce((a, b) => a + b, 0) / dayData.humidity.length);
                // Use the maximum rain probability from the day's 3-hour forecasts
                const maxRainProb = Math.max(...dayData.rainProbs);
                
                finalForecast.push({
                    date: dayData.date,
                    temp: avgTemp,
                    humidity: avgHumidity,
                    rainProb: Math.round(maxRainProb),
                    description: dayData.description,
                    icon: dayData.icon
                });
                dayCount++;
            }
        }

        displayWeather(finalForecast);
        generateAdvisory(finalForecast);

    } catch (error) {
        console.error("Error fetching weather data:", error);
        weatherDisplay.innerHTML = `<p class="alert-message">আবহাওয়ার তথ্য লোড করা যায়নি। API কী এবং ইন্টারনেট সংযোগ পরীক্ষা করুন।</p>`;
        document.getElementById('advisory-text').innerHTML = `<p>আবহাওয়ার তথ্য না পাওয়ায় পরামর্শ দেওয়া সম্ভব হচ্ছে না।</p>`;
    }
}

/**
 * Renders the 5-day forecast in Bangla.
 */
function displayWeather(forecastData) {
    const weatherDisplay = document.getElementById('weather-display');
    if (!weatherDisplay) return;
    
    weatherDisplay.innerHTML = '';
    weatherDisplay.classList.add('grid-5-cols'); 

    forecastData.forEach((day) => {
        const date = day.date;
        const dayOfWeek = BANGLA_DAYS[date.getDay()];
        const monthName = BANGLA_MONTHS[date.getMonth()];
        const formattedDate = `${toBanglaNumber(date.getDate())} ${monthName}`;
        
        const humidityBangla = 'আর্দ্রতা'; 
        const rainProbBangla = 'বৃষ্টির সম্ভাবনা'; 

        const card = document.createElement('div');
        card.classList.add('weather-card');
        card.innerHTML = `
            <h4>${dayOfWeek} ${formattedDate}</h4>
            <img src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="${day.description}" style="width:50px;">
            <p style="font-size:1.5rem; font-weight:bold;">${toBanglaNumber(day.temp)}°C</p>
            <p>${day.description}</p>
            <p><strong>${humidityBangla}:</strong> ${toBanglaNumber(day.humidity)}%</p>
            <p><strong>${rainProbBangla}:</strong> ${toBanglaNumber(day.rainProb)}%</p>
        `;
        weatherDisplay.appendChild(card);
    });
}


// ----------------------------------------------------------------------
// 4. NAVIGATION, FORM & CROP UTILITIES
// ----------------------------------------------------------------------

// Function to handle the switching of main content views (Modified to call fetchWeatherData)
function switchView(viewId) {
    const views = document.querySelectorAll('.dashboard-view');
    views.forEach(view => {
        view.classList.remove('active');
        view.classList.add('hidden');
    });

    const activeView = document.getElementById(viewId);
    if (activeView) {
        activeView.classList.add('active');
        activeView.classList.remove('hidden');
        
        if (viewId === 'view-weather-update') {
            fetchWeatherData();
        }
    }

    const sideButtons = document.querySelectorAll('#sidebar-nav button');
    sideButtons.forEach(button => {
        button.classList.remove('active');
        button.removeAttribute('aria-current');
    });

    // Update active state based on viewId
    const currentButton = document.querySelector(`#sidebar-nav button[data-view="${viewId}"]`);
    if (currentButton) {
        currentButton.classList.add('active');
        currentButton.setAttribute('aria-current', 'page');
    }
}

// Function to handle the Logout Modal
function handleLogout() {
    const logoutModal = document.getElementById('logout-modal');
    const confirmYes = document.getElementById('confirm-logout-yes');
    const confirmNo = document.getElementById('confirm-logout-no');
    if (!logoutModal || !confirmYes || !confirmNo) return;

    logoutModal.classList.remove('hidden');

    confirmYes.onclick = function() {
        alert('Logging out...'); 
        localStorage.removeItem(LOCAL_STORAGE_KEY); // Clear stored data on logout
        logoutModal.classList.add('hidden');
        window.location.href = 'index.html'; 
    }

    confirmNo.onclick = function() {
        logoutModal.classList.add('hidden');
    }
}

// Function to handle the dynamically created crop status form submission
function handleCropStatusFormSubmit(e) {
    e.preventDefault();
    alert('Crop Status Reported successfully!');
    document.getElementById('crop-status-form-container').innerHTML = ''; 
    document.getElementById('crop-status-form-container').classList.add('hidden');
}


// --- Functions for Crop Registration Form (storage-division/district) ---
function populateDivisions() {
    const divisionSelect = document.getElementById('storage-division');
    if (!divisionSelect) return;
    divisionSelect.innerHTML = '<option value="" selected>Select Division</option>'; 
    const divisions = Object.keys(divisionDistrictData).sort();
    divisions.forEach(division => {
        const option = document.createElement('option');
        option.value = division;
        option.textContent = division;
        divisionSelect.appendChild(option);
    });
    divisionSelect.addEventListener('change', populateDistricts);
}

function populateDistricts() {
    const divisionSelect = document.getElementById('storage-division');
    const districtSelect = document.getElementById('storage-district');
    if (!divisionSelect || !districtSelect) return;
    const selectedDivision = divisionSelect.value;
    districtSelect.innerHTML = '<option value="" selected>Select District</option>';
    districtSelect.disabled = true;

    if (selectedDivision && divisionDistrictData[selectedDivision]) {
        const districts = divisionDistrictData[selectedDivision].sort();
        districts.forEach(district => {
            const option = document.createElement('option');
            option.value = district;
            option.textContent = district;
            districtSelect.appendChild(option);
        });
        districtSelect.disabled = false;
    }
}

// --- Functions for Edit Profile Form (edit-division/district) ---
function populateEditProfileDivisions() {
    const divisionSelect = document.getElementById('edit-division');
    if (!divisionSelect) return; 
    divisionSelect.innerHTML = '<option value="" selected>Select Division</option>'; 
    
    const storedData = loadProfileFromLocalStorage();
    const storedDivision = storedData ? storedData.divisionKey : '';

    const divisions = Object.keys(divisionDistrictData).sort();
    divisions.forEach(division => {
        const option = document.createElement('option');
        option.value = division;
        option.textContent = division;
        if (division === storedDivision) {
            option.selected = true;
        }
        divisionSelect.appendChild(option);
    });
    divisionSelect.addEventListener('change', populateEditProfileDistricts);

    if (storedDivision) {
        populateEditProfileDistricts();
    }
}

function populateEditProfileDistricts() {
    const divisionSelect = document.getElementById('edit-division');
    const districtSelect = document.getElementById('edit-district');
    if (!divisionSelect || !districtSelect) return;
    
    const selectedDivision = divisionSelect.value;
    districtSelect.innerHTML = '<option value="" selected>Select District</option>';
    districtSelect.disabled = true;

    const storedData = loadProfileFromLocalStorage();
    const storedDistrict = storedData ? storedData.districtName : '';

    if (selectedDivision && divisionDistrictData[selectedDivision]) {
        const districts = divisionDistrictData[selectedDivision].sort();
        districts.forEach(district => {
            const option = document.createElement('option');
            option.value = district;
            option.textContent = district;
            if (district === storedDistrict) {
                option.selected = true;
            }
            districtSelect.appendChild(option);
        });
        districtSelect.disabled = false;
    }
}

function populateStorageTypes() {
    const storageSelect = document.getElementById('storage-type');
    if (!storageSelect) return;
    storageSelect.innerHTML = '';
    storageSelect.appendChild(Object.assign(document.createElement('option'), { value: "", textContent: "Select Storage Type", disabled: true, selected: true }));
    storageTypes.forEach(type => storageSelect.appendChild(Object.assign(document.createElement('option'), { value: type.value, textContent: type.label })));
}

function populateCropTypes() {
    const cropSelect = document.getElementById('crop-type');
    if (!cropSelect) return;
    cropSelect.innerHTML = ''; 
    cropSelect.appendChild(Object.assign(document.createElement('option'), { value: "", textContent: "Select Crop Type", disabled: true, selected: true }));
    const sortedCrops = cropTypesData.sort((a, b) => a.label.localeCompare(b.label));
    sortedCrops.forEach(crop => cropSelect.appendChild(Object.assign(document.createElement('option'), { value: crop.value, textContent: crop.label })));
}

// Crop Batch Management
function deleteCropBatch(batchId) {
    const numericId = Number(batchId);
    if (confirm(`Are you sure you want to delete batch ID ${toBanglaNumber(numericId)}? This action cannot be undone.`)) {
        const index = registeredCropBatches.findIndex(batch => batch.id === numericId);
        if (index > -1) {
            registeredCropBatches.splice(index, 1);
            alert(`Batch ID ${toBanglaNumber(numericId)} deleted successfully.`);
            populateMyFields(); 
        }
    }
}

function openEditModal(batchId) {
    const numericId = Number(batchId);
    const batch = registeredCropBatches.find(b => b.id === numericId);
    if (batch) {
        alert(`Opening Edit Modal for Batch ID ${toBanglaNumber(numericId)}:\nCrop Type: ${batch.cropType}\nWeight: ${batch.estimatedWeight} kg`);
        const newStatus = prompt(`Change status for Batch ID ${toBanglaNumber(numericId)} (Current: ${batch.status})? Enter 'Ready', 'Stored', or 'Sold':`);
        if (newStatus) {
            batch.status = newStatus.trim();
            populateMyFields();
        }
    }
}

function populateMyFields() {
    const fieldsList = document.getElementById('fields-list');
    if (!fieldsList) return;
    fieldsList.innerHTML = '';
    
    if (registeredCropBatches.length === 0) {
        fieldsList.innerHTML = `<p class="placeholder-text">কোনো ফসল নিবন্ধিত নেই। নতুন ফসল যোগ করতে "Crop Registration" এ যান।</p>`;
        return;
    }

    registeredCropBatches.forEach(batch => {
        const card = document.createElement('div');
        card.classList.add('crop-batch-card');
        card.setAttribute('id', `batch-card-${batch.id}`); // Set ID for delegation
        const cropLabel = cropTypesData.find(c => c.value === batch.cropType)?.label || batch.cropType;
        const storageLabel = storageTypes.find(s => s.value === batch.storageType)?.label || batch.storageType;
        
        card.innerHTML = `
            <h3>${cropLabel}</h3>
            <p><strong>ব্যাচ আইডি:</strong> ${toBanglaNumber(batch.id)}</p>
            <p><strong>নিবন্ধনের তারিখ:</strong> ${batch.registrationDate}</p>
            <hr>
            <p><strong>অনুমানিক ওজন:</strong> ${toBanglaNumber(batch.estimatedWeight)} কেজি</p>
            <p><strong>কাটার সম্ভাব্য তারিখ:</strong> ${batch.harvestDate}</p>
            <p><strong>সংরক্ষণের স্থান:</strong> ${batch.district}, ${batch.division}</p>
            <p><strong>সংরক্ষণের ধরণ:</strong> ${storageLabel}</p>
            <span class="status-badge status-${batch.status.toLowerCase()}">${batch.status}</span>
            <div class="batch-actions">
                <button data-action="edit" class="action-edit">✏️ Edit / Update Status</button>
                <button data-action="delete" class="action-delete">🗑️ Delete Batch</button>
            </div>
        `;
        fieldsList.appendChild(card);
        
        // Listeners handled by delegation in DOMContentLoaded
    });
}


// ----------------------------------------------------------------------
// 5. EVENT LISTENERS AND INITIALIZATION
// ----------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Initialization ---
    initializeProfileData(); 
    
    // --- 2. Data Population ---
    populateDivisions(); 
    populateEditProfileDivisions(); 
    populateStorageTypes();
    populateCropTypes(); 


    // --- 3. Sidebar Navigation ---
    const sidebarButtons = document.querySelectorAll('#sidebar-nav button');

    sidebarButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            const viewId = event.currentTarget.getAttribute('data-view');
            if (viewId) {
                switchView(viewId);
                sidebarButtons.forEach(btn => { btn.classList.remove('active'); });
                event.currentTarget.classList.add('active');
            }
        });
    });

    // --- Specific Button Listeners ---
    
    document.getElementById('btn-my-fields').addEventListener('click', () => {
        switchView('view-my-fields');
        populateMyFields(); 
    });

    document.getElementById('btn-weather-update').addEventListener('click', () => {
        // switchView handles calling fetchWeatherData()
        switchView('view-weather-update'); 
    });


    // --- 4. Scan Crop Options ---
    const cropStatusFormContainer = document.getElementById('crop-status-form-container');

    document.getElementById('option-camera').addEventListener('click', () => {
        alert('Prompting user for camera access to scan crop...');
        cropStatusFormContainer.innerHTML = ''; 
        cropStatusFormContainer.classList.add('hidden');
    });

    document.getElementById('option-form').addEventListener('click', () => {
        cropStatusFormContainer.innerHTML = `
            <h3>Manual Crop Status Form</h3>
            <form id="form-crop-status">
                <label for="status-color">Leaf Color:</label>
                <input type="text" id="status-color" placeholder="e.g., Yellow spots">
                
                <label for="status-health">Overall Health Rating (1-5):</label>
                <input type="number" id="status-health" min="1" max="5">
                
                <button type="submit">Submit Status</button>
            </form>
        `;
        cropStatusFormContainer.classList.remove('hidden');
        document.getElementById('form-crop-status').addEventListener('submit', handleCropStatusFormSubmit); 
    });


    // --- 5. Header Icons ---
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
    document.getElementById('btn-notification').addEventListener('click', () => {
        alert('Displaying list of notifications (Weather alerts, harvesting notices, etc.)');
    });
    document.getElementById('btn-achievement').addEventListener('click', () => {
        alert('Showing achievement badges (First Harvest Logged, Risk Mitigated Expert, etc.)');
    });

    // --- 6. Permanent Form Submission Handlers ---

    // A. Crop Registration Form 
    document.getElementById('form-crop-registration').addEventListener('submit', (e) => {
        e.preventDefault();
        
        const form = e.target;
        const newBatch = {
            id: Date.now(), 
            cropType: form['crop-type'].value,
            estimatedWeight: document.getElementById('estimated-weight').value, 
            harvestDate: document.getElementById('harvest-date').value, 
            division: form['storage-division'].value,
            district: form['storage-district'].value,
            storageType: form['storage-type'].value,
            registrationDate: new Date().toLocaleDateString('bn-BD'),
            status: "Registered"
        };

        if (!newBatch.cropType || !newBatch.estimatedWeight || !newBatch.harvestDate) {
            alert("অনুগ্রহ করে ফসলের প্রকার, অনুমানিত ওজন এবং কাটার তারিখ পূরণ করুন।"); 
            return;
        }
        
        registeredCropBatches.push(newBatch); 
        form.reset();
        
        const cropLabel = cropTypesData.find(c => c.value === newBatch.cropType)?.label || newBatch.cropType;
        alert(`✅ নতুন ফসলের ব্যাচ সফলভাবে নিবন্ধিত হয়েছে!\n\nফসল: ${cropLabel}\nঅঞ্চল: ${newBatch.district}`);
        
        switchView('view-my-fields'); 
        populateMyFields(); 
    });

    // B. Edit Profile Form (FIXED: Uses correct element IDs and geocodeLocation)
    document.getElementById('form-edit-profile').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const divisionSelect = document.getElementById('edit-division');
        const districtSelect = document.getElementById('edit-district');
        const nameInput = document.getElementById('edit-name');
        const phoneInput = document.getElementById('edit-phone');
        
        const newDivision = divisionSelect ? divisionSelect.value.trim() : '';
        const newDistrict = districtSelect ? districtSelect.value.trim() : '';
        const newName = nameInput ? nameInput.value : '';
        const newPhone = phoneInput ? phoneInput.value : '';

        if (!newDivision || !newDistrict) {
             alert('অনুগ্রহ করে ডিভিশন এবং জেলা নির্বাচন করুন।');
             return;
        }

        // 1. Geocode the new location
        const geoResult = await geocodeLocation(newDivision, newDistrict);
        
        // 2. Update global variables
        CURRENT_LATITUDE = geoResult.lat;
        CURRENT_LONGITUDE = geoResult.lon;
        CURRENT_DIVISION_KEY = newDivision; 

        // 3. Prepare and save data to LocalStorage
        const profileData = {
            name: newName,
            phone: newPhone,
            divisionKey: newDivision,
            districtName: newDistrict,
            latitude: geoResult.lat,
            longitude: geoResult.lon,
            lastUpdated: new Date().toISOString()
        };
        saveProfileToLocalStorage(profileData);

        alert(`✅ প্রোফাইল আপডেট হয়েছে! আবহাওয়ার অবস্থান এখন সেট করা হয়েছে: ${newDistrict}, ${newDivision}`);
    });

    // C. Crop Actions (My Fields View) - Event Delegation for Edit/Delete buttons
    const mainContentArea = document.getElementById('main-content-area');
    mainContentArea.addEventListener('click', (event) => {
        const target = event.target.closest('.batch-actions button');
        if (target) {
            const action = target.getAttribute('data-action');
            const batchCard = target.closest('.crop-batch-card');
            if (batchCard) {
                 const batchId = batchCard.getAttribute('id').replace('batch-card-', '');
                if (action === 'delete') {
                    deleteCropBatch(batchId);
                } else if (action === 'edit') {
                     openEditModal(batchId);
                }
            }
        }
    });


    // --- 7. Final View Initialization ---
    const initialViewButton = document.querySelector('#sidebar-nav button.active');
    if (initialViewButton) {
        switchView(initialViewButton.getAttribute('data-view'));
    } else {
        // Default to the Crop Registration view if none is active
        switchView('view-crop-registration');
    }
});