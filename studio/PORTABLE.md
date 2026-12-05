# BuatanMalaysia AI by Hex

## Bahasa Melayu

**Templat saya → Import templat → Import contoh Merlimau** membolehkan anda mencuba penyuntingan pada laman kelas mengaji. Letakkan penuding pada teks atau latar dan klik pensel yang muncul. Seret seksyen untuk mengubah susunan dan simpan suntingan. [Contoh untuk diimport atau dipasang dengan Docker](local-dist/examples/Kelas-Mengaji-Merlimau.zip)

Ekstrak seluruh pakej. Buka Terminal, PowerShell atau Command Prompt dalam folder `compose.yaml`. Untuk memasang dan melancarkan Studio, gunakan arahan untuk komputer anda.

| Komputer | Pasang dan buka | Matikan | Hidupkan semula |
| --- | --- | --- | --- |
| macOS atau Linux | `sh ./install.sh` | `sh ./install.sh off` | `sh ./install.sh start` |
| Windows | `.\install.cmd` | `.\install.cmd off` | `.\install.cmd start` |

Pemasang menyediakan Docker dan Compose pada sistem yang disokong. Ikuti arahan kebenaran, persediaan Docker Desktop atau restart jika diminta, kemudian ulang arahan. Docker menjalankan Node.js dan SQLite dalam kontena. Pilih **Tetapan akaun → Tetapan sistem → Matikan Studio** untuk menghentikan hos melalui pelayar.

Buka port yang dipaparkan. `STUDIO_PORT` dalam `.env` memilih port lain. Docker menyimpan projek, templat dan SQLite dalam volume `studio-state`. Projek baharu di Studio Docker diterbitkan secara lalai dan panel Deploy menunjukkan pautannya. Setiap ZIP aplikasi individu menggunakan port 4174 atau `APP_PORT` yang ditetapkan dalam `.env`.

Dalam projek, **Pangkalan data** menunjukkan jadual, rekod dan akaun pratetap. Paparkan kata laluan awal sekali atau tetapkannya semula. Pilih data terbitan untuk mengubah pengguna langsung. Portal keahlian, SaaS, halaman jualan dan kedai menyediakan tab **Pembayaran CHIP** dalam Deploy.

Di **Tetapan akaun → Tetapan sistem**, nyahaktifkan aplikasi sendiri atau buka kawalan hos menggunakan `docker compose exec studio npm run --silent system:code`. Kod sekali guna sah selama 10 minit. Hos boleh menghentikan Studio dan memulakannya semula dengan `docker compose start studio`.

Jika menggunakan Node.js 24 LTS terus, jalankan

~~~sh
npm start
~~~

