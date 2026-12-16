# CIVICOZERO / Macao — istruzioni per Claude

Sito 3D navigabile (nuvole di punti da Blender/Metashape) del progetto CIVICOZERO, edificio Macao.
Autrice: Elena. **Rispondi sempre in italiano, in modo conciso.**

## Come è fatto il sito

- `index.html` (radice) è **generato**: non modificarlo a mano.
- I sorgenti stanno in `src/`:
  - `src/site_layer.js` — tutta la logica del sito (barra, menu piani/stanze, archivio, intro, mappa).
  - `src/site_css.css` — stili. Molte regole sono aggiunte in coda e sovrascrivono quelle precedenti: controlla le ultime righe prima di aggiungerne altre.
  - `src/site_html.html` — markup della barra, intro e pannelli.
  - `src/sala_base.html` — visualizzatore three.js di base (shader dei punti, navigazione `walk`).
  - `src/build.py` + `src/dec3.py` — uniscono tutto in `index.html`.
- `facciata3d.js` (radice) è la facciata in WebGL puro: si modifica direttamente, non passa dal build.

**Dopo ogni modifica in `src/`:** `python3 src/build.py` (stampa `ok <byte>`).

Attenzione: `build.py` patcha `sala_base.html` cercando **stringhe esatte** (`rep(...)` con assert). Se modifichi una riga di `sala_base.html` che `build.py` sostituisce, l'assert fallisce: modifica la stringa in `build.py` insieme alla riga.

## Provare

Non aprire `index.html` con doppio clic: usa `avvia_con_chrome.command` o `avvia.command`, oppure `python3 -m http.server` nella radice e apri `http://localhost:8000`. Ricarica con Cmd+Maiusc+R.
Elena decide lei quando fare commit e push: non farli senza che lo chieda.

## Regole di design (valgono per ogni nuovo elemento)

- **Palette:** solo grigio chiaro `#808080`, grigio scuro `#121212`, rosso `#c50a0a` (`--rosso`) e bianco.
- Il nome si scrive sempre **CIVICOZERO**, tutto attaccato.
- **Margini generali:** un solo margine per tutti i lati, `--mg0` (16px) in fondo a `site_css.css`. Dentro `#bar` usa `--mg0` (la barra ha già lo zoom), altrove `--mg`. Ogni contenuto vicino ai bordi si allinea lì; niente valori a mano.
- **Bottoni:** grigi, rossi all'hover o quando sono attivi. Quando sono rossi hanno la **freccetta** (`#ic-ar`) in basso a sinistra. Testo e frecce allineati in basso; l'highlight rosso è poco più alto delle maiuscole e finisce sulla linea di base del testo (vale anche per i sottotitoli `#sub span` e i disclaimer `.idis`).
- **Coerenza (richiesta esplicita di Elena):** se chiede una modifica o una transizione per un elemento, applicarla a tutti quelli dello stesso tipo. Hover dei bottoni unico: sfondo .28s `--ez`, freccetta in dissolvenza .25s (blocco "HOVER DEI BOTTONI" in fondo a `site_css.css`).
- **Macao / Archivio** sempre in bold. In mappa "Mappa Macao" (rosso, freccetta); con l'archivio aperto torna "Macao".
- **Transizioni del menu = Smart Animate di Figma:** 0,3 s ease-out. I bottoni esistenti scorrono nella nuova posizione, i nuovi compaiono in dissolvenza. È la funzione `window.smartNav(fn)` in `site_layer.js`: avvolgi in `smartNav` ogni cambiamento della barra.
- Figma: file "civico zero - design" (`C7t0iEHCNlf9dfqnM9RUub`), es. frame 1427:1674 → 1427:1485.

## Comportamento attuale della barra (da non rompere)

- Dentro una stanza: riga 2 = piano, riga 3 = stanza. Clic sul piano → tutti i piani; clic sulla stanza → stanze di quel piano. Ordine = menu generale (`MENU`, `FLN`).
- Con Archivio chiuso, il menu aperto torna corto quando si riprende a navigare (clic/trascinamento fuori dalla barra, frecce/WASD/QE, rotella).
- Con Archivio aperto il menu filtro **resta aperto** dopo una scelta (non collassa) e all'hover su Archivio la freccetta diventa una **X** (= chiudi).
- In chiusura i bottoni che escono si dissolvono sul posto (`.gh` in `smartNav2`), gli altri scorrono: l'inverso dell'apertura.
- Partecipa e Chi siamo stanno in `#nLk`, a 5px l'uno dall'altro come logo/Macao/Archivio. Logo: tracking 2,5%.
- Con Archivio aperto i bottoni piano/stanza si spostano sotto Archivio e fanno da **filtro** (`window.archFilter`). Scegliere una stanza porta anche lì nello spazio. In mappa idem, con "Tutte le stanze". Primo bottone della riga dei piani: "Tutti" = archivio di tutto Macao (solo con Archivio aperto; `archFilter={all:true}` nelle stanze, `null` in mappa).
- Nessuna descrizione rossa all'hover della stanza e nessun nome accanto ad Archivio (tolti su richiesta).
- Archivio: hover su una riga per 0,6 s (`DWELL`) → volo al punto nella stanza (2,6 s).

