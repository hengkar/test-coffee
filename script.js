class CoffeeTracker {
    constructor() {
        this.coffeeData = JSON.parse(localStorage.getItem('coffeeData')) || [];
        const savedGoal = Number(localStorage.getItem('coffeeDailyGoal'));
        this.dailyGoal = Number.isInteger(savedGoal) && savedGoal >= 1 && savedGoal <= 100 ? savedGoal : 3;
        this.editingId = null;
        this.selectedDate = this.getLocalDate();
        this.init();
    }

    init() {
        document.getElementById('historyDate').value = this.selectedDate;
        document.getElementById('dailyGoal').value = this.dailyGoal;
        this.setupEventListeners();
        this.updateDisplay();
        this.setCurrentTime();
    }

    setupEventListeners() {
        // Add coffee button
        document.getElementById('addCoffeeBtn').addEventListener('click', () => {
            this.showAddForm();
        });

        // Reset button
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetToday();
        });

        // Cancel button
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideAddForm();
        });

        // Coffee form submission
        document.getElementById('coffeeForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addCoffee();
        });

        document.getElementById('historyDate').addEventListener('change', (e) => {
            if (e.target.value) {
                this.selectedDate = e.target.value;
                this.updateCoffeeList();
            }
        });

        document.getElementById('todayHistoryBtn').addEventListener('click', () => {
            this.selectedDate = this.getLocalDate();
            document.getElementById('historyDate').value = this.selectedDate;
            this.updateCoffeeList();
        });

        document.getElementById('goalForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const goal = Number(document.getElementById('dailyGoal').value);
            if (!Number.isInteger(goal) || goal < 1 || goal > 100) {
                alert('Please enter a whole-number goal from 1 to 100.');
                return;
            }
            this.dailyGoal = goal;
            localStorage.setItem('coffeeDailyGoal', goal);
            this.updateTodayCount();
            this.showNotification('Daily goal saved!');
        });

        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('importFile').addEventListener('change', (e) => this.importData(e));
    }

    showAddForm() {
        this.clearForm();
        document.getElementById('addCoffeeForm').style.display = 'block';
        document.getElementById('addCoffeeForm').scrollIntoView({ behavior: 'smooth' });
        this.setCurrentTime();
    }

    hideAddForm() {
        document.getElementById('addCoffeeForm').style.display = 'none';
        this.clearForm();
    }

    getLocalDate(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    setCurrentTime() {
        const now = new Date();
        const timeString = now.toTimeString().slice(0, 5);
        document.getElementById('coffeeTime').value = timeString;
    }

    addCoffee() {
        const type = document.getElementById('coffeeType').value;
        const size = document.getElementById('coffeeSize').value;
        const time = document.getElementById('coffeeTime').value;
        const notes = document.getElementById('coffeeNotes').value;

        if (!type || !size || !time) {
            alert('Please fill in all required fields');
            return;
        }

        const editing = this.editingId !== null;
        if (editing) {
            const coffee = this.coffeeData.find(entry => entry.id === this.editingId);
            if (!coffee) {
                this.hideAddForm();
                return;
            }
            Object.assign(coffee, { type, size, time, notes });
        } else {
            let id = Date.now();
            while (this.coffeeData.some(entry => entry.id === id)) id++;
            this.coffeeData.push({ id, type, size, time, notes, date: new Date().toDateString() });
        }
        this.saveData();
        this.updateDisplay();
        this.hideAddForm();
        
        // Show success message
        this.showNotification(editing ? 'Coffee updated successfully! ☕' : 'Coffee added successfully! ☕');
    }

    editCoffee(id) {
        const coffee = this.coffeeData.find(entry => entry.id === id);
        if (!coffee) return;
        this.showAddForm();
        this.editingId = id;
        document.getElementById('coffeeFormHeading').textContent = 'Edit Coffee';
        document.getElementById('saveCoffeeBtn').textContent = 'Save Changes';
        const editingDate = document.getElementById('editingDate');
        editingDate.textContent = `Editing entry from ${coffee.date}`;
        editingDate.hidden = false;
        document.getElementById('coffeeType').value = coffee.type;
        document.getElementById('coffeeSize').value = coffee.size;
        document.getElementById('coffeeTime').value = coffee.time;
        document.getElementById('coffeeNotes').value = coffee.notes || '';
    }

    deleteCoffee(id) {
        if (confirm('Are you sure you want to delete this coffee entry?')) {
            this.coffeeData = this.coffeeData.filter(coffee => coffee.id !== id);
            if (this.editingId === id) this.hideAddForm();
            this.saveData();
            this.updateDisplay();
            this.showNotification('Coffee entry deleted');
        }
    }

    resetToday() {
        if (confirm('Are you sure you want to reset today\'s coffee count?')) {
            const today = new Date().toDateString();
            this.coffeeData = this.coffeeData.filter(coffee => coffee.date !== today);
            if (this.editingId !== null && !this.coffeeData.some(coffee => coffee.id === this.editingId)) {
                this.hideAddForm();
            }
            this.saveData();
            this.updateDisplay();
            this.showNotification('Today\'s coffee count has been reset');
        }
    }

    getTodaysCoffee() {
        const today = new Date().toDateString();
        return this.coffeeData.filter(coffee => coffee.date === today);
    }

    updateDisplay() {
        this.updateTodayCount();
        this.updateCoffeeList();
        this.updateStatistics();
    }

    updateTodayCount() {
        const todaysCoffee = this.getTodaysCoffee();
        document.getElementById('todayCount').textContent = todaysCoffee.length;
        const progress = document.getElementById('goalProgress');
        progress.max = this.dailyGoal;
        progress.value = todaysCoffee.length;
        document.getElementById('goalStatus').textContent =
            `${todaysCoffee.length} of ${this.dailyGoal} cups today` +
            (todaysCoffee.length >= this.dailyGoal ? ' — goal reached!' : '');
    }

    updateCoffeeList() {
        const coffeeList = document.getElementById('coffeeList');
        const today = this.getLocalDate();
        const isToday = this.selectedDate === today;
        const selectedCoffee = this.coffeeData.filter(coffee => {
            const date = new Date(coffee.date);
            return !Number.isNaN(date.getTime()) && this.getLocalDate(date) === this.selectedDate;
        });
        document.getElementById('historyHeading').textContent =
            isToday ? "Today's Coffee History" : `Coffee History — ${this.selectedDate}`;
        coffeeList.replaceChildren();

        if (selectedCoffee.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'empty-message';
            empty.textContent = isToday ? 'No coffee recorded today. Add your first cup!' : 'No coffee recorded on this date.';
            coffeeList.appendChild(empty);
            return;
        }

        // Sort by time (latest first)
        selectedCoffee.sort((a, b) => {
            const timeA = new Date(`2000/01/01 ${a.time}`);
            const timeB = new Date(`2000/01/01 ${b.time}`);
            return timeB - timeA;
        });

        selectedCoffee.forEach(coffee => {
            const item = document.createElement('div');
            item.className = 'coffee-item';
            item.innerHTML = `
                <div class="coffee-meta">
                    <div class="coffee-details">
                        <div class="coffee-type"></div>
                        <div class="coffee-size"></div>
                        <div class="coffee-notes"></div>
                    </div>
                    <div class="coffee-actions">
                        <div class="coffee-time"></div>
                        <button type="button" class="edit-btn" title="Edit this entry">Edit</button>
                        <button type="button" class="delete-btn" title="Delete this entry" aria-label="Delete this entry">×</button>
                    </div>
                </div>`;
            item.querySelector('.coffee-type').textContent = coffee.type;
            item.querySelector('.coffee-size').textContent = coffee.size;
            item.querySelector('.coffee-notes').textContent = coffee.notes ? `"${coffee.notes}"` : '';
            item.querySelector('.coffee-time').textContent = this.formatTime(coffee.time);
            item.querySelector('.edit-btn').addEventListener('click', () => this.editCoffee(coffee.id));
            item.querySelector('.delete-btn').addEventListener('click', () => this.deleteCoffee(coffee.id));
            coffeeList.appendChild(item);
        });
    }

    updateStatistics() {
        const totalCups = this.coffeeData.length;
        document.getElementById('totalCups').textContent = totalCups;

        // Calculate average per day
        if (totalCups === 0) {
            document.getElementById('avgPerDay').textContent = '0';
            document.getElementById('favoriteType').textContent = '-';
            return;
        }

        const dates = [...new Set(this.coffeeData.map(coffee => coffee.date))];
        const avgPerDay = (totalCups / dates.length).toFixed(1);
        document.getElementById('avgPerDay').textContent = avgPerDay;

        // Find favorite coffee type
        const typeCount = {};
        this.coffeeData.forEach(coffee => {
            typeCount[coffee.type] = (typeCount[coffee.type] || 0) + 1;
        });

        const favoriteType = Object.keys(typeCount).reduce((a, b) => 
            typeCount[a] > typeCount[b] ? a : b
        );
        document.getElementById('favoriteType').textContent = favoriteType;
    }

    formatTime(time24) {
        const [hours, minutes] = time24.split(':');
        const hour12 = hours % 12 || 12;
        const ampm = hours >= 12 ? 'PM' : 'AM';
        return `${hour12}:${minutes} ${ampm}`;
    }

    clearForm() {
        document.getElementById('coffeeForm').reset();
        this.editingId = null;
        document.getElementById('coffeeFormHeading').textContent = 'Add a Coffee';
        document.getElementById('saveCoffeeBtn').textContent = 'Add Coffee';
        document.getElementById('editingDate').hidden = true;
    }

    saveData() {
        localStorage.setItem('coffeeData', JSON.stringify(this.coffeeData));
    }

    showNotification(message) {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 1000;
            font-family: 'Poppins', sans-serif;
            font-weight: 500;
            animation: slideInRight 0.3s ease;
        `;
        
        // Add CSS animation
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }

        notification.textContent = message;
        document.body.appendChild(notification);

        // Remove notification after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Export data function
    exportData() {
        const dataStr = JSON.stringify(this.coffeeData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'coffee-data.json';
        link.click();
        URL.revokeObjectURL(url);
    }

    // Import data function
    importData(event) {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                const types = [...document.getElementById('coffeeType').options].map(option => option.value).filter(Boolean);
                const sizes = [...document.getElementById('coffeeSize').options].map(option => option.value).filter(Boolean);
                const ids = new Set();
                if (!Array.isArray(importedData) || !importedData.every(coffee => {
                    if (!coffee || typeof coffee !== 'object' || Array.isArray(coffee) ||
                        !Number.isSafeInteger(coffee.id) || coffee.id < 0 || ids.has(coffee.id) ||
                        !types.includes(coffee.type) || !sizes.includes(coffee.size) ||
                        typeof coffee.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(coffee.time) ||
                        (coffee.notes !== undefined && typeof coffee.notes !== 'string') ||
                        typeof coffee.date !== 'string') return false;
                    const date = new Date(coffee.date);
                    if (Number.isNaN(date.getTime()) || date.toDateString() !== coffee.date) return false;
                    ids.add(coffee.id);
                    return true;
                })) {
                    throw new Error('Invalid data format');
                }
                if (this.coffeeData.length && !confirm('Replace all existing coffee history with this backup?')) return;
                localStorage.setItem('coffeeData', JSON.stringify(importedData));
                this.coffeeData = importedData;
                this.hideAddForm();
                this.updateDisplay();
                this.showNotification('Data imported successfully!');
            } catch (error) {
                alert('Error importing data. Please make sure the file is valid.');
            }
        };
        reader.onerror = () => alert('Error importing data. Please make sure the file is valid.');
        reader.readAsText(file);
    }
}

// Initialize the coffee tracker when the page loads
let tracker;

document.addEventListener('DOMContentLoaded', () => {
    tracker = new CoffeeTracker();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + Enter to add coffee quickly
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            tracker.showAddForm();
        }
        
        // Escape to close form
        if (e.key === 'Escape') {
            const form = document.getElementById('addCoffeeForm');
            if (form.style.display !== 'none') {
                tracker.hideAddForm();
            }
        }
    });
});

// Add some utility functions for potential future enhancements
const CoffeeUtils = {
    // Calculate caffeine content based on coffee type and size
    estimateCaffeine(type, size) {
        const caffeineMap = {
            'Espresso': { base: 63, multiplier: 1 },
            'Americano': { base: 150, multiplier: 1 },
            'Latte': { base: 150, multiplier: 1 },
            'Cappuccino': { base: 150, multiplier: 1 },
            'Macchiato': { base: 75, multiplier: 1 },
            'Mocha': { base: 95, multiplier: 1 },
            'French Press': { base: 107, multiplier: 1 },
            'Cold Brew': { base: 200, multiplier: 1 },
            'Drip Coffee': { base: 95, multiplier: 1 }
        };

        const sizeMultiplier = {
            'Small': 0.75,
            'Medium': 1,
            'Large': 1.25,
            'Extra Large': 1.5
        };

        const coffee = caffeineMap[type] || { base: 95, multiplier: 1 };
        const sizeM = sizeMultiplier[size] || 1;
        
        return Math.round(coffee.base * coffee.multiplier * sizeM);
    },

    // Get coffee emoji based on type
    getCoffeeEmoji(type) {
        const emojiMap = {
            'Espresso': '☕',
            'Americano': '☕',
            'Latte': '🥛',
            'Cappuccino': '☕',
            'Macchiato': '☕',
            'Mocha': '🍫',
            'French Press': '☕',
            'Cold Brew': '🧊',
            'Drip Coffee': '☕'
        };
        return emojiMap[type] || '☕';
    }
};