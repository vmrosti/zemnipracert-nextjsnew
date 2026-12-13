# Obrázky na web – mapa míst a prompty pro AI

Každý obrázek má na webu svůj „slot“. Stačí hotový obrázek uložit pod uvedeným
názvem do složky `public/…` a spustit build. Web ho sám použije místo současného.

## Které AI použít

| Účel | Doporučení | Proč |
|---|---|---|
| **Úprava vaší skutečné fotky** (váš JCB, vaše zakázka) | **Gemini (Nano Banana)** nebo **ChatGPT** – nahrajete fotku a napíšete, co upravit | Zůstane váš skutečný stroj a místo. Je to nejpoctivější a nejlépe to působí. |
| **Nová ilustrační fotka od nuly** | **Midjourney** (nejhezčí fotorealismus), případně **ChatGPT** | Midjourney má nejlepší světlo a atmosféru. ChatGPT přesněji dodrží zadání. |

**Pravidla:**
- Na AI obrázcích nesmí být logo ani nápis JCB (ochranná známka). V promptu je proto vždy „no logos“.
- **Realizace / zakázky jen ze skutečných fotek.** Vydávat AI obrázek za vlastní zakázku by bylo klamání zákazníka.
- Generujte v angličtině a ve vysokém rozlišení (aspoň 2400 px na delší straně). Uložte jako JPG, kvalita cca 85 %.
- Ze 4 variant vyberte tu, kde stroj vypadá fyzikálně správně: rameno, kola a lžíce.

### Společný styl (přidejte na konec KAŽDÉHO promptu)
```
editorial documentary photograph, full-frame camera, 35mm lens, natural soft daylight,
light overcast sky, Czech Vysočina highlands countryside with rolling fields and spruce forests,
realistic soil textures, true-to-life muted colors, crisp detail, no people faces visible,
no text, no logos, no brand names, no watermark
```
V Midjourney přidejte ještě parametry z tabulky (např. `--ar 16:10 --style raw`).

---

## 1. Služby – 8 obrázků (karty na úvodu, přehled služeb, hlavička stránky služby)
Složka: `public/images/sluzby/` · formát **16:10** (např. 2400 × 1500) · Midjourney `--ar 16:10 --style raw`

| Soubor | Prompt |
|---|---|
| `vykopove-prace.jpg` | `a yellow backhoe loader digging a long narrow drainage trench along a sloped garden, fresh brown soil piled beside the trench, low angle view along the trench` |
| `zaklady-rodinnych-domu.jpg` | `freshly excavated strip foundation trenches for a family house on a building plot, straight clean trench walls, string lines and wooden batter boards marking the layout, yellow backhoe loader in the background` |
| `inzenyrske-site-a-pripojky.jpg` | `a narrow utility trench in a residential street, orange PVC sewer pipe and blue water pipe laid on sand bedding at the bottom, layered soil visible in the trench wall, backhoe bucket at the edge of frame` |
| `bazeny-jezirka-jimky.jpg` | `a freshly excavated rectangular pit for a garden swimming pool, smooth vertical walls showing clay and gravel layers, small yellow backhoe loader parked at the edge, family house garden around` |
| `terenni-upravy.jpg` | `a large garden being leveled and graded, smooth fresh topsoil surface, gentle slope shaped by a wide grading bucket, yellow backhoe loader working, tire tracks in soil` |
| `cesty-a-zpevnene-plochy.jpg` | `construction of a gravel driveway to a rural house, compacted crushed stone base with clean edges, yellow backhoe loader spreading gravel with front bucket` |
| `doprava-a-manipulace.jpg` | `a yellow backhoe loader loading soil from its front bucket into a tipper truck on a building site, dust in the air, side view` |
| `demolice.jpg` | `demolition of a small old brick garage in a village, a yellow backhoe loader pulling down the wall, pile of bricks and rubble, safety distance` |

## 2. Úvod – karta „Jeden stroj. Celá stavba.“
Soubor: `public/images/uvod-stroj.jpg` · formát **4:3** (2400 × 1800) · `--ar 4:3 --style raw`

**Nejlepší varianta je skutečná fotka vašeho stroje upravená v Gemini nebo ChatGPT:**
```
Use my photo. Keep the machine exactly as it is. Improve the light to soft natural daylight,
clean up the background, make the sky lightly overcast, keep it photorealistic, do not add any text.
```
AI od nuly:
```
hero shot of a yellow backhoe loader with front loader bucket and rear excavator arm raised,
low three-quarter angle, standing on fresh brown soil at a rural building site
```

## 3. O nás – portrét
Soubor: `public/images/o-nas.jpg` · formát **4:5 na výšku** (1600 × 2000)

**Doporučuji skutečnou fotku majitele u stroje** (třeba z mobilu, stačí za světla). Lidé si chtějí
prohlédnout, komu volají. AI fotka člověka by působila nedůvěryhodně. Do Gemini nebo ChatGPT:
```
Use my photo. Keep the person and the machine unchanged. Balance the exposure, soften harsh shadows,
natural colors, photorealistic, no text.
```

## 4. Realizace – jen skutečné fotky
Složka: `public/images/zakazky/` · formát **na šířku 3:2** · název = slug zakázky z `src/content/projects.ts`
(např. `jezirka-a-bazeny.jpg`, `zaklady-rodinnych-domu.jpg`, `benzina-velke-mezirici.jpg`).
Jakmile tam fotka bude, galerie se na úvodu a na stránce Realizace zobrazí sama.
AI tu použijte jen na vylepšení světla skutečné fotky (prompt jako u bodu 3).

## 5. Co už je hotové a není potřeba generovat
- Hero na úvodu a na stránce Technika: 3D scéna přímo v kódu, žádná fotka.
- Logo, ikony a náhled pro sdílení na Facebooku/WhatsAppu: vyrobené z `LogoNEW.png`.
