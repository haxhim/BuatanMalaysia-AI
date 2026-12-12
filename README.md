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

## License

Copyright © 2026 Hex. [MIT License](LICENSE) · [Third-party notices](studio/public/notices.txt)
