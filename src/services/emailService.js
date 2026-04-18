const { BrevoClient } = require('@getbrevo/brevo');
const config = require('../config/config');

const brevo = new BrevoClient({
    apiKey: config.brevo.apiKey || 'dummy-key-for-tests',
});

async function sendEmail({ to, toName, subject, textBody, htmlBody, replyTo }) {
    const payload = {
        sender: {
            email: config.brevo.senderEmail,
            name: config.brevo.senderName,
        },
        to: [{ email: to, name: toName || to }],
        subject,
        textContent: textBody,
    };

    if (htmlBody) payload.htmlContent = htmlBody;
    if (replyTo) payload.replyTo = { email: replyTo };

    return brevo.transactionalEmails.sendTransacEmail(payload);
}

async function sendAutoResponse(originalEmail, subject, body, category) {
    const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            ${body
                .split('\n')
                .filter(Boolean)
                .map(line => `<p style="margin 0 0 10px 0">${line}<p/>`)
                .join('')}
            <hr style="border: node; border-top: 1px solid #eee; margin: 20px 0;"/>
            <p style="color: #999; font-size: 12px;">
                This is an automated response. Your email has been categorized as:
                <strong>${category}</strong>. A team member will follow up shortly.
            <p/>
        <div/>
    `;

    return sendEmail({
        to: originalEmail.from,
        toName: originalEmail.fromName,
        subject,
        textBody: body,
        htmlBody,
        replyTo: config.brevo.senderEmail,
    });
}

function parseInboundWebhook(body) {
    const headers = body.headers || {};
    const envelope = body.envelope || {};
    const rawFrom = headers.from || envelope.from || '';

    return {
        messageId: headers['message-id'] || headers['message_id'] || null,
        from: extractEmailAddress(rawFrom),
        fromName: extractDisplayName(rawFrom),
        to: headers.to || envelope.to || '',
        subject: headers.subject || '(no subject)',
        body: body.plain || body.reply_plain || '',
        htmlBody: body.html || '',
        attachmentCount: Array.isArray(body.attachments) ? body.attachments.length : 0,
        spf: envelope.spf || null,
        receivedAt: new Date().toISOString(),
        rawPayload: body,
    };
}

function verifyWebhookAuth(authHeader) {
    if (!config.cloudmailin.webhookUsername || !config.cloudmailin.webhookPassword) {
        return true;
    }
    if (!authHeader || !authHeader.startsWith('Basic ')) return false;
    const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
    const [user, pass] = decoded.split(':');
    return (
        user === config.cloudmailin.webhookUsername &&
        pass === config.cloudmailin.webhookPassword
    );
}

function extractEmailAddress(fromField) {
    const match = fromField.match(/<([^>]+)>/);
    return match ? match[1].trim() : fromField.trim();
}

function extractDisplayName(fromField) {
    const match = fromField.match(/^(.+?)\s*</);
    if (match) return match[1].replace(/^"|"$/g, '').trim();
    return fromField.split('@')[0];
}

module.exports = {
    sendEmail,
    sendAutoResponse,
    parseInboundWebhook,
    verifyWebhookAuth,
};