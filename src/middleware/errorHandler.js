function errorHandler(err, req, res, next) {
    console.error('Unhandled error:', err);

    if (err.response) {
        const status = err.response.status || 500;
        const message = err.response.data?.error?.message || err.response.data?.message || err.message;
        return res.status(status >= 400 && status < 600 ? status : 500).json({
            error: message,
            service: err.config?.url?.includes('openrouter') ? 'OpenRouter AI' : 'Email Service',
        });
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON Body' });
    }

    res.status(err.status || 500).json({
        error: err.message || 'Internal server error',
    });
}

function notFound(req, res) {
    res.status(404).json({
        error: `Route not found ${req.method} ${req.path}`,
        availableRoutes: [
            'POST /webhook/inbound',
            'GET /emails',
            'GET /emails/stats',
            'GET /emails/:id',
            'POST /emails/process',
            'POST /emails/categorize',
            'POST /emails/send',
            'GET /emails/categories/list',
            'GET /health',
        ],
    });
}

module.exports = { errorHandler, notFound };