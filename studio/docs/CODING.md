# Keupayaan pengekodan Buma AI Studio 0.3

Perbandingan pada 13 Disember 2026 ini menilai aliran kerja yang boleh digunakan. Ujian Studio memakai penyedia AI simulasi. Kualiti jawapan model sebenar, kelajuan dan kos belum dibandingkan.

| Rujukan rasmi | Apa yang boleh dibuat dalam Studio | Batas semasa |
| --- | --- | --- |
| [OpenCode tools](https://opencode.ai/docs/tools/) menyokong carian, bacaan fail, penyuntingan dan arahan shell. | Ejen boleh mencari teks dalam projek, membaca bahagian fail, menyemak suntingan sementara dan mencadangkan perubahan berbilang fail. | Carian literal merangkumi peta fail projek yang dibenarkan. Tiada akses shell atau fail lain pada komputer. |
| [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) menyokong perubahan kod, alat pembangunan tempatan dan semakan berdasarkan Git. | **Semak kod** boleh menggunakan hasil carian serta diagnostik untuk menyenaraikan masalah mengikut keutamaan. | Semakan statik dan pratonton tersedia. Menjalankan rangkaian ujian projek melalui terminal, membandingkan cabang Git dan membuka pull request masih di luar editor. |
| [Claude Code](https://code.claude.com/docs/en/common-workflows) menyokong perancangan sebelum pengekodan dan [pemulihan daripada beberapa checkpoint](https://code.claude.com/docs/en/checkpointing). | **Rancang** menghasilkan pelan untuk disemak. Pengguna boleh membuka semula projek dan membatalkan suntingan AI terakhir yang diterima. | Satu versi sumber sebelumnya boleh dipulihkan sebelum simpanan seterusnya. Rekod, transaksi, perbualan dan penerbitan kekal berasingan. |
| [Cursor Inline Edit](https://cursor.com/changelog/0-50) dan [Plan Mode](https://cursor.com/blog/agent-best-practices) menghubungkan editor dengan pembantu AI. | Pilih kod, tekan Ctrl/⌘+K, semak baris dan pilih fail untuk diterima. Untuk melengkapkan kod, pilih **Lengkapkan kod**, kemudian tekan Tab atau Esc. | Pengguna mesti meminta cadangan. Tiada panggilan model bagi setiap ketukan kekunci atau ejen latar belakang yang berasingan. |

## Cuba dalam projek contoh

1. Buka **Kod**, tekan Ctrl/⌘+Shift+F dan cari perkataan yang berulang. Pilih padanan kedua. Tekan Ctrl/⌘+K, minta Buma menukarkan perkataan itu dan periksa paparan perbezaan. Sumber di luar pilihan dikekalkan.
2. Terima satu suntingan, muat semula dan pilih **Batalkan perubahan AI**. Pastikan versi asal kembali. Suntingan yang sudah diikuti simpanan baharu tidak lagi boleh dibatalkan dengan fungsi ini.
3. Dalam draf, tambah pautan ke halaman yang tiada. Pilih **Periksa kod** dan klik masalah untuk ke baris berkenaan. **Draf arahan pembaikan** membolehkan anda meneliti arahan sebelum menggunakan model.
4. Minta rancangan untuk menambah satu borang. Pilih **Gunakan rancangan ini**. Semak dan hantar arahan. Bandingkan fail, termasuk kebergantungan antara HTML, CSS dan JavaScript. Pratonton dahulu sebelum menerbitkan.

## Skop data

Carian manual berfungsi dalam pelayar. Pemeriksaan draf menghantar sumber ke hos Studio. Apabila anda meminta bantuan AI, hos menyimpan draf dan menghantar konteks projek kepada penyedia yang dipilih. Alat ejen terikat pada sumber versi itu. Satu arahan boleh melibatkan beberapa panggilan model. Jangan masukkan rahsia ke dalam fail projek atau arahan.

Studio menerima sehingga 64 fail dengan jumlah sumber 360 KB dan had 100 KB setiap fail. Pilihan untuk suntingan AI terhad kepada 16,000 unit teks UTF-16. Pemeriksaan statik mengesan isu sintaks lazim dan rujukan HTML tempatan. Gunakan pratonton untuk menguji interaksi, logik, kebolehcapaian dan hasil sebenar.
