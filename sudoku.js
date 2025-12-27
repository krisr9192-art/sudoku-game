/**
 * Sudoku Master v2.0 - A fully functional Sudoku game
 * Features: Multiple difficulties, hints, notes, undo/redo, timer, statistics,
 * themes, sounds, achievements, daily challenges, zen mode, and more!
 */

class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.5;
        this.audioContext = null;
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    play(type) {
        if (!this.enabled || !this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.value = this.volume * 0.3;

        const sounds = {
            click: { freq: 600, duration: 0.1, type: 'sine' },
            correct: { freq: 800, duration: 0.15, type: 'sine' },
            error: { freq: 200, duration: 0.3, type: 'square' },
            hint: { freq: 1000, duration: 0.2, type: 'sine' },
            win: { freq: 523, duration: 0.5, type: 'sine' },
            achievement: { freq: 880, duration: 0.3, type: 'triangle' }
        };

        const sound = sounds[type] || sounds.click;
        oscillator.type = sound.type;
        oscillator.frequency.setValueAtTime(sound.freq, this.audioContext.currentTime);

        if (type === 'win') {
            oscillator.frequency.setValueAtTime(523, this.audioContext.currentTime);
            oscillator.frequency.setValueAtTime(659, this.audioContext.currentTime + 0.15);
            oscillator.frequency.setValueAtTime(784, this.audioContext.currentTime + 0.3);
        }

        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + sound.duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + sound.duration);
    }
}

class AchievementManager {
    constructor(game) {
        this.game = game;
        this.achievements = {
            firstWin: { id: 'firstWin', name: 'First Victory', desc: 'Win your first game', icon: '🏆', unlocked: false },
            speedDemon: { id: 'speedDemon', name: 'Speed Demon', desc: 'Win in under 5 minutes', icon: '⚡', unlocked: false },
            perfectGame: { id: 'perfectGame', name: 'Perfect Game', desc: 'Win without mistakes', icon: '💎', unlocked: false },
            noHints: { id: 'noHints', name: 'No Help Needed', desc: 'Win without using hints', icon: '🧠', unlocked: false },
            streak3: { id: 'streak3', name: 'On Fire', desc: 'Get a 3-day streak', icon: '🔥', unlocked: false },
            streak7: { id: 'streak7', name: 'Week Warrior', desc: 'Get a 7-day streak', icon: '📅', unlocked: false },
            streak30: { id: 'streak30', name: 'Monthly Master', desc: 'Get a 30-day streak', icon: '👑', unlocked: false },
            easy10: { id: 'easy10', name: 'Easy Peasy', desc: 'Complete 10 easy puzzles', icon: '🌱', unlocked: false },
            medium10: { id: 'medium10', name: 'Getting Serious', desc: 'Complete 10 medium puzzles', icon: '🌿', unlocked: false },
            hard10: { id: 'hard10', name: 'Hardcore', desc: 'Complete 10 hard puzzles', icon: '🌲', unlocked: false },
            expert10: { id: 'expert10', name: 'Sudoku Master', desc: 'Complete 10 expert puzzles', icon: '🏔️', unlocked: false },
            dailyFirst: { id: 'dailyFirst', name: 'Daily Player', desc: 'Complete a daily challenge', icon: '📰', unlocked: false },
            zenMaster: { id: 'zenMaster', name: 'Zen Master', desc: 'Complete 5 zen mode games', icon: '🧘', unlocked: false },
            centurion: { id: 'centurion', name: 'Centurion', desc: 'Complete 100 puzzles', icon: '💯', unlocked: false }
        };
        this.load();
    }

    load() {
        const saved = localStorage.getItem('sudokuAchievements');
        if (saved) {
            const data = JSON.parse(saved);
            Object.keys(data).forEach(key => {
                if (this.achievements[key]) {
                    this.achievements[key].unlocked = data[key];
                }
            });
        }
    }

    save() {
        const data = {};
        Object.keys(this.achievements).forEach(key => {
            data[key] = this.achievements[key].unlocked;
        });
        localStorage.setItem('sudokuAchievements', JSON.stringify(data));
    }

    unlock(id) {
        if (this.achievements[id] && !this.achievements[id].unlocked) {
            this.achievements[id].unlocked = true;
            this.save();
            this.showNotification(this.achievements[id]);
            this.game.sound.play('achievement');
            return true;
        }
        return false;
    }

    showNotification(achievement) {
        const toast = document.getElementById('achievementToast');
        document.getElementById('achievementIcon').textContent = achievement.icon;
        document.getElementById('achievementName').textContent = achievement.name;

        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 4000);
    }

    checkAchievements(gameResult) {
        const stats = this.game.stats;

        if (gameResult.won) {
            this.unlock('firstWin');

            if (gameResult.time < 300) this.unlock('speedDemon');
            if (gameResult.mistakes === 0) this.unlock('perfectGame');
            if (gameResult.hintsUsed === 0) this.unlock('noHints');

            if (gameResult.mode === 'daily') this.unlock('dailyFirst');

            const diffWins = stats[gameResult.difficulty]?.won || 0;
            if (gameResult.difficulty === 'easy' && diffWins >= 10) this.unlock('easy10');
            if (gameResult.difficulty === 'medium' && diffWins >= 10) this.unlock('medium10');
            if (gameResult.difficulty === 'hard' && diffWins >= 10) this.unlock('hard10');
            if (gameResult.difficulty === 'expert' && diffWins >= 10) this.unlock('expert10');

            if (stats.overall?.won >= 100) this.unlock('centurion');
        }

        const streak = this.game.streak;
        if (streak >= 3) this.unlock('streak3');
        if (streak >= 7) this.unlock('streak7');
        if (streak >= 30) this.unlock('streak30');

        if (gameResult.mode === 'zen' && (stats.zenWins || 0) >= 5) this.unlock('zenMaster');
    }

    renderGrid() {
        const grid = document.getElementById('achievementsGrid');
        grid.innerHTML = '';

        Object.values(this.achievements).forEach(achievement => {
            const card = document.createElement('div');
            card.className = `achievement-card ${achievement.unlocked ? 'unlocked' : 'locked'}`;
            card.innerHTML = `
                <div class="icon">${achievement.icon}</div>
                <div class="name">${achievement.name}</div>
                <div class="desc">${achievement.desc}</div>
            `;
            grid.appendChild(card);
        });
    }
}

