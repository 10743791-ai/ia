"""Q-learning tabular en una cuadrícula pequeña y determinista."""
import math
import random

SIZE = 4
START = (0, 0)
GOAL = (3, 3)
PIT = (2, 2)
WALL = (1, 1)
ACTIONS = ("up", "right", "down", "left")
MOVES = {"up": (-1, 0), "right": (0, 1), "down": (1, 0), "left": (0, -1)}


def step(state, action):
    if action not in MOVES:
        raise ValueError("Acción desconocida.")
    dr, dc = MOVES[action]
    candidate = (state[0] + dr, state[1] + dc)
    if not (0 <= candidate[0] < SIZE and 0 <= candidate[1] < SIZE) or candidate == WALL:
        candidate = state
    if candidate == GOAL:
        return candidate, 20.0, True
    if candidate == PIT:
        return candidate, -10.0, True
    return candidate, -1.0, False


def train_q_learning(episodes=1200, max_steps=60, alpha=0.2, gamma=0.95, seed=7):
    if isinstance(episodes, bool) or not isinstance(episodes, int) or episodes < 1:
        raise ValueError("episodes debe ser un entero positivo.")
    if isinstance(max_steps, bool) or not isinstance(max_steps, int) or max_steps < 1:
        raise ValueError("max_steps debe ser un entero positivo.")
    for name, value in (("alpha", alpha), ("gamma", gamma)):
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 < value <= 1:
            raise ValueError(f"{name} debe estar entre 0 y 1.")

    rng = random.Random(seed)
    states = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != WALL]
    q_values = {state: {action: 0.0 for action in ACTIONS} for state in states}

    for episode in range(episodes):
        state = START
        epsilon = max(0.04, 0.30 * (1 - episode / episodes))
        for _ in range(max_steps):
            if rng.random() < epsilon:
                action = rng.choice(ACTIONS)
            else:
                best = max(q_values[state].values())
                choices = [a for a in ACTIONS if q_values[state][a] == best]
                action = rng.choice(choices)

            next_state, reward, terminal = step(state, action)
            old = q_values[state][action]
            future = 0.0 if terminal else max(q_values[next_state].values())
            q_values[state][action] = old + alpha * (reward + gamma * future - old)
            state = next_state
            if terminal:
                break
    return q_values


def greedy_path(q_values, max_steps=30):
    """Extrae una ruta siguiendo la mejor acción; detecta ciclos y estados inválidos."""
    state = START
    path = [state]
    seen = {state}
    for _ in range(max_steps):
        if state == GOAL:
            return path
        if state not in q_values:
            raise ValueError("La tabla Q no contiene todos los estados necesarios.")
        action = max(ACTIONS, key=lambda item: q_values[state][item])
        state, _reward, terminal = step(state, action)
        path.append(state)
        if terminal or state in seen:
            break
        seen.add(state)
    return path


def demo():
    q_values = train_q_learning()
    print("Ruta aprendida:", greedy_path(q_values))


if __name__ == "__main__":
    demo()
