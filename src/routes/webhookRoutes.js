const express = require('express');
const router = express.Router();
const { parseInboundWebhook, verifyWebhookAuth } = require('../services/emailService');
const { processEmail } = require('../services/processor');
const config = require('../config/config');

router.post('/inbound', async (req, res) => {
    try {
        if (config.server.env === 'production') {
            if (!verifyWebhookAuth(req.headers['authorization'])) {
                return res.status(401).json({ error: 'Unauthorized' });
            }
        }

        const body = req.body;
        if (!body || Object.keys(body).length === 0) {
            return res.status(400).json({ error: 'Empty payload' });
        }

        const email = parseInboundWebhook(body);

        res.status(200).json({
            received: true,
            messageId: email.messageId,
            status: 'processing',
        });

        processEmail(email).catch(err => console.error('Background processing error:', err.message));
    } catch (err) {
        console.error('Webhook error:', err.message);
        res.status(200).json({ error: err.message, status: 'failed' });
    }
});

router.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'email-automation-webhook' });
});

module.exports = router;