class SudokuGame {
    constructor() {
        // Game state
        this.board = [];
        this.solution = [];
        this.initialBoard = [];
        this.notes = Array(81).fill(null).map(() => new Set());
        this.selectedCell = null;
        this.difficulty = 'medium';
        this.mistakes = 0;
        this.maxMistakes = 3;
        this.hintsRemaining = 3;
        this.hintsUsed = 0;
        this.score = 0;
        this.isNotesMode = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isGameWon = false;
        this.gameMode = 'classic'; // classic, daily, zen

        // Timer
        this.seconds = 0;
        this.timerInterval = null;

        // History for undo/redo
        this.history = [];
        this.historyIndex = -1;

        // Statistics
        this.stats = this.loadStats();

        // Settings
        this.settings = this.loadSettings();

        // Streak
        this.streak = 0;
        this.lastPlayDate = null;
        this.loadStreak();

        // Initialize managers
        this.sound = new SoundManager();
        this.achievements = new AchievementManager(this);

        // DOM elements
        this.boardElement = document.getElementById('sudokuBoard');
        this.timerElement = document.getElementById('timer');
        this.mistakesElement = document.getElementById('mistakes');
        this.maxMistakesElement = document.getElementById('maxMistakes');
        this.scoreElement = document.getElementById('score');
        this.difficultyElement = document.getElementById('currentDifficulty');
        this.hintsLeftElement = document.getElementById('hintsLeft');
        this.streakCountElement = document.getElementById('streakCount');

        // Initialize
        this.initializeBoard();
        this.setupEventListeners();
        this.loadTheme();
        this.loadColorTheme();
        this.applySettings();
        this.updateStreakDisplay();
        this.checkDailyChallenge();
        this.loadSavedGame() || this.newGame('medium');
    }

    // ==================== SETTINGS ====================

    loadSettings() {
        const saved = localStorage.getItem('sudokuSettings');
        if (saved) {
            return JSON.parse(saved);
        }
        return {
            soundEnabled: true,
            soundVolume: 50,
            highlightConflicts: true,
            highlightSameNumbers: true,
            autoRemoveNotes: true,
            showTimer: true,
            mistakeLimit: 3
        };
    }

    saveSettings() {
        localStorage.setItem('sudokuSettings', JSON.stringify(this.settings));
    }

    applySettings() {
        this.sound.enabled = this.settings.soundEnabled;
        this.sound.volume = this.settings.soundVolume / 100;
        this.maxMistakes = this.settings.mistakeLimit || 3;

        if (this.maxMistakesElement) {
            this.maxMistakesElement.textContent = this.maxMistakes === 0 ? '∞' : this.maxMistakes;
        }

        const timerContainer = document.getElementById('timerContainer');
        if (timerContainer) {
            timerContainer.style.display = this.settings.showTimer ? '' : 'none';
        }

        // Update UI elements
        const soundEnabled = document.getElementById('soundEnabled');
        const soundVolume = document.getElementById('soundVolume');
        const highlightConflicts = document.getElementById('highlightConflicts');
        const highlightSameNumbers = document.getElementById('highlightSameNumbers');
        const autoRemoveNotes = document.getElementById('autoRemoveNotes');
        const showTimer = document.getElementById('showTimer');
        const mistakeLimit = document.getElementById('mistakeLimit');

        if (soundEnabled) soundEnabled.checked = this.settings.soundEnabled;
        if (soundVolume) soundVolume.value = this.settings.soundVolume;
        if (highlightConflicts) highlightConflicts.checked = this.settings.highlightConflicts;
        if (highlightSameNumbers) highlightSameNumbers.checked = this.settings.highlightSameNumbers;
        if (autoRemoveNotes) autoRemoveNotes.checked = this.settings.autoRemoveNotes;
        if (showTimer) showTimer.checked = this.settings.showTimer;
        if (mistakeLimit) mistakeLimit.value = this.settings.mistakeLimit.toString();
    }

    // ==================== STREAK ====================

    loadStreak() {
        const saved = localStorage.getItem('sudokuStreak');
        if (saved) {
            const data = JSON.parse(saved);
            this.streak = data.streak || 0;
            this.lastPlayDate = data.lastPlayDate;
            this.checkStreakContinuity();
        }
    }

    saveStreak() {
        localStorage.setItem('sudokuStreak', JSON.stringify({
            streak: this.streak,
            lastPlayDate: this.lastPlayDate
        }));
    }

    checkStreakContinuity() {
        if (!this.lastPlayDate) return;

        const today = new Date().toDateString();
        const lastPlay = new Date(this.lastPlayDate).toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();

        if (lastPlay !== today && lastPlay !== yesterday) {
            this.streak = 0;
            this.saveStreak();
        }
    }

    incrementStreak() {
        const today = new Date().toDateString();
        if (this.lastPlayDate !== today) {
            this.streak++;
            this.lastPlayDate = today;
            this.saveStreak();
            this.updateStreakDisplay();
        }
    }

    updateStreakDisplay() {
        if (this.streakCountElement) {
            this.streakCountElement.textContent = this.streak;
        }
        const badge = document.getElementById('streakBadge');
        if (badge) {
            badge.classList.toggle('hidden', this.streak === 0);
        }
    }

    // ==================== DAILY CHALLENGE ====================

    checkDailyChallenge() {
        const today = new Date().toDateString();
        const completed = localStorage.getItem('dailyChallengeCompleted');
        const badge = document.getElementById('dailyBadge');

        if (completed === today) {
            if (badge) badge.textContent = '✓';
        } else {
            if (badge) badge.textContent = 'NEW';
        }
    }

    startDailyChallenge() {
        this.gameMode = 'daily';

        // Use today's date as seed for consistent puzzle
        const today = new Date();
        const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();

        // Generate puzzle with seed
        this.generatePuzzleWithSeed(seed, 'medium');

        this.notes = Array(81).fill(null).map(() => new Set());
        this.mistakes = 0;
        this.hintsRemaining = 3;
        this.hintsUsed = 0;
        this.score = 0;
        this.isNotesMode = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isGameWon = false;
        this.selectedCell = null;
        this.history = [];
        this.historyIndex = -1;
        this.seconds = 0;

        this.difficultyElement.textContent = 'Daily';
        this.updateModeTabs();
        this.updateUI();
        this.renderBoard();
        this.startTimer();
        this.hideOverlay();
    }

