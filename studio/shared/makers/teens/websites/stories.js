// Each branch has two choices. Its children sit at 2i + 1 and 2i + 2.
function tales(t) {
  return [
    {
      title: t("The Yesterday Train", "Kereta Api Semalam"),
      place: "Arau, Perlis",
      teaser: t("A ticket made of rice paper. A train that only stops at memories.", "Tiket kertas beras. Setiap hentian membawa kau ke satu kenangan."),
      scenes: [
        {
          name: t("A platform in the paddy field", "Peron di tengah sawah"),
          story: t("At midnight the paddy behind your house parts like a zip. A train pulls up. In your pocket, the last paper bag from Grandpa’s closed apam balik stall unfolds into a ticket.\n\n“One return journey,” says the conductor. He smells of roasted peanuts. “What do you miss most?”", "Tepat tengah malam, padi di belakang rumah kau terbelah seperti zip dibuka. Sebuah kereta api berhenti. Dalam poket kau, beg kertas terakhir dari gerai apam balik Atuk yang sudah tutup berubah menjadi tiket.\n\n“Untuk satu perjalanan pergi balik,” kata konduktor itu. Bajunya berbau kacang panggang. “Apa yang paling kau rindui?”"),
          choices: [t("The taste of the first pancake", "Rasa apam balik yang pertama"), t("Grandpa’s terrible singing", "Suara Atuk yang sumbang")]
        },
        {
          name: t("An extra pair of hands", "Sepasang tangan lagi"),
          story: t("The carriage opens onto a morning market in 1978. A boy your age is scraping a burnt pancake into a bin. You recognise the crescent scar on his thumb.\n\n“First day,” young Grandpa mutters. “I’m ready to give up.” The queue stretches past the fish stalls. Your ticket is already curling at the edges.", "Pintu gerabak terbuka ke pasar pagi tahun 1978. Budak sebaya kau sedang mengikis apam hangus ke dalam tong sampah. Kau kenal parut bulan sabit pada ibu jarinya.\n\n“Hari pertama dah rasa nak mengalah,” rungut Atuk yang masih muda. Barisan pelanggan sampai ke gerai ikan. Tepi tiket kau dah mula bergulung."),
          choices: [t("Take over the hot pan", "Ambil alih kuali"), t("Buy the burnt pancake", "Beli apam yang hangus itu")]
        },
        {
          name: t("The last duet", "Duet terakhir"),
          story: t("The train slows beside the shuttered stall. Two weeks ago, the night Grandpa retired. He taps the spatula against the pan and sings the same three ridiculous lines about a lovesick duck.\n\nYou remember hurrying away, embarrassed. This time he holds out a second spatula. Outside, the conductor raises his whistle.", "Kereta api memperlahankan perjalanan di tepi gerai yang sudah ditutup. Dua minggu lalu, malam Atuk bersara. Atuk mengetuk kuali dengan sudip sambil menyanyi tiga baris lagu mengarut tentang itik angau.\n\nKau ingat lagi betapa malunya kau sampai terus berlalu pergi. Kali ini Atuk hulurkan satu lagi sudip. Di luar, konduktor mengangkat wiselnya."),
          choices: [t("Sing the duck’s reply", "Balas nyanyian itu sebagai si itik"), t("Tap the rhythm of the train", "Ketuk mengikut rentak kereta api")]
        },
        {
          name: t("The family secret", "Rahsia keluarga"),
          story: t("You lower the flame, as Grandpa taught you. “How did you know?” the boy asks, writing it down on a paper bag. You wink as the train whistles you home.\n\nIn the kitchen at dawn, Grandpa shows you his oldest recipe. Under the first instruction he’s written, “A stranger with my eyes taught me this.”", "Kau kecilkan api, macam yang Atuk ajar. “Mana kau tahu?” tanya budak itu sambil mencatat pada beg kertas. Kau kenyit mata. Wisel kereta api memanggil kau pulang.\n\nWaktu subuh di dapur, Atuk tunjukkan resipi pertamanya. Di bawah arahan pertama tertulis, “Orang yang ajar aku ini matanya sama macam mata aku.”")
        },
        {
          name: t("Extra crispy", "Rangup lebih"),
          story: t("You break off a corner. The sugar has melted into a smoky, brittle lace. “Can I get another one?” The queue starts ordering it your way.\n\nBy morning there’s a new photo on the fridge. Grandpa, grinning beside a crooked sign that reads EXTRA CRISPY. A corner of your school bag peeks into the frame.", "Kau patahkan sedikit bahagian tepi. Gulanya cair jadi renda rapuh berbau karamel. “Boleh tambah satu lagi?” Semua yang beratur pun nak yang sama.\n\nPagi esoknya ada gambar baharu pada peti sejuk. Atuk tersengih di sebelah papan tanda senget bertulis RANGUP LEBIH. Hujung beg sekolah kau pun masuk gambar.")
        },
        {
          name: t("Verse four", "Rangkap keempat"),
          story: t("You quack so loudly that a motorcyclist stops to applaud. Grandpa laughs until he has to sit down. You make up a fourth verse on the spot.\n\nThe train leaves you at your bedroom window. From the kitchen comes an awful, wonderful racket. Grandpa is trying out verse five.", "Kau tiru bunyi itik kuat-kuat sampai seorang penunggang motosikal berhenti untuk bertepuk tangan. Atuk ketawa sampai terduduk. Kau terus reka rangkap keempat.\n\nKereta api menghantar kau ke tingkap bilik. Dari dapur kedengaran suara sumbang yang kau rindu itu. Atuk sedang mencuba rangkap kelima.")
        },
        {
          name: t("Two spoons and a whistle", "Dua sudu dan satu wisel"),
          story: t("One clack for the rails, two for the wheels. Grandpa answers with a high, clear whistle. Even the conductor joins in.\n\nAt breakfast you tap the beat on your mug. Grandpa reaches for a second spoon without looking up. Across the field, a light moves in time with your song.", "Sekali ketuk untuk landasan, dua kali untuk roda. Atuk membalas dengan siulan nyaring. Konduktor pun ikut serta.\n\nWaktu sarapan kau ketuk cawan ikut rentak itu. Tanpa mengangkat muka, Atuk capai sudu kedua. Di seberang sawah, satu cahaya bergerak mengikut irama lagu kamu berdua.")
        }
      ]
    },
    {
      title: t("A Whale Full of Stars", "Paus Penuh Bintang"),
      place: "Semporna, Sabah",
      teaser: t("Every light in the village has slipped into the sea. Something enormous is glowing.", "Semua cahaya di kampung terlepas ke laut. Ada sesuatu yang besar sedang bercahaya."),
      scenes: [
        {
          name: t("The night the bulbs went swimming", "Malam mentol pergi berenang"),
          story: t("One by one, little beads of light squeeze out of the bulbs along the jetty. They dive into the water. Beneath your feet a whale the size of the school rolls over, its skin studded with the lights of your village.\n\nYour little sister’s night-light blinks behind its fin. Then a voice hums through the planks. “I’ve lost my sky.”", "Satu demi satu butir cahaya menyelinap keluar dari mentol di sepanjang jeti lalu terjun ke laut. Di bawah kaki kau, seekor paus sebesar sekolah berguling. Kulitnya bertatahkan cahaya kampung kau.\n\nLampu tidur adik berkelip di belakang siripnya. Tiba-tiba papan jeti bergetar. “Langit aku hilang,” dengung satu suara."),
          choices: [t("Ask where its sky went", "Tanya ke mana hilangnya langit itu"), t("Call to the little night-light", "Panggil lampu tidur adik")]
        },
        {
          name: t("A hole in the clouds", "Lubang di celah awan"),
          story: t("“I follow a crooked line of seven stars home,” the whale sings. “Tonight the clouds ate six.” A single star glints above the island.\n\nYou know this constellation. Your sister draws it on everything, even the soles of her slippers. You have a piece of chalk and six shiny buttons on your jacket.", "“Aku ikut tujuh bintang berbaris bengkok untuk pulang,” nyanyi si paus. “Malam ini awan dah telan enam.” Satu bintang berkelip di atas pulau.\n\nKau kenal buruj ini. Adik lukis di merata tempat, sampai ke tapak seliparnya. Kau ada sebatang kapur dan enam butang berkilat pada jaket."),
          choices: [t("Draw the sky on the jetty", "Lukis langit di atas jeti"), t("Wear the missing stars", "Jadikan butang itu bintang")]
        },
        {
          name: t("An orange blink", "Kerlingan jingga"),
          story: t("The lamp answers in the code you and your sister use after bedtime. Two short blinks, one long. COME AND SEE.\n\nA tiny whale made of shadow is tucked beneath the big one. It tries to sing, but only bubbles come out. Your sister arrives in her pyjamas, carrying her toy drum.", "Lampu itu membalas dengan kod rahsia yang kau dan adik guna selepas waktu tidur. Dua kelipan pendek, satu panjang. MARI TENGOK.\n\nDi bawah paus besar ada anak paus kecil daripada bayang-bayang. Ia cuba menyanyi tapi yang keluar cuma buih. Adik datang berbaju tidur sambil membawa dram mainannya."),
          choices: [t("Give the calf a drumbeat", "Mainkan dram untuk anak paus"), t("Blink a message in return", "Balas dengan kod kelipan")]
        },
        {
          name: t("Chalk tides", "Pasang surut kapur"),
          story: t("The moment you finish the seventh star, the tide lifts your drawing clean off the boards. The whale follows the white trail out to sea. The jetty lights pop back on.\n\nEvery high tide since, seven chalk stars wash up beneath the school. One of them has a tiny note in your sister’s handwriting. “You’re welcome.”", "Sebaik sahaja kau habis melukis bintang ketujuh, air pasang mengangkat lukisan kau dari papan jeti. Paus mengikut jejak putih itu ke laut lepas. Lampu jeti menyala semula.\n\nSejak malam itu, setiap kali air pasang, tujuh bintang kapur hanyut ke bawah sekolah. Pada satu daripadanya ada tulisan kecil adik. “Sama-sama.”")
        },
        {
          name: t("The walking constellation", "Buruj yang berjalan"),
          story: t("Six buttons catch the light of the lone star. As you walk along the jetty the whale matches your pace, then dives. All the stolen lights shoot home.\n\nNow, whenever you hang up your jacket, a tiny silver whale appears in the pocket. It snores like a boat engine.", "Enam butang memantulkan cahaya bintang tunggal itu. Kau berjalan menyusuri jeti. Paus mengikut langkah kau sebelum menyelam. Semua cahaya meluncur pulang.\n\nSekarang setiap kali kau gantung jaket, seekor paus perak kecil muncul di dalam poket. Dengkurnya macam bunyi enjin bot.")
        },
        {
          name: t("The first song", "Lagu pertama"),
          story: t("Your sister drums a slow heartbeat. The calf tries again. A note so low you feel it in your elbows rolls across the bay, shaking every light back into its bulb.\n\nAt school the next day, the music teacher asks who left a recording of the ocean inside the bass drum. You two keep quiet.", "Adik memukul dram perlahan-lahan seperti degupan jantung. Anak paus mencuba lagi. Nadanya begitu rendah sampai siku kau pun bergetar. Seluruh teluk bergema. Setiap cahaya melompat balik ke dalam mentolnya.\n\nEsok di sekolah, cikgu muzik tanya siapa yang tinggalkan rakaman bunyi laut di dalam dram bes. Kamu berdua diam sahaja.")
        },
        {
          name: t("Pen pals", "Sahabat pena"),
          story: t("Your sister cups her hands around the little light. One long blink, three short. WE SEE YOU. The calf replies with a sparkling map of its own underwater sky. The two whales swim away, leaving a string of lights for the village.\n\nEvery Friday you stay up a little later. There’s a new letter from the deep to decode.", "Adik menangkupkan tangan di sekeliling cahaya kecil itu. Satu kelipan panjang, tiga pendek. KAMI NAMPAK KAMU. Anak paus membalas dengan peta langit dasar laut yang berkilauan. Kedua-dua paus berenang pergi, meninggalkan untaian cahaya untuk kampung.\n\nSetiap hari Jumaat kau tidur lewat sedikit. Ada surat baharu dari dasar laut untuk kau tafsirkan.")
        }
      ]
    }
  ];
}