Buka [studio dalam Bahasa Melayu](http://127.0.0.1:4173/?lang=ms). Butang **BM / EN** menukar bahasa paparan. Pelajar hanya memerlukan pelayar dan alamat pelayan. Untuk capaian dari komputer lain, tetapkan **HOST** dalam salinan **.env.example** yang dinamakan **.env**. Gunakan alamat HTTPS pelayan institusi semasa mengendalikan akaun pelajar.

Untuk menggunakan AI tanpa log masuk, pilih **Sambungan AI**, pilih penyedia, masukkan kunci API dan pilih **Muatkan model**. Simpan model pilihan. **Uji model** menghantar mesej ringkas yang mungkin dikenakan caj. Buka projek untuk menggunakan sambungan tersebut. Pilihan tersedia untuk OpenAI, DeepSeek, Anthropic (Claude), OpenRouter, Groq, Mistral AI dan API lain yang serasi dengan OpenAI. [Sambungan AI](http://127.0.0.1:4173/?lang=ms#/connections)

Akses tetamu terikat pada kuki pelayar selama 14 hari. Untuk akaun kelas, cipta akaun dari skrin log masuk dan simpan kod pemulihan. Untuk menjadi pentadbir, jalankan arahan berikut pada pelayan dengan alamat e-mel akaun anda.

~~~sh
npm run admin:invite -- pentadbir@example.org
~~~

Terima jemputan melalui pautan yang dicetak. Di bahagian pentadbiran, simpan sambungan penyedia AI, kunci API, model yang dibenarkan dan kuota pengguna. Pelajar menerima tetapan ini melalui jemputan institusi. Projek, kelas dan penyerahan disimpan dalam folder **data**. Simpan salinan sandaran folder itu semasa pelayan dihentikan.

Dalam **Projek saya → ⋯**, pilih **Simpan sebagai templat** atau **Eksport templat**. Rakan boleh mengimport ZIP itu atau ZIP laman statik sendiri melalui **Templat → Templat saya → Import templat**. Setiap eksport membawa sumber, media, pangkalan data benih, skema dan panduan ejen. Data langsung dan kunci API kekal pada hos asal. [Templat saya](http://127.0.0.1:4173/?lang=ms#/templates/mine)

Pilih salah satu daripada enam templat dalam katalog. Dalam pembina, gunakan **Deploy → Deploy projek** untuk mendapatkan pautan dengan pangkalan data sendiri. **Data aplikasi** memaparkan pesanan dan pertanyaan. Untuk menerima bayaran keahlian, SaaS, buku nota atau kedai, masukkan Brand ID dan kunci pedagang dalam **Pembayaran CHIP**, kemudian tetapkan alamat HTTPS awam untuk panggilan balik. **Muat turun pakej aplikasi** menyediakan pelayan dan SQLite bagi aplikasi yang boleh dijalankan sendiri dengan **npm start**. [Templat dalam Bahasa Melayu](http://127.0.0.1:4173/?lang=ms#/templates)

## English

**Kemas kini / Updates** · Dalam **Tetapan akaun → Tetapan sistem**, semak versi terkini dan sahkan **Kemas kini** sebagai pemilik hos. In **Account settings → System settings → Studio updates**, an operator can install the latest verified release and reopen the same URL. Projects and credentials stay on this host. [Official GitHub releases](https://github.com/haxhim/BuatanMalaysia-AI/releases)

Extract the entire ZIP and open Terminal, PowerShell or Command Prompt beside `compose.yaml`. Run `sh ./install.sh` on macOS or Linux, or `.\install.cmd` on Windows. The installer checks Docker and Compose, sets them up on supported systems, and prints the local URL. Follow the host's administrator, Docker Desktop or WSL setup prompts. Add `off` to the command to stop, `start` to resume or `status` to see the address. The Docker volume keeps your projects and credentials across restarts. [Docker Desktop installation](https://docs.docker.com/desktop/setup/install/)

Extract the folder on a host with Docker and Compose. Run `docker compose up --build -d --wait` beside `compose.yaml`. The Studio uses the `studio-state` volume and port 4173. `docker compose port studio 4173` reports the binding. New Docker projects deploy by default. Set `STUDIO_PORT` in `.env` to change the host port. A standalone project ZIP uses port 4174 and `APP_PORT`. Alternatively, install Node.js 24 and run `npm start`. Open [the studio in English](http://127.0.0.1:4173/?lang=en). The browser interface, fonts and server dependencies are bundled in this package. Clients can use the same hosted address from macOS, Windows, or Linux.

For personal projects, open **AI connections**, choose your provider, enter your API key and select **Load models**. Save your model and choose **Test model** to send a short billable test. You can switch providers inside the builder. A custom OpenAI-compatible endpoint requires its origin in **PROVIDER_ORIGINS** and a server restart. Keys are encrypted on the host and personal usage is billed by the provider. Guest access lasts for the 14-day browser session. [Open AI connections](http://127.0.0.1:4173/?lang=en#/connections)

Open a project’s **Database** panel to browse its schema, manage records and reveal its preset login once. Rotate passwords for other sessions to sign in again. The System (SaaS) template provides separate user and admin accounts. Configure CHIP under Deploy for membership passes, SaaS passes, sales and store checkout.

Use **Account settings → System settings** to deactivate your apps. Generate a single-use host code with `docker compose exec studio npm run --silent system:code` to stop the installation or deactivate all hosted apps. Restart it using `docker compose start studio`. A direct Node host uses `npm run --silent system:code` and `npm start`.

For classroom work, register an account and save its recovery code. To set up an administrator, run **npm run admin:invite -- admin@example.org** with the account’s email and accept the printed invitation. Configure the provider, permitted model IDs, and usage allowance in Administration. Project editing, previews, ZIP export, and coursework are available before AI setup.

The catalog contains Blank project, Membership portal, Corporate website, Sales landing page, E-commerce store and System (SaaS). Use **Deploy → Deploy project** to publish a version with persistent storage on this host. Use **My projects → ⋯ → Save as template** to capture an editable snapshot, or **Export template** to share a ZIP. **Templates → My templates → Import template** accepts Studio ZIPs and static site ZIPs with an `index.html`. For a separate installation, **Download deployable app**, extract and run the same Docker command. The app starts with its exported seed, schema, source and local media. Read `AGENTS.md` in that ZIP for its feature map and verification steps. Configure the store’s CHIP account in **Deploy → CHIP payments** and use a public HTTPS callback address. [Open templates](http://127.0.0.1:4173/?lang=en#/templates)

In the builder, hover over a heading or photo and click its pencil. On touchscreens, long-press the element. Drag a section to reorder it and save the draft. Publish the latest revision to update the live site. For a working example, open **My templates → Import template → Import Merlimau example**. [Download the two-page example](local-dist/examples/Kelas-Mengaji-Merlimau.zip)

For a shared deployment, copy **.env.example** to **.env**, set the listening interface and browser-facing **PUBLIC_ORIGIN**, and serve the studio behind HTTPS. Back up the **data** directory including its provider-encryption key. The application reads that directory again on the next start.

[Verification and screenshots](docs/VERIFICATION.md) · [Third-party notices](local-dist/notices.txt)


## Akaun aplikasi / Application accounts

Dalam projek Studio, buka ikon pangkalan data di navigasi kiri dan pilih Pratonton atau data langsung. Bagi projek yang mempunyai halaman log masuk, paparkan kata laluan awal sekali atau tetapkan kata laluan baharu. Gunakan jadual pengguna untuk menambah, menyunting atau memadam akaun. Setiap pemasangan kendiri menjana akaun contoh sendiri.

In a standalone app’s folder, use the running container to inspect its own login slots and reveal a generated credential. Select `--slot admin` or `--slot user` for a two-role application. The initial password can be revealed once. `rotate-preset` generates a replacement. Direct Node installations can run the same npm commands from the extracted app folder after startup.

~~~sh
docker compose exec app npm run members -- presets
docker compose exec app npm run members -- preset
docker compose exec app npm run members -- help
~~~
