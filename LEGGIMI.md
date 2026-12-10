# Sito CIVICOZERO – Macao

## Avviare in locale
Opzione A: doppio clic su `avvia_con_chrome.command` (apre Chrome con i file locali abilitati; non serve altro).
Opzione B:
Doppio clic su `avvia.command` (la prima volta: tasto destro > Apri). Oppure da terminale:
`python3 -m http.server 8000` e apri http://localhost:8000
Non aprire index.html con doppio clic: serve un server (i dati si caricano con fetch).

## Flusso
1. **Home**: facciata a tutto schermo (`assets/facciata.png`) con intro a sottotitoli. Finita l'intro compare "Entra nel Macao" (si può saltare).
2. **Sala**: si entra nel Salone e compare la spiegazione (`assets/sala.png` + testo in `index.html`, blocco `#guide`).
3. **Navigazione**: WASD/frecce per muoversi, mouse per guardare, Cmd/Opzione + frecce per ruotare.
4. **Cambio stanza**: attraversando una porta compare il pop-up "Vuoi andare alla prossima stanza?"; oppure il pulsante "Vista dell'edificio".
5. **Barra in alto**: CIVICOZERO > Luoghi / Macao > Salone (si aggiorna con la stanza).

## Cosa modificare
- Sottotitoli: `intro/sottotitoli.json` (campi t = secondo di inizio, d = durata, text).
- Immagini home e sala: sostituisci `assets/facciata.png` e `assets/sala.png` con i tuoi export.
- Font: vedi `fonts/LEGGIMI.txt`.
- Porte: `data/porte.json`. Per crearle: premi **G** mentre sei nella stanza, posizionati sulla porta e aggiungila; copia il JSON mostrato in `porte.json`. Campi: stanza, x, y, r (raggio), a (stanza di destinazione).
- Tasto **H**: mostra il pannello tecnico (e il pulsante "Imposta ingresso qui").
- Link Partecipa / Dove siamo: in `index.html` (id `lPart`, `lDove`), ora sono "#".

## Pubblicare
Carica l'intera cartella su un hosting statico (Netlify, GitHub Pages, Vercel). I dati pesano circa 240 MB.
