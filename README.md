# Ultimate Auto Typer

A lightweight Windows desktop utility built with Electron that simulates keyboard typing from pasted text or code snippets using a global hotkey (`F9`).

> [!IMPORTANT]
> **Intended Use & Responsible Use Notice**
>
> This tool is provided strictly for **legitimate, authorized, and productive purposes only**, such as:
> - Accessibility assistance and reducing repetitive strain
> - Typing into environments where clipboard paste is disabled for legitimate testing or demos
> - Live coding demonstrations, tutorials, and educational presentations
> - Personal productivity and automated QA/UI testing on systems you own or have explicit permission to test
>
> **Do not** use this software to cheat in exams or coding assessments, bypass platform rules or Terms of Service, automate unauthorized access, or disrupt other users or systems. Users are solely responsible for ensuring their use complies with all applicable laws, policies, and terms of service.

---

## Features

- **Global Hotkey (`F9`)**: Start or stop typing from anywhere while your cursor is placed in the target window.
- **Indentation-Aware Typing**: Clears automatic editor indentation after each newline (`0`, `Shift+Home` x2, `Backspace`) and types the exact leading spaces from the source line (converting tabs to 4 spaces) to prevent misalignment in Python and bracketed languages.
- **Special Character Escaping**: Properly escapes Windows Forms `SendKeys` special characters (`+`, `^`, `%`, `~`, `(`, `)`, `[`, `]`, `{`, `}`).
- **Clean Desktop UI**: Simple editor with live line/character count, one-click Paste/Clear buttons, status badges, and automatic draft persistence via `localStorage`.
- **Tab Key Support**: Pressing `Tab` inside the input box inserts 4 spaces.

## Tech Stack

- **Desktop Shell**: Electron (Windows)
- **Typing Engine**: PowerShell + `System.Windows.Forms.SendKeys`
- **Frontend**: HTML, CSS, JavaScript

## Project Structure

```text
Auto_Typer/
├── app-src/
│   ├── dist/
│   │   ├── app.js
│   │   ├── favicon.svg
│   │   ├── icons.svg
│   │   ├── index.html
│   │   └── styles.css
│   ├── electron/
│   │   ├── main.js
│   │   └── preload.js
│   └── package.json
├── .gitignore
└── README.md
```

## Requirements

- **OS**: Windows 10 / 11 (relies on PowerShell and `System.Windows.Forms.SendKeys`)
- **Runtime (for development/building)**: Node.js and npm

## Usage

1. Launch **Ultimate Auto Typer**.
2. Paste or type your text/code into the **Code Input** box.
3. Click inside the target editor or text field where you want the text typed.
4. Press **`F9`** to start typing.
5. Press **`F9`** again (or click **Stop Typing (F9)**) at any time to stop immediately.

## Development & Building

From the `app-src/` directory:

```bash
cd app-src
npm install
```

Since `electron` and `electron-builder` are configured for Electron `35.0.0` (Windows NSIS installer output to `../release`), you can run or package the app with Electron / `electron-builder` installed globally or as dev dependencies:

```bash
npx electron@35.0.0 .
```

To build the Windows installer into `release/`:

```bash
npx electron-builder --win
```

> **Note:** Compiled binaries (`release/`, `win-unpacked/`, `*.exe`) and `node_modules/` are excluded from Git via `.gitignore` because they exceed GitHub's file size limits. You can upload built installers under **GitHub Releases** if needed.

## Safety & Limitations

- Because typing uses `SendKeys`, avoid switching windows or pressing modifier keys (`Ctrl`, `Alt`, `Shift`) while typing is active.
- Always test on a scratch editor first to confirm indentation and characters match your expectations.
- The tool runs locally and does not send your text anywhere over the network.

## Disclaimer

This software is provided **"as is"**, without warranty of any kind. The author is not responsible for any misuse, academic or policy violations, data loss, or unintended actions caused by running this tool. Use it responsibly and only where permitted.
