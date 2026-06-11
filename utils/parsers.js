function parseCSV(input) {
    if (!input || typeof input !== 'string') return [];
    return input
        .split(',')
        .map((val) => val.trim())
        .filter((val) => val.length > 0);
}

module.exports = { parseCSV };


