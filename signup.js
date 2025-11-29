document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signupForm');
    const subtitle = document.querySelector('.subtitle');
    
    // Key used by dashboard.js for retrieving user profile
    const LOCAL_STORAGE_KEY = 'agridash_user_profile'; 

    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            handleSignup();
        });
    }

    function handleSignup() {
        const nameInput = document.getElementById('name').value.trim();
        const emailInput = document.getElementById('email').value.trim();
        const passwordInput = document.getElementById('password').value;
        const phoneInput = document.getElementById('phone').value.trim();
        const languageInput = document.getElementById('language').value;

        // Simple validation checks (more robust validation should be added)
        if (!nameInput || !emailInput || passwordInput.length < 8 || !phoneInput || !languageInput) {
            updateSubtitle('Please fill in all fields correctly.', 'error');
            return;
        }

        // --- 1. Create the Initial User Profile Object ---
        // This initial data is stored so the dashboard loads correctly.
        const userProfile = {
            name: nameInput,
            email: emailInput,
            phone: phoneInput,
            language: languageInput,
            
            // Default location for first-time dashboard load (Dhaka, Bangladesh)
            divisionKey: 'Dhaka', 
            districtName: 'Dhaka',
            latitude: 23.77,
            longitude: 90.39,
            
            // Note: Password is not saved in Local Storage for security reasons.
        };

        // --- 2. Save Profile to Local Storage ---
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(userProfile));
            console.log("User profile saved successfully to LocalStorage.");

            // --- 3. Redirect to Dashboard ---
            updateSubtitle('Registration successful! Redirecting to dashboard...', 'success');
            
            // Set a slight delay before redirecting for the success message to show
            setTimeout(() => {
                // Assuming your dashboard page is named 'dashboard.html'
                window.location.href = 'dashboard.html'; 
            }, 1500);

        } catch (e) {
            console.error("Error saving profile to LocalStorage:", e);
            updateSubtitle('Error saving data. Please try again.', 'error');
        }
    }

    // Helper function to display messages
    function updateSubtitle(message, type) {
        subtitle.textContent = message;
        subtitle.className = 'subtitle'; // Reset class
        if (type === 'error') {
            subtitle.classList.add('error-message');
        } else if (type === 'success') {
            subtitle.classList.add('success-message');
        }
    }
});