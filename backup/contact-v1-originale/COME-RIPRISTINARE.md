# Backup — pagina contatti originale

Versione della pagina CONTACT com'era prima del restyling di novembre 2026
(form "Name / Email / Message" che apriva il programma di posta, contatti sul display del telefono).

La cartella ha la stessa struttura del progetto. Contiene i 4 file da cui dipende la pagina:

- `tools/build.mjs`: struttura HTML della pagina (funzione `contactPage`)
- `site/assets/css/style.css`: stile (sezione `/* ---------- contact ---------- */` e regole responsive)
- `site/assets/js/main.js`: comportamento del form (in fondo al file)
- `data/site.json`: dati (sezione `contact`, senza `intro` e `formEndpoint`)

## Rollback

1. Copia i 4 file di questa cartella sopra quelli del progetto, negli stessi percorsi.
2. Dalla cartella del progetto lancia `node tools/build.mjs --offline`.

Attenzione: sono copie complete dei file. Se nel frattempo hai modificato altre parti
degli stessi file (per esempio lo stile della home o un progetto nuovo in `site.json`),
copiandoli perdi anche quelle modifiche. In quel caso sostituisci solo le parti
indicate sopra.

Il backup sta fuori da `site/`, quindi non finisce online.