    generatePuzzleWithSeed(seed, difficulty) {
        // Simple seeded random
        const seededRandom = () => {
            seed = (seed * 9301 + 49297) % 233280;
            return seed / 233280;
        };

        const shuffleWithSeed = (array) => {
            const arr = [...array];
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(seededRandom() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        };

        // Generate solution
        this.solution = Array(81).fill(0);
        this.solveSudokuWithSeed(this.solution, shuffleWithSeed);

        // Remove numbers
        const clues = { 'easy': 38, 'medium': 30, 'hard': 25, 'expert': 20 };
        const numClues = clues[difficulty] || 30;

        this.board = [...this.solution];
        const positions = shuffleWithSeed([...Array(81).keys()]);
        let removed = 0;

        for (const pos of positions) {
            if (removed >= 81 - numClues) break;
            const backup = this.board[pos];
            this.board[pos] = 0;
            removed++;
        }

        this.initialBoard = [...this.board];
    }

    solveSudokuWithSeed(board, shuffleFn) {
        const emptyCell = board.findIndex(cell => cell === 0);
        if (emptyCell === -1) return true;

        const numbers = shuffleFn([1, 2, 3, 4, 5, 6, 7, 8, 9]);

        for (const num of numbers) {
            if (this.isValidPlacement(board, emptyCell, num)) {
                board[emptyCell] = num;
                if (this.solveSudokuWithSeed(board, shuffleFn)) {
                    return true;
                }
                board[emptyCell] = 0;
            }
        }
        return false;
    }

    // ==================== ZEN MODE ====================

    startZenMode() {
        this.gameMode = 'zen';
        this.maxMistakes = 0; // Unlimited

        this.generatePuzzle('medium');
        this.notes = Array(81).fill(null).map(() => new Set());
        this.mistakes = 0;
        this.hintsRemaining = 999;
        this.hintsUsed = 0;
        this.score = 0;
        this.isNotesMode = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isGameWon = false;
        this.selectedCell = null;
        this.history = [];
        this.historyIndex = -1;
        this.seconds = 0;

        this.difficultyElement.textContent = 'Zen';
        document.body.classList.add('zen-mode');
        this.updateModeTabs();
        this.updateUI();
        this.renderBoard();
        this.startTimer();
        this.hideOverlay();

        if (this.maxMistakesElement) {
            this.maxMistakesElement.textContent = '∞';
        }
        this.hintsLeftElement.textContent = '(∞)';
    }

    updateModeTabs() {
        document.querySelectorAll('.mode-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.mode === this.gameMode);
        });
    }

    // ==================== BOARD INITIALIZATION ====================

    initializeBoard() {
        this.boardElement.innerHTML = '';
        for (let i = 0; i < 81; i++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.index = i;
            this.boardElement.appendChild(cell);
        }
    }

    // ==================== PUZZLE GENERATION ====================

    generatePuzzle(difficulty) {
        this.solution = this.generateSolution();
        const clues = { 'easy': 38, 'medium': 30, 'hard': 25, 'expert': 20 };
        const numClues = clues[difficulty] || 30;
        this.board = this.removeNumbers([...this.solution], 81 - numClues);
        this.initialBoard = [...this.board];
    }

    generateSolution() {
        const board = Array(81).fill(0);
        this.solveSudoku(board);
        return board;
    }

    solveSudoku(board, randomize = true) {
        const emptyCell = this.findEmptyCell(board);
        if (emptyCell === -1) return true;

        let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        if (randomize) numbers = this.shuffleArray(numbers);

        for (const num of numbers) {
            if (this.isValidPlacement(board, emptyCell, num)) {
                board[emptyCell] = num;
                if (this.solveSudoku(board, randomize)) return true;
                board[emptyCell] = 0;
            }
        }
        return false;
    }

    findEmptyCell(board) {
        return board.findIndex(cell => cell === 0);
    }

    isValidPlacement(board, index, num) {
        const row = Math.floor(index / 9);
        const col = index % 9;

        for (let c = 0; c < 9; c++) {
            if (board[row * 9 + c] === num) return false;
        }

        for (let r = 0; r < 9; r++) {
            if (board[r * 9 + col] === num) return false;
        }

        const boxRow = Math.floor(row / 3) * 3;
        const boxCol = Math.floor(col / 3) * 3;
        for (let r = boxRow; r < boxRow + 3; r++) {
            for (let c = boxCol; c < boxCol + 3; c++) {
                if (board[r * 9 + c] === num) return false;
            }
        }

        return true;
    }

    removeNumbers(board, count) {
        const positions = this.shuffleArray([...Array(81).keys()]);
        let removed = 0;

        for (const pos of positions) {
            if (removed >= count) break;
            const backup = board[pos];
            board[pos] = 0;

            const copy = [...board];
            const solutions = this.countSolutions(copy, 0, 2);

            if (solutions === 1) {
                removed++;
            } else {
                board[pos] = backup;
            }
        }

        return board;
    }

    countSolutions(board, count, limit) {
        if (count >= limit) return count;

        const emptyCell = this.findEmptyCell(board);
        if (emptyCell === -1) return count + 1;

        for (let num = 1; num <= 9; num++) {
            if (this.isValidPlacement(board, emptyCell, num)) {
                board[emptyCell] = num;
                count = this.countSolutions(board, count, limit);
                if (count >= limit) {
                    board[emptyCell] = 0;
                    return count;
                }
                board[emptyCell] = 0;
            }
        }

        return count;
    }

