import { state, resetGameState, saveHighScore, recordAnswer, weakestOperationLabel } from './state.js';
import {
    buildProblem,
    generateOptions,
    computeDifficultyDelta,
    clampDifficulty,
} from './math.js';
import { ui } from './ui.js';
import { timer } from './timer.js';
import { initBackground, launchFireworks } from './effects.js';
import { sfx } from './audio.js';
import { animateIntro } from './intro.js';

let nextProblemTimeout = null;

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
}

function handleAnswerSubmit(userAnswer) {
    if (state.gameEnded || state.isSubmitting) return;
    state.isSubmitting = true;

    ui.disableOptions();
    ui.markAnswerEffect(userAnswer, state.currentAnswer);

    const isCorrect = userAnswer === state.currentAnswer;
    recordAnswer(isCorrect, state.currentOpsUsed);
    state.difficulty = clampDifficulty(state.difficulty + computeDifficultyDelta(isCorrect));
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
    ui.updateTimer(state.timeLeft, state.initialTime);
    timer.start((timeLeft, initialTime) => ui.updateTimer(timeLeft, initialTime), endGame);

    generateNextProblem();
}

function endGame() {
    if (state.gameEnded) return;
    state.gameEnded = true;
    clearTimeout(nextProblemTimeout);
    nextProblemTimeout = null;
    timer.stop();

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

function playIntro() {
    const intro = document.getElementById("intro");

    function showRanks() {
        const restoreFocus = document.activeElement === intro;
        intro.remove();
        ui.elements.startScreen.classList.add("active");
        if (restoreFocus) document.getElementById("start-btn").focus({ preventScroll: true });
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        showRanks();
        return;
    }

    let returning = false;
    try {
        const key = "little-professor-intro-seen";
        returning = localStorage.getItem(key) === "1";
        if (!returning) localStorage.setItem(key, "1");
    } catch {
        // Storage may be disabled. Keep the intro skippable on every visit.
    }

    intro.classList.add("active");
    const finish = animateIntro(intro.querySelector("canvas"), showRanks, returning);
    intro.addEventListener("click", finish, { once: true });
}

// Setup Event Listeners
document.addEventListener("DOMContentLoaded", () => {
    initBackground();
    playIntro();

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

// Pause game when window loses focus or tab is hidden
window.addEventListener("blur", () => {
    timer.stop();
});

// Resume game when window gains focus
window.addEventListener("focus", () => {
    if (!state.gameEnded && ui.elements.gameScreen && ui.elements.gameScreen.classList.contains("active")) {
        timer.start((timeLeft, initialTime) => ui.updateTimer(timeLeft, initialTime), endGame);
    }
});
