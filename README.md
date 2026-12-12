<p align="center">
  <img src="studio/public/brand/mascot-3d.png" width="192" height="192" alt="The BuatanMalaysia AI robot waving">
</p>

<h1 align="center">Buma AI Studio · Buatan Malaysia AI</h1>

Build and edit websites in your browser, in English or Malay. Your projects and their databases stay on your laptop.

## What you need

A Mac, Windows or Linux laptop, Git, a web browser and an internet connection for setup. Studio uses Docker and Docker Compose. The installer sets them up on supported systems. Node.js and SQLite are included.

## Install on your computer

Clone the official Studio repository from Terminal or PowerShell.

~~~sh
git clone https://github.com/haxhim/BuatanMalaysia-AI.git
cd BuatanMalaysia-AI
~~~

If you already have a checkout, open that folder. Run the install command below for your operating system. Buma shows progress in your browser during interactive setup. Leave the terminal open for Docker prompts. On Windows, run the command again after a requested restart. Set `BMAI_NO_BROWSER=1` to use terminal output only.

| Laptop | Install | Stop | Start again |
| --- | --- | --- | --- |
| Mac or Linux | `sh ./install.sh` | `sh ./install.sh off` | `sh ./install.sh start` |
| Windows | `.\install.cmd` | `.\install.cmd off` | `.\install.cmd start` |

When Studio is ready, open the address printed in the terminal. It is usually [http://127.0.0.1:4173](http://127.0.0.1:4173/). Choose a template to create your first project. To edit with AI, add your provider key under **AI connections**.

## Open Buma AI again

Interactive setup adds a **Buma AI** shortcut after Studio is ready. Double-click it to see Buma in your default browser while Docker and Studio start. The page opens the verified local address automatically, reusing the existing container and data. You can close the tab without stopping Studio. Use the stop command above to shut it down.

| System | Where to find Buma AI | Add a shortcut to an existing installation |
| --- | --- | --- |
| macOS | Desktop, as a small app with the Buma icon | `sh ./install.sh shortcut` |
| Windows | Desktop | `.\install.cmd shortcut` |
| Linux | Applications menu and the desktop when available | `sh ./install.sh shortcut` |

Keep your Studio folder in place. If you move it, remove the old shortcut and run the command in the new folder. Existing shortcuts are left untouched. On Linux the desktop may ask you to allow launching. Docker must be accessible to your signed-in user. If administrator permission is needed, run the start command in a terminal. Set `BMAI_NO_SHORTCUT=1` before installation to skip shortcut creation. Headless, remote and terminal-only installations also skip it.

## License

Copyright © 2026 Hex. [MIT License](LICENSE) · [Third-party notices](studio/public/notices.txt)