const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join("");
const sparkle = "M0 -10Q1 -1 7 0Q1 1 0 10Q-1 1 -7 0Q-1 -1 0 -10";
function stars(width, height, count) {
  return `<g fill="#fff5c9">${repeat(count, i => {
    const x = (i * 3571 + i * i * 7) % width;
    const y = (i * 227 + i * i * 3) % height;
    return i%8 ? `<circle cx="${x}" cy="${y}" r="${i%3+0.6}" opacity=".${4+i%6}"/>` :
      `<path transform="translate(${x} ${y}) scale(.${6+i%4})" d="${sparkle}"/>`;
  })}</g>`;
}

const mastArt = `<svg class="midnight" viewBox="0 0 960 380" aria-hidden="true">
<defs>
  <radialGradient id="aurora"><stop stop-color="#786799"/><stop offset="1" stop-color="#30386d" stop-opacity="0"/></radialGradient>
  <linearGradient id="moon" x2=".2" y2="1"><stop stop-color="#fff6c2"/><stop offset="1" stop-color="#f1b458"/></linearGradient>
</defs>
<ellipse cx="635" cy="195" rx="324" ry="230" fill="url(#aurora)"/>
${stars(960,315,87)}
<g fill="none" stroke="#fce4a4" stroke-width=".9">
  <circle cx="641" cy="173" r="135" stroke-opacity=".33"/>
  <circle cx="641" cy="173" r="149" stroke-dasharray="2 8" stroke-opacity=".68"/>
  <path d="M194 238Q345 29 690 31M766 73Q897 165 928 285" opacity=".44"/>
</g>
<g fill="#ffdb89"><path transform="translate(378 93)" d="${sparkle}"/><path transform="translate(498 58) scale(1.9)" d="${sparkle}"/><path transform="translate(827 135)" d="${sparkle}"/></g>
<circle cx="641" cy="173" r="109" fill="url(#moon)"/>
<path fill="#fff6bf" opacity=".55" d="M552 149Q589 142 595 137H525Q545 132 605 128L706 126L602 133L647 137ZM664 201L820 192L731 200L768 204Z"/>
<path fill="#525284" d="M147 351Q242 261 376 276Q457 280 521 238L566 209L586 216L641 196L714 236L759 213L812 234Q887 202 960 229V380H147Z"/>
<path fill="#34386b" d="M161 355Q222 316 346 305L433 269L509 293L579 271L685 243L709 249L786 202L799 211L862 157L914 184L960 182V380H161Z"/>
<path fill="#111838" d="M0 380Q120 337 286 347Q380 327 429 319Q494 308 573 334Q685 320 760 276L960 217V380Z"/>
<g fill="#101431">
  <defs><path id="swift" d="M0 0Q-11 -17 -41 -19Q-14 -11 -12 0L-26 6L-9 5L-3 9L3 3L16 1L6 -2Q16 -14 30 -14Q10 -18 0 0Z"/></defs>
  <use href="#swift" transform="translate(658 141) rotate(-14) scale(1.2)"/>
  <use href="#swift" transform="translate(581 172) rotate(12) scale(.75)"/>
  <use href="#swift" transform="translate(740 107) rotate(-25) scale(.65)"/>
  <use href="#swift" transform="translate(514 193) scale(.48)"/>
  <use href="#swift" transform="translate(797 87) scale(.4)"/>
</g>
<g fill="#ffda87">${repeat(21,i => `<rect x="${316+(i*73)%546}" y="${305+(i*19)%17-i%6}" width="4" height="2"/>`)}</g>
</svg>`;

