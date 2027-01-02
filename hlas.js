// Převede větu („dvě vejce, rohlík a 30 g šunky“) na seznam [potravina, gramy].
// Rozpoznává se podle začátků slov bez háčků, aby nevadilo skloňování.
(() => {
  "use strict";
  const fold = x => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // slova oddělená mezerou jdou po sobě; delší název má přednost
  const ALIASES = `
cottage syr=Cottage sýr;rajcat pas+=Rajčatové pasírované (passata);toastov chleb celozrn=Toastový chléb celozrnný;hranol do trouby=Hranolky do trouby (mražené);hranol z trouby=Hranolky do trouby (mražené);zmrzlin smetan=Zmrzlina smetanová;musli s orech=Müsli s ořechy;kebab v tortil=Kebab v tortille
avokad=Avokádo;banan=Banán (bez slupky);batat=Batáty;brambor(y|a|u|am|ami|)$=Brambory;brokolic=Brokolice;cibul=Cibule;cuket=Cuketa
jabl(k|ec|ic)=Jablko;ledov salat=Ledový salát;salat(u|em|)$=Ledový salát;mrk(v|e)=Mrkev;okur=Okurka salátová;paprik=Paprika;pomeranc=Pomeranč (bez slupky)
rajc=Rajčata;cherry rajc=Cherry rajčata;tortil=Celozrnná tortilla;celozrn chleb=Celozrnný chléb;chleb(a|u) celozrn=Celozrnný chléb;chleb(a|u|em|y|)$=Chléb pšenično-žitný
cottage=Cottage sýr;eidam=Eidam 30 %;mlek=Mléko polotučné 1,5 %;plnotucn mlek=Mléko plnotučné 3,5 %;mlek plnotucn=Mléko plnotučné 3,5 %;moz+arel=Mozzarella;moz+arel light=Mozzarella light
skyr=Skyr bílý;tvaroh=Tvaroh polotučný;netucn tvaroh=Tvaroh netučný;tvaroh netucn=Tvaroh netučný;(vejc|vajic|vajec|vejic)=Vejce;hum+us=Hummus
svacink=Tvarohová svačinka zahradní směs;svacink zahrad smes=Tvarohová svačinka zahradní směs;tvaroh svacink=Tvarohová svačinka zahradní směs;tvaroh svacink zahrad smes=Tvarohová svačinka zahradní směs;hovez mlet=Hovězí mleté libové (syrové);mlet hovez=Hovězí mleté libové (syrové);mlet mas=Mleté maso mix (syrové);hovez=Hovězí zadní (syrové);steak=Hovězí steak z roštěné (syrový);hovez steak=Hovězí steak z roštěné (syrový);hovez steak z rosten=Hovězí steak z roštěné (syrový);rosten=Hovězí steak z roštěné (syrový);plec=Vepřová plec libová (syrová);vepr plec=Vepřová plec libová (syrová);vepr plec libov=Vepřová plec libová (syrová);kachn=Kachní prsa bez kůže (syrová);kachn prs=Kachní prsa bez kůže (syrová);kachn prs bez kuz=Kachní prsa bez kůže (syrová);ghi=Ghí (přepuštěné máslo);ghi prepusten masl=Ghí (přepuštěné máslo);prepusten masl=Ghí (přepuštěné máslo);hovez mas=Hovězí zadní (syrové)
sunk=Šunka vepřová nejvyšší jakosti;sunek=Šunka vepřová nejvyšší jakosti;krut sunk=Krůtí šunka výběrová;kurec sunk=Kuřecí šunka výběrová
kur(e|at)=Kuřecí prsa (syrová);kurec mas=Kuřecí prsa (syrová);kurec prs=Kuřecí prsa (syrová);kurec stehn=Kuřecí stehna bez kůže a kosti (syrová);krut=Krůtí prsa (syrová);krut mas=Krůtí prsa (syrová);krut prs=Krůtí prsa (syrová)
losos=Losos filet (syrový);panenk=Vepřová panenka (syrová);vepr panenk=Vepřová panenka (syrová);krkovic=Vepřová krkovice (syrová);vepr krkovic=Vepřová krkovice (syrová);tresk=Treska filé (mražená);krevet=Krevety (mražené);tunak=Tuňák ve vlastní šťávě (okapaný)
lesn ovoc=Lesní ovoce (mražené);zelenin smes=Zeleninová směs na pánev (mražená);zelen fazol=Zelené fazolky (mražené);fazol=Červené fazole (okapané);spenat=Špenát listový (mražený);hras(e|k)=Hrášek (mražený)
arasid masl=Arašídové máslo 100 %;masl(o|a|em|u)$=Máslo;med(u|em|)$=Med;olej=Olivový olej;olivov olej=Olivový olej;ovesn vloc=Ovesné vločky;vlock=Ovesné vločky;passat=Rajčatové pasírované (passata)
testovin=Těstoviny klasické (suché);spaget=Těstoviny klasické (suché);celozrn testovin=Celozrnné těstoviny (suché);ryz(e|i|)$=Rýže basmati (suchá);jasmin ryz=Jasmínová rýže (suchá);ryzov chleb=Rýžové chlebíčky
kuskus=Kuskus (suchý);bulgur=Bulgur (suchý);pohank=Pohanka (suchá);cock=Červená čočka (suchá);cizrn=Cizrna (okapaná);kukuric=Kukuřice (okapaná)
orech=Vlašské ořechy;vlasske orech=Vlašské ořechy;mandl=Mandle;chia=Chia semínka;hrus=Hruška;jahod=Jahody;hroznov vin=Hroznové víno;hrozn=Hroznové víno;kiwi=Kiwi;mandarin=Mandarinka (bez slupky)
rukol=Rukola;polnic=Polníček;cesnek=Česnek;kvetak=Květák;tvaruz=Olomoucké tvarůžky;olomouck tvaruz=Olomoucké tvarůžky;hermelin light=Hermelín light;hermelin figur=Hermelín light;lucin=Lučina light;lucin light=Lučina light;smetan na varen=Smetana na vaření 12 %;kefir=Kefír nízkotučný;nizkotucn kefir=Kefír nízkotučný;kefir nizkotucn=Kefír nízkotučný;(nok|gnoc)=Bramborové noky;brambor nok=Bramborové noky;nektarin=Nektarinka;meloun=Meloun vodní;vodn meloun=Meloun vodní;meloun vodn=Meloun vodní;redkv=Ředkvičky;kysel okur=Kyselá okurka;hned cock=Hnědá čočka (suchá);kysan zel=Kysané zelí;zeli=Kysané zelí;toast=Toastový chléb bílý;toastov chleb=Toastový chléb bílý;celozrn toast=Toastový chléb celozrnný;toast celozrn=Toastový chléb celozrnný
rohli=Rohlík;graham rohli=Grahamový rohlík;baget=Bageta;jogurt=Bílý jogurt 3 %;bil jogurt=Bílý jogurt 3 %;reck jogurt=Řecký jogurt 2 %
syr(a|u|y|em|)$=Eidam 30 %;gouda=Gouda 45 %;goudy=Gouda 45 %;hermelin=Hermelín;balkan=Balkánský sýr;balkan syr=Balkánský sýr;parmaz=Parmazán (Grana Padano);smetan=Zakysaná smetana 12 %;zakysan smetan=Zakysaná smetana 12 %
slanin=Slanina;par(e|)k=Párky;tofu=Tofu natural;pest(o|a|em)$=Pesto bazalkové;kecup=Kečup;majonez=Majonéza;horcic=Hořčice;sojov omac=Sójová omáčka;dzem=Džem;marmelad=Džem
cokolad=Mléčná čokoláda;mlecn cokolad=Mléčná čokoláda;hork cokolad=Hořká čokoláda 70 %;protein=Syrovátkový protein (prášek);corn flakes=Corn flakes;cornflakes=Corn flakes;musli=Müsli s ořechy
piz+=Pizza margherita;rizek=Smažený řízek;rizk=Smažený řízek;smazen rizek=Smažený řízek;smazen rizk=Smažený řízek;smazen syr=Smažený sýr;smazak=Smažený sýr;hranol=Hranolky smažené;smazen hranol=Hranolky smažené;hamburger=Hamburger;burger=Hamburger;kebab=Kebab v tortille
svickov=Svíčková s knedlíkem;gulas=Guláš s knedlíkem;bramborov salat=Bramborový salát;chlebic=Chlebíček;kolac=Koláč;babovk=Bábovka;palacin=Palačinka s marmeládou;palacin s marmelad=Palačinka s marmeládou;langos=Langoš
zmrzlin=Zmrzlina smetanová;chips=Chipsy;brambur=Chipsy;susen=Sušenky máslové;piv=Pivo 10°;vin(o|a|em)$=Víno;kol(a|y|u)$=Kola (slazená);col(a|y|u)$=Kola (slazená);coca col=Kola (slazená)`
    .split(/[;\n]/).filter(Boolean).map(l => { const i = l.lastIndexOf("="); return { w: l.slice(0, i).split(" ").map(p => new RegExp("^(?:" + p + ")")), food: l.slice(i + 1) }; })
    .sort((a, b) => b.w.length - a.w.length);

  const NUM = { pul: .5, pulka: .5, pulku: .5, jeden: 1, jedna: 1, jedno: 1, jednu: 1, dva: 2, dve: 2, tri: 3, ctyri: 4, pet: 5, sest: 6, sedm: 7, osm: 8, devet: 9, deset: 10, dvanact: 12, patnact: 15, dvacet: 20, tricet: 30, ctyricet: 40, padesat: 50, sedesat: 60, sedmdesat: 70, osmdesat: 80, devadesat: 90, sto: 100, dveste: 200, trista: 300, ctyrista: 400, petset: 500 };
  const HUNDRED = /^(ste|sta|set)$/;
  // co znamená jednotka v gramech; null = počet kusů nebo porcí
  const UNITS = [[/^(g|gram.*)$/, 1], [/^(kg|kil(o|a|ogram.*))$/, 1000], [/^(dkg|dek[aou]?)$/, 10], [/^(ml|mililitr.*)$/, 1], [/^(dl|deci.*)$/, 100], [/^(l|litr.*)$/, 1000],
    [/^lzic(k|ek)/, 5], [/^lzic/, 15], [/^(platek|platk|krajic)/, "slice"], [/^hrst/, 30], [/^(hrnek|hrnk|hrnec|sklenic|sklenk)/, 250], [/^misk/, 200], [/^(kelim)/, 150], [/^(ks|kus|porc)/, null]];
  const SLICE = { "Celozrnný chléb": 50, "Chléb pšenično-žitný": 50, "Toastový chléb bílý": 25, "Toastový chléb celozrnný": 25, "Slanina": 10 };
  const PORTION = { "Olomoucké tvarůžky": 50, "Hermelín light": 50, "Lučina light": 20, "Kefír nízkotučný": 250, "Bramborové noky": 150, "Meloun vodní": 250, "Kyselá okurka": 40, "Ředkvičky": 80, "Pivo 10°": 500, "Víno": 200, "Kola (slazená)": 330, "Pizza margherita": 350, "Hranolky smažené": 150, "Svíčková s knedlíkem": 400, "Guláš s knedlíkem": 400, "Bramborový salát": 200, "Mléko polotučné 1,5 %": 250, "Mléko plnotučné 3,5 %": 250,
    "Tvarohová svačinka zahradní směs": 140, "Skyr bílý": 140, "Bílý jogurt 3 %": 150, "Řecký jogurt 2 %": 150, "Máslo": 10, "Ghí (přepuštěné máslo)": 5, "Med": 10, "Olivový olej": 10, "Kečup": 20, "Majonéza": 15, "Hořčice": 10, "Džem": 20, "Sušenky máslové": 40, "Mléčná čokoláda": 20, "Hořká čokoláda 70 %": 20, "Chipsy": 50,
    "Eidam 30 %": 40, "Gouda 45 %": 40, "Hermelín": 40, "Šunka vepřová nejvyšší jakosti": 40, "Krůtí šunka výběrová": 40, "Kuřecí šunka výběrová": 40, "Celozrnný chléb": 50, "Chléb pšenično-žitný": 50, "Toastový chléb bílý": 25, "Bageta": 120, "Vlašské ořechy": 30, "Mandle": 30 };
  // kolik váží 1 g suroviny po uvaření
  const COOKED = { "Rýže basmati (suchá)": 2.8, "Jasmínová rýže (suchá)": 2.8, "Těstoviny klasické (suché)": 2.3, "Celozrnné těstoviny (suché)": 2.3, "Kuskus (suchý)": 2.5, "Bulgur (suchý)": 2.7, "Pohanka (suchá)": 2.6, "Červená čočka (suchá)": 2.4, "Hnědá čočka (suchá)": 2.4 };
  const cookedFactor = f => COOKED[f] || (/\((syrov|mražená\))/.test(f) && !/směs/.test(f) ? .75 : 1);
  const SKIP = /^(a|i|s|se|v|ve|z|na|k|ke|do|si|o|od|bez|jsem|jsme|jedl.*|snedl.*|mel[aoi]?|dal[aoi]?|vypil.*|pil[aoi]?|jeste|trochu|asi|zhruba|kolem|cca|take|taky|dnes|dneska|potom|pak|tomu|plus|knedlik.*|cerstv.*|syrov.*|such.*|bil.*|vepr.*|trouby)$/;

  window.parseFood = (text, foods) => {
    const pc = Object.fromEntries(foods.map(f => [f.n, f.pc]));
    const words = fold(text).replace(/(\d)[,.](\d)/g, "$1·$2").replace(/(\d)(?=[a-z])/g, "$1 ").split(/[^a-z0-9·]+/).filter(Boolean);
    const unitAt = w => UNITS.find(u => u[0].test(w));
    const numAt = w => /^\d/.test(w) ? parseFloat(w.replace("·", ".")) : NUM[w];
    const foodAt = i => ALIASES.find(a => a.w.every((r, k) => words[i + k] && r.test(words[i + k])));
    const grams = ({ food, n, unit }) => {
      const one = PORTION[food] || pc[food] || 100;
      if (!unit) return n == null ? one : n > 20 ? n : n * (pc[food] || one);
      const u = unit[1] === "slice" ? SLICE[food] || 20 : unit[1] == null ? pc[food] || one : unit[1];
      return (n == null ? 1 : n) * u;
    };
    const found = [], unknown = [];
    let n = null, unit = null, cooked = false;
    // „rýže 150 g, šunka 50 g“ má množství až za jídlem
    const last = words.filter(w => !SKIP.test(w)).pop(), after = last != null && (numAt(last) != null || !!unitAt(last)) && words.some((w, i) => foodAt(i));
    const flush = () => { const p = found[found.length - 1]; if (after && p && n != null) { p.n = n; p.unit = unit; } n = unit = null; };
    for (let i = 0; i < words.length; i++) {
      const w = words[i], v = numAt(w), a = v == null && foodAt(i);
      if (v != null) { if (after && unit) flush(); n = n != null && !unit && n >= 20 && v < n ? n + v : v; }
      else if (HUNDRED.test(w) && n != null) n *= 100;
      else if (a) {
        if (after) flush();
        found.push({ food: a.food, n, unit, cooked }); cooked = false; if (!after) n = unit = null;
        i += a.w.length - 1;
      } else if (unitAt(w)) unit = unitAt(w);
      else if (/^(u?varen|pecen|grilovan|dusen|opecen)/.test(w)) { if (foodAt(i + 1) || !found.length) cooked = true; else found[found.length - 1].cooked = true; }
      else if (!SKIP.test(w)) unknown.push(w);
    }
    if (after) flush();
    return { items: found.map(f => [f.food, Math.max(1, Math.round(grams(f) / (f.cooked ? cookedFactor(f.food) : 1)))]), unknown };
  };
})();
