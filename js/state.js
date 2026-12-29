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
    solvedThreeOperand: false,
    operationStats: {},
    highScores: loadHighScores()
};

const RECENCY_DECAY = 0.9;
const PRIOR_ATTEMPTS = 2;

export function recordAnswer(isCorrect, opsUsed) {
    state.answeredQuestions++;
    if (isCorrect) {
        state.score++;
        if (opsUsed.length === 2) state.solvedThreeOperand = true;
    }

    // A single final answer cannot identify which step of a mixed problem failed.
    const category = new Set(opsUsed).size === 1 ? opsUsed[0] : "Mixed";
    const stats = state.operationStats[category] ??= { weightedAttempts: 0, weightedErrors: 0 };
    stats.weightedAttempts = stats.weightedAttempts * RECENCY_DECAY + 1;
    stats.weightedErrors = stats.weightedErrors * RECENCY_DECAY + (isCorrect ? 0 : 1);
}

export function weaknessScore(category) {
    const stats = state.operationStats[category];
    if (!stats) return 0;
    // Two virtual successes limit the impact of a single early miss.
    return stats.weightedErrors / (stats.weightedAttempts + PRIOR_ATTEMPTS);
}

export function weakestOperationLabel() {
    const categories = Object.keys(state.operationStats);
    const highest = Math.max(0, ...categories.map(weaknessScore));
    if (highest === 0) return "None";
    return categories.filter(op => weaknessScore(op) === highest).join(", ");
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
    state.solvedThreeOperand = false;
    state.operationStats = {};
    state.currentOp = "";
    state.currentOpsUsed = [];
}