// Original cut-paper landscapes. The same plate moves from its cover into the reader.
const railway = `<svg viewBox="0 0 840 400" aria-hidden="true">
<defs>
  <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#392963"/><stop offset=".44" stop-color="#cd6275"/><stop offset=".72" stop-color="#ffad63"/><stop offset="1" stop-color="#721f52"/></linearGradient>
  <linearGradient id="headlamp"><stop stop-color="#ffdf80" stop-opacity=".06"/><stop offset="1" stop-color="#fffdaf"/></linearGradient>
  <g id="carriage"><rect y="2" width="204" height="59" rx="9" fill="#29193c"/><rect y="7" width="204" height="47" rx="5" fill="#ce524a"/><path d="M0 12H204V43H0Z" fill="#411f4a"/>${repeat(7,i=>`<rect x="${8+27*i}" y="16" rx="3" width="21" height="20" fill="${["#ffc05c","#ffea97","#ffa34e"][i%3]}"/>`)}<path d="M0 49H204" stroke="#ffbc68" stroke-width="2"/></g>
</defs>
<rect width="840" height="400" fill="url(#dusk)"/>
${stars(840,179,45)}
<circle cx="256" cy="157" r="98" fill="#ffbe6a" opacity=".19"/>
<circle cx="256" cy="157" r="80" fill="#ffe48a"/>
<path fill="#ffd594" opacity=".75" d="M83 103L297 99L183 105L215 109L122 111L159 107ZM251 141L482 129L329 141L363 145ZM674 84L840 79V85Z"/>
<path fill="#94405e" d="M0 184L86 150L130 175L185 154L252 194L353 177L387 189L464 147L540 165L568 156L716 196L840 154V331H0Z"/>
<path fill="#532353" d="M0 144L52 163L99 212L207 199L273 230Q340 195 451 212L517 188L581 158L627 170L756 112L840 148V360H0Z"/>
<path d="M0 283L840 220V400H0Z" fill="#df6065"/>
<path d="M0 303L840 254M0 322L840 279M0 350L840 305M0 384L840 347" fill="none" stroke="#ffb567" stroke-width="8"/>
<path d="M100 400L400 278L210 400H285L435 278L369 400H452L465 278L559 400H704L515 278L787 400Z" fill="#723054"/>
<g transform="translate(0 259) rotate(-4)">
  <path d="M0 20H850V35H0Z" fill="#1d1839"/>
  ${repeat(6,i=>`<path d="M${i*154} 25h17v158h-17Z M${i*154} 95l68 -70h-14l-54 54Z" fill="#1e1739"/>`)}
  <g class="train">
    <use href="#carriage" x="338" y="-44"/><use href="#carriage" x="549" y="-44"/><use href="#carriage" x="760" y="-44"/>
    <path d="M163 11Q154 -4 190 -40Q199 -50 235 -50H321Q330 -50 330 -39V14H163Z" fill="#221c3c"/>
    <path d="M164 -5L208 -14H330V9H162Z" fill="#da5349"/>
    <path d="M179 -15L198 -39H222V-18ZM232 -38H257V-18H232ZM267 -38H288V-18H267Z" fill="#ffe992"/>
    <path d="M161 3L330 1" stroke="#ffd56c" stroke-width="3"/>
    <path d="M165 -2L-15 -20V60Z" fill="url(#headlamp)"/>
    <circle cx="166" cy="-2" r="7" fill="#ffffcd"/>
  </g>
