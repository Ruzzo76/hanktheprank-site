# Hanktheprank — sito statico

Ricostruzione in HTML/CSS/JS statico di https://hanktheprank.altervista.org/

## Struttura
- `site/` — **il sito finito**. Caricalo su qualsiasi hosting. Per vederlo in locale lancia `node tools/serve.mjs` e apri http://localhost:8080. Aprendo `index.html` con doppio clic YouTube blocca i video incorporati (errore 153), quindi i video si aprono su YouTube.
- `data/site.json` — tutti i contenuti: progetti, testi, tag, video YouTube, immagini, contatti.
- `tools/build.mjs` — rigenera le pagine HTML di `site/` partendo da `data/site.json`.
- `site/assets/css/style.css`, `site/assets/js/main.js` — stile e interazioni (da modificare direttamente).
- `reference/` — estrazione del sito originale, con screenshot e contenuti grezzi.

## Modificare i contenuti
1. Modifica `data/site.json`. Per esempio, per aggiungere un progetto crea una voce in `projects` e aggiungi lo slug in `home`.
2. Lancia `node tools/build.mjs`. Le immagini nuove indicate come URL vengono scaricate in automatico in `site/assets/img/`.

## Note
- Gli URL sono gli stessi del vecchio sito (`/wired/`, `/about/`, …).
- Il form contatti invia i messaggi tramite FormSubmit (gratuito, senza account) all'indirizzo in `contact.formEndpoint` di `data/site.json`. **Al primo invio dal sito online arriva un'email di attivazione a quell'indirizzo: va confermata, altrimenti i messaggi non vengono consegnati.** Se l'invio fallisce, il visitatore vede un link per mandare il messaggio con il proprio programma di posta.
- I video usano `youtube-nocookie.com` e il sito non usa cookie propri, quindi il banner cookie non serve.

## Pubblicazione automatica
Ogni push sul ramo `main` mette online le modifiche. GitHub Actions (`.github/workflows/deploy.yml`) rigenera le pagine e carica via FTP su Altervista solo i file cambiati. L'avanzamento si vede nella tab **Actions** del repository. Da lì il deploy si può anche rilanciare a mano ("Run workflow").

- Serve il secret `FTP_PASSWORD` (la password del pannello Altervista) in Settings → Secrets and variables → Actions.
- Le immagini nuove vanno salvate in `site/assets/img/` e incluse nel commit: il deploy non scarica immagini da URL esterni.

## Lavorare in due
1. Clona il progetto: `git clone https://github.com/Ruzzo76/hanktheprank-site.git`
2. Prima di iniziare scarica le ultime modifiche: `git pull`
3. Lavora su un ramo (`git switch -c nome-modifica`), fai push e apri una Pull Request. Il sito si aggiorna solo quando la Pull Request viene unita a `main`, quindi l'altro può controllare la modifica prima che vada online.
