// Original, self-contained cut-paper illustrations. No external image requests.
const RasaArt = (() => {
 const ink="#193f36", cream="#fff6d8", chili="#ce4924", sun="#ffc446", leaf="#389760";
 const svg=(view,body)=>`<svg aria-hidden="true" focusable="false" viewBox="0 0 ${view}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
 const path=(d,f,s="none",w=1.5)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const line=(d,s=ink,w=2)=>path(d,"none",s,w);
 const e=(x,y,a,b,f,s="none",w=1.2)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
 const rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
 const group=(t,b)=>`<g transform="${t}">${b}</g>`;
 const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
 const specks=(x,y,a,b,n,c)=>many(n,i=>e(x+a*Math.sin(i*23)*Math.cos(i*41),y+b*Math.cos(i*23)*Math.cos(i*41),1.65,.85,c));
 const rice=e(65,57,34,26,"#dcbd7d")+e(63,54,33,25,"#fffde9")+specks(63,54,28,23,47,"#eee4bc");
 const egg=group("rotate(-20 63 53)",path("M43 46Q47 35 65 40Q86 33 86 52Q95 70 69 68Q49 75 43 63Q35 58 43 46Z","#fffefa","#e7c784")+e(65,54,11,10,"#ed8a16")+e(64,52,10,8,sun)+e(61,50,3,1.5,"#ffe9a4"));
 const herbs=many(7,i=>group(`translate(${39+i*7} ${43+i%3*7}) rotate(${70*i})`,rect(-3,-1,7,3,leaf,1)));
 const cucumber=many(3,i=>e(85+i*7,75-i*7,11,10,"#a9d871","#277943",2)+e(85+i*7,75-i*7,6,5,"#e7edab"));
 const bowl=(x,y,r,c)=>e(x+1,y+3,r,r*.84,"#b58a57")+e(x,y,r,r*.84,cream,ink)+e(x,y,r-3,r*.84-3,c)+specks(x,y,r-5,r*.84-4,14,sun);
 const noodles=many(13,i=>line(`M${32+i*5} ${38+(i*41)%25}q-18 12 0 16t0 15q-7 3-10-8t18-16t2 18`,["#f1a83e","#e98222","#ffcb69"][i%3],3));
 const meats=many(7,i=>group(`translate(${i%2*8+i*4} ${i*6})`,path("M3 1L13 -2Q21 6 17 12L7 15Q-1 11 3 1Z","#aa3b12")+path("M3 0L10 -3L15 1L13 9L6 10L2 6Z","#e17425")+line("M6 3L10 2","#ffc266",2)));
 const dishes={
 lemak:rect(19,31,89,63,"#48945b",17)+many(7,i=>line(`M${25+i*10} 89l17-54`,"#6baa62",1))+group("translate(-12 4) scale(.96)",rice)+group("translate(69 28) scale(.9)",meats)+e(56,83,19,11,"#93260c")+specks(56,83,15,8,23,chili)+group("translate(-8 42) scale(.58)",egg)+cucumber,
 laksa:e(65,61,49,43,"#b3371b")+e(65,59,47,41,"#e87525")+noodles+many(3,i=>group(`translate(${38+24*i} ${39+34*(i%2)})`,line("M7 -9C-12 -16-16 12 4 8L0 14","#b93412",11)+line("M6 -10C-12 -16-16 11 3 7","#ffc494",7)+line("M-7 -10L-3 -5M-13 1L-6 1M-6 9L-3 3",chili,2)))+group("translate(54 9) scale(.58)",egg)+herbs,
 mee:e(64,61,45,34,"#b24d21")+noodles+group("translate(-1 -6) rotate(-15 65 53) scale(1.06)",egg)+herbs+e(92,77,11,9,"#b5cc43",leaf,2)+line("M85 72L98 82M91 69L93 85",cream,1),
 toast:many(3,i=>group(`translate(${12*i+13} ${59-i*11}) rotate(-10)`,path("M0 0L46 -11L61 22L59 33L10 45L0 12Z","#98471f")+path("M0 6L60 25L59 30L11 41Z","#f9c94a")+path("M0 0L46 -11L61 22L11 34Z","#efa644","#b6591e",3)+many(6,j=>line(`M${7+j*7} ${-j*1.6}l10 24`,"#cc7a25",2))+specks(33,10,16,11,14,"#f9d07d")))+group("translate(68 28) rotate(13)",rect(-10,-2,21,15,"#ffed98",3)+rect(-10,-3,21,10,"#fff8ba",3)),
 satay:rect(20,34,88,53,"#6eaa68",19)+many(4,i=>group(`translate(${23+i*13} ${52+i*7}) rotate(-41)`,line("M8 -2V70","#ca8b41",3)+many(4,j=>rect(1,9*j-6,15,11,j%2?"#b85821":"#ea9935",4)+line(`M3 ${j*9-1}l10 -2`,"#893211",2))))+bowl(89,38,20,"#a44b19")+group("translate(-41 53) scale(.55)",cucumber),
 roti:many(2,i=>group(`translate(${47+i*19} ${50+i*19}) rotate(${i*20})`,e(0,0,34,27,"#ad5b26")+e(0,-3,34,27,"#ffe199","#ce8638")+many(5,j=>e(0,-3,5+j*6,3+j*5,"none","#e8a645",1.9))+specks(0,0,24,18,32,"#bb6520")))+bowl(94,39,17,"#e38916")+bowl(33,81,15,chili),
 cendol:e(64,61,48,43,"#bc7548")+e(63,59,47,40,"#fffbe9")+many(22,i=>line(`M${32+(i*31)%46} ${35+i*17%34}q5 14 12 6t8 4`,["#4b9c40","#82be4e","#227d4c"][i%3],4))+many(15,i=>e(80+(i*71)%20,45+(i*29)%33,5,4,"#7d2b2c","#fff0cd"))+line("M33 40Q20 51 40 72T78 91M56 34Q41 45 58 58T76 78","#a6602f",4),
 };
 for(const name of ["kuih","pandan"])dishes[name]=many(3,i=>group(`translate(${19+i*22} ${53+(i%2)*19}) rotate(-10)`,many(6,j=>path(`M0 ${21-j*4}l26 -9l12 19l-26 8Z`,name==="kuih"?j%2?"#ec7368":"#fff3de":j>2?"#68b25a":cream))+path("M0 -2L26 -11L38 8L12 16Z",name==="kuih"?"#f28683":"#9ace75")+specks(21,4,12,9,13,"#ffeda1")));
 function drink(name){
 const tea=name==="teh",lime=name==="limau";
 const color=tea?"#c07839":lime?"#d5d96a":"#65351e";
 return e(64,101,38,9,"#392f2025")+(!tea?line("M76 37L89 8",ink,4):line("M86 48Q117 37 105 65Q100 77 85 78","#ae8765",6))+
 path("M34 33L40 97Q63 108 87 97L94 33Z","#fffcf0",ink,2)+path("M37 37L43 93Q65 104 84 93L91 37Z",color)+
 path("M40 68Q65 79 88 65L84 93Q63 102 43 93Z",lime?"#abb82e":"#dd9852")+
 e(64,34,30,11,cream,ink,1.8)+e(64,34,27,9,tea?"#f9c97c":color)+
 (tea?specks(64,34,23,8,29,"#fef7da"):many(7,i=>group(`translate(${45+i%3*15} ${33+i*8%34}) rotate(${i*22})`,rect(-6,-6,12,12,"#fffae37d",2))))+
 (lime?e(78,29,15,15,"#efe995","#40773a",3)+many(4,i=>group(`rotate(${45*i} 78 29)`,line("M65 29H91","#fffcd2",2))):"")+line("M44 48L48 88","#fff6e894",4);
 }
 const food=name=>svg("128 120",dishes[name]?e(66,67,56,49,"#4d392225")+e(64,60,56,49,cream,ink,2)+e(64,60,51,45,"none","#397363",1.5)+dishes[name]:drink(name));
 const window=(x,y)=>group(`translate(${x} ${y})`,rect(0,0,27,37,ink,12)+rect(0,15,27,23,ink)+rect(3,3,21,30,"#ffdd92",9)+rect(3,16,21,19,"#ffdd92")+line("M2 15H26M13 2V38M2 25H26",ink,2));
 const plant=(x,y,s)=>group(`translate(${x} ${y}) scale(${s})`,many(5,i=>group(`rotate(${i*29-56})`,path("M0 2Q-16 -22 0 -36Q16 -21 0 2Z",i%2?leaf:"#91bf66",ink)))+path("M-15 0H15L11 22H-11Z","#eb7542",ink,2)+line("M-13 6H13"));
 const shop=svg("320 182",
 e(172,161,137,10,"#16392b")+e(253,62,47,47,"#f9b84c")+
 many(6,i=>group(`translate(${32+i*46} ${18+(i*19)%41})`,path("M0 -6Q1 0 6 0Q1 1 0 6Q-1 1-6 0Q-1 0 0-6Z",cream)))+
 rect(78,39,153,120,"#eeae61")+rect(67,32,169,9,"#ef7644")+rect(62,28,179,6,cream)+rect(73,42,158,38,"#ffc579")+
 many(5,i=>window(79+i*30,44))+rect(68,79,170,10,cream)+
 rect(83,93,143,65,"#132e27")+rect(92,110,79,32,"#659d84")+rect(87,135,91,15,"#e59c53")+
 many(8,i=>rect(88+i*11,139,6,15,"#f2ba73"))+window(187,109)+
 many(4,i=>group(`translate(${99+i*19} 126)`,rect(0,0,10,8,cream,2)+line("M0 3H10",chili,2)))+
 many(12,i=>group(`translate(${57+i*16} 0)`,path(`M${(6-i)*2} 84h14L16 104Q8 117 0 104Z`,i%2?cream:"#ed6740",ink,1.3)))+
 rect(93,70,121,22,ink,3)+rect(96,73,115,16,cream,1)+'<text x="153" y="85" text-anchor="middle" fill="#193f36" font-size="11" font-family="sans-serif" letter-spacing="2" font-weight="900">KEDAI RASA</text>'+
 plant(58,133,1.25)+plant(249,137,1.02)+plant(273,146,.62)+
 group("translate(149 141)",line("M-5 0L-11 18M5 0L11 18",cream,3)+rect(-19,-4,38,6,"#f59a5d",3)+rect(-4,-12,9,8,cream,2)));
 return {food,shop};
})();
