class PGSearch {
    constructor() {
        this.searchForm = document.getElementById('search-form');
        this.searchInput = document.querySelector('[name="q"]');
        this.resultsContainer = document.getElementById('search-results');

        if (this.searchForm) this.init();
    }

    init() {
        this.searchForm.addEventListener('submit', (e) => this.handleSearch(e));
        if (this.searchInput) {
            this.searchInput.addEventListener('input', () => this.handleLiveSearch());
        }
    }

    async handleSearch(e) {
        e.preventDefault();
        const formData = new FormData(this.searchForm);
        const params = new URLSearchParams(formData);

        try {
            const response = await fetch(`/api/pgs/search?${params}`);
            if (!response.ok) throw new Error('Network response was not ok');
            const results = await response.json();
            this.displayResults(results);
        } catch (error) {
            console.error('Search error:', error);
            this.showError();
        }
    }

    async handleLiveSearch() {
        const query = this.searchInput.value.trim();
        if (query.length < 3) return;

        try {
            const response = await fetch(`/api/pgs/search?q=${encodeURIComponent(query)}`);
            if (!response.ok) throw new Error('Network response was not ok');
            const results = await response.json();
            this.displayResults(results);
        } catch (error) {
            console.error('Live search error:', error);
        }
    }

    displayResults(results) {
        if (!results.length) {
            this.resultsContainer.innerHTML = '<p>No PGs found matching your criteria.</p>';
            return;
        }

        this.resultsContainer.innerHTML = results.map(pg => `
            <div class="pg-card">
                <h3>${pg.name}</h3>
                <p>${pg.location}, ${pg.city}</p>
                <p>₹${pg.price}/month</p>
                <a href="/pgs/${pg._id}" class="btn">View Details</a>
            </div>
        `).join('');
    }

    showError() {
        this.resultsContainer.innerHTML = `
            <div class="error">
                <p>Unable to load results. Please try again later.</p>
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', () => new PGSearch());
