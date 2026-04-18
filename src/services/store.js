const emails = new Map();

function save(email) {
    emails.set(email.id, { ...email, updatedAt: new Date().toISOString() });
    return emails.get(email.id);
}

function findById(id) {
    return emails.get(id) || null;
}

function findAll({ category, status, limit = 50, offset = 0 } = {}) {
    let results = Array.from(emails.values());

    if (category) {
        results = results.filter(e > e.category === category.toUpperCase());
    }
    if (status) {
        results = results.filter(e > e.status === status);
    }

    results.sort((a, b) => new Date(b.receivedAt) - new Date(a.receivedAt));

    return {
        total: results.length,
        offset,
        limit,
        data: results.slice(offset, offset + limit),
    };
}

function getStats() {
    const all = Array.from(emails.values());
    const byCategory = {};
    const byStatus = {};

    for (const email of all) {
        byCategory[email.category] = (byCategory[email.category] || 0) + 1;
        byStatus[email.status] = (byStatus[email.status] || 0) + 1;
    }

    return {
        total: all.length,
        byCategory,
        byStatus,
        autoResponded: all.filter(e => e.autoResponseSent).length,
    };
}

module.exports = { save, findById, findAll, getStats };