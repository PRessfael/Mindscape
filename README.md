Mindscape

**"The deadline is approaching. Don't let the panic catch you."**

Mindscape is a first-person psychological survival horror game built with **Three.js** and **Cannon.js**. It explores themes of burnout, dissociation, and the struggle to maintain mental clarity under pressure.

---

## Storyline & Concept

You are an overworked employee working late—too late. As the stress peaks, you suffer a severe panic attack and dissociate from reality. The familiar office twists into an infinite, looping labyrinth of your own anxiety.

* **The Setting:** A sickly, somewhat dimly lit office that is surrounded by darkness.
* **The Antagonist:** You are being hunted by **"The Panic"** a physical manifestation of your trauma and stress. It is relentless, and follows your every move.
* **The Goal:** To wake up, you must perform **Grounding Techniques**. Find **5 Orbs** objects representing clarity and life outside of work to stabilize your mind and wake up.

---

## Development Stack

This project uses a modern web-based 3D stack, leveraging physics simulations and custom AI logic.

* **Core Engine:** Three.js (WebGL Rendering)
* **Physics Engine:** Cannon-es (Collision detection, rigid body dynamics)
* **Build Tool:** Vite (Hot Module Replacement, optimized bundling)
* **Models:** Sketchfab, Blender (Collision model)

---

##  Technical Highlights (AI & Mechanics)

### 1. "Scent Trail" Enemy AI
The Enemy AI uses a memory-based tracking system:
* **Vision Check:** Uses Raycasting to detect if the player is visible.
* **Breadcrumbs:** When the player breaks line-of-sight (turns a corner), the AI records the player's last known positions.
* **Tracking:** The enemy follows this invisible trail of "breadcrumbs" to navigate complex corners and hallways without hitting walls, although it is not perfect.

### 2. Enemy Behavior
* **PATROL:** Wanders randomly between key office locations (Not Perfect).
* **CHASE:** Locks onto the player and increases speed/animation rate.
* **SEARCH:** Investigates the last known location of the player before returning to patrol.

### 3. Atmospheric Design
* **Dynamic Audio:** Implements spatial 3D sound and state-dependent music layers (Ambient Hum vs. High-Tempo Chase Music).

---

## Installation & Setup

Ensure you have **Node.js** installed on your machine.

1.  **Install Dependencies**
        npm install


2.  **Run Development Server**
        npm run dev

        Open the local URL provided (usually `http://localhost:5173/`) in your browser.

---

## Controls

* **W, A, S, D:** Move Character
* **Mouse:** Look Around
* **Left Click:** Start Game / Lock Cursor
* **Esc:** Pause / Unlock Cursor
* **R:** Restart Game (on Game Over/Win)

---

## Project Structure

```text
/static          # Static assets (Audio, 3D Models)
/src
  ├── Enemy.js   # AI Logic, State Machine, Pathfinding
  ├── Player.js  # Inputs, Camera, Physics Body
  ├── Item.js    # Logic for collectible "Orbs"
  ├── physics.js # Shared Cannon.js world configuration
  └── script.js  # Main game loop and scene orchestration