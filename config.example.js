// Example configuration file
// Copy this file to 'config.js' and update with your actual values

// STRIPE CONFIGURATION
// Replace these placeholder values with your actual Stripe API keys
// Get your keys from: https://dashboard.stripe.com/apikeys

const STRIPE_CONFIG = {
    // REQUIRED: Your Stripe publishable key (safe to use in frontend)
    // Format: pk_test_... for test mode or pk_live_... for live mode
    publishableKey: 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz',
    
    // OPTIONAL: Environment-specific configuration
    environment: 'development', // 'development', 'staging', 'production'
    
    // Payment settings
    payment: {
        currency: 'usd',
        minimumAmount: 1.00, // Minimum payment amount in USD
        maximumAmount: 999999.99, // Maximum payment amount in USD
    },
    
    // UI Configuration
    ui: {
        theme: 'light', // 'light' or 'dark'
        primaryColor: '#667eea',
        successColor: '#48bb78',
        errorColor: '#f56565',
    },
    
    // Feature flags
    features: {
        enablePaymentHistory: true,
        enableTestMode: true,
        enableLogging: true,
        enableFormValidation: true,
    },
    
    // Development/Debug settings
    debug: {
        enableConsoleLogging: true,
        enableVerboseErrors: true,
        simulateNetworkDelay: false, // Set to true to simulate network delays
    }
};

// Environment-specific overrides
const ENVIRONMENTS = {
    development: {
        publishableKey: 'pk_test_your_test_key_here',
        debug: {
            enableConsoleLogging: true,
            enableVerboseErrors: true,
        }
    },
    staging: {
        publishableKey: 'pk_test_your_staging_key_here',
        debug: {
            enableConsoleLogging: true,
            enableVerboseErrors: true,
        }
    },
    production: {
        publishableKey: 'pk_live_your_live_key_here',
        debug: {
            enableConsoleLogging: false,
            enableVerboseErrors: false,
        }
    }
};

// Function to get configuration based on environment
function getConfig() {
    const env = STRIPE_CONFIG.environment;
    const envConfig = ENVIRONMENTS[env] || ENVIRONMENTS.development;
    
    return {
        ...STRIPE_CONFIG,
        ...envConfig,
        // Merge debug settings
        debug: {
            ...STRIPE_CONFIG.debug,
            ...envConfig.debug
        }
    };
}

// Export configuration
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STRIPE_CONFIG, ENVIRONMENTS, getConfig };
}

// USAGE INSTRUCTIONS:
// 1. Replace 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz' with your actual Stripe publishable key
// 2. Set the environment ('development', 'staging', or 'production')
// 3. Adjust payment settings as needed
// 4. Import and use getConfig() in your application
//
// SECURITY NOTES:
// - Never put your secret key (sk_test_... or sk_live_...) in frontend code
// - Always use HTTPS in production
// - Keep your secret keys secure on the backend only