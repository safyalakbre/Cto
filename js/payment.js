// Stripe Payment Test Page JavaScript

// Configuration - Replace with your actual Stripe publishable key
const STRIPE_PUBLISHABLE_KEY = 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz'; // Replace with your test key

// Initialize Stripe
const stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
const elements = stripe.elements();

// Payment history storage
let paymentHistory = JSON.parse(localStorage.getItem('paymentHistory') || '[]');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeStripeElements();
    setupEventListeners();
    loadPaymentHistory();
    log('Application initialized successfully');
});

// Initialize Stripe Elements for secure card input
function initializeStripeElements() {
    const cardElementOptions = {
        style: {
            base: {
                fontSize: '16px',
                color: '#424770',
                '::placeholder': {
                    color: '#aab7c4',
                },
            },
            invalid: {
                color: '#9e2146',
            },
        },
        hidePostalCode: false,
    };

    const cardElement = elements.create('card', cardElementOptions);
    cardElement.mount('#card-element');

    // Handle real-time validation errors from the card Element
    cardElement.addEventListener('change', function(event) {
        const displayError = document.getElementById('card-errors');
        if (event.error) {
            displayError.textContent = event.error.message;
            log(`Card validation error: ${event.error.message}`);
        } else {
            displayError.textContent = '';
        }
    });

    log('Stripe Elements initialized');
}

// Set up event listeners
function setupEventListeners() {
    const form = document.getElementById('payment-form');
    form.addEventListener('submit', handlePaymentSubmission);
    
    // Add input validation listeners
    const amountInput = document.getElementById('amount');
    const emailInput = document.getElementById('email');
    
    amountInput.addEventListener('input', validateAmount);
    emailInput.addEventListener('input', validateEmail);
}

// Validate amount input
function validateAmount() {
    const amountInput = document.getElementById('amount');
    const amount = parseFloat(amountInput.value);
    
    if (isNaN(amount) || amount <= 0) {
        amountInput.setCustomValidity('Please enter a valid amount greater than 0');
        return false;
    } else if (amount > 999999.99) {
        amountInput.setCustomValidity('Amount cannot exceed $999,999.99');
        return false;
    } else {
        amountInput.setCustomValidity('');
        return true;
    }
}

// Validate email input
function validateEmail() {
    const emailInput = document.getElementById('email');
    const email = emailInput.value;
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        emailInput.setCustomValidity('Please enter a valid email address');
        return false;
    } else {
        emailInput.setCustomValidity('');
        return true;
    }
}

// Handle payment form submission
async function handlePaymentSubmission(event) {
    event.preventDefault();
    
    log('Payment form submitted');
    
    // Validate form inputs
    if (!validateForm()) {
        log('Form validation failed');
        return;
    }
    
    const submitButton = document.getElementById('submit-payment');
    const buttonText = document.getElementById('button-text');
    const spinner = document.getElementById('spinner');
    
    // Disable submit button and show loading state
    setLoadingState(true);
    
    try {
        const paymentData = collectPaymentData();
        log('Processing payment for amount: $' + paymentData.amount);
        
        // Create payment method
        const {error: methodError, paymentMethod} = await stripe.createPaymentMethod({
            type: 'card',
            card: elements.getElement('card'),
            billing_details: {
                email: paymentData.email,
            },
        });
        
        if (methodError) {
            throw new Error(methodError.message);
        }
        
        log('Payment method created successfully');
        
        // Simulate payment processing (in a real application, this would be sent to your backend)
        const paymentResult = await simulatePaymentProcessing(paymentData, paymentMethod);
        
        if (paymentResult.success) {
            showPaymentSuccess(paymentResult);
            addToPaymentHistory(paymentData, paymentResult);
        } else {
            showPaymentError(paymentResult.error);
            addToPaymentHistory(paymentData, paymentResult);
        }
        
    } catch (error) {
        log('Payment processing error: ' + error.message);
        showPaymentError(error.message);
        addToPaymentHistory(collectPaymentData(), { success: false, error: error.message });
    } finally {
        setLoadingState(false);
    }
}

// Collect payment data from form
function collectPaymentData() {
    return {
        email: document.getElementById('email').value,
        amount: parseFloat(document.getElementById('amount').value),
        timestamp: new Date().toISOString()
    };
}

// Validate entire form
function validateForm() {
    const isAmountValid = validateAmount();
    const isEmailValid = validateEmail();
    
    // Check if card element has valid input
    const cardElement = elements.getElement('card');
    if (!cardElement) {
        showErrorMessage('Card information is required');
        return false;
    }
    
    return isAmountValid && isEmailValid;
}

// Set loading state for submit button
function setLoadingState(isLoading) {
    const submitButton = document.getElementById('submit-payment');
    const buttonText = document.getElementById('button-text');
    const spinner = document.getElementById('spinner');
    
    if (isLoading) {
        submitButton.disabled = true;
        buttonText.textContent = 'Processing...';
        spinner.classList.remove('hidden');
    } else {
        submitButton.disabled = false;
        buttonText.textContent = 'Pay Now';
        spinner.classList.add('hidden');
    }
}

