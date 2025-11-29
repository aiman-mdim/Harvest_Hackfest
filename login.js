

// login.js

// Global constant must match the key used in signup.js and dashboard.js
// login.js

// Global constant for the user's permanent profile data
const LOCAL_STORAGE_KEY = 'agridash_user_profile';

// NEW: Key to track the temporary login session status
const LOGIN_STATUS_KEY = 'agridash_is_logged_in';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Auto-redirect check now looks at the session status flag.
    checkAuthentication();
});


/**
 * Check if the user is currently logged in (based on the session status flag).
 */
function checkAuthentication() {
    // Check for the LOGIN_STATUS_KEY instead of the profile data
    const isLoggedIn = localStorage.getItem(LOGIN_STATUS_KEY);
    
    if (isLoggedIn === 'true') { // Check if the flag is set to 'true'
        // User has an active session. Redirect to dashboard.
        window.location.href = 'dashboard.html'; 
    }
    // If the flag is missing or not 'true', they stay on the login page.
}


/**
 * Handles the login form submission.
 */
function handleLogin(e) {
    e.preventDefault();

    const phoneInput = document.getElementById('login-phone').value;
    const passwordInput = document.getElementById('login-password').value;

    // We still retrieve the profile for the purpose of authentication check
    const storedProfileJSON = localStorage.getItem(LOCAL_STORAGE_KEY);
    
    if (!storedProfileJSON) {
        // If the *permanent* profile data is missing, they haven't signed up yet.
        alert("No account found. Please sign up first.");
        return;
    }
    
    try {
        const userProfile = JSON.parse(storedProfileJSON);
        
        // --- Client-Side Authentication ---
        if (userProfile.phone === phoneInput && userProfile.password === passwordInput) {
            // Success: Credentials match
            // CRITICAL: Set the LOGIN_STATUS_KEY flag to 'true'
            localStorage.setItem(LOGIN_STATUS_KEY, 'true'); 
            
            alert("Login Successful! Redirecting to dashboard...");
            // Redirect to the dashboard page
            window.location.href = 'dashboard.html';
        } else {
            // Failure: Credentials do not match
            alert("Invalid phone number or password.");
        }
        
    } catch (error) {
        console.error("Error parsing user profile data:", error);
        alert("An error occurred while attempting to log in.");
    }
}