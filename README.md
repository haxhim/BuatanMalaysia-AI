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

When Studio is ready, open the address printed in the terminal. It is usually [http://127.0.0.1:4173](http://127.0.0.1:4173/). Choose a template to create your first project. To edit with AI, open **AI connections**. Choose **Continue with ChatGPT** to use an eligible ChatGPT plan, or add a provider API key.

## Use your ChatGPT subscription

Open [AI connections](http://127.0.0.1:4173/?lang=en#/connections) at your local Studio port. Choose **Continue with ChatGPT**, sign in on OpenAI’s page and allow Studio to use your plan. Studio selects an available model automatically. You can change it under **Choose model**. This links AI usage to your personal workspace. Your Studio login stays separate.

When you send an instruction, Studio shares the project source, recent project conversation for this connection, attachments and instruction with OpenAI. Eligible requests, including **Test model**, use your ChatGPT allowance or credits. You can [manage usage and limits](https://chatgpt.com/settings/usage). Studio never retries a failed plan request with a paid API key. Select **Sign out of ChatGPT** to end the session or **Remove** to forget the account locally.

This option uses OpenAI’s [open-source sign-in flow](https://developers.openai.com/siwc/token-sharing-open-source) on local Node and Docker installations at `http://127.0.0.1`. Use the printed port. Classroom assignments keep their institution’s connection. For a paid or remotely hosted integration, [contact OpenAI](https://openai.com/form/sign-in-with-chatgpt-interest/) before enabling plan usage.

## Open Buma AI again

Interactive setup adds a **Buma AI** shortcut after Studio is ready. Double-click it to see Buma in your default browser while Docker and Studio start. The page opens the verified local address automatically, reusing the existing container and data. You can close the tab without stopping Studio. On this computer, choose **Account settings → System settings → Turn off Studio**, then confirm or cancel. Any local Studio session, including a guest session, can do this. Turning off Studio stops hosted apps and active AI requests for everyone. Saved projects and deployment settings remain available after restart.

| System | Where to find Buma AI | Add a shortcut to an existing installation |
| --- | --- | --- |
| macOS | Desktop, as a small app with the Buma icon | `sh ./install.sh shortcut` |
| Windows | Desktop | `.\install.cmd shortcut` |
| Linux | Applications menu and the desktop when available | `sh ./install.sh shortcut` |

Keep your Studio folder in place. If you move it, remove the old shortcut and run the command in the new folder. Existing shortcuts are left untouched. On Linux the desktop may ask you to allow launching. Docker must be accessible to your signed-in user. If administrator permission is needed, run the start command in a terminal. Set `BMAI_NO_SHORTCUT=1` before installation to skip shortcut creation. Headless, remote and terminal-only installations also skip it.

## Add a module in Studio

Open **Resources → Integrations** (**Sumber → Integrasi**) and choose **Add module → Install module**. The [Buma Marketplace](https://github.com/haxhim/Buma-Marketplace/tree/main/modules) loads automatically. Each module appears in the sidebar with its own dashboard, ten interactive AI starter projects and ten practice activities. Every project and activity is available in Malay and English. You can use all four at once.

| Module | On the dashboard | Example project |
| --- | --- | --- |
| Buma Kids | Paint a symmetrical wau bulan, fly it over the fields and save a postcard. | Plan a family picnic on a RM30 budget. |
| Buma Teens | Draw batik patterns, animate a poster and export your designs. | Plan and shoot a 30-second film. |
| Buma Uni | Move a campus bus departure and compare passenger wait times. Keep a final-year project log. | Rehearse an internship interview. |
| Buma Business | Track sales, refunds and expenses. Schedule marketing content. | Compare two campaigns for a kuih shop. |

Start on **Build with AI**. Try a working project, choose **Build features** for code changes or **Ask Buma** for guidance and open the AI workspace. Your first message is an editable draft. Connect a provider and press **Send instruction**. Review the proposed files and use **Apply changes** to update the preview. You can keep asking for changes, edit code yourself, and publish a saved revision with **Deploy**.

Choose **Buma AI** in AI connections to use a Buma key with `https://platform.buma-ai.com/v1`. Load your available models or enter an enabled model ID such as `bm-balanced`. Other configured providers also work. The provider receives the project source, message, attachments and relevant conversation history when you send. Include only information you intend to share. Business and Uni can copy a visible summary into a draft on request. Dashboard records are never automatically attached.

Open **Activities** to try an activity. Mark it complete to save progress, or select **Build with AI** to open the activity source with a suggested message. Select **Deploy this project when created** to publish on your Studio host. The generated project uses the language selected at creation. Your private dashboard records stay separate. Each activity starts fresh when you reload it.

Choose **Add from GitHub or file** for a public repository or a local `buma.json`. Review the source and contents before installation. Only validated module data is imported. Studio supplies the interactive tools and never executes code downloaded from a module repository. Once installed, the dashboard and project templates work without GitHub. Use **Installed** to disable a module without losing its data. Removing a module deletes its dashboard and progress, while projects and published apps remain independent.

## License

Copyright © 2026 Hex. [MIT License](LICENSE) · [Third-party notices](studio/public/notices.txt)
