// Stripe Payment Configuration
// This file contains configuration settings for the Stripe payment integration

const STRIPE_CONFIG = {
    // Test Publishable Key - Replace with your actual test key from Stripe Dashboard
    publishableKey: 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz',
    
    // Test Secret Key - Only for backend use, never expose in frontend
    secretKey: 'sk_test_51234567890abcdefghijklmnopqrstuvwxyz',
    
    // Webhook Secret - For verifying webhook authenticity
    webhookSecret: 'whsec_1234567890abcdefghijklmnopqrstuvwxyz',
    
    // API Version
    apiVersion: '2020-08-27',
    
    // Test Mode flag
    testMode: true,
    
    // Payment Configuration
    payment: {
        // Minimum amount in cents (e.g., $1.00)
        minimumAmount: 100,
        // Maximum amount in cents (e.g., $999,999.99)
        maximumAmount: 99999999,
        // Default currency
        currency: 'usd',
        // Supported currencies
        supportedCurrencies: ['usd', 'eur', 'gbp', 'cad', 'aud'],
    },
    
    // Card Element Configuration
    cardElement: {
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
    },
    
    // Logging Configuration
    logging: {
        enabled: true,
        level: 'info', // 'debug', 'info', 'warn', 'error'
        includeTimestamp: true,
    }
};

// Environment-specific configurations
const ENVIRONMENTS = {
    development: {
        stripeKey: 'pk_test_...', // Test keys for development
        apiUrl: 'http://localhost:3000/api',
        webhookEndpoint: 'http://localhost:3000/webhook',
    },
    staging: {
        stripeKey: 'pk_test_...', // Test keys for staging
        apiUrl: 'https://staging-api.example.com/api',
        webhookEndpoint: 'https://staging-api.example.com/webhook',
    },
    production: {
        stripeKey: 'pk_live_...', // Live keys for production
        apiUrl: 'https://api.example.com/api',
        webhookEndpoint: 'https://api.example.com/webhook',
    }
};

// Security Configuration
const SECURITY_CONFIG = {
    // PCI Compliance settings
    pciCompliance: {
        useStripeElements: true, // Always use Stripe Elements for PCI compliance
        neverLogSensitiveData: true,
        enableCSRFProtection: true,
        requireHTTPS: true,
    },
    
    // Content Security Policy
    csp: {
        'default-src': ["'self'"],
        'script-src': ["'self'", "https://js.stripe.com"],
        'style-src': ["'self'", "'unsafe-inline'"],
        'img-src': ["'self'", "data:", "https:"],
        'connect-src': ["'self'", "https://api.stripe.com"],
        'frame-src': ["'self'", "https://js.stripe.com"],
    }
};

// Export configuration (CommonJS)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        STRIPE_CONFIG,
        ENVIRONMENTS,
        SECURITY_CONFIG
    };
}