    shuffleArray(array) {
        const arr = [...array];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    // ==================== GAME LOGIC ====================

    newGame(difficulty) {
        this.gameMode = 'classic';
        this.difficulty = difficulty;
        this.difficultyElement.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
        this.maxMistakes = this.settings.mistakeLimit || 3;

        document.body.classList.remove('zen-mode');
        this.generatePuzzle(difficulty);
        this.notes = Array(81).fill(null).map(() => new Set());
        this.mistakes = 0;
        this.hintsRemaining = 3;
        this.hintsUsed = 0;
        this.score = 0;
        this.isNotesMode = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isGameWon = false;
        this.selectedCell = null;
        this.history = [];
        this.historyIndex = -1;
        this.seconds = 0;

        if (this.maxMistakesElement) {
            this.maxMistakesElement.textContent = this.maxMistakes === 0 ? '∞' : this.maxMistakes;
        }
        this.hintsLeftElement.textContent = `(${this.hintsRemaining})`;

        this.updateModeTabs();
        this.updateUI();
        this.renderBoard();
        this.startTimer();
        this.saveGame();
        this.closeModal('newGameModal');
        this.hideOverlay();

        document.getElementById('notesBtn').classList.remove('active');
    }

    restartGame() {
        this.board = [...this.initialBoard];
        this.notes = Array(81).fill(null).map(() => new Set());
        this.mistakes = 0;
        this.score = 0;
        this.isNotesMode = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isGameWon = false;
        this.selectedCell = null;
        this.history = [];
        this.historyIndex = -1;
        this.seconds = 0;

        this.updateUI();
        this.renderBoard();
        this.startTimer();
        this.saveGame();
        this.hideOverlay();

        document.getElementById('notesBtn').classList.remove('active');
    }

    selectCell(index) {
        if (this.isGameOver || this.isPaused) return;

        this.selectedCell = index;
        this.sound.play('click');
        this.renderBoard();
    }

    enterNumber(num) {
        if (this.selectedCell === null || this.isGameOver || this.isPaused) return;
        if (this.initialBoard[this.selectedCell] !== 0) return;

        if (this.isNotesMode && num !== 0) {
            this.toggleNote(this.selectedCell, num);
        } else {
            this.setNumber(this.selectedCell, num);
        }
    }

    setNumber(index, num) {
        const previousValue = this.board[index];
        const previousNotes = new Set(this.notes[index]);

        this.saveHistory({
            type: 'number',
            index,
            previousValue,
            newValue: num,
            previousNotes,
            newNotes: new Set()
        });

        this.board[index] = num;
        this.notes[index].clear();

        if (num !== 0) {
            if (num !== this.solution[index]) {
                this.mistakes++;
                this.mistakesElement.textContent = this.mistakes;
                this.showCellError(index);
                this.sound.play('error');

                if (this.maxMistakes > 0 && this.mistakes >= this.maxMistakes) {
                    this.gameOver(false);
                    return;
                }
            } else {
                const points = this.calculatePoints();
                this.score += points;
                this.scoreElement.textContent = this.score;
                this.sound.play('correct');
                this.showSuccessAnimation(index, points);

                if (this.settings.autoRemoveNotes) {
                    this.removeNoteFromRelatedCells(index, num);
                }
            }

            // Check for conflicts
            if (this.settings.highlightConflicts) {
                this.highlightConflicts(index, num);
            }
        }

        this.renderBoard();
        this.updateNumberCounts();
        this.checkWin();
        this.saveGame();
    }

    toggleNote(index, num) {
        const previousNotes = new Set(this.notes[index]);

        if (this.notes[index].has(num)) {
            this.notes[index].delete(num);
        } else {
            this.notes[index].add(num);
        }

        this.saveHistory({
            type: 'note',
            index,
            previousNotes,
            newNotes: new Set(this.notes[index])
        });

        this.sound.play('click');
        this.renderBoard();
        this.saveGame();
    }

    // ==================== AUTO NOTES ====================

    autoFillNotes() {
        if (this.isGameOver || this.isPaused) return;

        for (let i = 0; i < 81; i++) {
            if (this.board[i] === 0 && this.initialBoard[i] === 0) {
                this.notes[i].clear();
                for (let num = 1; num <= 9; num++) {
                    if (this.isValidPlacement(this.board, i, num)) {
                        this.notes[i].add(num);
                    }
                }
            }
        }

        this.sound.play('hint');
        this.renderBoard();
        this.saveGame();
    }

    // ==================== CONFLICT HIGHLIGHTING ====================

    highlightConflicts(index, num) {
        const row = Math.floor(index / 9);
        const col = index % 9;
        const boxRow = Math.floor(row / 3) * 3;
        const boxCol = Math.floor(col / 3) * 3;

        const conflictIndices = [];

        // Check row
        for (let c = 0; c < 9; c++) {
            const i = row * 9 + c;
            if (i !== index && this.board[i] === num) {
                conflictIndices.push(i);
            }
        }

        // Check column
        for (let r = 0; r < 9; r++) {
            const i = r * 9 + col;
            if (i !== index && this.board[i] === num) {
                conflictIndices.push(i);
            }
        }

        // Check box
        for (let r = boxRow; r < boxRow + 3; r++) {
            for (let c = boxCol; c < boxCol + 3; c++) {
                const i = r * 9 + c;
                if (i !== index && this.board[i] === num) {
                    conflictIndices.push(i);
                }
            }
        }

        conflictIndices.forEach(i => {
            const cell = this.boardElement.children[i];
            cell.classList.add('conflict');
            setTimeout(() => cell.classList.remove('conflict'), 1000);
        });
    }

    // ==================== SUCCESS ANIMATION ====================

    showSuccessAnimation(index, points) {
        const cell = this.boardElement.children[index];
        cell.classList.add('correct-pop');
        setTimeout(() => cell.classList.remove('correct-pop'), 400);

        // Show floating points
        const toast = document.getElementById('successToast');
        document.getElementById('successMessage').textContent = `+${points} points!`;
        toast.classList.remove('show');
        void toast.offsetWidth;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 1500);
    }

    removeNoteFromRelatedCells(index, num) {
        const row = Math.floor(index / 9);
        const col = index % 9;
        const boxRow = Math.floor(row / 3) * 3;
        const boxCol = Math.floor(col / 3) * 3;

        for (let c = 0; c < 9; c++) {
            this.notes[row * 9 + c].delete(num);
        }

        for (let r = 0; r < 9; r++) {
            this.notes[r * 9 + col].delete(num);
        }

        for (let r = boxRow; r < boxRow + 3; r++) {
            for (let c = boxCol; c < boxCol + 3; c++) {
                this.notes[r * 9 + c].delete(num);
            }
        }
    }

