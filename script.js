document.addEventListener('DOMContentLoaded', () => {
    let currentScreen = 0;
    const totalScreens = 15;
    let formData = JSON.parse(localStorage.getItem('bk_inquiry_data')) || {};
    
    // Check local storage for current screen mapping
    if (localStorage.getItem('bk_current_screen')) {
        currentScreen = parseInt(localStorage.getItem('bk_current_screen'));
        // Don't auto-load into Success screen or OTP, revert to Screen 13 if they refreshed during auth
        if (currentScreen > 12) currentScreen = 12;
    }

    // Initialize Form
    populateFormFields();
    showScreen(currentScreen);
    setupEventListeners();

    // --- Core Navigation ---
    window.nextScreen = function(index) {
        if (!validateScreen(index)) return;
        
        saveData();
        
        const currentEl = document.getElementById(`screen-${index}`);
        const nextEl = document.getElementById(`screen-${index + 1}`);
        
        if (nextEl) {
            currentEl.style.transform = 'translateX(-30px)';
            currentEl.style.opacity = '0';
            currentEl.style.pointerEvents = 'none';
            
            setTimeout(() => {
                currentEl.classList.remove('active');
                nextEl.classList.add('active');
                currentScreen = index + 1;
                if (currentScreen < 14) {
                    localStorage.setItem('bk_current_screen', currentScreen);
                } else {
                    localStorage.removeItem('bk_current_screen');
                }
            }, 300);
        }
    };

    window.prevScreen = function(index) {
        saveData();
        
        const currentEl = document.getElementById(`screen-${index}`);
        const prevEl = document.getElementById(`screen-${index - 1}`);
        
        if (prevEl) {
            currentEl.style.transform = 'translateX(30px)';
            currentEl.style.opacity = '0';
            currentEl.style.pointerEvents = 'none';
            
            setTimeout(() => {
                currentEl.classList.remove('active');
                prevEl.classList.add('active');
                currentScreen = index - 1;
                localStorage.setItem('bk_current_screen', currentScreen);
            }, 300);
        }
    };

    function showScreen(index) {
        document.querySelectorAll('.screen').forEach((el, i) => {
            if (i === index) {
                el.classList.add('active');
                el.style.transform = 'translateX(0)';
                el.style.opacity = '1';
                el.style.pointerEvents = 'all';
            } else {
                el.classList.remove('active');
            }
        });
    }

    // --- Data Management ---
    function setupEventListeners() {
        // Auto-save on input
        document.getElementById('inquiry-form').addEventListener('input', saveData);
        document.getElementById('inquiry-form').addEventListener('change', (e) => {
            saveData();
            handleConditionals(e.target);
        });

        // Initialize Conditionals
        ['maritalStatus', 'hasWorkExp', 'englishTest', 'hasPassport', 'hasVisaHistory'].forEach(id => {
            const el = document.getElementById(id) || document.querySelector(`[name="${id}"]`);
            if (el) handleConditionals(el);
        });

        // Selection Cards (Single & Multi)
        document.querySelectorAll('.grid-cards').forEach(grid => {
            const isMulti = grid.classList.contains('multi-select');
            const hiddenInput = grid.nextElementSibling;
            
            grid.querySelectorAll('.card-option').forEach(card => {
                card.addEventListener('click', function() {
                    if (!isMulti) {
                        grid.querySelectorAll('.card-option').forEach(c => c.classList.remove('selected'));
                        this.classList.add('selected');
                        hiddenInput.value = this.dataset.value;
                        
                        // Trigger change for conditional logic
                        const event = new Event('change');
                        hiddenInput.dispatchEvent(event);
                    } else {
                        this.classList.toggle('selected');
                        const selectedVals = Array.from(grid.querySelectorAll('.card-option.selected')).map(c => c.dataset.value);
                        hiddenInput.value = selectedVals.join(', ');
                    }
                    saveData();
                });
            });
        });

        // OTP Input Focus Logic
        const otpInputs = document.querySelectorAll('.otp-input');
        otpInputs.forEach((input, index) => {
            input.addEventListener('keyup', (e) => {
                if (e.key >= 0 && e.key <= 9 && index < otpInputs.length - 1) {
                    otpInputs[index + 1].focus();
                } else if (e.key === 'Backspace' && index > 0) {
                    otpInputs[index - 1].focus();
                }
            });
        });
    }

    function saveData() {
        const formElements = document.getElementById('inquiry-form').elements;
        for (let el of formElements) {
            if (el.name && el.type !== 'button') {
                formData[el.name] = el.value;
            }
        }
        localStorage.setItem('bk_inquiry_data', JSON.stringify(formData));
    }

    function populateFormFields() {
        const formElements = document.getElementById('inquiry-form').elements;
        for (let el of formElements) {
            if (el.name && formData[el.name] !== undefined) {
                el.value = formData[el.name];
            }
        }
        
        // Restore custom cards state
        ['englishTest', 'prefCountry', 'relativesAbroad', 'coachingNeeds'].forEach(name => {
            if (formData[name]) {
                const hiddenInput = document.querySelector(`[name="${name}"]`);
                if(hiddenInput){
                   hiddenInput.value = formData[name];
                   const grid = hiddenInput.previousElementSibling;
                   const vals = formData[name].split(', ');
                   grid.querySelectorAll('.card-option').forEach(card => {
                       if (vals.includes(card.dataset.value)) {
                           card.classList.add('selected');
                       }
                   });
                }
            }
        });
    }

    // --- Conditional Logic ---
    function handleConditionals(element) {
        if (!element || !element.name) return;
        
        switch (element.name) {
            case 'maritalStatus':
                toggleVisibility('spouse-details-group', element.value === 'Married');
                break;
            case 'hasWorkExp':
                toggleVisibility('work-details-group', element.value === 'Yes');
                break;
            case 'englishTest':
                toggleVisibility('english-score-group', element.value && element.value !== 'None');
                break;
            case 'hasPassport':
                toggleVisibility('passport-group', element.value === 'Yes');
                break;
            case 'hasVisaHistory':
                toggleVisibility('visa-history-group', element.value === 'Yes');
                break;
        }
    }

    function toggleVisibility(id, show) {
        const el = document.getElementById(id);
        if (el) {
            if (show) el.classList.remove('hidden');
            else el.classList.add('hidden');
        }
    }

    // --- Validation ---
    function validateScreen(index) {
        let isValid = true;

        if (index === 0) {
            const mobile = document.getElementById('mobile').value;
            const email = document.getElementById('email').value;
            const mobileErr = document.getElementById('mobile-error');
            const emailErr = document.getElementById('email-error');

            const mobileRegex = /^[0-9]{10}$/;
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!mobileRegex.test(mobile)) {
                mobileErr.classList.add('visible');
                isValid = false;
            } else {
                mobileErr.classList.remove('visible');
            }

            if (!emailRegex.test(email)) {
                emailErr.classList.add('visible');
                isValid = false;
            } else {
                emailErr.classList.remove('visible');
            }
        }

        if (index === 1) {
            const name = document.getElementById('fullName').value;
            const nameErr = document.getElementById('name-error');
            
            if (name.trim() === '') {
                nameErr.classList.add('visible');
                isValid = false;
            } else {
                nameErr.classList.remove('visible');
            }
        }

        return isValid;
    }

    // --- OTP Logic & Success ---
    window.verifyOTP = function() {
        const inputs = document.querySelectorAll('.otp-input');
        let code = '';
        inputs.forEach(input => code += input.value);
        
        const errorMsg = document.getElementById('otp-error');
        
        if (code === '123456') {
            errorMsg.classList.remove('visible');
            localStorage.removeItem('bk_inquiry_data');
            localStorage.removeItem('bk_current_screen');
            nextScreen(13); // Move to Success Screen
        } else {
            errorMsg.classList.add('visible');
        }
    }

    window.finishProcess = function() {
        localStorage.removeItem('bk_inquiry_data');
        localStorage.removeItem('bk_current_screen');
        window.location.reload(); // Restarts the portal state
    }
});