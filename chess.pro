TEMPLATE = app

QT += qml quick
QT += widgets

SOURCES += main.cpp \
    applicationcontext.cpp \
    chessengine.cpp

RESOURCES += qml.qrc

# Additional import path used to resolve QML modules in Qt Creator's code model
QML_IMPORT_PATH =

# Default rules for deployment.
include(deployment.pri)

HEADERS += \
    applicationcontext.h \
    chessengine.h

CONFIG += c++11
