function loadHighScores() {
    try {
        const stored = localStorage.getItem('little-professor-highscores');
        if (stored) return JSON.parse(stored);
    } catch (e) {
        console.warn("Failed to parse high scores from localStorage, resetting to defaults.", e);
    }
    return { 1: 0, 2: 0, 3: 0 };
}

export const state = {
    score: 0,
    answeredQuestions: 0,
    currentAnswer: null,
    currentProblem: "",
    currentOp: "",
    currentOpsUsed: [],
    timeLeft: 60,
    initialTime: 60,
    timerInterval: null,
    isSubmitting: false,
    gameEnded: false,
    maxQuestions: 15,
    totalQuestions: 15,
    difficulty: 1,
    selectedRank: 1,
    askedQuestions: new Set(),
    mistakesByOp: { "+": 0, "-": 0, "*": 0, "/": 0 },
    highScores: loadHighScores()
};

const TRACKED_OPS = ["+", "-", "*", "/"];

export function recordMistakes(mistakesByOp, opsUsed) {
    const ops = opsUsed?.length ? opsUsed : [];
    for (const op of ops) {
        if (TRACKED_OPS.includes(op)) {
            mistakesByOp[op] = (mistakesByOp[op] || 0) + 1;
        }
    }
}

export function saveHighScore(rank, score) {
    if (score > state.highScores[rank]) {
        state.highScores[rank] = score;
        try {
            localStorage.setItem('little-professor-highscores', JSON.stringify(state.highScores));
        } catch (e) {
            console.warn("Failed to save high scores to localStorage.", e);
        }
        return true;
    }
    return false;
}

export function resetGameState(levelParams) {
    state.score = 0;
    state.answeredQuestions = 0;
    state.gameEnded = false;
    state.isSubmitting = false;
    state.askedQuestions.clear();
    state.selectedRank = levelParams.rank;
    state.difficulty = 1;
    state.timeLeft = levelParams.time;
    state.initialTime = levelParams.time;
    state.maxQuestions = levelParams.questions;
    state.totalQuestions = levelParams.questions;
    state.mistakesByOp = { "+": 0, "-": 0, "*": 0, "/": 0 };
    state.currentOp = "";
    state.currentOpsUsed = [];
}
