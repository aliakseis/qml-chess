#include "chessengine.h"

#include <QRegularExpression>
#include <QStringList>
#include <algorithm>
#include <array>
#include <cmath>
#include <limits>
#include <string>
#include <vector>

namespace
{
struct State
{
    std::array<char, 128> b{};
    int t = 1, c = 15, e = -1, h = 0, f = 1;
};
struct Move
{
    int from = 0, to = 0;
    char promo = 0;
    int flag = 0;
};
const int N[] = {-33, -31, -18, -14, 14, 18, 31, 33}, B[] = {-17, -15, 15, 17}, R[] = {-16, -1, 1, 16},
          K[] = {-17, -16, -15, -1, 1, 15, 16, 17};
bool on(int x) { return x >= 0 && x < 128 && !(x & 0x88); }
int color(char p) { return !p ? 0 : (p >= 'A' && p <= 'Z' ? 1 : -1); }
char lower(char p) { return p >= 'A' && p <= 'Z' ? p + 32 : p; }
int kingSq(const State& s, int c)
{
    char k = c == 1 ? 'K' : 'k';
    for (int i = 0; i < 128; i++)
        if (on(i) && s.b[i] == k)
            return i;
    return -1;
}
bool attacked(const State& s, int target, int by)
{
    for (int f = 0; f < 128; f++)
    {
        if (!on(f) || color(s.b[f]) != by)
            continue;
        char p = lower(s.b[f]);
        if (p == 'p')
        {
            if (target == f - 16 * by - 1 || target == f - 16 * by + 1)
                return true;
            continue;
        }
        const int* ds = p == 'n' ? N : p == 'b' ? B : p == 'r' ? R : p == 'q' ? nullptr : K;
        int count = p == 'n' ? 8 : p == 'b' ? 4 : p == 'r' ? 4 : p == 'q' ? 8 : 8;
        for (int j = 0; j < count; j++)
        {
            int d = p == 'q' ? (j < 4 ? B[j] : R[j - 4]) : ds[j];
            for (int x = f + d; on(x); x += d)
            {
                if (x == target)
                    return true;
                if (s.b[x] || p == 'n' || p == 'k')
                    break;
            }
        }
    }
    return false;
}
bool check(const State& s, int c)
{
    int k = kingSq(s, c);
    return k < 0 || attacked(s, k, -c);
}
State apply(const State& s, const Move& m)
{
    State n = s;
    char p = n.b[m.from], cap = n.b[m.to];
    n.b[m.from] = 0;
    n.b[m.to] = m.promo ? (s.t == 1 ? char(m.promo - 32) : m.promo) : p;
    if (m.flag == 1)
        n.b[m.to + 16 * s.t] = 0;
    if (m.flag == 2)
    {
        int rf = m.to > m.from ? m.from + 3 : m.from - 4, rt = m.to > m.from ? m.from + 1 : m.from - 1;
        n.b[rt] = n.b[rf];
        n.b[rf] = 0;
    }
    if (p == 'K')
        n.c &= ~3;
    if (p == 'k')
        n.c &= ~12;
    int bits[128]{};
    bits[119] = 1;
    bits[112] = 2;
    bits[7] = 4;
    bits[0] = 8;
    if (lower(p) == 'r')
        n.c &= ~bits[m.from];
    if (lower(cap) == 'r')
        n.c &= ~bits[m.to];
    n.e = lower(p) == 'p' && std::abs(m.to - m.from) == 32 ? (m.from + m.to) / 2 : -1;
    n.h = (lower(p) == 'p' || cap || m.flag == 1) ? 0 : s.h + 1;
    n.f = s.f + (s.t == -1);
    n.t = -s.t;
    return n;
}
std::vector<Move> pseudo(const State& s)
{
    std::vector<Move> out;
    for (int f = 0; f < 128; f++)
    {
        if (!on(f) || color(s.b[f]) != s.t)
            continue;
        char p = lower(s.b[f]);
        auto add = [&](int t, int flag = 0)
        {
            if (lower(s.b[t]) == 'k')
                return;
            if (p == 'p' && (t >> 4 == 0 || t >> 4 == 7))
            {
                for (char q : std::string("qrbn")) out.push_back({f, t, q, flag});
            }
            else
                out.push_back({f, t, 0, flag});
        };
        if (p == 'p')
        {
            int t = f - 16 * s.t;
            if (on(t) && !s.b[t])
            {
                add(t);
                int u = t - 16 * s.t;
                if ((f >> 4) == (s.t == 1 ? 6 : 1) && !s.b[u])
                    add(u);
            }
            for (int d : {-1, 1})
            {
                int x = t + d;
                if (on(x) && color(s.b[x]) == -s.t)
                    add(x);
                else if (x == s.e && !s.b[x])
                    add(x, 1);
            }
        }
        else
        {
            const int* ds = p == 'n' ? N : p == 'b' ? B : p == 'r' ? R : p == 'q' ? nullptr : K;
            int count = p == 'n' ? 8 : p == 'b' ? 4 : p == 'r' ? 4 : p == 'q' ? 8 : 8;
            for (int j = 0; j < count; j++)
            {
                int d = p == 'q' ? (j < 4 ? B[j] : R[j - 4]) : ds[j];
                for (int t = f + d; on(t); t += d)
                {
                    if (color(s.b[t]) == s.t)
                        break;
                    add(t);
                    if (s.b[t] || p == 'n' || p == 'k')
                        break;
                }
            }
            if (p == 'k' && f == (s.t == 1 ? 116 : 4) && !check(s, s.t))
            {
                int rights[2] = {s.t == 1 ? 1 : 4, s.t == 1 ? 2 : 8};
                char rp = s.t == 1 ? 'R' : 'r';
                if ((s.c & rights[0]) && s.b[f + 3] == rp && !s.b[f + 1] && !s.b[f + 2] && !attacked(s, f + 1, -s.t) &&
                    !attacked(s, f + 2, -s.t))
                    add(f + 2, 2);
                if ((s.c & rights[1]) && s.b[f - 4] == rp && !s.b[f - 1] && !s.b[f - 2] && !s.b[f - 3] &&
                    !attacked(s, f - 1, -s.t) && !attacked(s, f - 2, -s.t))
                    add(f - 2, 2);
            }
        }
    }
    return out;
}
std::vector<Move> legal(const State& s)
{
    auto p = pseudo(s);
    std::vector<Move> o;
    for (auto& m : p)
    {
        State n = apply(s, m);
        if (!check(n, s.t))
            o.push_back(m);
    }
    return o;
}
State parse(const QString& fen)
{
    State s;
    s.b.fill(0);
    QStringList a = fen.trimmed().split(QRegularExpression("\\s+"));
    if (a.size() < 4)
        return s;
    int row = 0, col = 0;
    for (QChar ch : a[0])
    {
        if (ch == '/')
            row++, col = 0;
        else if (ch.isDigit())
            col += ch.digitValue();
        else if (row < 8 && col < 8)
            s.b[row * 16 + col++] = ch.toLatin1();
    }
    s.t = a[1] == "w" ? 1 : -1;
    s.c = 0;
    if (a[2].contains('K'))
        s.c |= 1;
    if (a[2].contains('Q'))
        s.c |= 2;
    if (a[2].contains('k'))
        s.c |= 4;
    if (a[2].contains('q'))
        s.c |= 8;
    s.e = a[3] == "-" ? -1 : (8 - a[3][1].digitValue()) * 16 + int(a[3][0].unicode()) - 'a';
    if (a.size() > 4)
        s.h = a[4].toInt();
    if (a.size() > 5)
        s.f = a[5].toInt();
    return s;
}
int val(char p)
{
    switch (lower(p))
    {
    case 'p':
        return 100;
    case 'n':
        return 310;
    case 'b':
        return 325;
    case 'r':
        return 500;
    case 'q':
        return 900;
    default:
        return 0;
    }
}
int eval(const State& s)
{
    int z = 0;
    for (int i = 0; i < 128; i++)
        if (on(i) && s.b[i])
        {
            char p = s.b[i], t = lower(p);
            int c = color(p), f = i & 7, r = 7 - (i >> 4), center = 7 - std::abs(f - 3) - std::abs(r - 3);
            z += c * (val(p) + (t == 'p' ? (c == 1 ? r : 7 - r) * 6 : 0) +
                      (t == 'n' || t == 'b' ? center * 5
                       : t == 'q'           ? center
                                            : 0));
        }
    return z;
}
int search(const State& s, int d, int a, int b)
{
    auto ms = legal(s);
    if (ms.empty())
        return check(s, s.t) ? (s.t == 1 ? -30000 : 30000) : 0;
    if (!d)
        return eval(s);
    std::sort(ms.begin(), ms.end(), [&](const Move& x, const Move& y) { return val(s.b[y.to]) - val(s.b[x.to]); });
    if (s.t == 1)
    {
        int best = -30000;
        for (auto& m : ms)
        {
            best = std::max(best, search(apply(s, m), d - 1, a, b));
            a = std::max(a, best);
            if (a >= b)
                break;
        }
        return best;
    }
    int best = 30000;
    for (auto& m : ms)
    {
        best = std::min(best, search(apply(s, m), d - 1, a, b));
        b = std::min(b, best);
        if (a >= b)
            break;
    }
    return best;
}
QString sq(int i) { return QString(QChar('a' + (i & 7))) + QString::number(8 - (i >> 4)); }
}  // namespace
QString ChessEngine::bestMove(const QString& fen, int depth)
{
    State s = parse(fen);
    auto ms = legal(s);
    if (ms.empty())
        return {};
    Move best = ms.front();
    int score = s.t == 1 ? -30000 : 30000;
    for (auto& m : ms)
    {
        int v = search(apply(s, m), std::max(0, depth - 1), -30000, 30000);
        if ((s.t == 1 && v > score) || (s.t == -1 && v < score))
        {
            score = v;
            best = m;
        }
    }
    return sq(best.from) + sq(best.to) + (best.promo ? QString(best.promo) : QString());
}
