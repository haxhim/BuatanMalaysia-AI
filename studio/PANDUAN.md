# BuatanMalaysia AI

[Muat turun Buma AI Studio](https://github.com/haxhim/BuatanMalaysia-AI/releases/latest) untuk Windows 10 atau 11 x64, macOS 13 ke atas (Apple silicon atau Intel) atau Linux x86-64. Buka aplikasi dan pilih hos Docker sedia ada. Untuk pemasangan baharu, jalankan Docker dengan Compose dan pilih **Sediakan Studio baharu**. Semak syarat Docker untuk sistem anda.

Pelayar masih boleh digunakan. Untuk telefon, gunakan Tailscale dengan HTTPS Serve pada rangkaian peribadi. Pilih **Telefon → Mulakan sambungan QR** dan imbas kod dalam dua minit. Log masuk dengan akaun Studio yang sama. Sesi tetamu berbeza antara peranti. Akses tamat apabila anda memutuskan sambungan, menutup aplikasi desktop atau selepas lapan jam.

## Bahasa paparan

Pilih **BM** untuk Bahasa Melayu atau **EN** untuk English pada bar atas. Pilihan itu turut tersedia dalam ruang pembina. Pelayar mengingati pilihan anda apabila aplikasi dibuka semula. Templat baharu mengikut bahasa yang dipilih semasa projek dicipta.

## Jalankan studio

Selepas mengekstrak pakej atau memuat turun kod daripada GitHub, buka terminal di sebelah fail `compose.yaml`. Jalankan `sh ./install.sh` untuk macOS atau Linux, atau `.\install.cmd` untuk Windows. Pemasang **BuatanMalaysia AI by Hex** memaparkan URL apabila Studio sedia. Tambah `off`, `start` atau `status` di hujung arahan untuk mengawal hos. Dalam pelayar, pemilik hos juga boleh memilih **Tetapan akaun → Tetapan sistem → Matikan hos dan aplikasi**. [Panduan muat turun dan pemasangan](../README.md#install-on-your-computer)

Dengan Docker dan Compose, ekstrak pakej Studio, masuk ke folder yang mengandungi `compose.yaml` dan jalankan `docker compose up --build -d --wait`. Perintah `docker compose port studio 4173` menunjukkan port yang boleh dibuka. Port lalai ialah 4173. Tetapkan `STUDIO_PORT` dalam `.env` untuk menggunakan port lain. Projek dan pangkalan data disimpan dalam volume `studio-state`.

Untuk menjalankan Studio terus melalui Node, pasang Node.js 24 LTS pada komputer yang akan menjadi pelayan. Buka terminal dalam folder ini dan jalankan

~~~sh
npm ci
npm start
~~~

Buka [studio dalam Bahasa Melayu](http://127.0.0.1:4173/?lang=ms) atau [studio dalam English](http://127.0.0.1:4173/?lang=en). Ruang tetamu menyediakan tiga projek contoh yang boleh disunting. Untuk menyimpan projek di bawah akaun sendiri, pilih **Log masuk** dan cipta akaun. Simpan kod pemulihan yang dipaparkan semasa pendaftaran.

Untuk kelas yang menggunakan beberapa komputer, letakkan pelayan di belakang proksi HTTPS. Tetapkan **PUBLIC_ORIGIN** kepada alamat HTTPS institusi dan berikan alamat tersebut kepada pelajar. Pangkalan data SQLite dan kunci penyulitan tempatan disimpan dalam folder **data**. [Contoh tetapan persekitaran](.env.example)

## Templat laman web Buma

Dalam **Integrasi**, pasang Buma Business. Buka **Templat → Templat modul** untuk mencuba sepuluh laman web perniagaan pada saiz komputer atau telefon.

- Pilih **Gunakan templat** dan semak nama serta matlamat projek. Anda juga boleh terus memilih templat dalam borang **Cipta projek**.
- Pilih ikon penanda buku **Simpan ke Templat saya** untuk menyimpan salinan atau mengeksport fail ZIP. Salinan dan projek kekal selepas modul dibuang.
- Pratonton menggunakan data contoh sementara. Mencuba templat dan membuat salinan tidak menggunakan kuota AI.

## Guna langganan ChatGPT sendiri

1. Buka [Sambungan AI](http://127.0.0.1:4173/?lang=ms#/connections) pada komputer yang menjalankan Studio melalui Node atau Docker. Gunakan alamat `http://127.0.0.1` dan port yang dipaparkan oleh pemasang.
2. Pilih **Teruskan dengan ChatGPT**. Log masuk pada halaman OpenAI dan benarkan penggunaan pelan anda. Anda tidak perlu memasukkan kunci API. Sambungan ini digunakan untuk pembantu AI dalam ruang kerja peribadi. Log masuk Studio kekal berasingan.
3. Studio memilih model pertama yang tersedia untuk akaun anda. Gunakan **Pilih model** untuk menukarnya. Buka projek dan hantar arahan. Semak cadangan perubahan fail sebelum menggunakannya. Pilih **Model dan mod → Sambungan AI** untuk membuka halaman sambungan dalam tab baharu tanpa kehilangan draf. Panel ChatGPT hanya muncul di halaman Sambungan AI.
4. Semak label **Menggunakan pelan ChatGPT** di ruang sembang. Permintaan yang layak termasuk **Uji model** menggunakan kuota atau kredit ChatGPT anda. Pilih [Urus penggunaan](https://chatgpt.com/settings/usage) untuk menyemak had. Jika akses ditolak atau had dicapai, Studio berhenti. Untuk menggunakan kunci API, pilih sambungan tersebut sendiri.
5. Pilih **Log keluar daripada ChatGPT** untuk menamatkan sesi dan menyimpan pendaftaran akaun. Pilih **Buang** untuk memadamkan sambungan pada komputer ini. Jika penamatan akses gagal disahkan, putuskan sambungan Studio dalam tetapan ChatGPT.

Apabila anda menghantar arahan, OpenAI menerima arahan, kod projek, lampiran dan perbualan projek terkini bagi sambungan itu. Studio tidak boleh membaca perbualan ChatGPT anda. Maklumat akses disulitkan pada komputer ini dan tidak disertakan dalam eksport. Kelayakan bergantung pada akaun, ruang kerja dan akses yang diberikan oleh OpenAI. Tugasan kelas kekal menggunakan sambungan institusi. Rujuk [panduan rasmi OpenAI](https://developers.openai.com/siwc/token-sharing-open-source) dan [borang rakan kongsi untuk aplikasi berbayar atau hos jauh](https://openai.com/form/sign-in-with-chatgpt-interest/).

## Guna kunci API sendiri tanpa log masuk

1. Buka **Sambungan AI**. Pilih OpenAI, DeepSeek, Anthropic (Claude), OpenRouter, Groq, Mistral AI atau **API lain yang serasi dengan OpenAI**. [Buka Sambungan AI](http://127.0.0.1:4173/?lang=ms#/connections)
2. Masukkan kunci API yang diberikan oleh penyedia anda. Pilih **Muatkan model**, pilih model sembang dan tekan **Simpan sambungan**. Anda juga boleh memasukkan ID model secara manual. Untuk menjana fail dalam mod Pembangun, pilih model yang menyokong panggilan alat.
3. Pilih **Uji model** untuk menghantar mesej ringkas menggunakan kunci tersebut. Caj tertakluk pada akaun penyedia anda. Buka projek, hantar arahan, semak cadangan dan gunakan butang untuk menerapkan perubahan pada pratonton.
4. Tambah beberapa sambungan dan tukar penyedia melalui **Model dan mod** dalam projek. Anda juga boleh menukar model, menggantikan kunci atau membuang sambungan pada halaman **Sambungan AI**.

Kunci disulitkan pada pelayan. Apabila anda menghantar arahan, pelayan menghantar arahan, fail projek, lampiran dan sejarah terkini bagi sambungan itu kepada penyedia pilihan anda. Akses tetamu terikat pada kuki pelayar selama 14 hari. Semasa mendaftar atau log masuk, anda boleh memilih untuk memindahkan sambungan tetamu ke dalam akaun tersebut.

Untuk API tersuai, tambahkan asal URL penyedia pada **PROVIDER_ORIGINS** dalam fail **.env** dan mulakan semula pelayan. Enam penyedia terbina dalam boleh digunakan terus. Tugasan kelas menggunakan sambungan dan kuota institusi.

Untuk suntingan menggunakan API DeepSeek V4, Studio meminta jawapan terus dengan had 16,384 token. Model boleh mencadangkan perubahan pada bahagian teks tertentu dalam fail sedia ada. Penyedia boleh merekodkan penggunaan token walaupun jawapan terhenti sebelum lengkap. Buka butiran permintaan untuk melihat jumlah token yang dilaporkan. **Cuba semula arahan** menghantar satu permintaan baharu menggunakan arahan dan sambungan yang disimpan. Semak cadangan sebelum menerapkan perubahan.

## Aktifkan AI untuk institusi

1. Daftar akaun menggunakan alamat e-mel pentadbir. Dalam terminal kedua pada pelayan, gantikan alamat contoh ini dengan e-mel tersebut.

   ~~~sh
   npm run admin:invite -- pentadbir@example.org
   ~~~

2. Buka pautan jemputan yang dicetak dan terima jemputan menggunakan akaun berkenaan.
3. Di bahagian pentadbiran, masukkan URL penyedia, kunci API dan ID model yang diluluskan. Simpan sambungan dan uji senarai model. Pilih model yang menyokong panggilan alat untuk mod Pembangun.
4. Tetapkan peruntukan permintaan pengguna. Jemput pensyarah melalui bahagian pengguna dan peranan. Pensyarah boleh mencipta kelas, menjemput pelajar dan menyediakan tugasan.

Pelajar menerima model dan peruntukan institusi selepas menerima jemputan. Semasa menggunakan AI, arahan, fail projek, sejarah berkaitan dan lampiran dihantar kepada penyedia yang ditetapkan oleh institusi.

## Sunting kod dengan Buma

[Perbandingan editor dan latihan ringkas](docs/CODING.md)

Buka **Kod**. Tekan **Ctrl+P** untuk mencari nama fail atau **Ctrl+Shift+F** untuk mencari teks dalam draf semua fail. Pada Mac, gunakan ⌘ menggantikan Ctrl. Tekan anak panah dan Enter untuk terus ke padanan. **Periksa kod** menghantar draf kepada hos Studio anda untuk memeriksa sintaks HTML, CSS, JavaScript, JSON dan pautan tempatan. Pilih masalah untuk pergi ke baris itu. **Draf arahan pembaikan** menyediakan mesej untuk anda semak. Semua langkah ini boleh digunakan tanpa panggilan model.

Dalam mod **Pembangun**, pilih **Rancang** untuk menyediakan langkah kerja atau **Semak kod** untuk mencari masalah. Kedua-duanya memberi jawapan tanpa cadangan penggantian fail. **Gunakan rancangan ini** mengisi draf arahan dalam mod **Ejen**. Semak draf dan hantar apabila sedia.

- Pilih teks dan tekan **Ctrl+K** atau **⌘K**. Taip arahan dan tekan **Cadang suntingan**. Pilihan kosong membolehkan sisipan di kursor.
- Untuk cadangan kod pendek, letakkan kursor dan pilih **Lengkapkan kod** atau tekan Alt/Option bersama kekunci garis condong terbalik. Tekan **Tab** pada kedudukan itu untuk terima atau **Esc** untuk tolak.
- Setiap permintaan AI menyimpan draf dan berkongsi konteks projek dengan penyedia pilihan. Caj bergantung pada penyedia dan bilangan panggilan model. Menaip biasa tidak meminta cadangan AI.
- Buka **Semak perubahan fail** untuk membandingkan baris. Tandakan fail yang hendak diterima. Semak sama ada ia memerlukan fail lain sebelum memilih **Gunakan pilihan**. Cadangan lain akan dibuang. **Terapkan perubahan** dalam sembang menerima semua fail.
- **Batalkan perubahan AI** memulihkan fail sumber sebelum suntingan AI terakhir yang diterima. Anda boleh memuat semula halaman dan masih membatalkannya sehingga simpanan seterusnya. Rekod pangkalan data serta versi yang sudah diterbitkan kekal. Uji dalam pratonton sebelum memilih **Deploy**.

## Sunting pada halaman

Dalam pratonton pembina, letakkan penuding pada tajuk, gambar atau latar dan klik ikon pensel. Taip terus pada teks yang dipilih. **Enter** menerapkan perubahan dan **Esc** membatalkan suntingan. Pilih tab **Imej** untuk menggantikan gambar atau tab **Bahagian** untuk mengalih seksyen. Pada telefon, tekan lama pada elemen. Pilih **Simpan** untuk menyimpan draf dan **Deploy versi terkini** untuk mengemas kini laman terbitan.

## Bina fungsi dengan pangkalan data projek

Dalam mod **Pembangun**, cuba arahan “Tambah rekod kehadiran mengikut tarikh dan halaman tugasan untuk pelajar.” AI menerima senarai fail dan struktur projek yang sedang dibuka. Semak jadual, jenis medan, peraturan akses dan halaman dalam **Cadangan struktur pangkalan data**. Luluskan, uji borang dalam pratonton dan deploy. Rekod daripada URL terbitan boleh diperiksa melalui **Pangkalan data** pada navigasi kiri. Fail `database/schema.json` dan halaman aplikasi disertakan dalam ZIP eksport.

## Bina dan serahkan projek

Alamat halaman projek menggunakan laluan ringkas. Halaman utama dibuka di alamat asas aplikasi. Contohnya, fail `pages/login.html` dibuka melalui `pages/login`. Penanda buku lama diarahkan ke alamat baharu bersama parameter asalnya.

Kemas kini Studio untuk mengaktifkan laluan ini pada projek yang telah diterbitkan di situ. Bagi aplikasi Docker kendiri yang dieksport sebelum ini, eksport semula projek yang sama, salin folder `_host/` baharu ke dalam folder pemasangannya dan jalankan `docker compose up --build -d --wait` di situ. Sumber dan volume pangkalan data sedia ada dikekalkan.

Pilih **Cipta projek** selepas memilih BM atau EN. Katalog menawarkan Projek Kosong, Portal keahlian, Laman web korporat, Halaman pendaratan jualan, Kedai e-dagang dan Sistem (SaaS). Ruang Reka mempunyai sembilan halaman termasuk rak dan panduan ahli. Arus Rantau mempunyai sembilan halaman termasuk perancang perkhidmatan. Kedai Rona mempunyai sepuluh halaman termasuk troli, panduan bahan dan sejarah pesanan. Halaman jualan merangkumi tawaran, harga, soalan lazim dan borang tempahan. [Buka katalog templat](http://127.0.0.1:4173/?lang=ms#/templates)

Semua templat menggunakan HTML, CSS dan JavaScript dengan SQLite pada pelayan. Tambah halaman di **pages/**, kod di **assets/** dan data benih peribadi di **data/**. AI boleh mencadangkan perubahan merentas fail. Anda boleh menyemak dan menggunakan cadangan itu dalam pembina.

Pada Studio Docker, pilihan Deploy ditandakan secara lalai dan pautan aplikasi muncul sebaik sahaja projek dicipta. Untuk menerbitkan projek secara manual, tandakan **Deploy projek ini semasa dicipta** atau pilih **Deploy → Deploy projek** dalam pembina. Pelayan menyediakan pangkalan data dan memberikan pautan aplikasi. **Deploy versi terkini** mengemas kini halaman pada pautan yang sama. Akaun pelanggan, pesanan dan pertanyaan kekal tersimpan. Pratonton menggunakan ruang data yang berasingan untuk ujian.

Dalam **Deploy → Data aplikasi**, pemilik boleh menyemak pesanan dan pertanyaan. Untuk portal keahlian, SaaS, halaman jualan atau kedai, masukkan Brand ID dan kunci rahsia di **Pembayaran CHIP**. CHIP dihubungi oleh pelayan untuk mengesahkan status, rujukan, mata wang dan jumlah bayaran. Gunakan alamat HTTPS awam untuk menerima panggilan balik CHIP. [Dokumentasi CHIP](https://developer.chip-in.asia/api.html)

Ikon **Pangkalan data** pada bar kiri projek memaparkan struktur jadual, rekod dan akaun pratetap. Pilih data terbitan untuk mengubah pengguna aplikasi langsung. Paparkan kata laluan awal sekali atau jana kata laluan baharu. Laras Studio menyediakan dua akaun berasingan untuk pengguna dan admin.

Di **Tetapan akaun → Tetapan sistem**, anda boleh menyahaktifkan aplikasi sendiri. Di alamat tempatan pada komputer hos, semua sesi Studio termasuk sesi tetamu boleh memilih **Matikan hos dan aplikasi** dan mengesahkan atau membatalkannya tanpa kod. Tindakan ini menghentikan aplikasi dan permintaan AI aktif untuk semua pengguna. Projek yang disimpan dan tetapan penerbitan akan kekal. Untuk mematikan Studio dari jauh, mengemas kini Studio atau menyahaktifkan aplikasi merentas ruang kerja, buka kawalan hos dengan kod daripada `docker compose exec studio npm run --silent system:code`. Hidupkan semula dengan `docker compose start studio`.

**Projek saya → ⋯ → Simpan sebagai templat** menyimpan versi semasa ke **Templat → Templat saya**. Pilih **Eksport templat** untuk berkongsi ZIP. Pilih **Import templat** untuk menerima pakej Studio atau laman statik dengan `index.html`. Projek baharu membawa fail asal dan asetnya. Akaun pelanggan, sesi, pesanan dan kunci rahsia kekal di pemasangan yang menyimpannya. [Buka Templat saya](http://127.0.0.1:4173/?lang=ms#/templates/mine)

**Muat turun pakej aplikasi** menyediakan ZIP dengan kod, gambar, fon, panduan projek dan ejen, hos Docker, skema SQL dan pangkalan `database/starter.sqlite`. Ekstrak dan jalankan `docker compose up --build -d --wait`. Pilihan Node.js 24 juga menyokong `npm start`. Aplikasi dibuka pada port 4174 dan menyediakan pangkalan datanya sendiri. Untuk kedai yang dieksport, tetapkan **CHIP_BRAND_ID** dan **CHIP_SECRET_KEY** dalam fail **.env**.

Bagi tugasan kelas, pelajar boleh menghantar satu salinan fail yang telah disimpan sebelum tarikh akhir. Pensyarah boleh menyemak salinan itu, melihat ringkasan aktiviti AI tugasan, memberi maklum balas dan merekodkan markah.

[Laporan pengesahan dan tangkapan skrin](docs/VERIFICATION.md) · [English setup guide](README.md)

## Papan pemuka Buma

Buma Business ialah satu-satunya modul rasmi. Buka **Ringkasan** untuk melihat direktori 27 alat.

- Pilih **Ringkasan → Tambah produk** untuk menyimpan nama, harga dan penerangan produk. Pilih produk utama untuk mengisi borang pemasaran dan penjana poster. Semua nama dan harga dikongsi dengan juruwang yang mendaftar di kaunter baharu. Simpan pautan kaunter secara peribadi. Kaunter lama dan eksport bebas kekal berasingan.
- Dalam **Studio pemasaran**, simpan projek produk, cari barangan melalui [PriceCatcher](https://data.gov.my/data-catalogue/lookup_item) dan Wikipedia, pilih petikan dan semak penerangan yang dicadangkan oleh AI. Nama barang dalam katalog tidak membuktikan permintaan pasaran. Semak andaian sebelum membuat keputusan.
- Jawab soalan untuk menghasilkan halaman jualan, cadangan Meta Ads, teks promosi atau pelan media sosial. Semak draf sebelum menambahnya ke kalendar. Iklan dan hantaran tidak disiarkan secara automatik. **Penjana Poster** menghasilkan PNG pada peranti.
- **Penjana Poster** menawarkan suntingan manual dan reka bentuk AI. Pelan ChatGPT boleh mencadangkan tajuk, warna dan gaya tulisan. Untuk gambar, salin arahan ke ChatGPT dan import gambar yang dimuat turun. Pilihan API imej yang serasi boleh menjana gambar secara terus dan mungkin mengenakan caj.
- Pilih **WhatsApp AI → Papar kod QR** di komputer hos. Sesi tetamu boleh digunakan. Dalam WhatsApp di telefon, pilih **Peranti terpaut → Pautkan peranti** dan imbas skrin sendiri. Baileys ialah aplikasi tidak rasmi dan WhatsApp mungkin menyekat akaun. Sesi disulitkan pada peranti. Hanya mesej teks peribadi baharu diterima semasa bersambung. Mesej disimpan dalam memori sehingga hos dimatikan. Semak senarai peranti di telefon selepas menyahpaut. Log masuk ke akaun Studio dan pilih **Meta Cloud API** jika mahu menggunakan [sambungan rasmi Meta](../README.md#connect-a-whatsapp-inbox).
- Semasa menjana draf, mesej, katalog produk dan profil kedai dihantar kepada sambungan AI lalai anda. Semak balasan dan sahkan penerima dalam tempoh 24 jam. Peti masuk menyimpan sehingga 200 mesej teks pada peranti. Sambungan ChatGPT menggunakan pelan yang dibenarkan di hos tempatan dan tidak bertukar sendiri kepada kunci API.
- Pilih **POS → Cipta dan terbitkan POS**. Buka kaunter dan daftar akaun juruwang untuk menyimpan produk, transaksi tunai serta resit sendiri. Simpan pautan kaunter. Cetak resit melalui menu pelayar.
- Pilih **Tetapan akaun → Tetapan sistem → Tutup Studio sahaja** untuk mengekalkan aplikasi terbitan, kaunter dan penerimaan webhook. Peranti serta hos aplikasi mesti terus berjalan. Buka semula alamat Studio pada peranti hos menggunakan sesi asal atau kod hos sekali guna. **Hentikan aplikasi** dan **Hidupkan aplikasi** mengawal terbitan terakhir menggunakan URL dan data yang sama. **Matikan hos dan aplikasi** menghentikan semuanya.
