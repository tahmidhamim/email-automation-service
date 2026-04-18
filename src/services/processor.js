const { v4: uuidv4 } = require('uuid');
const { categorizeEmail, generateResponse } = require('./aiService');
const { sendAutoResponse } = require('./emailService');
const store = require('./store');
const config = require('../config/config');

async function processEmail(email) {
    const id = uuidv4();
    const receivedAt = email.receivedAt || new Date().toISOString();

    let record = store.save({
        id,
        messageId: email.messageId || id,
        from: email.from,
        fromName: email.fromName || email.from,
        to: email.to,
        subject: email.subject,
        body: email.body,
        receivedAt,
        status: 'processing',
        category: null,
        aiResult: null,
        autoResponseSent: false,
        error: null,
    });

    try {
        console.log(`[${id}] Categorizing email from ${email.from}...`);
        const aiResult = await categorizeEmail(email);

        record = store.save({
            ...record,
            category: aiResult.category,
            aiResult,
            status: 'categorized',
        });

        console.log(`[${id}] Category: ${aiResult.category} (${Math.round(aiResult.confidence * 100)}% confidence)`);

        const categoryInfo = config.categories[aiResult.category];
        if (categoryInfo?.responseTemplate) {
            console.log(`[${id}] Generating auto-response...`);
            const response = await generateResponse(email, aiResult.category);

            if (response && email.from) {
                await sendAutoResponse(email, response.subject, response.body, aiResult.category);
                record = store.save({
                    ...record,
                    status: 'responded',
                    autoResponseSent: true,
                    autoResponse: response,
                });
                console.log(`[${id}] Auto-response sent to ${email.from}`);
            }
        } else {
            record = store.save({ ...record, status: 'ignored' });
            console.log(`[${id}] Email marked as SPAM, skipping response`);
        }
    } catch (err) {
        console.error(`[${id}] Processing error:`, err.message);
        record = store.save({
            ...record,
            status: 'error',
            error: err.message,
        });
    }

    return record;
}

module.exports = { processEmail };