</g>
<g fill="none" stroke="#201739"><path d="M0 33Q184 113 603 65Q739 83 840 71M0 47Q241 125 603 72Q745 92 840 80" stroke-width="3"/>
<path d="M601 47V325M568 67H636M584 84H617" stroke-width="7"/><path d="M578 56V74M624 56V74" stroke-width="5"/></g>
<path fill="#191635" d="M0 337Q95 310 194 361Q353 396 507 350Q710 295 840 293V400H0Z"/>
<g fill="#ffcd62">${repeat(20,i=>`<circle cx="${(i*151)%811}" cy="${336+(i*11)%55}" r="${1+i%3}"/>`)}</g>
<g fill="#100f2b">${repeat(14,i=>`<path transform="translate(${(i*137)%850} 401) scale(1 ${.6+(i%4)*.25})" d="M-12 0Q-10 -28 -35 -48Q-9 -35 -3 -16Q-11 -62 -4 -80L5 -22Q9 -44 32 -64L10 -5L40 -31L19 0Z"/>`)}</g>
</svg>`;

const ocean = `<svg viewBox="0 0 840 400" aria-hidden="true">
<defs>
  <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#182455"/><stop offset=".34" stop-color="#17b5be"/><stop offset=".5" stop-color="#1484a9"/><stop offset="1" stop-color="#111c4c"/></linearGradient>
  <linearGradient id="belly" x2=".4" y2="1"><stop stop-color="#79fff5"/><stop offset=".59" stop-color="#67e2d9"/><stop offset="1" stop-color="#5595b6"/></linearGradient>
  <radialGradient id="spark"><stop stop-color="#fffaa0"/><stop offset="1" stop-color="#ffdb55" stop-opacity="0"/></radialGradient>
  <g id="hut"><path fill="#111f46" d="M-9 25L38 -8L83 25H74V65H68V50H11V67H5V25Z"/><path fill="#ffce67" d="M17 27H31V40H17ZM47 27H60V40H47Z"/></g>
