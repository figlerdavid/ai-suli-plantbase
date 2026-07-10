# Megtakarítás egy 5 fős lakberendező irodánál

> Szabadszavas leírás arról, hogyan és miért térül meg a `plantbase` bevezetése egy konkrét forgatókönyvben: egy 5 fős lakberendező iroda, amely sokat rendel növényt, és sokat babrált eddig webshopokkal. A `docs/brs-plantbase.md`-ben lefektetett Hard/Soft ROI keretre épül; a számok illusztratívak, a valós ügyfélszámmal, órabérrel és beszerzési volumennel helyettesítendők.

## A kiinduló helyzet

Az iroda 5 lakberendezője rendszeresen összeállít növénycsomagokat ügyfelek szobáihoz. Ehhez eddig manuálisan kellett webshopokat böngészni: megnézni, milyen növény illik a szoba fényviszonyaihoz és méretéhez, összevetni az árakat és az esetleges akciókat, ellenőrizni a raktárkészletet, és mindezt egyeztetni az ügyfél büdzséjével. Pontosan ez a "sokat babráltunk webshopokkal" jelenség — több fület nyitva tartva, kézzel jegyzetelve, termékenként újra és újra végigmenve ugyanazon a köralapú ellenőrzésen. Ez a manuális munka adja a becsült 10-15 perc/szoba ráfordítást (`docs/brs-plantbase.md`).

## Hard ROI #1 — Időmegtakarítás: hogyan teljesül az 1 szoba < 5 perc KPI

A lényeg nem egy általános "gyorsabb lesz" ígéret, hanem a konkrét mechanizmus: a lakberendező egyetlen természetes nyelvű kérdést tesz fel (pl. "milyen alacsony fényigényű, 40 cm-es helyre férő növényt ajánlasz raktáron, 5000 Ft alatt?"), a `plantbase` ezt SQL-lé fordítja, lefuttatja a katalóguson, és azonnal egy szűkített, releváns listával válaszol — a böngészést, összevetést és ellenőrzést a rendszer végzi el, nem a lakberendezőnek kell webshopok között lapoznia. Ez a réteg (kérdés → SQL → válasz) az, ami a korábbi 10-15 perces manuális kört egy másodperces kérdés-válaszra rövidíti, és ez adja a `< 5 perc/szoba` KPI-t — ezt ebben a projektben élesben is teszteltük, nem csak elméleti becslés.

Illusztrációként, a BRS baseline-ját (havi 5 ügyfél/fő, ügyfelenként átlag 3 szoba) az 5 fős irodára vetítve: havi kb. 25 ügyfél × 3 szoba = 75 szoba/hó. Kézzel 10-15 perc/szoba mellett ez 12,5-18,75 óra/hó; az agenttel, < 5 perc/szoba mellett ez kb. 6,25 óra/hó — azaz nagyságrendileg **6-12 óra/hó, illetve 75-150 óra/év** megtakarítás az egész irodára, ha a valós ügyfélszám hasonló. Ha az iroda ténylegesen több vagy kevesebb ügyfelet szolgál ki havonta, ez a szorzó egyenes arányban cserélhető a valós számra — a lényeg a szobánkénti időcsökkenés, ami skálafüggetlen.

## Hard ROI #2 — Olcsóbb kosár

Ez a haszon ugyanúgy közvetlenül forintosítható, mint az időmegtakarítás, ezért önálló pontot érdemel. A mechanizmus: minden ár-vonatkozású kérdésnél a `plantbase` a tényleges árat (`COALESCE(sale_price, price)`) veszi figyelembe, tehát szisztematikusan érvényesíti az aktuális akciós árat is — ott, ahol egy ember sok tucat termék között könnyen elnézhet egy akciót, a rendszer ezt minden egyes lekérdezésnél automatikusan látja. Emellett a kategórián belüli alternatívák (pl. "mutass 3 legolcsóbb, hasonló pozsgást raktáron") gyorsan összevethetők ár-érték szerint, ami olcsóbb vagy jobb ár-értékű helyettesítő megtalálásához vezethet ugyanarra a célra.

Ennek pontos forint-hatását (pl. "X% alacsonyabb átlagos kosárérték") csak a tényleges havi beszerzési volumen ismeretében lehet kiszámolni — ezt a számot az iroda valós rendelési adataiból kell venni, itt nem találunk ki egy tetszőleges százalékot. Amit viszont biztosan állíthatunk: minél nagyobb a havi beszerzési volumen (egy "sokat rendelő" 5 fős iroda esetén ez jelentős), annál nagyobb az abszolút forint-hatása még egy kis relatív javulásnak is.

## Soft ROI — pontosabb találat, jobb munkaminőség, kevesebb hiba

- **Pontosabb találat:** a lekérdezés pontosan a megadott feltételeknek (fényigény, méret, ár, raktárkészlet) megfelelő növényt adja vissza, nem egy hosszas böngészésből származó "kb. jó" becslést.
- **Jobb munkaminőség:** a rendszer minden alkalommal, következetesen figyelembe veszi a szoba adottságait és az ügyfél büdzséjét — nem hagy ki egy szempontot emberi figyelmetlenségből, ahogy egy hosszú, kézi összevetés során könnyen megeshet.
- **Kevesebb hiba:** nincs kézi átírás egy jegyzetbe vagy táblázatba, nincs elavult ár vagy elfelejtett raktárkészlet-ellenőrzés — a válasz mindig az adatbázis aktuális állapotán alapul.
- **Magabiztosabb, azonnali ügyfél-kommunikáció:** a lakberendező a beszélgetés közben, azonnal tud válaszolni egy ügyfél-kérdésre, nem kell "majd visszajelzek, utánanézek" — ez közvetlenül a BRS-ben megfogalmazott magasabb ügyfélélményt szolgálja.

## Amit ez a leírás nem tartalmaz

Ez a dokumentum egy keret, nem egy pontos pénzügyi modell: a valós ügyfélszám, a lakberendezők tényleges (rezsi)órabére és az iroda havi beszerzési volumene nélkül a fenti számok illusztratívak, nem egzakt előrejelzések. A pontos forint-megtakarítás kiszámításához ezt a három adatot kell az iroda saját számaival helyettesíteni.
