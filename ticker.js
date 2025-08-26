// Ticker functionality for live updates
class ContestTicker {
    constructor() {
        this.updateInterval = 30000; // 30 seconds
        this.isRunning = false;
    }

    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        console.log('Contest ticker started');
        
        // Update immediately
        this.updateContests();
        
        // Set interval for periodic updates
        this.intervalId = setInterval(() => {
            this.updateContests();
        }, this.updateInterval);
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.isRunning = false;
        console.log('Contest ticker stopped');
    }

    async updateContests() {
        try {
            // This would typically fetch updated contest data from Supabase
            console.log('Updating contest data...');
            
            // Placeholder for real-time updates
            const timestamp = new Date().toLocaleTimeString();
            const statusElement = document.getElementById('lastUpdate');
            if (statusElement) {
                statusElement.textContent = `Last updated: ${timestamp}`;
            }
            
            // You could emit custom events here for other components to listen to
            const updateEvent = new CustomEvent('contestsUpdated', {
                detail: { timestamp }
            });
            document.dispatchEvent(updateEvent);
            
        } catch (error) {
            console.error('Error updating contests:', error);
        }
    }
}

// Global ticker instance
const ticker = new ContestTicker();

// Auto-start ticker when page loads
document.addEventListener('DOMContentLoaded', () => {
    ticker.start();
});

// Stop ticker when page unloads
window.addEventListener('beforeunload', () => {
    ticker.stop();
});

// Export for potential use by other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ContestTicker;
}