document.addEventListener('DOMContentLoaded', function () {
    // Initialize any interactive elements
    initializeFormValidation();
    initializeFilterForm();
});

// Form validation for the student registration form
function initializeFormValidation() {
    const studentForm = document.querySelector('.student-form');

    if (studentForm) {
        studentForm.addEventListener('submit', function (e) {
            let isValid = true;
            const requiredFields = studentForm.querySelectorAll('[required]');

            // Clear previous error styling
            const formGroups = studentForm.querySelectorAll('.form-group');
            formGroups.forEach(group => group.classList.remove('has-error'));

            // Check all required fields
            requiredFields.forEach(field => {
                if (!field.value.trim()) {
                    e.preventDefault();
                    isValid = false;
                    // Add error styling
                    field.closest('.form-group').classList.add('has-error');
                }
            });

            // Validate email format
            const emailField = studentForm.querySelector('#email');
            if (emailField && emailField.value) {
                const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailPattern.test(emailField.value)) {
                    e.preventDefault();
                    isValid = false;
                    emailField.closest('.form-group').classList.add('has-error');
                }
            }

            // Validate budget min/max
            const budgetMin = studentForm.querySelector('#budgetMin');
            const budgetMax = studentForm.querySelector('#budgetMax');

            if (budgetMin && budgetMax && budgetMin.value && budgetMax.value) {
                if (parseInt(budgetMin.value) > parseInt(budgetMax.value)) {
                    e.preventDefault();
                    isValid = false;
                    budgetMin.closest('.form-group').classList.add('has-error');
                    budgetMax.closest('.form-group').classList.add('has-error');

                    // Show alert if it doesn't exist
                    if (!document.querySelector('.alert-budget')) {
                        const alertDiv = document.createElement('div');
                        alertDiv.className = 'alert alert-danger alert-budget';
                        alertDiv.innerHTML = '<p>Minimum budget cannot be greater than maximum budget</p>';
                        studentForm.insertBefore(alertDiv, studentForm.firstChild);
                    }
                }
            }

            return isValid;
        });
    }
}

// Initialize filter form
function initializeFilterForm() {
    const filterForm = document.querySelector('.filter-form');

    if (filterForm) {
        // Add clear filters button functionality
        const clearButton = filterForm.querySelector('a.btn-secondary');
        if (clearButton) {
            clearButton.addEventListener('click', function (e) {
                e.preventDefault();

                // Reset all inputs and selects
                const inputs = filterForm.querySelectorAll('input, select');
                inputs.forEach(input => {
                    if (input.tagName === 'SELECT') {
                        input.selectedIndex = 0;
                    } else {
                        input.value = '';
                    }
                });

                // Submit the form
                filterForm.submit();
            });
        }
    }
} 