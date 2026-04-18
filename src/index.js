require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const emailRoutes = require('./routes/emailRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const config = require('./config/config');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan(config.server.env === 'production' ? 'combined' : 'dev'));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

app.use(express.json({ limit: '5mb' }));

app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'email-automation-service',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        config: {
            aiModel: config.openrouter.model,
            inbound: 'Cloudmailin (cloudmailin.com)',
            outbound: 'Brevo (brevo.com)',
            senderEamil: config.brevo.senderEmail || 'not configured',
            env: config.server.env,
        },
    });
});

app.use('/webhook', webhookRoutes);
app.use('/api/emails', emailRoutes);

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
    const PORT = config.server.port;
    app.listen(PORT, () => {
        console.log(`
            ╔══════════════════════════════════════════════════╗
            ║   📧 Email Automation Service                    ║
            ╠══════════════════════════════════════════════════╣
            ║  Server    → http://localhost:${PORT}               ║
            ║  Health    → http://localhost:${PORT}/health        ║
            ║  Emails    → http://localhost:${PORT}/api/emails    ║
            ║  Webhook   → http://localhost:${PORT}/webhook/inbound ║
            ╠══════════════════════════════════════════════════╣
            ║  Inbound   → Cloudmailin (10k/mo free)           ║
            ║  Outbound  → Brevo       (300/day free)            ║
            ╚══════════════════════════════════════════════════╝
        `);
        console.log(`AI Model: ${config.openrouter.model}`);
        console.log(`Sender:   ${config.brevo.senderEmail || '⚠️ Not configured'}`);
    });
}

module.exports = app;