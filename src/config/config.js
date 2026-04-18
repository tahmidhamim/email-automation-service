require('dotenv').config();

const config = {
    server: {
        port: process.env.PORT || 3000,
        env: process.env.NODE_ENV || 'development',
    },
    openrouter: {
        apiKey: process.env.OPENROUTER_API_KEY,
        baseUrl: 'https://openrouter.ai/api/v1',
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-3.5-turbo',
    },
    cloudmailin: {
        webhookUsername: process.env.CLOUDMAILIN_WEBHOOK_USERNAME || '',
        webhookPassword: process.env.CLOUDMAILIN_WEBHOOK_PASSWORD || '',
    },
    brevo: {
        apiKey: process.env.BREVO_API_KEY,
        senderEmail: process.env.BREVO_SENDER_EMAIL,
        senderName: process.env.BREVO_SENDER_NAME || 'Support Team',
    },
    categories: {
        SUPPORT: {
            label: 'support',
            description: 'Technical issues, bugs, help requests',
            priority: 'high',
            responseTemplate: 'support_response',
        },
        SALES: {
            label: 'sales',
            description: 'Pricing inquiries, demos, purchase intent',
            priority: 'high',
            responseTemplate: 'sales_response',
        },
        BILLING: {
            label: 'billing',
            description: 'Invoice questions, payment issues, subscription changes',
            priority: 'high',
            responseTemplate: 'billing_response',
        },
        FEEDBACK: {
            label: 'feedback',
            description: 'Feature requests, suggestions, general feedback',
            priority: 'medium',
            responseTemplate: 'feedback_response',
        },
        GENERAL: {
            label: 'general',
            description: 'General inquiries not matching other categories',
            priority: 'low',
            responseTemplate: 'general_response',
        },
        SPAM: {
            label: 'spam',
            description: 'Unsolicited, promotional, or irrelevent emails',
            priority: 'none',
            responseTemplate: null,
        },
    },
};

const required = [
    ['OPENROUTER_API_KEY', config.openrouter.apiKey],
    ['BREVO_API_KEY', config.brevo.apiKey],
    ['BREVO_SENDER_EMAIL', config.brevo.senderEmail],
];

const missing = required.filter(([, val]) => !val).map(([key]) => key);
if (missing.length > 0 && config.server.env !== 'test') {
    console.warn(`⚠️  Missing env vars: ${missing.join(', ')}`);
    console.warn('   Copy .env.example to .env and fill in your values.');
}

module.exports = config;