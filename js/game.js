import { state, resetGameState, saveHighScore, recordAnswer, weakestOperationLabel } from './state.js';
import {
    buildProblem,
    generateOptions,
    computeDifficultyDelta,
    clampDifficulty,
} from './math.js';
import { ui } from './ui.js';
import { createRoundTimer } from './timer.js';
import { initBackground, launchFireworks } from './effects.js';
import { sfx } from './audio.js';

let nextProblemTimeout = null;
let timer = null;

function resumeTimer() {
    if (!state.isSubmitting && !document.hidden && document.hasFocus()) {
        timer?.resume();
    }
}

function generateNextProblem() {
    if (state.totalQuestions === 0) {
        endGame();
        return;
    }

    const problemData = buildProblem();
    state.askedQuestions.add(problemData.key);
    state.currentProblem = problemData.problem;
    state.currentAnswer = problemData.answer;
    state.currentOp = problemData.op;
    state.currentOpsUsed = problemData.opsUsed;
    state.totalQuestions--;

    const currentIdx = state.maxQuestions - state.totalQuestions;

    ui.updateHeader(currentIdx, state.maxQuestions, state.difficulty);
    ui.renderProblem(state.currentProblem);

    const opts = generateOptions(state.currentAnswer);
    const labels = ["A", "B", "C", "D"];
    ui.renderOptions(opts, labels, handleAnswerSubmit);

    state.isSubmitting = false;
    timer.beginQuestion();
    resumeTimer();
}

function handleAnswerSubmit(userAnswer) {
    if (state.gameEnded || state.isSubmitting) return;
    const elapsedMs = timer.finishQuestion();
    // The deadline can pass before the browser runs the last scheduled tick.
    if (state.gameEnded) return;
    state.isSubmitting = true;

    ui.disableOptions();
    ui.markAnswerEffect(userAnswer, state.currentAnswer);

    const isCorrect = userAnswer === state.currentAnswer;
    recordAnswer(isCorrect, state.currentOpsUsed);
    const delta = computeDifficultyDelta(isCorrect, elapsedMs);
    state.difficulty = clampDifficulty(state.difficulty + delta);
    ui.renderTier(state.difficulty);

    if (isCorrect) {
        sfx.playCorrect();
    } else {
        sfx.playWrong();
    }

    nextProblemTimeout = setTimeout(generateNextProblem, isCorrect ? 800 : 1200);
}

function startGame() {
    const levelInput = document.getElementById("level");
    const levelVal = levelInput ? parseInt(levelInput.value) : 1;

    let params = { rank: levelVal, time: 60, questions: 15 };
    if (levelVal === 2) params = { rank: levelVal, time: 120, questions: 25 };
    else if (levelVal === 3) params = { rank: levelVal, time: 180, questions: 35 };

    resetGameState(params);
    ui.showGameScreen();
    ui.updateTimer(params.time, params.time);
    timer = createRoundTimer(params.time, secondsLeft => {
        ui.updateTimer(secondsLeft, params.time);
        if (secondsLeft <= 10 && secondsLeft > 0) sfx.playTick();
    }, endGame);

    generateNextProblem();
}

function endGame() {
    if (state.gameEnded) return;
    state.gameEnded = true;
    clearTimeout(nextProblemTimeout);
    nextProblemTimeout = null;
    timer.stop();
    timer = null;

    const percentage = Math.round((state.score / state.maxQuestions) * 100);
    const accuracy = state.answeredQuestions === 0
        ? 0
        : Math.round((state.score / state.answeredQuestions) * 100);
    let message = "", msgClass = "";
    if (percentage >= 70) { message = "Excellent work!"; msgClass = "shimmer-text"; }
    else if (percentage >= 50) { message = "Good effort! Try again!"; }
    else { message = "Keep practicing!"; }

    const isNewHighScore = saveHighScore(state.selectedRank, state.score);
    ui.renderHighScores(state.highScores);

    const resultContainer = ui.showEndScreen(
        state.score,
        state.maxQuestions,
        accuracy,
        message,
        msgClass,
        isNewHighScore,
        weakestOperationLabel()
    );

    if (percentage >= 70) {
        launchFireworks(resultContainer);
    }
}

// Setup Event Listeners
document.addEventListener("DOMContentLoaded", () => {
    initBackground();

    if (ui.elements.levelCards) {
        ui.elements.levelCards.forEach(card => {
            card.addEventListener("click", (e) => {
                const target = e.currentTarget;
                const lvl = parseInt(target.getAttribute("data-level"));
                const levelInput = document.getElementById("level");
                if (levelInput) levelInput.value = lvl;
                ui.selectLevelCard(target);
            });
        });
    }

    const startBtn = document.getElementById("start-btn");
    if (startBtn) startBtn.addEventListener("click", startGame);

    const endGameBtn = document.getElementById("end-game-btn");
    if (endGameBtn) endGameBtn.addEventListener("click", endGame);

    // Initial setup selection
    ui.renderHighScores(state.highScores);

    if (ui.elements.levelCards && ui.elements.levelCards.length > 0) {
        const firstLevel = ui.elements.levelCards[0];
        const levelInput = document.getElementById("level");
        if (levelInput) levelInput.value = 1;
        ui.selectLevelCard(firstLevel);
    }
});

window.addEventListener("blur", () => timer?.pause());
window.addEventListener("focus", resumeTimer);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) timer?.pause();
    else resumeTimer();
});
