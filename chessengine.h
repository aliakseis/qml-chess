#ifndef CHESSENGINE_H
#define CHESSENGINE_H
#include <QString>
class ChessEngine { public: static QString bestMove(const QString &fen, int depth=2); };
#endif
