# <img src="assets/favicon.png" alt="" width="32" height="32"> Little Professor: Level Up Your Math Skills!

![Little Professor Gameplay](https://i.imgur.com/cnzQLpS.png)

Little Professor is an addictive, fast-paced educational web game that transforms mental math practice into an exciting
challenge. Designed with an adaptive difficulty engine, it tests your arithmetic skills and progressively scales the complexity to keep your brain sharp.

##  **Key Features**
*   **Calculator Intro** - A 10-second animation plays on every page load. Click or tap anywhere during the intro to open rank selection immediately. The game opens directly to rank selection when reduced motion is enabled.
*   **Adaptive Intelligence** - The game logic evolves in real-time based on your performance. Correct answers increase the difficulty and incorrect answers lower it.
*   **Persistent High Scores** - Automatically tracks and displays your best performance for each rank with a premium star-badge UI.
*   **Modern Interactive UI** - Fast-paced multiple-choice buttons wrapped in a clean, glassmorphic design with smooth transitions and an optimized layout.
*   **Detailed Performance Tracking** - Instant feedback, dynamic timers, and an end-game analytics screen displaying your final score, accuracy, and weakest operations.

## **How It Works**

*   **Pick Your Rank** - Choose your starting base range (Beginner, Intermediate, or Professor).
*   **Build Your Streak** - Correct answers gradually advance your **Complexity Tier**, and incorrect answers can move you back.
*   **Master the Tiers**:
    *   **Tier 1 (Warmup)**: Addition.
    *   **Tier 2 (Building)**: Subtraction unlocks.
    *   **Tier 3 (Challenge)**: Multiplication unlocks.
    *   **Tier 4 (Expert)**: Division unlocks. Three-number problems can appear at difficulty 8. Four-number problems require difficulty 10 and a correct three-number answer in the current round.

**Weakest Operation** uses the error rate for each operation, giving more weight to recent attempts. Correct answers reduce the chance of extra practice for that operation. Each question counts once. Problems with different operators count as **Mixed** because the final answer alone cannot identify the missed step. Tied categories appear together.

## **Game Modes**

| Rank | Strategy |
|-------|-------|
| **Beginner** | Perfect for warmups and young learners. Focuses on straightforward logic. |
| **Intermediate** | Builds confidence and speed with higher variables. |
| **Professor** |Rapid, complex arithmetic for challenge seekers. |


## **Built With**

*   **Vanilla JavaScript (ES6 Modules)** - Core logic, state management, and real-time difficulty scaling. The calculator intro is drawn with the Canvas 2D API.
*   **CSS3 Modern Architecture** - Modular CSS with variables, flexbox/grid layouts, and optimized animations.
*   **Zero Dependencies** - Pure, high-performance web development with no external frameworks or libraries.

## 🎮 **[Start Playing Now](https://little-profesor.netlify.app/)**
