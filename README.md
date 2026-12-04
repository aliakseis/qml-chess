# QML Chess

A Qt Quick chess GUI using a JavaScript 0x88 game/rules controller and a native C++ beginner engine.

## Build

Open `chess.pro` in Qt Creator. The project is intended to remain compatible with Qt 5.15 and Qt 6 using Qt Quick/Controls 2 and Qt Quick Dialogs 1.2. The built-in computer opponent is implemented in C++ and requires no external executable.

## Features in this revision

- Legal-move generation and king-safety filtering, castling, en-passant and four promotion choices.
- Click-to-move with legal destination highlights; board flip.
- SAN move history, undo and redo.
- PGN export/import (standard-start games; basic SAN token parsing).
- Threefold-repetition and 50-move draw claim indication, fivefold/75-move automatic draw, stalemate, checkmate and basic insufficient-material detection.
- Built-in native C++ beginner engine: choose Game > Play vs built-in engine (Black).

## Limitations

The PGN reader is a lightweight SAN parser and currently assumes the standard initial position (it does not process PGN `SetUp`/`FEN` tags or variations nested deeply). The engine does not provide analysis lines or a strength slider yet. Qt compilation and platform-specific dialog behavior should be verified in the target environment.

## Built-in beginner engine

The game now includes a fully integrated lightweight computer opponent implemented in native C++ and invoked from QML via ApplicationContext. It does not require Stockfish, a downloaded executable, a UCI subprocess, or engine configuration. Choose **Game → Play vs built-in engine (Black)** to play White against it.

The engine uses shallow alpha-beta search, capture ordering, material evaluation, basic center/activity bonuses and pawn advancement. Legal moves are generated internally, including castling, en passant and promotion, and the engine uses the position FEN supplied by the existing game controller. Search depth is capped at four plies via the C++ API; the QML UI currently requests depth two. It is intentionally novice-level and may miss tactics; it is not intended to compete with dedicated engines.