// Simulate payment processing (replace with actual backend integration)
async function simulatePaymentProcessing(paymentData, paymentMethod) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate different payment outcomes based on card number
    const cardNumber = paymentMethod.card.last4;
    const testCardNumbers = {
        '4242': { success: true, message: 'Payment successful' },
        '0002': { success: false, error: 'Your card was declined.' },
        '9995': { success: false, error: 'Your card has insufficient funds.' },
        '0069': { success: false, error: 'Your card has expired.' },
        '0127': { success: false, error: 'Your card\'s security code is invalid.' }
    };
    
    // Default to success for unknown test cards
    const outcome = testCardNumbers[cardNumber] || { success: true, message: 'Payment successful' };
    
    if (outcome.success) {
        return {
            success: true,
            message: outcome.message,
            paymentId: 'pi_' + Math.random().toString(36).substr(2, 9),
            amount: paymentData.amount,
            email: paymentData.email,
            timestamp: new Date().toISOString()
        };
    } else {
        return {
            success: false,
            error: outcome.error,
            paymentId: 'pi_' + Math.random().toString(36).substr(2, 9),
            amount: paymentData.amount,
            email: paymentData.email,
            timestamp: new Date().toISOString()
        };
    }
}

// Show payment success message
function showPaymentSuccess(paymentResult) {
    hideAllMessages();
    
    const successMessage = document.getElementById('success-message');
    const paymentDetails = document.getElementById('payment-details');
    const paymentResultDiv = document.getElementById('payment-result');
    
    // Populate payment details
    paymentDetails.innerHTML = `
        <p><strong>Payment ID:</strong> ${paymentResult.paymentId}</p>
        <p><strong>Amount:</strong> $${paymentResult.amount.toFixed(2)}</p>
        <p><strong>Email:</strong> ${paymentResult.email}</p>
        <p><strong>Date:</strong> ${new Date(paymentResult.timestamp).toLocaleString()}</p>
    `;
    
    successMessage.classList.remove('hidden');
    paymentResultDiv.classList.remove('hidden');
    
    log('Payment success displayed');
}

// Show payment error message
function showPaymentError(errorMessage) {
    hideAllMessages();
    
    const errorText = document.getElementById('error-text');
    const errorMessageDiv = document.getElementById('error-message');
    const paymentResultDiv = document.getElementById('payment-result');
    
    errorText.textContent = errorMessage;
    errorMessageDiv.classList.remove('hidden');
    paymentResultDiv.classList.remove('hidden');
    
    log('Payment error displayed: ' + errorMessage);
}

// Hide all messages
function hideAllMessages() {
    document.getElementById('success-message').classList.add('hidden');
    document.getElementById('error-message').classList.add('hidden');
    document.getElementById('payment-result').classList.add('hidden');
}

// Show general error message
function showErrorMessage(message) {
    hideAllMessages();
    
    const errorText = document.getElementById('error-text');
    const errorMessageDiv = document.getElementById('error-message');
    const paymentResultDiv = document.getElementById('payment-result');
    
    errorText.textContent = message;
    errorMessageDiv.classList.remove('hidden');
    paymentResultDiv.classList.remove('hidden');
}

// Add payment to history
function addToPaymentHistory(paymentData, paymentResult) {
    const historyItem = {
        id: Date.now(),
        email: paymentData.email,
        amount: paymentData.amount,
        success: paymentResult.success,
        timestamp: new Date().toISOString(),
        paymentId: paymentResult.paymentId || 'N/A',
        error: paymentResult.error || null
    };
    
    paymentHistory.unshift(historyItem);
    
    // Keep only last 10 payments in history
    if (paymentHistory.length > 10) {
        paymentHistory = paymentHistory.slice(0, 10);
    }
    
    // Save to localStorage
    localStorage.setItem('paymentHistory', JSON.stringify(paymentHistory));
    
    // Update display
    loadPaymentHistory();
    
    log('Payment added to history');
}

// Load and display payment history
function loadPaymentHistory() {
    const historyList = document.getElementById('payment-history-list');
    
    if (paymentHistory.length === 0) {
        historyList.innerHTML = '<p class="no-history">No payment attempts yet.</p>';
        return;
    }
    
    historyList.innerHTML = paymentHistory.map(item => `
        <div class="payment-history-item ${item.success ? 'success' : 'failed'}">
            <div class="payment-info">
                <div class="payment-amount">$${item.amount.toFixed(2)}</div>
                <div class="payment-email">${item.email}</div>
                <div class="payment-date">${new Date(item.timestamp).toLocaleString()}</div>
            </div>
            <div class="payment-status ${item.success ? 'success' : 'failed'}">
                ${item.success ? 'Success' : 'Failed'}
            </div>
        </div>
    `).join('');
    
    log('Payment history loaded');
}

// Utility function for logging
function log(message) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${message}`);
}

// Export functions for testing (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateAmount,
        validateEmail,
        collectPaymentData,
        simulatePaymentProcessing
    };
}