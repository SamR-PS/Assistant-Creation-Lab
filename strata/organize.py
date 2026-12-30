"""Local, single-folder organization. No copy/delete fallback."""
import ctypes
import hashlib
import json
import os
import sqlite3
import stat
import sys
import unicodedata
from collections import Counter
from datetime import datetime
from pathlib import Path

GROUPS = {
    'Documents': 'pdf doc docx txt rtf odt pages epub md',
    'Spreadsheets': 'xls xlsx csv numbers ods',
    'Presentations': 'ppt pptx keynote key odp',
    'Pictures': 'jpg jpeg png webp heic gif bmp tiff svg',
    'Videos': 'mov mp4 avi mkv m4v webm',
    'Music': 'wav mp3 flac m4a aac',
    'Archives': 'zip rar 7z tar gz',
}
MEDIA = {'Pictures', 'Videos'}
TYPES = {ext: group for group, extensions in GROUPS.items() for ext in extensions.split()}


def safe_root(path):
    root = Path(path).resolve(strict=True)
    protected = {'windows','program files','program files (x86)','programdata','appdata',
                 'system','library','applications','bin','etc','usr','private','var',
                 'node_modules','recovery','system volume information'}
    if (root == Path.home().resolve() or len(root.parts) < 3 or not root.is_dir()
            or any(p.startswith('.') or p.lower() in protected or p.lower().endswith('.app')
                   for p in root.parts[1:])):
        raise ValueError('Choose a personal folder like Downloads or Desktop.')
    return root


def fingerprint(file):
    s = file.lstat()
    if (not stat.S_ISREG(s.st_mode) or s.st_nlink != 1 or
            getattr(s, 'st_file_attributes', 0) & (2 | 4 | 1024 | 4096)):
        return None
    return [s.st_dev, s.st_ino, s.st_size, s.st_mtime_ns]


def direct(root, relative):
    path = root / relative
    if not path.is_relative_to(root) or '..' in path.parts:
        raise ValueError('Outside selected folder')
    for parent in path.parents:
        if parent == root:
            break
        if parent.is_symlink() or os.path.isjunction(parent) or parent.resolve() != parent:
            raise ValueError('Linked destination')
    return path


def scan(root, dates, rename, rule, duplicates):
    files = []
    for file in root.iterdir():
        group = TYPES.get(file.suffix[1:].lower())
        if not group or file.name.startswith(('.', '~')):
            continue
        info = fingerprint(file)
        if info:
            files.append((file, info, group))
    sizes = Counter(info[2] for _, info, _ in files)
    seen, reserved, rows = {}, set(), []
    for file, info, group in sorted(files, key=lambda item: -item[1][2]):
        stamp = datetime.fromtimestamp(info[3] / 1e9)
        if rule[0] and rule[0].casefold() in file.name.casefold():
            group = rule[1]
        folder = Path(group)
        if dates and group in MEDIA:
            folder /= stamp.strftime('%Y-%m')
        name = file.name
        if rename:
            name = stamp.strftime('%Y-%m-%d ') + ' '.join(name.replace('_', ' ').split())
        target = folder / name
        reason = ''
        try:
            dest = direct(root, target)
            key = unicodedata.normalize('NFC', str(target)).casefold()
            if os.path.lexists(dest) or key in reserved:
                reason = 'Name taken'
            reserved.add(key)
        except (ValueError, OSError, RuntimeError):
            reason = 'Unsafe folder'
        row = dict(source=file.name, target=str(target), info=info, reason=reason, duplicate=False)
        if duplicates and sizes[info[2]] > 1:
            with file.open('rb') as stream:
                digest = hashlib.file_digest(stream, 'sha256').digest()
            other = seen.setdefault(digest, row)
            if other is not row:
                other['duplicate'] = row['duplicate'] = True
        rows.append(row)
    return rows


def exclusive_move(source, target):
    if sys.platform == 'win32':
        os.rename(source, target)  # Windows refuses existing destinations
    elif sys.platform == 'darwin':
        rename = ctypes.CDLL(None, use_errno=True).renamex_np
        if rename(os.fsencode(source), os.fsencode(target), 4):  # RENAME_EXCL
            raise OSError(ctypes.get_errno(), os.strerror(ctypes.get_errno()))
    else:
        raise OSError('Moving requires macOS or Windows.')


class Journal:
    def __init__(self, directory):
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.db = sqlite3.connect(directory / 'history.sqlite')
        self.db.execute('CREATE TABLE IF NOT EXISTS moves (id INTEGER PRIMARY KEY, folder TEXT, batch TEXT, item TEXT)')

    def latest(self, root):
        records = self.db.execute('''SELECT id,item FROM moves WHERE folder=? AND batch=(
            SELECT batch FROM moves WHERE folder=? ORDER BY id DESC LIMIT 1) ORDER BY id DESC''',
            (str(root), str(root)))
        return [(key, json.loads(item)) for key, item in records]

    def apply(self, root, entries, undo=False):
        batch = os.urandom(16).hex()
        errors = []
        for key, row in entries:
            try:
                if safe_root(root) != root:
                    raise ValueError('Folder changed')
                a, b = (direct(root, row[k]) for k in ('source', 'target'))
                if undo:
                    a, b = b, a
                    if not os.path.lexists(a) and fingerprint(b) == row['info']:
                        self.remove(key)
                        continue
                if fingerprint(a) != row['info'] or os.path.lexists(b):
                    raise ValueError('File changed or name taken')
                if not undo:
                    b.parent.mkdir(parents=True, exist_ok=True)
                    direct(root, row['target'])
                    with self.db:
                        key = self.db.execute('INSERT INTO moves(folder,batch,item) VALUES(?,?,?)',
                                              (str(root), batch, json.dumps(row))).lastrowid
                try:
                    exclusive_move(a, b)
                except OSError:
                    if not undo:
                        self.remove(key)
                    raise
                if undo:
                    self.remove(key)
            except (ValueError, OSError, RuntimeError) as error:
                errors.append(f"{row['source']} — {error}")
        return errors

    def remove(self, key):
        with self.db:
            self.db.execute('DELETE FROM moves WHERE id=?', (key,))