    showCellError(index) {
        const cell = this.boardElement.children[index];
        cell.classList.add('error');

        this.boardElement.classList.add('board-error');

        const errorToast = document.getElementById('errorToast');
        document.getElementById('errorMistakeCount').textContent = this.mistakes;
        document.getElementById('errorMaxMistakes').textContent = this.maxMistakes === 0 ? '∞' : this.maxMistakes;

        errorToast.classList.remove('show');
        void errorToast.offsetWidth;
        errorToast.classList.add('show');

        setTimeout(() => {
            cell.classList.remove('error');
            this.boardElement.classList.remove('board-error');
        }, 2000);

        setTimeout(() => {
            errorToast.classList.remove('show');
        }, 2500);
    }

    calculatePoints() {
        const basePoints = { 'easy': 10, 'medium': 20, 'hard': 30, 'expert': 50 };
        return basePoints[this.difficulty] || 20;
    }

    // ==================== HINTS ====================

    getHint() {
        if (this.hintsRemaining <= 0 || this.isGameOver || this.isPaused) return;

        let candidates = [];
        for (let i = 0; i < 81; i++) {
            if (this.board[i] !== this.solution[i] && this.initialBoard[i] === 0) {
                candidates.push(i);
            }
        }

        if (candidates.length === 0) return;

        let hintIndex;
        if (this.selectedCell !== null && candidates.includes(this.selectedCell)) {
            hintIndex = this.selectedCell;
        } else {
            hintIndex = candidates[Math.floor(Math.random() * candidates.length)];
        }

        if (this.gameMode !== 'zen') {
            this.hintsRemaining--;
            this.hintsUsed++;
            this.hintsLeftElement.textContent = `(${this.hintsRemaining})`;
        }

        const previousValue = this.board[hintIndex];
        this.board[hintIndex] = this.solution[hintIndex];
        this.notes[hintIndex].clear();

        this.saveHistory({
            type: 'hint',
            index: hintIndex,
            previousValue,
            newValue: this.solution[hintIndex],
            previousNotes: new Set(),
            newNotes: new Set()
        });

        const cell = this.boardElement.children[hintIndex];
        cell.classList.add('hint-cell');

        const hintToast = document.getElementById('hintToast');
        document.getElementById('hintNumber').textContent = this.solution[hintIndex];
        document.getElementById('hintRemainingCount').textContent = this.gameMode === 'zen' ? '∞' : this.hintsRemaining;

        hintToast.classList.remove('show');
        void hintToast.offsetWidth;
        hintToast.classList.add('show');

        this.sound.play('hint');

        setTimeout(() => cell.classList.remove('hint-cell'), 3500);
        setTimeout(() => hintToast.classList.remove('show'), 4000);

        this.selectedCell = hintIndex;
        this.renderBoard();
        this.updateNumberCounts();
        this.checkWin();
        this.saveGame();
    }

    // ==================== CHECK PROGRESS ====================

    checkProgress() {
        if (this.isGameOver || this.isPaused) return;

        let hasErrors = false;
        let errorCells = [];

        for (let i = 0; i < 81; i++) {
            if (this.board[i] !== 0 && this.board[i] !== this.solution[i]) {
                hasErrors = true;
                errorCells.push(i);
            }
        }

        if (hasErrors) {
            errorCells.forEach(index => {
                const cell = this.boardElement.children[index];
                cell.classList.add('error');
                setTimeout(() => cell.classList.remove('error'), 2000);
            });
            this.sound.play('error');
        } else {
            this.boardElement.style.boxShadow = '0 0 20px rgba(72, 187, 120, 0.5)';
            setTimeout(() => this.boardElement.style.boxShadow = '', 500);
            this.sound.play('correct');
        }
    }

    // ==================== UNDO/REDO ====================

    saveHistory(action) {
        this.history = this.history.slice(0, this.historyIndex + 1);
        this.history.push(action);
        this.historyIndex++;
        this.updateUndoRedoButtons();
    }

    undo() {
        if (this.historyIndex < 0 || this.isGameOver || this.isPaused) return;

        const action = this.history[this.historyIndex];
        this.historyIndex--;

        if (action.type === 'number' || action.type === 'hint') {
            this.board[action.index] = action.previousValue;
            this.notes[action.index] = new Set(action.previousNotes);
        } else if (action.type === 'note') {
            this.notes[action.index] = new Set(action.previousNotes);
        }

        this.sound.play('click');
        this.renderBoard();
        this.updateNumberCounts();
        this.updateUndoRedoButtons();
        this.saveGame();
    }

    redo() {
        if (this.historyIndex >= this.history.length - 1 || this.isGameOver || this.isPaused) return;

        this.historyIndex++;
        const action = this.history[this.historyIndex];

        if (action.type === 'number' || action.type === 'hint') {
            this.board[action.index] = action.newValue;
            this.notes[action.index] = new Set(action.newNotes);
        } else if (action.type === 'note') {
            this.notes[action.index] = new Set(action.newNotes);
        }

        this.sound.play('click');
        this.renderBoard();
        this.updateNumberCounts();
        this.updateUndoRedoButtons();
        this.saveGame();
    }

    updateUndoRedoButtons() {
        document.getElementById('undoBtn').disabled = this.historyIndex < 0;
        document.getElementById('redoBtn').disabled = this.historyIndex >= this.history.length - 1;
    }

    // ==================== WIN/LOSE ====================

    checkWin() {
        for (let i = 0; i < 81; i++) {
            if (this.board[i] !== this.solution[i]) return;
        }
        this.gameOver(true);
    }

    gameOver(won) {
        this.stopTimer();
        this.isGameOver = true;
        this.isGameWon = won;

        if (won) {
            this.score += this.calculateTimeBonus();
            this.scoreElement.textContent = this.score;
            this.updateStats(true);
            this.incrementStreak();
            this.showWinOverlay();
            this.createConfetti();
            this.sound.play('win');

            if (this.gameMode === 'daily') {
                localStorage.setItem('dailyChallengeCompleted', new Date().toDateString());
                this.checkDailyChallenge();
            }

            // Check achievements
            this.achievements.checkAchievements({
                won: true,
                time: this.seconds,
                mistakes: this.mistakes,
                hintsUsed: this.hintsUsed,
                difficulty: this.difficulty,
                mode: this.gameMode
            });
        } else {
            this.updateStats(false);
            this.showLoseOverlay();
            this.sound.play('error');
        }

        this.clearSavedGame();
    }

