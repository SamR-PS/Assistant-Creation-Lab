import sys
from pathlib import Path
from PySide6.QtCore import Qt, QStandardPaths, QThread, Signal
from PySide6.QtWidgets import (QApplication, QWidget, QVBoxLayout, QHBoxLayout,
    QLabel, QPushButton, QCheckBox, QTableWidget, QTableWidgetItem, QFileDialog,
    QLineEdit, QComboBox, QMessageBox, QHeaderView, QAbstractItemView,
    QStyledItemDelegate)
from organize import Journal, safe_root, scan


class Scan(QThread):
    result = Signal(object)

    def run(self):
        try:
            self.result.emit(scan(*self.options))
        except Exception as error:
            self.result.emit(error)


class Strata(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle('Strata by Aster')
        self.resize(940, 650)
        self.journal = Journal(Path(QStandardPaths.writableLocation(
            QStandardPaths.StandardLocation.AppLocalDataLocation)))
        self.root = None
        self.rows = []
        self.destinations = ['Documents','Spreadsheets','Presentations','Pictures','Videos','Music','Archives','School','Work','Personal']
        layout = QVBoxLayout(self)
        layout.setContentsMargins(28, 26, 28, 26)
        layout.setSpacing(16)

        def bar():
            line = QHBoxLayout()
            layout.addLayout(line)
            return line

        def button(line, text, action, primary=False):
            b = QPushButton(text)
            b.clicked.connect(action)
            if primary:
                b.setObjectName('primary')
            line.addWidget(b)
            return b

        head = bar()
        head.addWidget(QLabel('<span style="font-size:26pt"><b>Strata</b></span>   by Aster'))
        head.addStretch()
        button(head, 'Choose folder', self.choose, True)
        self.path = QLabel('Choose Desktop, Downloads or another personal folder to start.')
        self.path.setTextFormat(Qt.TextFormat.PlainText)
        self.path.setWordWrap(True)
        layout.addWidget(self.path)
        options = bar()
        self.dates = QCheckBox('Media by month')
        self.rename = QCheckBox('Add date to names')
        self.dupes = QCheckBox('Check duplicates')
        for box in (self.dates, self.rename, self.dupes):
            options.addWidget(box)
            box.toggled.connect(self.clear)
        options.addStretch()
        button(options, 'Scan again', self.start)
        rules = bar()
        rules.addWidget(QLabel('If a filename contains'))
        self.keyword = QLineEdit()
        self.keyword.setPlaceholderText('Optional keyword, e.g. biology')
        rules.addWidget(self.keyword)
        rules.addWidget(QLabel('move it to'))
        self.group = QComboBox()
        self.group.addItems(['School', 'Work', 'Personal'])
        rules.addWidget(self.group)
        self.keyword.textChanged.connect(self.clear)
        self.group.currentIndexChanged.connect(self.clear)
        self.status = QLabel()
        layout.addWidget(self.status)
        self.table = QTableWidget(0, 4)
        self.table.setHorizontalHeaderLabels(['File', 'Size', 'Proposed destination · double-click to edit', 'Review'])
        self.table.setItemDelegateForColumn(2, DestinationDelegate(self.destinations, self.table))
        self.table.verticalHeader().hide()
        self.table.verticalHeader().setDefaultSectionSize(38)
        self.table.setEditTriggers(QAbstractItemView.EditTrigger.NoEditTriggers)
        for col in (0, 2):
            self.table.horizontalHeader().setSectionResizeMode(col, QHeaderView.ResizeMode.Stretch)
        self.table.itemChanged.connect(self.changed)
        self.table.cellDoubleClicked.connect(self.edit_destination)
        layout.addWidget(self.table)
        layout.addWidget(QLabel('Double-click a destination to change it. Loose files only · Dates use last modification · Duplicate copies are never deleted'))
        bottom = bar()
        button(bottom, 'Select all', lambda: self.select(True))
        button(bottom, 'Clear', lambda: self.select(False))
        bottom.addStretch()
        self.undo = button(bottom, 'Undo last batch', lambda: self.apply(True))
        self.move = button(bottom, 'Organize', lambda: self.apply(False), True)
        self.clear()
        self.setStyleSheet("""
          QWidget {font-size:14px}
          QPushButton,QComboBox,QLineEdit {padding:9px 14px;border:1px solid #8790a5;border-radius:12px}
          QPushButton:hover {background:rgba(100,140,240,45)}
          QPushButton#primary {background:#395dd7;color:white;border:none;font-weight:bold}
          QPushButton#primary:disabled {background:#878fa5}
          QPushButton:pressed {background:#5576bf}
          QTableWidget {border:1px solid #8893ab;border-radius:14px;padding:6px;gridline-color:#8d97ae55}
          QHeaderView::section {padding:9px;border:none;background:#30416c;color:white}
        """)

    def choose(self):
        path = QFileDialog.getExistingDirectory(self, 'Select a personal folder')
        if path:
            try:
                self.root = safe_root(path)
            except (ValueError, OSError) as error:
                QMessageBox.warning(self, 'Folder unavailable', str(error))
                return
            self.path.setText(str(self.root))
            self.start()

    def clear(self):
        self.rows = []
        self.table.setRowCount(0)
        self.move.setEnabled(False)
        self.undo.setEnabled(bool(self.root and self.journal.latest(self.root)))
        self.status.setText('Scan again to preview changes.' if self.root else 'Your files stay on this computer.')

    def start(self):
        if not self.root:
            return self.choose()
        self.clear()
        self.status.setText('Scanning…')
        self.setEnabled(False)
        self.worker = Scan(self)
        self.worker.options = (self.root, self.dates.isChecked(), self.rename.isChecked(),
                               (self.keyword.text().strip(), self.group.currentText()), self.dupes.isChecked())
        self.worker.result.connect(self.show_rows)
        self.worker.start()

    def closeEvent(self, event):
        if hasattr(self, 'worker') and self.worker.isRunning():
            event.ignore()
        else:
            event.accept()

    def show_rows(self, rows):
        self.setEnabled(True)
        if isinstance(rows, Exception):
            self.status.setText(str(rows))
            return
        self.rows = rows
        self.table.blockSignals(True)
        self.table.setRowCount(len(rows))
        for i, row in enumerate(rows):
            note = row['reason'] or ('Duplicate' if row['duplicate'] else '')
            for col, value in enumerate((row['source'], f"{row['info'][2]/1048576:.2f} MB", row['target'], note)):
                item = QTableWidgetItem(value)
                item.setToolTip(value)
                if col == 0 and not row['reason']:
                    item.setCheckState(Qt.CheckState.Unchecked if note else Qt.CheckState.Checked)
                self.table.setItem(i, col, item)
            if row['reason']:
                self.table.item(i, 2).setFlags(self.table.item(i, 2).flags() & ~Qt.ItemFlag.ItemIsEditable)
        self.table.blockSignals(False)
        self.total()

    def select(self, checked):
        self.table.blockSignals(True)
        for i, row in enumerate(self.rows):
            if not row['reason']:
                self.table.item(i, 0).setCheckState(Qt.CheckState.Checked if checked else Qt.CheckState.Unchecked)
        self.table.blockSignals(False)
        self.total()

    def changed(self, item):
        if item.column() == 2 and 0 <= item.row() < len(self.rows):
            row = self.rows[item.row()]
            row['target'] = item.text()
            row['reason'] = self.destination_error(row)
            self.table.blockSignals(True)
            self.table.item(item.row(), 3).setText(row['reason'] or ('Duplicate' if row['duplicate'] else ''))
            self.table.blockSignals(False)
        self.total()

    def edit_destination(self, row, column):
        if column == 2 and self.table.item(row, 2).flags() & Qt.ItemFlag.ItemIsEditable:
            self.table.editItem(self.table.item(row, 2))

    def destination_error(self, row):
        from organize import direct
        try:
            target = direct(self.root, row['target'])
            if target == self.root or not target.is_relative_to(self.root):
                return 'Choose a folder inside this selection'
            if target.exists() or not row['target'].strip():
                return 'Name taken or empty'
            if '..' in Path(row['target']).parts or '\\' in row['target']:
                return 'Unsafe destination'
            return ''
        except (ValueError, OSError, RuntimeError):
            return 'Unsafe destination'

    def total(self):
        self.selected = [(None, row) for i, row in enumerate(self.rows) if not row['reason']
                         and self.table.item(i, 0).checkState() == Qt.CheckState.Checked]
        size = sum(row['info'][2] for row in self.rows)
        self.status.setText(f'{len(self.rows)} supported files  ·  {size/1048576:.1f} MB  ·  Largest first')
        self.move.setText(f'Organize ({len(self.selected)})')
        self.move.setEnabled(bool(self.selected))

    def apply(self, undo):
        entries = self.journal.latest(self.root) if undo else self.selected
        action = 'Restore' if undo else 'Move'
        prompt = QMessageBox(self)
        prompt.setWindowTitle('Confirm changes')
        prompt.setText(f'{action} {len(entries)} files inside the selected folder?')
        prompt.setDetailedText('\n'.join(r['source'] for _, r in entries))
        prompt.setStandardButtons(QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.Cancel)
        prompt.setDefaultButton(QMessageBox.StandardButton.Cancel)
        if prompt.exec() != QMessageBox.StandardButton.Yes:
            return
        errors = self.journal.apply(self.root, entries, undo)
        QMessageBox.information(self, 'Strata', f'{len(entries)-len(errors)} completed · {len(errors)} skipped\n'
                                + '\n'.join(errors[:6]))
        self.start()


class DestinationDelegate(QStyledItemDelegate):
    def __init__(self, destinations, parent=None):
        super().__init__(parent)
        self.destinations = destinations

    def createEditor(self, parent, option, index):
        editor = QComboBox(parent)
        editor.setEditable(True)
        editor.addItems(self.destinations)
        editor.setInsertPolicy(QComboBox.InsertPolicy.NoInsert)
        editor.setPlaceholderText('Type a folder/name inside selected folder')
        return editor

    def setEditorData(self, editor, index):
        current = index.data() or ''
        filename = Path(current).name
        for folder in self.destinations:
            choice = str(Path(folder) / filename)
            if editor.findText(choice) < 0:
                editor.addItem(choice)
        editor.setCurrentText(current)

    def setModelData(self, editor, model, index):
        model.setData(index, editor.currentText().strip())


app = QApplication(sys.argv)
app.setApplicationName('Strata')
window = Strata()
window.show()
sys.exit(app.exec())
