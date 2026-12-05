<p align="center">
  <img src="studio/public/brand/mascot-3d.png" width="192" height="192" alt="The BuatanMalaysia AI robot waving">
</p>

<h1 align="center">BuatanMalaysia AI by Hex</h1>

Build and edit websites in your browser, in English or Malay. Your projects and their databases stay on your laptop.

## What you need

A Mac, Windows or Linux laptop, a web browser and an internet connection for setup. Studio uses Docker and Docker Compose. The installer sets them up on supported systems. Node.js and SQLite are included.

## Install on your computer

1. [Download the Studio ZIP](https://github.com/haxhim/BuatanMalaysia-AI/releases/latest/download/BuatanMalaysia-AI.zip), extract it and open the **BuatanMalaysia-AI** folder.
2. Open a terminal in that folder. On Windows, type `cmd` in the folder’s address bar and press Enter. On Mac or Linux, open Terminal, type `cd` followed by a space, drag the folder into Terminal and press Enter.
3. Run the **Install** command for your laptop. Follow any Docker setup prompts. If Windows asks you to restart, run the same command after restarting.

| Laptop | Install | Stop | Start again |
| --- | --- | --- | --- |
| Mac or Linux | `sh ./install.sh` | `sh ./install.sh off` | `sh ./install.sh start` |
| Windows | `.\install.cmd` | `.\install.cmd off` | `.\install.cmd start` |

When Studio is ready, open the address printed in the terminal. It is usually [http://127.0.0.1:4173](http://127.0.0.1:4173/). Choose a template to create your first project. To edit with AI, add your provider key under **AI connections**.

## License

Copyright © 2026 Hex. [MIT License](LICENSE) · [Third-party notices](studio/public/notices.txt)
