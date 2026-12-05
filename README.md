# BuatanMalaysia AI by Hex

BuatanMalaysia AI ialah Studio dalam pelayar untuk membina dan menerbitkan aplikasi. Pilih **BM** atau **EN**, buka projek sebagai tetamu dan tambah kunci OpenAI, DeepSeek, Anthropic (Claude), OpenRouter, Groq, Mistral atau penyedia serasi OpenAI melalui **Sambungan AI**. Pelayan mengurus sambungan AI dan SQLite. Komputer pengguna hanya memerlukan pelayar.

**English** · [Install on your computer](#install-on-your-computer) · [English user guide](studio/README.md)

## Muat turun dan pasang

1. Di **Releases**, muat turun **BuatanMalaysia-AI.zip** dan ekstrak semuanya. Untuk mendapatkan kod sumber sekali, klik **Code → Download ZIP** pada repositori. Kedua-duanya menyediakan pemasang yang sama. [Muat turun keluaran terkini](https://github.com/haxhim/BuatanMalaysia-AI/releases/latest/download/BuatanMalaysia-AI.zip) · [Repositori rasmi](https://github.com/haxhim/BuatanMalaysia-AI) · [Pakej dalam repositori](BuatanMalaysia-AI.zip)
2. Buka Terminal, PowerShell atau Command Prompt dalam folder yang mengandungi `install.sh`, `install.cmd` dan `compose.yaml`.
3. Jalankan **satu** arahan mengikut komputer anda.

| Komputer | Pasang dan jalankan Studio |
| --- | --- |
| macOS atau Linux | `sh ./install.sh` |
| Windows PowerShell atau Command Prompt | `.\install.cmd` |

Jika Git sudah dipasang, anda boleh memuat turun dari terminal. Selepas dua arahan ini, jalankan arahan pemasangan untuk komputer anda dalam jadual di atas.

```sh
git clone https://github.com/haxhim/BuatanMalaysia-AI.git
cd BuatanMalaysia-AI
```

Pemasang **BuatanMalaysia AI by Hex** menyemak Docker dan Compose, menyediakan kebergantungan yang diperlukan pada sistem yang disokong, kemudian membina dan memulakan Studio. Pemasangan pertama memerlukan internet. Benarkan permintaan pentadbir dan lengkapkan persediaan Docker Desktop jika dipaparkan. Jika Windows meminta restart untuk WSL 2, hidupkan semula komputer dan ulang arahan yang sama. Node.js dan SQLite disediakan dalam kontena.

Buka URL yang dicetak apabila Studio sedia. Lalainya ialah **http://127.0.0.1:4173**. Jika port itu sudah digunakan, tambah `STUDIO_PORT=4183` dalam fail `.env` di sebelah `compose.yaml`, kemudian jalankan pemasang semula. Projek yang diterbitkan memaparkan URL masing-masing dalam panel **Deploy**. [Buka Studio dalam BM](http://127.0.0.1:4173/?lang=ms)

## Hidupkan dan matikan Studio

Jalankan arahan dari folder pemasangan yang sama. `off` menghentikan Studio serta laman yang dihoskannya. Projek, tetapan dan pangkalan data disimpan dalam volume Docker `studio-state`.

| Tindakan / Action | macOS atau Linux | Windows |
| --- | --- | --- |
| Hidupkan / Start | `sh ./install.sh start` | `.\install.cmd start` |
| Matikan / Turn off | `sh ./install.sh off` | `.\install.cmd off` |
| Mulakan semula / Restart | `sh ./install.sh restart` | `.\install.cmd restart` |
| Semak status dan URL / Status | `sh ./install.sh status` | `.\install.cmd status` |
| Lihat log / Logs | `sh ./install.sh logs` | `.\install.cmd logs` |

Dalam pelayar, buka **Tetapan akaun → Tetapan sistem → Matikan Studio**. Jika kawalan hos dikunci, jana kod sekali guna pada komputer hos dengan `docker compose exec studio npm run --silent system:code`. Masukkan kod, semak pengesahan dan klik **Matikan Studio**. Perintah **start** di atas menghidupkannya semula. Untuk mengemas kini pemasangan, gantikan fail keluaran, kekalkan fail `.env` serta nama projek Compose, kemudian ulang arahan pemasangan.

## Install on your computer

Download **BuatanMalaysia-AI.zip** under **Releases**, or use **Code → Download ZIP** for the source. Extract the whole archive and open a terminal in the folder containing `compose.yaml`. On macOS or Linux, run `sh ./install.sh`. On Windows, run `.\install.cmd` from PowerShell or Command Prompt. Git and Node.js are optional for this installation. [Latest Studio ZIP](https://github.com/haxhim/BuatanMalaysia-AI/releases/latest/download/BuatanMalaysia-AI.zip) · [GitHub download instructions](https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives)

The installer reuses an existing Docker installation. On supported systems it can install Docker and Compose, then start the Studio. Follow any operating-system approval or Docker Desktop welcome screens. On Windows, complete the WSL 2 setup or reboot if prompted, then rerun the installer. Open the local address printed when the service is healthy. Use **off** and **start** in the table above to stop or resume your installation. **Account settings → System settings → Turn off Studio** also lets the host operator power it down. [Docker for Mac](https://docs.docker.com/desktop/setup/install/mac-install/) · [Docker for Windows](https://docs.docker.com/desktop/setup/install/windows-install/) · [Docker Engine for Linux](https://docs.docker.com/engine/install/)

## Kunci API dan data pemasangan

Setiap pemasangan menjana kunci penyulitan sendiri. Masukkan kunci penyedia AI melalui **Sambungan AI** dan butiran pedagang CHIP melalui **Deploy → Pembayaran CHIP**. Hanya pakej aplikasi, kod sumber, templat contoh dan data benih diedarkan. Simpan sandaran volume, fail `.env`, kata laluan dan kunci pemulihan secara peribadi. Pembayaran CHIP yang menerima panggilan balik memerlukan alamat HTTPS awam.

## Kemas kini melalui Studio

Studio menyemak keluaran stabil daripada repositori **haxhim/BuatanMalaysia-AI**. Apabila versi baharu tersedia, klik pemberitahuan kemas kini atau buka **Tetapan akaun → Tetapan sistem**. Pilih **Semak kemas kini** untuk membuat semakan manual. Pemilik hos boleh membuka kawalan dengan kod terminal, menyemak nombor versi, kemudian mengesahkan pemasangan. Simpan suntingan dalam tab terbuka sebelum meneruskan.

Studio menyemak SHA-256 pakej terhadap metadata GitHub, memulakan versi baharu dan membuka semula aplikasi pada alamat yang sama. Versi dipasang serta data kekal dalam volume hos. Jika versi baharu gagal dimulakan, pemasang memulihkan versi sebelumnya bersama pangkalan datanya. Untuk **Docker** atau `npm start` daripada pakej Studio, proses ini berjalan terus daripada pelayar. Jika sesuatu keluaran memerlukan versi Node.js atau Docker yang lebih baharu, kemas kini perisian hos dahulu dan jalankan semula pemasang.

**English** · Open **Account settings → System settings → Studio updates**. The available version links to its official release notes. The host operator confirms the update with their existing host controls. The app verifies the package, restarts at the same local URL and retains its projects. [Official releases](https://github.com/haxhim/BuatanMalaysia-AI/releases)

## Pilih aplikasi

| Templat | Apa yang boleh dicuba | Pakej BM |
| --- | --- | --- |
| Ruang Reka · 9 halaman | Daftar ahli, simpan bacaan dan aktifkan panduan Pro dengan Pas Studio 30 hari melalui CHIP. | [Muat turun](templates/Ruang-Reka.zip) |
| Arus Rantau · 9 halaman | Terokai perkhidmatan, guna perancang projek, cari berita dan hantar pertanyaan ke peti masuk pemilik. | [Muat turun](templates/Arus-Rantau.zip) |
| Larik Fieldbook · 1 halaman jualan | Pilih edisi, tentukan kuantiti dan parap, semak harga dan pilih tempahan atau bayaran melalui CHIP. | [Muat turun](templates/Larik-Fieldbook.zip) |
| Kedai Rona · 10 halaman | Tapis produk, lihat bahan, ubah troli, daftar masuk, bayar melalui COD atau CHIP dan semak sejarah pesanan. | [Muat turun](templates/Kedai-Rona.zip) |
| Laras Studio · Sistem (SaaS) · 7 halaman | Sunting dokumen peribadi, simpan versi dengan pas Pro dan semak pengguna dari papan pemuka admin. | [Muat turun](templates/Laras-Studio.zip) |

Katalog turut menyediakan **Projek Kosong**. Pilihan bahasa semasa mencipta projek menentukan bahasa halaman dan panduan ejen. Setiap ZIP aplikasi dalam jadual boleh diimport ke **Templat saya** atau dijalankan secara berasingan dengan arahan Docker yang sama. Aplikasi berasingan dibuka pada port 4174. Untuk menjalankan beberapa aplikasi serentak, tetapkan `APP_PORT` berbeza dalam fail `.env` setiap aplikasi. [Buka aplikasi eksport pada port lalai](http://127.0.0.1:4174/)

## Sunting terus dalam pratonton

Dalam pratonton projek, letakkan penuding pada perkataan atau gambar dan klik ikon pensel. Anda boleh mengubah teks, menggantikan latar atau menyeret seksyen sambil melihat halaman pada saiz asalnya. Pada telefon, tekan lama pada elemen. Pilih **Simpan** untuk menyimpan draf dan **Deploy versi terkini** apabila halaman sedia diterbitkan. Untuk mencubanya, buka **Templat saya → Import templat → Import contoh Merlimau**. Contoh ini mengandungi halaman kelas mengaji dan borang minat. [Muat turun Kelas Mengaji Merlimau](studio/public/examples/Kelas-Mengaji-Merlimau.zip)

## Akaun aplikasi dan kawalan hos

Dalam mod **Pembangun**, AI boleh mencadangkan halaman, borang dan jadual bagi projek yang sedang dibuka. Contohnya, minta “Tambah rekod kehadiran pelajar ikut tarikh dan tugasan yang diurus oleh pentadbir.” Semak perubahan pada `database/schema.json` dan halaman berkaitan, luluskan cadangan dan cuba simpan satu rekod dalam pratonton. Selepas deploy, buka **Pangkalan data** dan pilih pangkalan data langsung untuk melihat rekod aplikasi terbitan.

Dalam projek, pilih ikon **Pangkalan data** pada bar kiri. Pilih data aplikasi yang diterbitkan atau data pratonton. Untuk templat dengan log masuk, buka akaun pratetap dan paparkan kata laluan awal sekali. Anda boleh menjana kata laluan gantian, menambah pengguna dan menyunting rekod. Laras Studio menjana akaun admin dan pengguna yang berasingan.

Di **Deploy → Pembayaran CHIP**, masukkan Brand ID dan kunci rahsia pedagang. Pas portal keahlian dan SaaS menggunakan bayaran sekali untuk 30 hari. Pautan halaman bayaran pada tab CHIP juga boleh dibuka untuk projek keahlian atau jualan yang sudah diterbitkan.

Gunakan **Tetapan akaun → Tetapan sistem → Nyahaktifkan aplikasi saya** untuk menarik balik penerbitan aplikasi dalam ruang kerja anda. Untuk menghentikan hos, pilih **Matikan Studio** pada kad yang sama. Setiap pemasangan Docker kendiri mempunyai kawalan dan volume sendiri.

## Simpan, kongsi dan deploy

1. Di **Projek saya**, buka menu **⋯ → Simpan sebagai templat** untuk menyimpan versi semasa. **Eksport templat** memuat turun ZIP yang boleh dikongsi.
2. Di **Templat → Templat saya**, pilih **Import templat** untuk menerima ZIP Studio atau ZIP laman statik dengan `index.html`. Pilih **Guna templat** untuk mencipta salinan yang boleh disunting. Fail teks dan aset binari yang disokong dikekalkan. Jika ZIP mengandungi fail yang tidak disokong, Studio memaparkan ralat sebelum menyimpan templat.
3. Pada Studio Docker, **Deploy projek ini semasa dicipta** dipilih secara lalai. Panel **Deploy** memaparkan pautan `/apps/…/` yang boleh dibuka terus. Sunting dan pilih **Deploy versi terkini** untuk mengemas kini pautan itu. Akaun ahli, pesanan dan pertanyaan terus menggunakan volume yang sama.
4. ZIP templat membawa sumber, gambar, fon, README, panduan ejen, skema SQL, data benih, pangkalan SQLite permulaan dan hos Docker. Setiap pemasangan bermula dengan data benih projek. Akaun pelanggan sebenar, pesanan, sesi dan kunci pedagang atau AI kekal pada hos asal. Untuk transaksi CHIP, masukkan Brand ID serta kunci pedagang dan gunakan URL HTTPS awam untuk panggilan balik.

## Develop in the source checkout

Install Node.js 24 LTS and run `npm run setup`, then `npm start`. The browser Studio also runs through Node without Docker. For classroom use, configure an institution, invite lecturers and students, and set the shared AI provider. [English setup guide](studio/README.md) · [Panduan Bahasa Melayu](studio/PANDUAN.md) · [Agent and source map](AGENTS.md) · [Verification](studio/docs/VERIFICATION.md)

## Prepare a public GitHub release

For maintainers, run `npm --prefix studio run package:portable` after changing application or installer code. From the repository root, run the following command with Python 3.9 or later.

```sh
python3 scripts/public-release.py --output BuatanMalaysia-AI-GitHub.zip
```

The public source archive includes the reviewed files in the release manifest. The check inspects nested ZIPs, populated credentials in environment examples and existing records in the SQLite starters. It reports matching file names only. On Windows, use `py -3` in place of `python3`. Extract this source archive to a **new folder**, then use that folder for the initial GitHub commit or upload. Include its hidden `.github`, `.gitignore` and `.gitattributes` files. Users can install from the repository's **Code → Download ZIP** as soon as it is public. [Public file manifest](scripts/public-files.txt)

On the official repository, each new push to **main** runs **Verify public release**. Once the checks pass, it publishes the portable ZIP, the public source ZIP and their SHA-256 checksums to a stable GitHub Release. The first release uses the version in `studio/release.json`. Later pushes increment the patch version automatically. Set a higher version in that file for a minor or major release. Pull requests run verification. A rerun of a released commit keeps its existing release. Installations pick up the new version on their next check. [Workflow](.github/workflows/verify-public.yml) · [Version metadata](studio/release.json)
