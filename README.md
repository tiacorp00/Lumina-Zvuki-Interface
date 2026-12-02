# Lumina-Zvuki-Interface

Lumina-Zvuki — GUI interface for the original [Lumina SFX library](https://github.com/LuminaBench/lumina-sfx).

This program is only a front-end. The sound library is not included and must be cloned or downloaded separately from [LuminaBench/lumina-sfx](https://github.com/LuminaBench/lumina-sfx). In Settings, set the path to that folder. If Git is installed, you can also use the **Download lumina-sfx** button there.

## Requirements

- Windows
- [Node.js](https://nodejs.org/) 22.12 or newer (LTS)

## How to run

1. Install Node.js if needed.
2. Clone this repository, or download the ZIP and unzip it.
3. Run `Start.bat`. The program opens in the browser at http://localhost:8780
4. In Settings, select the lumina-sfx folder (it must contain `catalog.json`, `recipes`, and `engine`) and a folder for saved WAV files.
5. Type a word in the search box and press Play.

Keep the console window open while you work. Close it, or press Quit, to shut the program down.

## Screenshots

Settings: set the path to your lumina-sfx folder and a folder for saved WAV files.

![Settings](docs/screenshots/settings.png)

Search the library and play a sound.

![Sound list](docs/screenshots/sound-list.png)

## License

This program (the window, search, and dictionary) is made by TIA Corporation Global Technology Systems.

The sounds and the library code belong to LuminaBench. See the terms in the original repository: [LuminaBench/lumina-sfx](https://github.com/LuminaBench/lumina-sfx).

- lumina-sfx code and documentation: MIT
- sounds: Lumina Open Game Audio License 1.0

You may use the sounds in games, apps, and videos, including commercial ones, with no credit required. You may not redistribute the library itself as a competing sound pack, sample library, training dataset, or agent skill.

© 2026 TIA Corporation Global Technology Systems — Toporov Igor Aleksandrovich, tiacorp00@gmail.com
