import QtQuick 2.15
import QtQuick.Window 2.15
import QtQuick.Controls 2.15 as Controls
import QtQuick.Layouts 1.15
import QtQuick.Dialogs 1.2
import "controller.js" as Chess

Controls.ApplicationWindow {
    id: win
    visible: true
    width: 1000; height: 760; minimumWidth: 620; minimumHeight: 560
    title: "Chess"
    color: "#20242a"
    property var available: []
    property var targets: []
    property string statusText: ""
    property string historyText: ""
    property int selected: -1
    property string engineText: "Built-in beginner engine"
    property bool engineGame: false
    property var boardPosition: []
    property bool boardFlipped: false
    function refresh() {
        boardPosition = Chess.board.slice(0)
        boardFlipped = Chess.flipped
        available = Chess.moves()
        targets = selected >= 0
            ? available.filter(function(m) { return m.f === selected }).map(function(m) { return m.t })
            : []
        statusText = Chess.status()
        historyText = Chess.moveText()
    }

    function flipBoard() {
        Chess.flipped = !Chess.flipped
        boardFlipped = Chess.flipped
    }

    function squareClick(sq) {
        if(Chess.result() || (engineGame && Chess.turn===-1)) return;
        if(selected>=0 && targets.indexOf(sq)>=0) {
            var promos=available.filter(function(m){return m.f===selected&&m.t===sq&&m.pr});
            if(promos.length){promotion.open(); promotion.target=sq; promotion.from=selected; return;}
            if(Chess.move(selected,sq)) selected=-1; else selected=sq;
        } else if(Chess.board[sq] && Chess.color(Chess.board[sq])===Chess.turn) selected=sq; else selected=-1;
        refresh(); if(engineGame&&Chess.turn===-1&&!Chess.result()) runEngineTurn();
    }
    function runEngineTurn() { if(engineGame && Chess.turn===-1 && !Chess.result()) { var u=applicationContext.bestEngineMove(Chess.fen(),2); if(u && Chess.uciMove(u)){selected=-1;refresh();} } }
    Component.onCompleted: { Chess.start(); refresh(); }
    menuBar: Controls.MenuBar {
        Controls.Menu { title: "Game"
            Controls.MenuItem { text: "New Game"; onTriggered: {Chess.start();win.selected=-1;win.refresh()} }
            Controls.MenuItem { text: "Undo"; onTriggered: {Chess.undo();win.selected=-1;win.refresh()} }
            Controls.MenuItem { text: "Redo"; onTriggered: {Chess.redo();win.selected=-1;win.refresh()} }
            
    Controls.MenuItem {
        text: "Flip Board"
        onTriggered: win.flipBoard()
    }

            Controls.MenuSeparator {}
            Controls.MenuItem { text: "Export PGN"; onTriggered: savePgnDialog.open() }
            Controls.MenuItem { text: "Import PGN"; onTriggered: loadPgnDialog.open() }
            Controls.MenuSeparator {}
            Controls.MenuItem { text: "Play vs built-in engine (Black)"; onTriggered: {win.engineGame=true;Chess.start();win.selected=-1;win.refresh()} }
            Controls.MenuItem { text: "Human vs Human"; onTriggered: {win.engineGame=false;Chess.start();win.selected=-1;win.refresh()} }
        }
    }
    ColumnLayout { anchors.fill: parent; anchors.margins: 14; spacing: 10
        Controls.Label { text: win.statusText; color: "white"; font.pixelSize: 20; font.bold: true; Layout.fillWidth: true }
        RowLayout { Layout.fillWidth: true; Layout.fillHeight: true; spacing: 14
            Item {
                id: board
                Layout.fillWidth: true
                Layout.fillHeight: true
                Layout.minimumWidth: 240
                Layout.minimumHeight: 240
                Layout.preferredWidth: Math.max(240, Math.min(parent.height, parent.width - 320))
                Layout.preferredHeight: Layout.preferredWidth

                // Keep the chessboard square while allowing the surrounding
                // layout to use the available space. The previous maximum
                // width/height bindings referred to this Item's own dimensions
                // and could collapse the board to zero in a RowLayout.
                Item {
                    id: boardSurface
                    width: Math.min(board.width, board.height)
                    height: width
                    anchors.centerIn: parent

                    Grid {
                        anchors.fill: parent
                        columns: 8
                        rows: 8
                        Repeater {
                            model: 64
                            delegate: Rectangle {
                                property int sq: Math.floor(logical/8)*16+(logical%8)
                                property bool dark: ((logical%8)+Math.floor(logical/8))%2===1
                                width: boardSurface.width/8
                                height: boardSurface.height/8

    property int logical: win.boardFlipped ? (63-index) : index

    color: win.selected === sq ? "#f6d365"
       : win.targets.indexOf(sq) >= 0
           ? (win.boardPosition[sq] ? "#e6a56b" : "#b5d77b")
           : dark ? "#779556" : "#ebecd0"

    Text {
        anchors.centerIn: parent
        text: Chess.glyph[win.boardPosition[parent.sq]] || ""
        font.pixelSize: Math.min(parent.width, parent.height) * 0.82
        color: Chess.color(win.boardPosition[parent.sq]) === 1 ? "#fff" : "#151515"
        style: Text.Outline
        styleColor: Chess.color(win.boardPosition[parent.sq]) === 1 ? "#222" : "#eee"
    }


                            Text { visible: logical%8===0; text: 8-Math.floor(logical/8); anchors.left: parent.left; anchors.top: parent.top; anchors.margins: 3; font.pixelSize: 10; color: dark?"#ebecd0":"#779556" }
                            Text { visible: Math.floor(logical/8)===7; text: "abcdefgh"[logical%8]; anchors.right: parent.right; anchors.bottom: parent.bottom; anchors.margins: 3; font.pixelSize: 10; color: dark?"#ebecd0":"#779556" }
                            MouseArea { anchors.fill: parent; onClicked: win.squareClick(parent.sq) }
                        }
                    }
                }
            }
            } Rectangle { Layout.fillHeight: true; Layout.preferredWidth: 290; Layout.minimumWidth: 190; color: "#2c3139"; radius: 8
                ColumnLayout { anchors.fill: parent; anchors.margins: 12; spacing: 8
                    Controls.Label { text: "Move history"; color: "white"; font.bold: true; font.pixelSize: 18 }
                    Controls.TextArea { Layout.fillWidth: true; Layout.fillHeight: true; readOnly: true; wrapMode: Text.Wrap; text: win.historyText; color: "#ddd"; background: Rectangle { color: "transparent" } }
                    RowLayout {
                        Button { caption: "Undo"; onClicked: { Chess.undo(); win.selected=-1; win.refresh() } }
                        Button { caption: "Redo"; onClicked: { Chess.redo(); win.selected=-1; win.refresh() } }
                        Button { caption: "New"; onClicked: { Chess.start(); win.selected=-1; win.refresh() } }
                    }

    Button {
        caption: "Flip board"
        onClicked: win.flipBoard()
    }

                    Controls.Label { text: win.engineText; color: "#aab3c0"; wrapMode: Text.Wrap; Layout.fillWidth: true }
                }
            }
        }
        RowLayout {
            Layout.fillWidth: true
            Controls.Label { text: win.engineGame ? "Playing White against the built-in beginner engine" : "Local game"; color: "#aab3c0"; Layout.fillWidth: true }
            Button { visible: Chess.drawClaim(); caption: "Claim draw"; onClicked: { Chess.claimDraw(); win.refresh() } }
        }
    }
    Controls.Dialog {
        id: promotion
        title: "Promote pawn"
        modal: true
        width: 420
        height: 120
        property int from: -1
        property int target: -1
        standardButtons: Controls.Dialog.Cancel

        // Give the dialog a stable content size. A bare Row used as
        // contentItem can participate in an implicitWidth/availableWidth
        // binding cycle in Qt Quick Controls.
        contentItem: Item {
            implicitWidth: 380
            implicitHeight: 48

            Row {
                anchors.centerIn: parent
                spacing: 8

                Repeater {
                    model: ["q", "r", "b", "n"]
                    delegate: Button {
                        caption: ["Queen", "Rook", "Bishop", "Knight"][index]
                        onClicked: {
                            Chess.move(promotion.from, promotion.target, modelData)
                            promotion.close()
                            win.selected = -1
                            win.refresh()
                            if (win.engineGame && Chess.turn === -1)
                                win.runEngineTurn()
                        }
                    }
                }
            }
        }
    }
    FileDialog { id: savePgnDialog; title: "Export PGN"; selectExisting: false; nameFilters: ["PGN files (*.pgn)","All files (*)"]; onAccepted: {var path=fileUrl.toString();applicationContext.writeTextFile(path,Chess.pgn())} }
    FileDialog { id: loadPgnDialog; title: "Import PGN"; selectExisting: true; nameFilters: ["PGN files (*.pgn)","All files (*)"]; onAccepted: {var path=fileUrl.toString();var data=applicationContext.readTextFile(path);if(Chess.loadPgn(data)){win.selected=-1;win.refresh()}else win.engineText="PGN import failed: move parsing"} }
}
