import { state, weaknessScore } from './state.js';

const CONFIG = {
    DIFFICULTY_MIN: 1,
    DIFFICULTY_MAX: 15,
    WEAK_OP_BONUS: 2,
    MAX_BUILD_TRIES: 50,
    FALLBACK_RETRIES: 10,
    ASKED_CLEAR_THRESHOLD: 50,
    COMPOUND_CHANCE: 0.4,
    COMPOUND_MIN_DIFFICULTY: 8,
    TRIPLE_CHANCE: 0.2,
    TRIPLE_MIN_DIFFICULTY: 10,
    TRIPLE_ANSWER_MAX: 1000,
};

export function randInt(min, max) {
    if (min > max) [min, max] = [max, min];
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clampDifficulty(d) {
    return Math.max(CONFIG.DIFFICULTY_MIN, Math.min(CONFIG.DIFFICULTY_MAX, d));
}

export const TIER_NAMES = ['Warmup', 'Building', 'Challenge', 'Expert'];

const TIER_BOUNDS = [
    { tier: 1, min: 1, max: 2.5 },
    { tier: 2, min: 2.5, max: 4.5 },
    { tier: 3, min: 4.5, max: 6.5 },
    { tier: 4, min: 6.5, max: CONFIG.DIFFICULTY_MAX },
];

export function getTierInfo(difficulty) {
    const d = clampDifficulty(difficulty);
    const bounds = TIER_BOUNDS.find(b => d <= b.max) ?? TIER_BOUNDS[3];
    const span = bounds.max - bounds.min;
    const progress = span === 0 ? 1 : (d - bounds.min) / span;

    return {
        tier: bounds.tier,
        name: TIER_NAMES[bounds.tier - 1],
        progress: Math.max(0, Math.min(1, progress)),
    };
}

export function computeDifficultyDelta(isCorrect, elapsedMs) {
    if (!isCorrect) {
        if (state.consecutiveMistakes >= 3) return -1;
        return state.consecutiveMistakes === 2 ? -0.5 : -0.25;
    }

    const { tier } = getTierInfo(state.difficulty);
    const ops = state.currentOpsUsed;
    const extraSteps = Math.max(0, ops.length - 1);
    const hasProductOrDivision = ops.includes("*") || ops.includes("/");
    const fastMs = 2000 + (tier - 1) * 250 + extraSteps * 1250 + (hasProductOrDivision ? 500 : 0);
    if (elapsedMs <= fastMs) return 0.75;
    if (elapsedMs <= fastMs * 2) return 0.5;
    return 0.25;
}

function getOperandCaps(rank, max) {
    const cap = Math.min(max, 15 + rank * 5);
    const multCap = Math.min(max, 10 + rank * 2);
    return { cap, multCap };
}

function createProblem({ problem, answer, key, op, opsUsed }) {
    return {
        problem,
        answer,
        key,
        op,
        opsUsed: opsUsed ?? [op],
    };
}

export function pickWeightedOp(allowedOps) {
    if (!allowedOps.length) return "+";

    const weights = allowedOps.map(op => 1 + CONFIG.WEAK_OP_BONUS * weaknessScore(op));

    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < allowedOps.length; i++) {
        roll -= weights[i];
        if (roll <= 0) return allowedOps[i];
    }
    return allowedOps[allowedOps.length - 1];
}


function buildSimpleOperands(min, max, op, rank) {
    const { cap, multCap } = getOperandCaps(rank, max);
    let a = randInt(min, max);
    let b = randInt(min, max);
    let answer;

    if (op === "+") {
        answer = a + b;
    } else if (op === "-") {
        if (a < b) [a, b] = [b, a];
        answer = a - b;
    } else if (op === "*") {
        const aMin = Math.max(2, Math.floor(cap * (rank * 0.2)));
        const bMin = Math.max(2, Math.floor(multCap * (rank * 0.2)));
        a = randInt(aMin, cap);
        b = randInt(bMin, multCap);
        answer = a * b;
    } else {
        const divMin = Math.max(2, Math.floor(multCap * (rank * 0.2)));
        b = randInt(divMin, multCap);
        answer = randInt(divMin, multCap);
        a = b * answer;
        op = "/";
    }

    return { a, b, op, answer };
}