    calculateTimeBonus() {
        const baseBonus = { 'easy': 500, 'medium': 1000, 'hard': 2000, 'expert': 5000 };
        const bonus = baseBonus[this.difficulty] || 1000;
        return Math.max(0, bonus - this.seconds);
    }

    showWinOverlay() {
        const overlay = document.getElementById('gameOverlay');
        document.getElementById('overlayIcon').textContent = '🎉';
        document.getElementById('overlayTitle').textContent = 'Congratulations!';
        document.getElementById('overlayMessage').textContent = 'You solved the puzzle!';
        document.getElementById('overlayStats').innerHTML = `
            <div class="stat">
                <div class="stat-value">${this.formatTime(this.seconds)}</div>
                <div class="stat-label">Time</div>
            </div>
            <div class="stat">
                <div class="stat-value">${this.score}</div>
                <div class="stat-label">Score</div>
            </div>
            <div class="stat">
                <div class="stat-value">${this.mistakes}</div>
                <div class="stat-label">Mistakes</div>
            </div>
        `;
        document.getElementById('overlayButton').textContent = 'New Game';
        overlay.classList.add('active');
    }

    showLoseOverlay() {
        const overlay = document.getElementById('gameOverlay');
        document.getElementById('overlayIcon').textContent = '😔';
        document.getElementById('overlayTitle').textContent = 'Game Over';
        document.getElementById('overlayMessage').textContent = 'Too many mistakes!';
        document.getElementById('overlayStats').innerHTML = `
            <div class="stat">
                <div class="stat-value">${this.formatTime(this.seconds)}</div>
                <div class="stat-label">Time</div>
            </div>
            <div class="stat">
                <div class="stat-value">${this.score}</div>
                <div class="stat-label">Score</div>
            </div>
        `;
        document.getElementById('overlayButton').textContent = 'Try Again';
        overlay.classList.add('active');
    }

    hideOverlay() {
        document.getElementById('gameOverlay').classList.remove('active');
    }

