const express = require('express');
const router = express.Router();
const { body, query, param, validationResult } = require('express-validator');
const { processEmail } = require('../services/processor');
const { categorizeEmail } = require('../services/aiService');
const { sendEmail } = require('../services/emailService');
const store = require('../services/store');
const config = require('../config/config');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

router.get(
    '/',
    [
        query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
        query('offset').optional().isInt({ min: 0 }).toInt(),
        query('category').optional().isString(),
        query('status').optional().isString(),
    ],
    validate,
    (req, res) => {
        const { category, status, limit = 50, offset = 0 } = req.query;
        const result = store.findAll({ category, status, limit, offset });
        res.json(result);
    }
);

router.get('/stats', (req, res) => {
    res.json(store.getStats());
});

router.get(
    '/:id',
    [param('id').isUUID()],
    validate,
    (req, res) => {
        const email = store.findById(req.params.id);
        if (!email) {
            return res.status(404).json({ error: 'Email not found' });
        }
        res.json(email);
    }
);

router.post(
    '/process',
    [
        body('from').isEmail().withMessage('Valid "from" email required'),
        body('subject').notEmpty().withMessage('"subject" is required'),
        body('body').notEmpty().withMessage('"body" is required'),
        body('to').optional().isEmail(),
        body('fromName').optional().isString(),
    ],
    validate,
    async (req, res) => {
        try {
            const email = {
                from: req.body.from,
                fromName: req.body.fromName || req.body.from.split('@')[0],
                to: req.body.to || config.brevo.senderEmail,
                subject: req.body.subject,
                body: req.body.body,
            };

            const record = await processEmail(email);
            res.status(202).json({
                message: 'Email processed successfully',
                email: record,
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
);

router.post(
    '/categorize',
    [
        body('from').notEmpty().withMessage('"from" is required'),
        body('subject').notEmpty().withMessage('"subject" is required'),
        body('body').notEmpty().withMessage('"body" is required'),
    ],
    validate,
    async (req, res) => {
        try {
            const result = await categorizeEmail(req.body);
            res.json({
                input: {
                    from: req.body.from,
                    subject: req.body.subject,
                },
                result,
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
);

router.post(
    '/send',
    [
        body('to').isEmail().withMessage('Valid "to" email required'),
        body('subject').notEmpty().withMessage('"subject" is required'),
        body('textBody').notEmpty().withMessage('"textBody" is required'),
    ],
    validate,
    async (req, res) => {
        try {
            const result = await sendEmail(req.body);
            res.json({ message: 'Email sent', result });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    }
);

router.get('/categories/list', (req, res) => {
    res.json(
        Object.entries(config.categories).map(([key, val]) => ({
            id: key,
            ...val,
        }))
    );
});

module.exports = router;