function buildSimpleProblem(min, max, ops) {
    const rank = state.selectedRank || 1;

    for (let t = 0; t < CONFIG.MAX_BUILD_TRIES; t++) {
        const op = pickWeightedOp(ops);
        const pair = buildSimpleOperands(min, max, op, rank);
        if (!pair) continue;

        const key = `${pair.a}${pair.op}${pair.b}`;
        if (state.askedQuestions.has(key)) continue;

        return createProblem({
            problem: `${pair.a} ${pair.op} ${pair.b}`,
            answer: pair.answer,
            key,
            op: pair.op,
            opsUsed: [pair.op],
        });
    }

    if (state.askedQuestions.size > CONFIG.ASKED_CLEAR_THRESHOLD) {
        state.askedQuestions.clear();
    }

    for (let t = 0; t < CONFIG.FALLBACK_RETRIES; t++) {
        const op = pickWeightedOp(ops);
        const pair = buildSimpleOperands(min, max, op, rank);
        if (!pair) continue;

        const key = `${pair.a}${pair.op}${pair.b}_${Date.now()}`;
        return createProblem({
            problem: `${pair.a} ${pair.op} ${pair.b}`,
            answer: pair.answer,
            key,
            op: pair.op,
            opsUsed: [pair.op],
        });
    }

    const fallbackOp = ops[0];
    const pair = buildSimpleOperands(min, max, fallbackOp, rank);
    const a = pair?.a ?? randInt(min, max);
    const b = pair?.b ?? randInt(min, max);
    const finalOp = pair?.op ?? fallbackOp;
    const answer = pair?.answer ?? a + b;

    return createProblem({
        problem: `${a} ${finalOp} ${b}`,
        answer,
        key: `${a}${finalOp}${b}_${Date.now()}`,
        op: finalOp,
        opsUsed: [finalOp],
    });
}

function buildCompoundProblem(min, max, ops) {
    const safeOps = ops.filter(o => o !== "/");
    if (safeOps.length === 0) return buildSimpleProblem(min, max, ops);

    const rank = state.selectedRank || 1;
    const { cap, multCap } = getOperandCaps(rank, max);

    for (let t = 0; t < CONFIG.MAX_BUILD_TRIES; t++) {
        const op1 = pickWeightedOp(safeOps);
        const op2 = pickWeightedOp(safeOps);

        const compMin = Math.min(min, Math.floor(cap * 0.4));
        const multMin = Math.max(2, Math.floor(multCap * 0.3));

        let n1 = randInt(compMin, cap);
        let n2 = op1 === "*" ? randInt(multMin, multCap) : randInt(compMin, cap);
        let n3 = op2 === "*" ? randInt(multMin, multCap) : randInt(compMin, cap);

        if (op1 === "-" && n1 < n2) [n1, n2] = [n2, n1];
        let inter = op1 === "+"
            ? n1 + n2
            : op1 === "-"
                ? n1 - n2
                : n1 * n2;

        let answer;
        if (op2 === "+") answer = inter + n3;
        else if (op2 === "-") {
            if (inter < n3) continue;
            answer = inter - n3;
        } else {
            answer = inter * n3;
        }

        if (answer <= 0) continue;

        const problem = `(${n1} ${op1} ${n2}) ${op2} ${n3}`;
        if (state.askedQuestions.has(problem)) continue;

        return createProblem({
            problem,
            answer,
            key: problem,
            op: "Compound",
            opsUsed: [op1, op2],
        });
    }
    return buildSimpleProblem(min, max, ops);
}