    createConfetti() {
        const colors = ['#4299e1', '#48bb78', '#f6ad55', '#fc8181', '#9f7aea', '#f687b3'];
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + 'vw';
                confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.width = (Math.random() * 10 + 5) + 'px';
                confetti.style.height = (Math.random() * 10 + 5) + 'px';
                confetti.style.animationDuration = (Math.random() * 2 + 2) + 's';
                document.body.appendChild(confetti);
                setTimeout(() => confetti.remove(), 4000);
            }, i * 50);
        }
    }

    // ==================== TIMER ====================

    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            if (!this.isPaused) {
                this.seconds++;
                this.timerElement.textContent = this.formatTime(this.seconds);
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    togglePause() {
        if (this.isGameOver) return;

        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.openModal('pauseModal');
            document.getElementById('pauseBtn').textContent = 'Resume';
        } else {
            this.closeModal('pauseModal');
            document.getElementById('pauseBtn').textContent = 'Pause';
        }
    }

    // ==================== RENDERING ====================

    renderBoard() {
        const selectedRow = this.selectedCell !== null ? Math.floor(this.selectedCell / 9) : -1;
        const selectedCol = this.selectedCell !== null ? this.selectedCell % 9 : -1;
        const selectedBoxRow = Math.floor(selectedRow / 3) * 3;
        const selectedBoxCol = Math.floor(selectedCol / 3) * 3;
        const selectedValue = this.selectedCell !== null ? this.board[this.selectedCell] : 0;

        for (let i = 0; i < 81; i++) {
            const cell = this.boardElement.children[i];
            const row = Math.floor(i / 9);
            const col = i % 9;
            const boxRow = Math.floor(row / 3) * 3;
            const boxCol = Math.floor(col / 3) * 3;
            const value = this.board[i];
            const isGiven = this.initialBoard[i] !== 0;

            cell.className = 'cell';

            if (isGiven) {
                cell.classList.add('given');
            } else if (value !== 0) {
                cell.classList.add('user-input');
            }

            if (i === this.selectedCell) {
                cell.classList.add('selected');
            } else if (this.selectedCell !== null) {
                if (row === selectedRow || col === selectedCol ||
                    (boxRow === selectedBoxRow && boxCol === selectedBoxCol)) {
                    cell.classList.add('related');
                }
                if (this.settings.highlightSameNumbers && selectedValue !== 0 && value === selectedValue) {
                    cell.classList.add('same-number');
                }
            }

            if (value !== 0) {
                cell.innerHTML = value;
            } else if (this.notes[i].size > 0) {
                cell.innerHTML = this.renderNotes(this.notes[i]);
            } else {
                cell.innerHTML = '';
            }
        }
    }

    renderNotes(notes) {
        let html = '<div class="notes">';
        for (let n = 1; n <= 9; n++) {
            html += `<span>${notes.has(n) ? n : ''}</span>`;
        }
        html += '</div>';
        return html;
    }

    updateNumberCounts() {
        const counts = Array(10).fill(0);
        for (let i = 0; i < 81; i++) {
            if (this.board[i] !== 0) {
                counts[this.board[i]]++;
            }
        }

        for (let n = 1; n <= 9; n++) {
            const countElement = document.getElementById(`count${n}`);
            const remaining = 9 - counts[n];
            countElement.textContent = remaining;

            const btn = countElement.parentElement;
            if (remaining === 0) {
                btn.classList.add('complete');
            } else {
                btn.classList.remove('complete');
            }
        }
    }

    updateUI() {
        this.timerElement.textContent = this.formatTime(this.seconds);
        this.mistakesElement.textContent = this.mistakes;
        this.scoreElement.textContent = this.score;
        this.updateNumberCounts();
        this.updateUndoRedoButtons();
    }

    // ==================== STATISTICS ====================

    loadStats() {
        const saved = localStorage.getItem('sudokuStats');
        if (saved) return JSON.parse(saved);
        return {
            overall: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
            easy: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
            medium: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
            hard: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
            expert: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
            zenWins: 0
        };
    }

    saveStats() {
        localStorage.setItem('sudokuStats', JSON.stringify(this.stats));
    }

    updateStats(won) {
        const diffStats = this.stats[this.difficulty] || this.stats.overall;
        const overallStats = this.stats.overall;

        diffStats.played++;
        overallStats.played++;

        if (won) {
            diffStats.won++;
            overallStats.won++;
            diffStats.totalTime += this.seconds;
            overallStats.totalTime += this.seconds;

            if (diffStats.bestTime === null || this.seconds < diffStats.bestTime) {
                diffStats.bestTime = this.seconds;
            }
            if (overallStats.bestTime === null || this.seconds < overallStats.bestTime) {
                overallStats.bestTime = this.seconds;
            }
            if (this.score > diffStats.bestScore) {
                diffStats.bestScore = this.score;
            }
            if (this.score > overallStats.bestScore) {
                overallStats.bestScore = this.score;
            }

            if (this.gameMode === 'zen') {
                this.stats.zenWins = (this.stats.zenWins || 0) + 1;
            }
        }

        this.saveStats();
    }

    displayStats(category) {
        const stats = this.stats[category];
        const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
        const avgTime = stats.won > 0 ? Math.round(stats.totalTime / stats.won) : 0;

        document.getElementById('statsContent').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${stats.played}</div>
                    <div class="stat-label">Games Played</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.won}</div>
                    <div class="stat-label">Games Won</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${winRate}%</div>
                    <div class="stat-label">Win Rate</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.bestTime !== null ? this.formatTime(stats.bestTime) : '--:--'}</div>
                    <div class="stat-label">Best Time</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${avgTime > 0 ? this.formatTime(avgTime) : '--:--'}</div>
                    <div class="stat-label">Average Time</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.bestScore}</div>
                    <div class="stat-label">Best Score</div>
                </div>
            </div>
        `;
    }

    resetStats() {
        if (confirm('Are you sure you want to reset all statistics? This cannot be undone.')) {
            this.stats = {
                overall: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
                easy: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
                medium: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
                hard: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
                expert: { played: 0, won: 0, bestTime: null, totalTime: 0, bestScore: 0 },
                zenWins: 0
            };
            this.saveStats();
            this.displayStats('overall');
        }
    }

    // ==================== SAVE/LOAD ====================

    saveGame() {
        const gameState = {
            board: this.board,
            solution: this.solution,
            initialBoard: this.initialBoard,
            notes: this.notes.map(set => [...set]),
            difficulty: this.difficulty,
            mistakes: this.mistakes,
            hintsRemaining: this.hintsRemaining,
            hintsUsed: this.hintsUsed,
            score: this.score,
            seconds: this.seconds,
            history: this.history,
            historyIndex: this.historyIndex,
            gameMode: this.gameMode
        };
        localStorage.setItem('sudokuGame', JSON.stringify(gameState));
    }

    loadSavedGame() {
        const saved = localStorage.getItem('sudokuGame');
        if (!saved) return false;

        try {
            const gameState = JSON.parse(saved);
            this.board = gameState.board;
            this.solution = gameState.solution;
            this.initialBoard = gameState.initialBoard;
            this.notes = gameState.notes.map(arr => new Set(arr));
            this.difficulty = gameState.difficulty;
            this.mistakes = gameState.mistakes;
            this.hintsRemaining = gameState.hintsRemaining;
            this.hintsUsed = gameState.hintsUsed || 0;
            this.score = gameState.score;
            this.seconds = gameState.seconds;
            this.history = gameState.history || [];
            this.historyIndex = gameState.historyIndex || -1;
            this.gameMode = gameState.gameMode || 'classic';

            this.difficultyElement.textContent = this.difficulty.charAt(0).toUpperCase() + this.difficulty.slice(1);
            this.updateModeTabs();
            this.updateUI();
            this.renderBoard();
            this.startTimer();
            return true;
        } catch (e) {
            console.error('Failed to load saved game:', e);
            return false;
        }
    }

    clearSavedGame() {
        localStorage.removeItem('sudokuGame');
    }

    // ==================== THEME ====================

    loadTheme() {
        const saved = localStorage.getItem('sudokuTheme');
        if (saved === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const newTheme = current === 'dark' ? 'light' : 'dark';

        if (newTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }

        localStorage.setItem('sudokuTheme', newTheme);
    }

    loadColorTheme() {
        const saved = localStorage.getItem('sudokuColorTheme');
        if (saved) {
            document.documentElement.setAttribute('data-color', saved);
            document.querySelectorAll('.color-theme-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.color === saved);
            });
        }
    }

    setColorTheme(color) {
        if (color === 'blue') {
            document.documentElement.removeAttribute('data-color');
        } else {
            document.documentElement.setAttribute('data-color', color);
        }
        localStorage.setItem('sudokuColorTheme', color);

        document.querySelectorAll('.color-theme-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.color === color);
        });
    }

    // ==================== MODALS ====================

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    // ==================== EVENT LISTENERS ====================

    setupEventListeners() {
        // Initialize sound on first interaction
        document.addEventListener('click', () => {
            if (!this.sound.audioContext) {
                this.sound.init();
            }
        }, { once: true });

        // Board clicks
        this.boardElement.addEventListener('click', (e) => {
            const cell = e.target.closest('.cell');
            if (cell) {
                this.selectCell(parseInt(cell.dataset.index));
            }
        });

        // Number pad
        document.getElementById('numberPad').addEventListener('click', (e) => {
            const btn = e.target.closest('.num-btn');
            if (btn) {
                this.enterNumber(parseInt(btn.dataset.num));
            }
        });

        // Action buttons
        document.getElementById('undoBtn').addEventListener('click', () => this.undo());
        document.getElementById('redoBtn').addEventListener('click', () => this.redo());
        document.getElementById('notesBtn').addEventListener('click', () => {
            this.isNotesMode = !this.isNotesMode;
            document.getElementById('notesBtn').classList.toggle('active', this.isNotesMode);
        });
        document.getElementById('autoNotesBtn').addEventListener('click', () => this.autoFillNotes());
        document.getElementById('hintBtn').addEventListener('click', () => this.getHint());

        // Game control buttons
        document.getElementById('newGameBtn').addEventListener('click', () => this.openModal('newGameModal'));
        document.getElementById('restartBtn').addEventListener('click', () => {
            if (confirm('Restart this puzzle? Your progress will be lost.')) {
                this.restartGame();
            }
        });
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('statsBtn').addEventListener('click', () => {
            this.displayStats('overall');
            this.openModal('statsModal');
        });

        // Game mode tabs
        document.getElementById('classicModeBtn').addEventListener('click', () => {
            if (this.gameMode !== 'classic') {
                this.openModal('newGameModal');
            }
        });
        document.getElementById('dailyModeBtn').addEventListener('click', () => this.startDailyChallenge());
        document.getElementById('zenModeBtn').addEventListener('click', () => this.startZenMode());

        // Theme toggles
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('settingsBtn').addEventListener('click', () => this.openModal('settingsModal'));

        // New game modal
        document.getElementById('closeNewGameModal').addEventListener('click', () => this.closeModal('newGameModal'));
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => this.newGame(btn.dataset.difficulty));
        });

        // Stats modal
        document.getElementById('closeStatsModal').addEventListener('click', () => this.closeModal('statsModal'));
        document.querySelectorAll('.stats-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.stats-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.displayStats(tab.dataset.tab);
            });
        });
        document.getElementById('resetStatsBtn').addEventListener('click', () => this.resetStats());

        // Pause modal
        document.getElementById('resumeBtn').addEventListener('click', () => this.togglePause());

        // Settings modal
        document.getElementById('closeSettingsModal').addEventListener('click', () => this.closeModal('settingsModal'));

        // Settings inputs
        document.getElementById('soundEnabled')?.addEventListener('change', (e) => {
            this.settings.soundEnabled = e.target.checked;
            this.sound.enabled = e.target.checked;
            this.saveSettings();
        });

        document.getElementById('soundVolume')?.addEventListener('input', (e) => {
            this.settings.soundVolume = parseInt(e.target.value);
            this.sound.volume = this.settings.soundVolume / 100;
            this.saveSettings();
        });

        document.getElementById('highlightConflicts')?.addEventListener('change', (e) => {
            this.settings.highlightConflicts = e.target.checked;
            this.saveSettings();
        });

        document.getElementById('highlightSameNumbers')?.addEventListener('change', (e) => {
            this.settings.highlightSameNumbers = e.target.checked;
            this.saveSettings();
            this.renderBoard();
        });

        document.getElementById('autoRemoveNotes')?.addEventListener('change', (e) => {
            this.settings.autoRemoveNotes = e.target.checked;
            this.saveSettings();
        });

        document.getElementById('showTimer')?.addEventListener('change', (e) => {
            this.settings.showTimer = e.target.checked;
            this.saveSettings();
            document.getElementById('timerContainer').style.display = e.target.checked ? '' : 'none';
        });

        document.getElementById('mistakeLimit')?.addEventListener('change', (e) => {
            this.settings.mistakeLimit = parseInt(e.target.value);
            this.maxMistakes = this.settings.mistakeLimit;
            if (this.maxMistakesElement) {
                this.maxMistakesElement.textContent = this.maxMistakes === 0 ? '∞' : this.maxMistakes;
            }
            this.saveSettings();
        });

        // Color themes
        document.querySelectorAll('.color-theme-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setColorTheme(btn.dataset.color));
        });

        // Achievements modal
        document.getElementById('achievementsBtn').addEventListener('click', () => {
            this.achievements.renderGrid();
            this.openModal('achievementsModal');
        });
        document.getElementById('closeAchievementsModal').addEventListener('click', () => this.closeModal('achievementsModal'));

        // Help modal
        document.getElementById('helpBtn').addEventListener('click', () => this.openModal('helpModal'));
        document.getElementById('closeHelpModal').addEventListener('click', () => this.closeModal('helpModal'));

        // Game overlay button
        document.getElementById('overlayButton').addEventListener('click', () => {
            this.hideOverlay();
            this.openModal('newGameModal');
        });

        // Close modals on backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                    if (modal.id === 'pauseModal' && this.isPaused) {
                        this.togglePause();
                    }
                }
            });
        });

        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (this.isGameOver) return;

            const openModal = document.querySelector('.modal.active:not(#pauseModal)');
            if (openModal) return;

            if (e.key >= '1' && e.key <= '9') {
                e.preventDefault();
                this.enterNumber(parseInt(e.key));
            }

            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                this.enterNumber(0);
            }

            if (this.selectedCell !== null) {
                const row = Math.floor(this.selectedCell / 9);
                const col = this.selectedCell % 9;
                let newIndex = this.selectedCell;

                if (e.key === 'ArrowUp' && row > 0) newIndex = (row - 1) * 9 + col;
                else if (e.key === 'ArrowDown' && row < 8) newIndex = (row + 1) * 9 + col;
                else if (e.key === 'ArrowLeft' && col > 0) newIndex = row * 9 + (col - 1);
                else if (e.key === 'ArrowRight' && col < 8) newIndex = row * 9 + (col + 1);

                if (newIndex !== this.selectedCell) {
                    e.preventDefault();
                    this.selectCell(newIndex);
                }
            }

            if (e.key === 'n' || e.key === 'N') {
                e.preventDefault();
                this.isNotesMode = !this.isNotesMode;
                document.getElementById('notesBtn').classList.toggle('active', this.isNotesMode);
            }

            if (e.key === 'h' || e.key === 'H') {
                e.preventDefault();
                this.getHint();
            }

            if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.undo();
            }

            if ((e.key === 'y' && (e.ctrlKey || e.metaKey)) ||
                (e.key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey)) {
                e.preventDefault();
                this.redo();
            }

            if (e.key === ' ' || e.key === 'Escape') {
                e.preventDefault();
                this.togglePause();
            }
        });

        // Handle visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && !this.isPaused && !this.isGameOver) {
                this.togglePause();
            }
        });
    }
}

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.sudokuGame = new SudokuGame();
});
