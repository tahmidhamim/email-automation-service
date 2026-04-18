const axios = require('axios');
const config = require('../config/config');

async function categorizeEmail(email) {
    const { subject, body, from } = email;

    const categoryList = Object.values(config.categories)
        .map(c => `- ${c.label.toUpperCase()}: ${c.description}`)
        .join('\n');

    const prompt = `You are an email classification assistant. Analyze the email below and respond ONLY with valid JSON.
    
    CATEGORIES:
    ${categoryList}
    
    EMAIL:
    From: ${from || 'unknown'}
    Subject: ${subject || '(no subject)'}
    Body:
    ${(body || '').substring(0, 1500)}
    
    Respond ONLY with this exact JSON structure (no markdown, no explanation):
    {
        "category": "<one of: SUPPORT|SALES|BILLING|FEEDBACK|GENERAL|SPAM>",
        "confidence": <number 0.0-1.0>,
        "summary": "<one sentence summary of the email>",
        "sentiment": "<POSITIVE|NEUTRAL|NEGATIVE>",
        "urgency": "<LOW|MEDIUM|HIGH>",
        "suggestedAction": "<brief action for the support team>"
    }`;

    const response = await axios.post(
        `${config.openrouter.baseUrl}/chat/completions`,
        {
            model: config.openrouter.model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            max_tokens: 300,
        },
        {
            headers: {
                Authorization: `Bearer ${config.openrouter.apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://email-automation-service.local',
                'X-Title': 'Email Automation Service',
            },
            timeout: 15000,
        }
    );

    const rawContent = response.data.choices[0].message.content.trim();

    const jsonStr = rawContent.replace(/```json\n?|\n?```/g, '').trim();
    const parsed = JSON.parse(jsonStr);

    const validCategories = Object.keys(config.categories);
    const category = validCategories.includes(parsed.category?.toUpperCase())
        ? parsed.category.toUpperCase()
        : 'GENERAL';
    
    return {
        category,
        confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5)),
        summary: parsed.summary || 'No summary available',
        sentiment: ['POSITIVE', 'NEUTRAL', 'NEGATIVE'].includes(parsed.sentiment)
            ? parsed.sentiment
            : 'NEUTRAL',
        urgency: ['LOW', 'MEDIUM', 'HIGH'].includes(parsed.urgency)
            ? parsed.urgency
            : 'LOW',
        suggestedAction: parsed.suggestedAction || 'Review and respond manually',
        model: config.openrouter.model,
    };
}

async function generateResponse(email, category) {
    const categoryInfo = config.categories[category];
    if (!categoryInfo || !categoryInfo.responseTemplate) {
        return null;
    }

    const prompt = `You are a helpful customer support agent. Write a professional, empathetic auto-reply email.

    Original Email:
    From: ${email.from || 'Customer'}
    Subject: ${email.subject || '(no subject)'}
    Body: ${(email.body || '').substring(0, 800)}

    Category: ${category} (${categoryInfo.description})
    Sender Name: ${email.fromName || 'there'}

    Write a warm, helpful auto-response. Keep it concise (3-5 sentences).
    Acknowledge their specific issue, let them know it's been received and categorized as ${category.toLowerCase()}, and give an estimated response time.

    Respond ONLY with valid JSON (no markdown):
    {
        "subject": "<reply subject line>",
        "body": "<full email body with greeting and signature from '${config.brevo.senderName}'>"
    }`;

    const response = await axios.post(
        `${config.openrouter.baseUrl}/chat/completions`,
        {
            model: config.openrouter.model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.5,
            max_tokens: 500,
        },
        {
            headers: {
                Authorization: `Bearer ${config.openrouter.apiKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://email-automation-service.local',
                'X-Title': 'Email Automation Service',
            },
            timeout: 20000,
        }
    );

    const rawContent = response.data.choices[0].message.content.trim();
    const jsonStr = rawContent.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(jsonStr);
}

module.exports = { categorizeEmail, generateResponse };