# Strata by Aster

A local desktop organizer for Windows and macOS. Start with a folder of copies.

## Open from Aster

The Aster project card opens the browser version at `/strata`. It uses the browser's local folder picker and works in Chrome or Edge on desktop. Choose a source folder, then sort loose files into category folders there or choose/create an output folder inside it. The browser version does not upload file contents. Its Undo button is available for the latest batch while the page stays open. Mobile Safari and browsers without the File System Access API cannot move local folders from a webpage; use a desktop build there instead.

## Download a build

Open [Strata desktop builds](https://github.com/SamR-PS/Assistant-Creation-Lab/actions/workflows/strata.yml) while signed in to GitHub. Choose a completed run and scroll to Artifacts. Choose windows-latest for Windows x64, macos-latest for Apple silicon or macos-15-intel for Intel Macs. Artifacts expire. Extract the download and the inner Strata.zip. Open Strata.app on Mac or Strata.exe inside the extracted Windows folder. Keep its support files together. Builds are unsigned and your system may block them.

## Run from source

Download [the source ZIP](https://github.com/SamR-PS/Assistant-Creation-Lab/archive/refs/heads/main.zip), extract it and open a terminal in the strata folder. Install Python 3.12 first.

macOS

    python3.12 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    .venv/bin/python main.py

Windows PowerShell

    py -3.12 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe main.py

## Organize

1. Choose a personal folder. Only loose files of recognized types appear. Subfolders, hidden files, hard links, programs and unsupported formats stay in place.
2. Optionally group photos and videos by modification month, add dates to names or route names containing a keyword to School, Work or Personal. Choose Scan again after changing options.
3. Check duplicates reads matching-size files locally and flags matching SHA-256 hashes. Both copies start unchecked. Select all includes duplicates.
4. Review destinations and uncheck anything you want to leave alone. Organize previews the count before confirmation. Changed files and conflicts are skipped. Avoid moving active project files or using folders being changed by other programs.
5. Select the same folder and choose Undo last batch to restore unchanged files. Empty folders remain. The local SQLite history stores paths and metadata in the user application data directory. Keep backups. Undo is not a backup.

Strata never uploads your files. Your own iCloud or OneDrive settings can sync changes in synced folders.
