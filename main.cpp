#include <QApplication>
#include <QCoreApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>

#include "applicationcontext.h"

int main(int argc, char *argv[])
{
    QApplication app(argc, argv);

    // QML FileDialog's default implementation persists settings through
    // QSettings, which requires organization identifiers on all platforms.
    QCoreApplication::setOrganizationName(QStringLiteral("QmlChess"));
    QCoreApplication::setOrganizationDomain(QStringLiteral("qmlchess.local"));
    QCoreApplication::setApplicationName(QStringLiteral("QmlChess"));

    QQmlApplicationEngine engine;
    ApplicationContext applicationContext;
    engine.rootContext()->setContextProperty("applicationContext", &applicationContext);
    engine.load(QUrl(QStringLiteral("qrc:///main.qml")));

    return app.exec();
}
