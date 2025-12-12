// Example Backend Server for Stripe Payment Integration
// This is a simplified example showing how to properly handle Stripe payments on the backend
// In a real application, you would use a proper web framework like Express.js, Django, etc.

const express = require('express');
const stripe = require('stripe')('sk_test_your_secret_key_here'); // Replace with your secret key
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Store payment records (in production, use a database)
const paymentRecords = new Map();

// API Routes

// Create Payment Intent
app.post('/api/create-payment-intent', async (req, res) => {
    try {
        const { amount, currency = 'usd', email } = req.body;

        // Validate input
        if (!amount || amount < 1) {
            return res.status(400).json({
                error: 'Invalid amount. Amount must be at least $1.00'
            });
        }

        if (!email || !isValidEmail(email)) {
            return res.status(400).json({
                error: 'Valid email is required'
            });
        }

        // Create payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount * 100), // Convert to cents
            currency,
            receipt_email: email,
            metadata: {
                customer_email: email,
                test_mode: process.env.NODE_ENV !== 'production'
            }
        });

        // Store payment record
        const paymentId = paymentIntent.id;
        paymentRecords.set(paymentId, {
            id: paymentId,
            amount,
            currency,
            email,
            status: 'pending',
            created: new Date().toISOString()
        });

        res.json({
            clientSecret: paymentIntent.client_secret,
            paymentId: paymentIntent.id
        });

    } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).json({
            error: 'Failed to create payment intent',
            details: error.message
        });
    }
});

// Confirm Payment
app.post('/api/confirm-payment', async (req, res) => {
    try {
        const { paymentId, paymentMethodId } = req.body;

        if (!paymentId || !paymentMethodId) {
            return res.status(400).json({
                error: 'Payment ID and Payment Method ID are required'
            });
        }

        // Retrieve payment intent
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentId);

        // Confirm payment
        const confirmedPayment = await stripe.paymentIntents.confirm(paymentId, {
            payment_method: paymentMethodId
        });

        // Update payment record
        const paymentRecord = paymentRecords.get(paymentId);
        if (paymentRecord) {
            paymentRecord.status = confirmedPayment.status;
            paymentRecord.updated = new Date().toISOString();
            paymentRecords.set(paymentId, paymentRecord);
        }

        res.json({
            success: confirmedPayment.status === 'succeeded',
            status: confirmedPayment.status,
            paymentId: confirmedPayment.id
        });

    } catch (error) {
        console.error('Error confirming payment:', error);
        res.status(500).json({
            error: 'Failed to confirm payment',
            details: error.message
        });
    }
});

// Get Payment Status
app.get('/api/payment/:paymentId', async (req, res) => {
    try {
        const { paymentId } = req.params;

        const paymentIntent = await stripe.paymentIntents.retrieve(paymentId);
        
        // Update payment record if exists
        const paymentRecord = paymentRecords.get(paymentId);
        if (paymentRecord) {
            paymentRecord.status = paymentIntent.status;
            paymentRecord.updated = new Date().toISOString();
            paymentRecords.set(paymentId, paymentRecord);
        }

        res.json({
            id: paymentIntent.id,
            status: paymentIntent.status,
            amount: paymentIntent.amount / 100, // Convert back to dollars
            currency: paymentIntent.currency,
            created: new Date(paymentIntent.created * 1000).toISOString()
        });

    } catch (error) {
        console.error('Error retrieving payment:', error);
        res.status(500).json({
            error: 'Failed to retrieve payment information'
        });
    }
});

// Webhook endpoint for Stripe events
app.post('/api/webhook', express.raw({ type: 'application/json' }), (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        // Verify webhook signature (important for security)
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    console.log(`Received webhook: ${event.type}`);

    switch (event.type) {
        case 'payment_intent.succeeded':
            handlePaymentSucceeded(event.data.object);
            break;
        case 'payment_intent.payment_failed':
            handlePaymentFailed(event.data.object);
            break;
        case 'payment_intent.canceled':
            handlePaymentCanceled(event.data.object);
            break;
        default:
            console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
});

// Webhook event handlers
function handlePaymentSucceeded(paymentIntent) {
    const paymentRecord = paymentRecords.get(paymentIntent.id);
    if (paymentRecord) {
        paymentRecord.status = 'succeeded';
        paymentRecord.updated = new Date().toISOString();
        paymentRecord.succeeded = new Date().toISOString();
        paymentRecords.set(paymentIntent.id, paymentRecord);
    }
    
    console.log(`Payment succeeded: ${paymentIntent.id}`);
    // Here you could send confirmation emails, update databases, etc.
}

function handlePaymentFailed(paymentIntent) {
    const paymentRecord = paymentRecords.get(paymentIntent.id);
    if (paymentRecord) {
        paymentRecord.status = 'failed';
        paymentRecord.updated = new Date().toISOString();
        paymentRecord.failed = new Date().toISOString();
        paymentRecords.set(paymentIntent.id, paymentRecord);
    }
    
    console.log(`Payment failed: ${paymentIntent.id}`);
    // Here you could send failure notifications, etc.
}

function handlePaymentCanceled(paymentIntent) {
    const paymentRecord = paymentRecords.get(paymentIntent.id);
    if (paymentRecord) {
        paymentRecord.status = 'canceled';
        paymentRecord.updated = new Date().toISOString();
        paymentRecord.canceled = new Date().toISOString();
        paymentRecords.set(paymentIntent.id, paymentRecord);
    }
    
    console.log(`Payment canceled: ${paymentIntent.id}`);
}

// Utility functions
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: 'Something went wrong!',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Webhook endpoint: http://localhost:${PORT}/api/webhook`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    process.exit(0);
});

module.exports = app;