</defs>
<rect width="840" height="400" fill="url(#sea)"/>
${stars(840,109,47)}
<circle cx="157" cy="73" r="40" fill="#ffedab"/>
<path fill="#226089" d="M0 90L42 75L69 88L114 77L153 112L197 94L279 114L363 95L429 126L586 125L669 80L709 98L807 50L840 82V137H0Z"/>
<path fill="#143d67" d="M0 88L64 96L142 122L197 109L372 133L484 123L513 117L587 126L736 97L840 104V140H0Z"/>
<path fill="#184368" d="M0 140H840V145H0Z"/>
<g fill="#57ffde" opacity=".24"><path d="M235 143H328L151 400H17ZM364 143H395L254 400H197ZM623 143H653L567 400H451Z"/></g>
<g stroke="#9dfbe4" stroke-linecap="round">${repeat(20,i=>`<path d="M${i*43} ${135+i*13%30}h${14+i%6*11}" stroke-width="${1+i%4}"/>`)}</g>
<use href="#hut" transform="translate(491 99) scale(.72)"/><use href="#hut" x="556" y="81"/><use href="#hut" x="658" y="78"/><use href="#hut" transform="translate(748 60) scale(1.24)"/>
<path stroke="#131f49" stroke-width="6" d="M451 125H840M463 121V143M651 121V145M742 122V145"/>
<g class="whale">
  <path fill="url(#belly)" d="M189 258Q209 183 337 195Q451 200 521 247Q599 290 659 233L698 226Q676 330 434 339Q213 348 189 258Z"/>
  <path fill="#12224d" stroke="#86ffed" stroke-width="3" d="M188 261Q174 214 238 187Q330 152 455 205C555 249 620 294 665 231Q625 199 617 171Q662 178 683 206Q710 174 773 185Q745 223 702 231Q651 283 591 283Q501 280 399 250Q276 223 188 261Z"/>
  <g fill="none" stroke="#2d7999" stroke-width="3"><path d="M203 259Q238 320 369 332M219 256Q251 308 388 328M241 251Q280 300 420 325M263 247Q331 299 468 323M291 245Q334 279 485 312"/></g>
  <path d="M397 249Q431 316 561 332Q491 298 483 255" fill="#10234e"/>
  <path d="M400 255Q421 308 545 331" fill="none" stroke="#80fce4" stroke-width="3"/>
  <circle cx="320" cy="226" r="7" fill="#ffef9f"/><circle cx="319" cy="227" r="4" fill="#0a1439"/>
  <g fill="#ffe899">${[[221,219],[265,208],[298,188],[341,207],[368,221],[401,212],[447,234],[472,223],[515,251],[595,266],[687,220]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="16" fill="url(#spark)" opacity=".48"/><path transform="translate(${x} ${y}) scale(${i%2?1:.72})" d="${sparkle}"/>`).join("")}</g>
</g>
<g fill="#ffe897">${repeat(16,i=>`<circle cx="${(i*175)%832}" cy="${149+(i*23)%231}" r="${1+i%4}"/>`)}</g>
<path fill="#111837" d="M0 270Q50 329 134 308Q189 322 249 358L398 400H0ZM462 400Q546 367 631 362Q736 331 840 256V400Z"/>
<g fill="none" stroke="#0c1738" stroke-width="10" stroke-linecap="round">${[18,41,89,115,205,693,750,795,823].map((x,i)=>`<path transform="translate(${x} ${366-(i%3)*22}) scale(${i%2?-1:1} ${.7+i%3*.22})" d="M0 38Q-8 -66 8 -114M-3 -41Q31 -49 21 -83M0 -78Q-23 -80 -28 -103"/>`).join("")}</g>
</svg>`;

export function stories(t) {
  const books = tales(t);
  const read = t("Start reading", "Mula baca");
  const ending = t("Ending", "Pengakhiran");
  const locked = t("Undiscovered", "Belum ditemui");
  const home = t("Library", "Pustaka");
  const arrow = '<svg class="arrow" viewBox="0 0 28 16" aria-hidden="true"><path d="M1 8H26M19 1L26 8L19 15" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const body = `
<header>
  <button id="library" aria-label="Kisah Malam · ${home}">
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <path fill="currentColor" d="M18 2A20 20 0 1 0 41 28A18.4 18.4 0 0 1 18 2Z"/>
      <path transform="translate(27 14)" fill="currentColor" d="${sparkle}"/>
      <circle cx="38" cy="5" r="1.8" fill="currentColor"/>
    </svg>Kisah Malam
  </button>
  <button id="endings"><span aria-hidden="true">✧</span> ${t("Endings","Pengakhiran")} <b id="tally">0/8</b></button>
</header>
<main>
  <section id="shelf">
    <div class="intro">
      ${mastArt}
      <div class="invitation">
        <p class="small">${t("Interactive fiction", "Cerpen interaktif")}</p>
        <h1 tabindex="-1">${t("Where to", "Ke mana")} <em>${t("tonight?", "malam ini?")}</em></h1>
        <p>${t("Pick a story. Your choices shape the ending.", "Pilih satu kisah. Kau tentukan pengakhirannya.")}</p>
      </div>
    </div>
    <div class="shelf-grid">${books.map((book,i)=>`
      <article>
        <figure class="cover">${[railway,ocean][i]}</figure>
        <div class="blurb">
          <p class="small"><span aria-hidden="true">0${i+1} · </span>${book.place}</p>
          <h2>${book.title}</h2>
          <p>${book.teaser}</p>
          <div class="meta">
            <button data-open="${i}" aria-label="${read} · ${book.title}"><span>${read}</span>${arrow}</button>
            <span class="count"><span aria-hidden="true">✦ </span><span data-progress>0/4</span> ${t("endings", "pengakhiran")}</span>
          </div>
        </div>
      </article>`).join("")}
    </div>
  </section>
  <section id="reader" hidden>
    <nav aria-label="${t("Story controls", "Kawalan cerita")}">
      <button id="back"><span aria-hidden="true">←</span> <span id="backText"></span></button>
      <button id="home">${home}</button>
      <button id="replay"><span aria-hidden="true">↻</span> ${t("Restart","Mula semula")}</button>
    </nav>
    <div class="spread">
      <div><figure id="plate"></figure><p id="caption"></p></div>
      <div id="text">
        <p class="small" id="chapter"></p>
        <h1 id="scene" tabindex="-1"></h1>
        <p id="prose"></p>
        <div id="options">
          ${["A","B"].map(letter=>`<button class="choice"><b>${letter}</b><span></span>${arrow}</button>`).join("")}
        </div>
        <div id="finish" hidden>
          <p id="reward" role="status"></p>
          <button id="again">${t("Read again","Baca semula")} ${arrow}</button>
          <button id="view">${t("View endings","Lihat pengakhiran")}</button>
        </div>
      </div>
    </div>
  </section>
  <section id="collection" hidden>
    <nav><button id="return">← ${home}</button><button id="resume" hidden>${t("Resume story", "Sambung cerita")} ${arrow}</button></nav>
    <h1 tabindex="-1">${t("Your endings", "Koleksi pengakhiran")}</h1>
    <p>${t("Revisit any ending you’ve found. Your collection lasts for this session.", "Baca semula pengakhiran yang kau temui. Koleksi ini kekal sepanjang sesi ini.")}</p>
    <div class="shelf-grid">${books.map((book,i)=>`
      <article class="album">
        <p class="small">${book.place}</p><h2>${book.title}</h2>
        ${repeat(4,k=>`<button data-unlock="${i*4+k}" disabled><b>0${k+1}</b><span>${locked}</span><strong aria-hidden="true">✧</strong></button>`)}
        <button class="more" data-explore="${i}">${t("Explore paths","Terokai cerita")} ${arrow}</button>
      </article>`).join("")}
    </div>
  </section>
</main>`;
  const words = {
    read, ending, home,
    next: t("Continue reading", "Sambung baca"),
    again: t("Read again", "Baca semula"),
    back: t("Back", "Kembali"),
    part: t("Part", "Bahagian"),
    newEnding: t("New ending discovered", "Pengakhiran baharu ditemui"),
    discovered: t("Ending discovered", "Pengakhiran ditemui"),
    total: t("All eight endings discovered!", "Kesemua lapan pengakhiran ditemui!")
  };
  const script = `const books = ${JSON.stringify(books,null,2)};
const words = ${JSON.stringify(words,null,2)};
const byId = key => document.getElementById(key);
const all = selector => Array.from(document.querySelectorAll(selector));
const covers = all(".cover");
const drawings = covers.map(el => el.querySelector("svg"));
const openers = all("[data-open]");
const endings = all("[data-unlock]");
const choices = all(".choice");
const unlocked = new Set();
const positions = books.map(() => 0);
let current = 0;

function show(panel) {
  for (const id of ["shelf", "reader", "collection"]) byId(id).hidden = id !== panel;
  byId("endings").setAttribute("aria-pressed", String(panel === "collection"));
  byId(panel).querySelector("h1").focus({preventScroll:true});
  window.scrollTo(0,0);
}

function library() {
  drawings.forEach((drawing,i) => {
    if (!covers[i].contains(drawing)) covers[i].append(drawing);
    const label = positions[i] >= 3 ? words.again : positions[i] ? words.next : words.read;
    openers[i].querySelector("span").textContent = label;
    openers[i].setAttribute("aria-label", label + " · " + books[i].title);
    const n = Array.from(unlocked).filter(k => Math.floor(k/4) === i).length;
    all("[data-progress]")[i].textContent = n + "/4";
  });
  show("shelf");
}

function collect() {
  if (!byId("collection").hidden) {
    if (byId("resume").hidden) library();
    else read(current, positions[current]);
    return;
  }
  byId("resume").hidden = byId("reader").hidden;
  show("collection");
}

function read(book, page) {
  current = book;
  positions[book] = page;
  const item = books[book];
  const scene = item.scenes[page];
  if (!byId("plate").contains(drawings[book])) byId("plate").replaceChildren(drawings[book]);
  byId("caption").textContent = item.title + " · " + item.place;
  byId("backText").textContent = page ? words.back : words.home;
  byId("home").hidden = page === 0;
  byId("replay").disabled = page === 0;
  byId("scene").textContent = scene.name;
  byId("prose").textContent = scene.story;
  byId("options").hidden = !scene.choices;
  byId("finish").hidden = !!scene.choices;
  if (scene.choices) {
    byId("chapter").textContent = words.part + (page === 0 ? " I" : " II");
    choices.forEach((button,i) => {
      button.querySelector("span").textContent = scene.choices[i];
      button.onclick = () => read(book, page*2 + i + 1);
    });
  } else {
    const index = book*4 + page - 3;
    const first = !unlocked.has(index);
    unlocked.add(index);
    const entry = endings[index];
    entry.disabled = false;
    entry.querySelector("span").textContent = scene.name;
    entry.querySelector("strong").textContent = "✦";
    byId("chapter").textContent = words.ending + " " + (page-2) + "/4";
    byId("tally").textContent = unlocked.size + "/8";
    const message = unlocked.size === 8 ? words.total : first ? words.newEnding : words.discovered;
    byId("reward").textContent = "✦ " + message + " · " + unlocked.size + "/8";
  }
  show("reader");
}

openers.forEach((button,i) => button.onclick = () => read(i, positions[i] >= 3 ? 0 : positions[i]));
endings.forEach((button,i) => button.onclick = () => {
  if (unlocked.has(i)) read(Math.floor(i/4), i%4+3);
});
all("[data-explore]").forEach((button,i) => button.onclick = () => read(i,0));
byId("library").onclick = byId("return").onclick = byId("home").onclick = library;
byId("endings").onclick = byId("view").onclick = collect;
byId("back").onclick = () => positions[current] ? read(current, Math.floor((positions[current]-1)/2)) : library();
byId("replay").onclick = byId("again").onclick = () => read(current,0);
byId("resume").onclick = () => read(current,positions[current]);`;
  return {body, css: nightStyle, script};
}

const nightStyle = `
:root {
  color-scheme: dark;
  --ink: #fff5df;
  --gold: #ffd782;
  --dusk: #c2c5df;
  --line: #ffffff24;
  --serif: Georgia, "Times New Roman", serif;
}
body {
  background: radial-gradient(ellipse at 70% 0, #1b2758, transparent 65%), #0b1028;
  min-height: 100vh;
  color: var(--ink);
}
button {
  appearance: none; border: 0; padding: 0; background: none;
  display: inline-flex; align-items: center; justify-content: center; gap: .65em;
  min-height: 44px; font-size: .88rem; font-weight: 600; line-height: 1.35;
}
button:hover:enabled { color: var(--gold) }
button:focus-visible { outline-color: var(--gold) }
button:disabled { opacity: .64 }
h1, h2 { font: 400 clamp(1.7rem,3.2vw,2.65rem)/1.08 var(--serif); letter-spacing: -.036em; text-wrap: balance }
h1:focus { outline: 0 }
header, main { width: min(90%,1130px); margin: auto }
header, nav, .meta, #finish { display: flex; align-items: center; gap: 10px; flex-wrap: wrap }
header { justify-content: space-between; min-height: 80px; border-bottom: 1px solid var(--line) }
#library { font: 500 clamp(1.24rem,3vw,1.8rem)/1 var(--serif); letter-spacing: -.035em; gap: .36em }
#library svg { width: 1.24em; color: var(--gold) }
#endings { color: var(--gold); border-radius: 40px; border: 1px solid #ebce8d66; padding: 7px 17px; font-size: .84rem }
#endings span { font-size: 1.25em }
#endings:hover, #endings[aria-pressed=true] { background: #f6cb6920; border-color: var(--gold) }
#endings b { font-variant-numeric: tabular-nums; color: var(--ink) }
main { padding-bottom: 50px }
.intro { position: relative; isolation: isolate; overflow: hidden; padding: clamp(32px,4vw,55px) 0 }
.midnight {
  position: absolute; z-index: -1; width: 82%; height: auto; right: -5%; top: 50%;
  transform: translateY(-48%); mask-image: linear-gradient(to right, transparent, #000 36%, #000 84%, transparent 95%);
}
.small { color: var(--gold); font: 700 .7rem/1.45 system-ui, sans-serif; letter-spacing: .17em; text-transform: uppercase }
.invitation .small::before { content: "✦"; margin-right: .8em }
.invitation h1 { margin: .14em 0 .22em; font-size: clamp(3rem,6.25vw,5.75rem); line-height: .98 }
.invitation em { display: block; font-weight: 400; color: var(--gold) }
.invitation p:last-child, #collection > p { color: var(--dusk); font-size: clamp(.9rem, 1.5vw, 1.06rem); max-width: 48ch }
.shelf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(16px,2.2vw,32px) }
article {
  position: relative; display: flex; flex-direction: column; background: #171c3b; --accent: #ffba85;
  border: 1px solid #ffffff26; border-radius: 16px; box-shadow: 0 18px 36px #03051649;
}
article:nth-child(2) { --accent: #7de9dc }
article:has([data-open]:hover) { border-color: var(--accent) }
.cover { overflow: hidden; border-radius: 15px 15px 0 0; aspect-ratio: 21 / 10 }
.cover svg, #plate svg { width: 100% }
.blurb, .album { padding: clamp(18px,2.15vw,32px) }
.blurb { display: flex; flex-direction: column; flex: 1 }
article .small { color: var(--accent) }
article h2 { margin: .3em 0; font-size: clamp(1.65rem,2.65vw,2.23rem) }
.blurb p:not(.small) { color: var(--dusk); font-size: .96rem; margin-bottom: 1.2rem }
.meta { margin-top: auto; justify-content: space-between; border-top: 1px solid var(--line); padding-top: 10px }
[data-open], .more { color: var(--gold); text-align: left }
[data-open]::after { content: ""; position: absolute; inset: 0; border-radius: 16px }
[data-open]:focus-visible::after { outline: 3px solid var(--gold); outline-offset: 4px }
.arrow { width: 1.7em; flex-shrink: 0 }
.count { font-size: .8rem; color: var(--dusk) }
.count span:first-child { color: var(--accent) }
nav { padding: 18px 0 24px; gap: clamp(15px,3vw,38px) }
nav button { color: var(--dusk) }
nav button:last-child { margin-left: auto }
nav button > span[aria-hidden] { font-size: 1.3em; color: var(--gold) }
.spread { display: grid; grid-template-columns: 4fr 5fr; gap: clamp(25px,5vw,76px); align-items: start }
#plate { border-radius: 90% 90% 8px 8px / 42% 42% 8px 8px; overflow: hidden; border: 1px solid #eed6a255 }
#caption { color: var(--dusk); text-align: center; margin: 16px 0; font: italic 1.1rem/1.45 var(--serif) }
#text h1 { margin: .3em 0 .5em; font-size: clamp(2.1rem,4vw,3.25rem) }
#prose { white-space: pre-line; font: 400 clamp(1.15rem,1.7vw,1.38rem)/1.56 var(--serif); color: #f7efde }
#options { margin-top: 25px; display: grid; gap: 12px }
.choice, [data-unlock] { text-align: left; justify-content: start; gap: 15px; font-size: 1rem; line-height: 1.4 }
.choice { border: 1px solid #ffe2a45c; padding: 13px 18px; background: #fdd9870a; border-radius: 12px }
.choice:hover { background: #fdd9871a; border-color: var(--gold) }
.choice b, [data-unlock] b { color: var(--gold); font: italic 1.35rem var(--serif); flex-shrink: 0 }
.choice svg, [data-unlock] strong { margin-left: auto; color: var(--gold) }
#finish { margin-top: 26px; gap: 18px }
#reward { width: 100%; font-weight: 600; font-size: .92rem; color: var(--gold) }
#again { color: #111838; background: var(--gold); border-radius: 40px; padding: 12px 18px }
#again:hover { color: #111838; background: #ffeda9 }
#collection h1 { font-size: clamp(2.5rem,5.5vw,5rem); color: var(--gold) }
#collection > p { margin: 15px 0 32px }
.album h2 { margin-bottom: 24px }
[data-unlock] { border-top: 1px solid var(--line); padding: 14px 0; color: #c7cbe9 }
[data-unlock]:enabled { color: var(--ink) }
[data-unlock]:disabled b, [data-unlock]:disabled strong { color: #acafce }
[data-unlock]:enabled:hover { color: var(--gold) }
.album .more { align-self: start; margin-top: auto; padding-top: 14px }
@media (prefers-reduced-motion:no-preference) {
  .train, .whale, .arrow { transition: transform 1.2s ease }
  article:has([data-open]:hover) .train { transform: translateX(-40px) }
  article:has([data-open]:hover) .whale { transform: translate(-22px,-10px) }
  button:hover:enabled .arrow { transform: translateX(4px); transition-duration: .28s }
}
@media (max-width: 820px) {
  .intro { padding: 26px 0 30px }
  .midnight { width: 95%; right: -14% }
  .invitation p:last-child { max-width: 48% }
  .spread { display: block; max-width: 570px; margin: auto }
  #plate { border-radius: 12px; max-width: 370px; margin: auto }
  #caption { margin: 8px 0 24px; font-size: 1rem }
  #text h1 { font-size: 2.1rem }
}
@media (max-width: 670px) {
  header { min-height: 68px }
  .shelf-grid { grid-template-columns: 1fr; gap: 26px }
  .midnight { width: 116%; max-width: none; right: -26%; top: 45%; mask-image: linear-gradient(to right, transparent 33%, black 57%, black 75%, transparent 78%) }
  .invitation h1 { font-size: clamp(2.6rem,9vw,3.3rem) }
  .invitation p:last-child { max-width: 60% }
  .small { font-size: .64rem; letter-spacing: .14em }
  article h2 { font-size: 1.88rem }
  nav { padding: 10px 0 14px; gap: 11px }
  .meta { gap: 4px 14px }
}
@media (max-width: 430px) {
  #endings { padding: 6px 10px; font-size: .76rem; gap: .48em }
  #endings span { display: none }
  .midnight { width: 125%; right: -29%; top: 43%; mask-image: linear-gradient(to right, transparent 38%, black 57%, black 74%, transparent 77%) }
  .invitation h1 { font-size: 9.5vw; margin: .28em 0 .42em }
  .invitation p:last-child { max-width: 74%; font-size: .86rem }
  .choice { gap: 10px; padding: 12px; font-size: .94rem }
  .choice svg { width: 1.3em }
  nav button { font-size: .78rem; gap: 5px }
}
@media (max-width: 355px) {
  #library { font-size: 1.1rem }
  #endings { padding: 5px 7px; font-size: .7rem }
  .blurb, .album { padding: 16px }
  .count { font-size: .75rem }
  article h2 { font-size: 1.65rem }
  nav { gap: 8px }
  nav button { font-size: .75rem }
  .small { letter-spacing: .09em }
}
`;