function buildTripleProblem(min, max, ops) {
    const safeOps = ops.filter(o => o !== "/");
    if (safeOps.length === 0) return buildSimpleProblem(min, max, ops);

    const rank = state.selectedRank || 1;
    const { cap, multCap } = getOperandCaps(rank, max);

    for (let t = 0; t < CONFIG.MAX_BUILD_TRIES; t++) {
        const op1 = pickWeightedOp(safeOps);
        const op2 = pickWeightedOp(safeOps);
        const op3 = pickWeightedOp(safeOps);

        const tripMin = Math.min(min, Math.floor(cap * 0.3));
        const multMin = Math.max(2, Math.floor(multCap * 0.3));

        let n1 = randInt(tripMin, cap);
        let n2 = op1 === "*" ? randInt(multMin, multCap) : randInt(tripMin, cap);
        let n3 = op2 === "*" ? randInt(multMin, multCap) : randInt(tripMin, cap);
        let n4 = op3 === "*" ? randInt(multMin, multCap) : randInt(tripMin, cap);

        if (op1 === "-" && n1 < n2) [n1, n2] = [n2, n1];
        let res1 = op1 === "+"
            ? n1 + n2
            : op1 === "-"
                ? n1 - n2
                : n1 * n2;

        if (op2 === "-" && res1 < n3) continue;
        let res2 = op2 === "+"
            ? res1 + n3
            : op2 === "-"
                ? res1 - n3
                : res1 * n3;

        if (op3 === "-" && res2 < n4) continue;
        let res3 = op3 === "+"
            ? res2 + n4
            : op3 === "-"
                ? res2 - n4
                : res2 * n4;

        if (res3 > 0 && res3 < CONFIG.TRIPLE_ANSWER_MAX) {
            const problem = `((${n1} ${op1} ${n2}) ${op2} ${n3}) ${op3} ${n4}`;
            if (state.askedQuestions.has(problem)) continue;
            return createProblem({
                problem,
                answer: res3,
                key: problem,
                op: "Complex",
                opsUsed: [op1, op2, op3],
            });
        }
    }
    return buildCompoundProblem(min, max, ops);
}

export function getDifficultyParams(d) {
    const cappedD = clampDifficulty(d);
    const { tier, progress } = getTierInfo(cappedD);
    const mult = state.selectedRank || 1;
    const withinTier = Math.round(progress * 2);

    let min = 1;
    let max = 10;
    let ops = ["+"];
    let compound = false;
    let triple = false;

    switch (tier) {
        case 1:
            max = 10 + (mult * 5) + withinTier;
            min = Math.max(1, Math.floor(max * 0.15));
            ops = ["+"];
            break;
        case 2:
            max = 15 + (mult * 10) + withinTier;
            min = Math.floor(max * 0.25);
            ops = ["+", "-"];
            break;
        case 3:
            max = 20 + (mult * 15) + withinTier * 2;
            min = Math.floor(max * 0.35);
            ops = ["+", "-", "*"];
            break;
        case 4:
            max = 30 + (mult * 20) + Math.round((cappedD - 6.5) * 3);
            min = Math.floor(max * 0.45);
            ops = ["+", "-", "*", "/"];
            triple = state.solvedThreeOperand && cappedD >= CONFIG.TRIPLE_MIN_DIFFICULTY
                && Math.random() < CONFIG.TRIPLE_CHANCE;
            compound = !triple && cappedD >= CONFIG.COMPOUND_MIN_DIFFICULTY
                && Math.random() < CONFIG.COMPOUND_CHANCE;
            break;
    }

    return { min, max, ops, compound, triple, stageName: tier };
}

export function buildProblem() {
    const { min, max, ops, compound, triple } = getDifficultyParams(state.difficulty);

    if (triple) return buildTripleProblem(min, max, ops);
    if (compound) return buildCompoundProblem(min, max, ops);
    return buildSimpleProblem(min, max, ops);
}

export function generateOptions(correctAnswer) {
    const options = new Set([correctAnswer]);

    while (options.size < 4) {
        let offset;
        const rand = Math.random();
        if (rand < 0.4) offset = randInt(1, 2);
        else if (rand < 0.7) offset = 10;
        else offset = randInt(3, 8);

        const candidate = Math.random() < 0.5 ? correctAnswer + offset : correctAnswer - offset;
        if (candidate >= 0) options.add(candidate);
    }

    const arr = [...options];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
