"""Minimax con poda alfa-beta para tres en raya (X maximiza, O minimiza)."""
EMPTY = " "
WIN_LINES = (
    (0, 1, 2), (3, 4, 5), (6, 7, 8),
    (0, 3, 6), (1, 4, 7), (2, 5, 8),
    (0, 4, 8), (2, 4, 6),
)


def winner(board):
    for a, b, c in WIN_LINES:
        if board[a] != EMPTY and board[a] == board[b] == board[c]:
            return board[a]
    return None


def _validate(board, player):
    if not isinstance(board, (tuple, list)) or len(board) != 9:
        raise ValueError("El tablero debe contener exactamente 9 casillas.")
    if any(cell not in ("X", "O", EMPTY) for cell in board):
        raise ValueError("Las casillas solo pueden ser X, O o espacio vacío.")
    if player not in ("X", "O"):
        raise ValueError("El jugador debe ser X u O.")
    if sum(cell == "X" for cell in board) < sum(cell == "O" for cell in board) or sum(cell == "X" for cell in board) > sum(cell == "O" for cell in board) + 1:
        raise ValueError("El número de fichas X y O no representa un turno válido.")


def _minimax(board, player, alpha, beta):
    result = winner(board)
    if result == "X":
        return 1
    if result == "O":
        return -1
    if EMPTY not in board:
        return 0

    moves = [i for i, cell in enumerate(board) if cell == EMPTY]
    if player == "X":
        value = -2
        for move in moves:
            child = list(board)
            child[move] = player
            value = max(value, _minimax(child, "O", alpha, beta))
            alpha = max(alpha, value)
            if beta <= alpha:
                break
        return value

    value = 2
    for move in moves:
        child = list(board)
        child[move] = player
        value = min(value, _minimax(child, "X", alpha, beta))
        beta = min(beta, value)
        if beta <= alpha:
            break
    return value


def best_move(board, player):
    """Devuelve el índice óptimo (0-8); devuelve None cuando la partida acabó."""
    _validate(board, player)
    current = tuple(board)
    if winner(current) is not None or EMPTY not in current:
        return None

    best_score = -2 if player == "X" else 2
    selected = None
    for move, cell in enumerate(current):
        if cell != EMPTY:
            continue
        child = list(current)
        child[move] = player
        score = _minimax(child, "O" if player == "X" else "X", -2, 2)
        if (player == "X" and score > best_score) or (player == "O" and score < best_score):
            best_score, selected = score, move
    return selected


def demo():
    board = ["X", "O", "X", "O", "X", " ", " ", " ", "O"]
    move = best_move(board, "X")
    print("Mejor casilla para X:", move)


if __name__ == "__main__":
    demo()