## Home (lista dei centri)

- Uno scorrimento unico e nativo (`#clist`), tutto dipende dalla **posizione**, non dall'hover: il nome che arriva all'altezza di CIVICOZERO (`FY`) diventa grande e rosso con le info (CIVICOZERO invece è sempre bianco). Logica in `render()`/`goal()` di `site_layer.js`; `STEP` = pixel di scroll per nome; i due numeri in `step()` (5.5 / 7.5) = morbidezza del passaggio, più bassi = più lento. Da fermi ci si assesta sul nome più vicino.
- Posizione 0 = composizione di fine intro (CIVICOZERO + claim + "Scorri per continuare"), sia arrivando dall'intro (`handOff`) sia tornando in cima o dal logo.
- Clic su un nome = lo porta in posizione; clic su Macao già grande (o Invio) = si entra. La facciata dietro è ferma col claim (`window.homeCp`).

## Punti nello spazio

- Stanze: uniform `uFine` = 0,5 (la "via di mezzo"). Versione "messy" = 0 (tolta, ma da ricordare se Elena la richiede). Mappa: `uFineMap` = 0 (aspetto originale).
- Facciata: punti piccoli, rosso ridotto verso il beige; `BASEYAW=-0.45`; stile alternativo "stanze" con `?fac=stanze` o tasto P.
- L'apparizione dei punti accelera mentre l'utente si muove (`window.__lastMove`, ×3,5).

## Prestazioni (da non rompere)

- Dietro la facciata la scena three.js non viene disegnata (`hidden3d` in `sala_base.html`).
- In memoria resta solo la stanza in cui si è: `releaseOthers` in `build.py` riporta le altre ad anteprima, `clrG` in `site_layer.js` libera i buffer. Nuovi oggetti aggiunti a `r.g` devono poter essere liberati lì.
- `data/pavimenti.json` si scarica solo se `FP_ON` è attivo.
- Facciata: la "polvere" disegna solo il primo 1,5% dei punti (il file è già mescolato).
- Particelle per stanza: `KEEP` in `build.py` (scelte di Elena: Salone 85%, Freeshop 90%, Hangar 75%; le altre 100%). `T` nei decoder = punti totali del blocco.
- Non ancora fatto: ridurre i punti in base al computer, alleggerire i `.bin` delle stanze.

## Altro

- L'intro della facciata (audio, sottotitoli, Entra) parte solo con `#home` visibile: controllo in `enter` e `startIntro`, `leaveHome` per avanti/indietro del browser. `showHome` ferma la voce della stanza.
- Passo del mouse (clic e rotella) proporzionale alla stanza: `stepK` in `sala_base.html` (Salone = 1, circa 3,8 m al massimo; Freeshop circa 0,3). Le frecce/WASD hanno velocità uguale ovunque.
- Sottotitoli intro (`intro/sottotitoli.json`): `fmtSub` lega le parole funzionali italiane alla parola seguente (spazio non separabile) e va a capo dopo `.!?…:`. Bottone "Entra" grigio sotto i sottotitoli, compare dopo 7 s.
- Audio intro: se viene messo in pausa da fuori (es. cuffie Bluetooth con sensore) i sottotitoli proseguono con `introExt` e compare `#audHint` per riattivarlo.
- Voce delle intro delle stanze: `ROOM_VOICE` in `site_layer.js` (file in `intro/`, `t` = secondi di ogni frase, `end` = fine del parlato). Ora Salone e Sala riunioni; le altre stanze hanno solo il testo. Se l'audio è bloccato o in pausa il testo prosegue e compare `#roomHint`. Gli originali sono `Intro*.mpeg` nella radice; le copie `.m4a` hanno il volume alzato.
- In sospeso: date mancanti di alcuni centri; refusi "LATTERIA OCCUPTA" e "STECCA DEGLI ARTIGLIANI".

## Eventi nel Salone (aggiunta di Viola)

- Video di eventi reali (figure scontornate a punti) collocati nel Salone, visibili con il bottone "Mostra eventi" (solo nel Salone).
- Codice: `src/eventi.js` e `src/eventi.css`, aggiunti in coda a `site_layer.js` / `site_css.css` da `build.py`. Non toccano il resto del sito: si agganciano a `siteTick` e a `SAL()`.
- Dati: `data/eventi_salone.json` (posizione, scala, didascalia e allineamento con l'originale di ogni video). Video a punti in `data/eventi/` (mp4: colore nella metà alta, trasparenza nella metà bassa), originali in `data/eventi/originali/`.
- Comportamento: cornice rossa sempre visibile; il contenuto affiora con la distanza (soglie `EV_LONTANO`, `EV_MEDIO`, `EV_VICINO`, `EV_PIENO` in `eventi.js`); clic su un video = si va nella sua camera; "Percorso guidato" / "Prossimo evento" con × per uscire; didascalia in basso a sinistra con "Guarda l'originale".
