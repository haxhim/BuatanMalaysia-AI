export function premiumWorkshopGuides(language = "en") {
  const t = (en, ms) => (language === "ms" ? ms : en);
  return [
    {
      id: "edition-planning",
      access: "pro",
      topic: t("Production planning", "Perancangan pengeluaran"),
      photo: "critique",
      title: t(
        "Plan a small production edition",
        "Rancang pengeluaran edisi kecil",
      ),
      summary: t(
        "Turn one finished prototype into a repeatable batch.",
        "Gunakan prototaip siap untuk menghasilkan kelompok yang konsisten.",
      ),
      body: t(
        "Set an edition size that fits one working session. Prepare a master sample and note its dimensions, finish and acceptable variation.\n\nMake the first two pieces and compare them against the master before cutting remaining material. Record the check that will catch the most expensive error early.\n\nGive each piece an edition number and list its finish date. Keep one reference sample for photographs and future reorders.",
        "Tetapkan saiz edisi yang boleh disiapkan dalam satu sesi. Sediakan sampel induk serta catat ukuran, kemasan dan had perbezaan yang diterima.\n\nBandingkan dua unit pertama dengan sampel induk sebelum memotong baki bahan. Catat semakan yang dapat mengesan kesilapan paling mahal lebih awal.\n\nNomborkan setiap unit serta rekod tarikh siapnya. Simpan satu sampel rujukan untuk foto dan tempahan akan datang.",
      ),
    },
    {
      id: "workshop-costs",
      access: "pro",
      topic: t("Workshop practice", "Amalan bengkel"),
      photo: "clay",
      title: t("Cost a hands-on workshop", "Kira kos bengkel amali"),
      summary: t(
        "Build a worksheet for materials, teaching time and seat count.",
        "Sediakan lembaran kerja bahan, masa pengajaran dan bilangan peserta.",
      ),
      body: t(
        "Record the room and preparation time as shared costs. Record the material kit and individual packing as cost per seat.\n\nMultiply the per-seat items by your booking count, then add the shared costs. Repeat the calculation with one fewer participant to see how the balance changes.\n\nAfter the session, compare receipts with the worksheet. Mark supplies that carried over to the next class.",
        "Rekod ruang dan masa persediaan sebagai kos bersama. Catat kit bahan serta pembungkusan individu sebagai kos setiap peserta.\n\nDarab kos peserta dengan bilangan tempahan dan tambah kos bersama. Ulang pengiraan dengan seorang peserta kurang untuk melihat perubahan jumlah.\n\nSelepas sesi, bandingkan resit dengan lembaran kerja dan tandakan bahan yang masih boleh digunakan pada kelas seterusnya.",
      ),
    },
  ];
}
