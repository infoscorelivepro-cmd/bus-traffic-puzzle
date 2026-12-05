# Bus Traffic Puzzle

Puzzle game in Expo / React Native. Tocca i bus per farli uscire dal parcheggio
nella direzione della freccia, portali al punto d'imbarco e fai salire i
passeggeri del colore giusto. Obiettivo: svuotare il parcheggio.

## Regole

- Ogni bus si muove **solo nella direzione della sua freccia**.
- Se davanti c'è un altro bus o un muro (✕) il bus urta e torna indietro: la mossa è persa.
- Se la strada è libera il bus esce e occupa un posto d'imbarco libero (4 di base).
- Il primo passeggero della fila sale **solo su un bus del suo colore**. Un bus pieno (3 posti) parte e libera il posto.
- **Vittoria**: parcheggio vuoto e tutti i passeggeri a bordo.
- **Sconfitta**: posti d'imbarco tutti occupati e il primo passeggero non ha un bus del suo colore, oppure mosse finite.
- Stelle: 3 senza urti, 2 con al massimo 2 urti, 1 altrimenti.

Power-up (monete): Annulla 🪙10, Aiuto 🪙20 (il solver indica il bus giusto), +1 posto d'imbarco 🪙50.
Video con premio: +3 mosse, oppure +1 posto quando perdi. Con l'abbonamento i premi sono gratis.

## Avvio

```bash
npm install
npx expo start          # apri con Expo Go (SDK 58) o premi "w" per il browser
npm test                # test della logica di gioco + verifica di tutti i livelli
```

## Livelli

I livelli sono in `levels/levels.json` (40 livelli, difficoltà crescente).
Sono generati da `src/game/generator.js` e ognuno è verificato risolvibile dal solver
(`src/game/solver.js`, DFS con memoization: sostituisce il prototipo Python A*).

```bash
npm run levels                         # rigenera 40 livelli
node scripts/generate-levels.js 80 42  # 80 livelli con seed 42
npm run levels:check                   # controlla che siano tutti validi e risolvibili
```

Formato di un livello:

```json
{
  "id": 1, "width": 4, "height": 5, "capacity": 3, "dockSlots": 3, "moves": 8,
  "walls": [[2, 3]],
  "buses": [{ "id": 1, "color": "red", "x": 0, "y": 1, "dir": "down", "len": 2 }],
  "queue": ["red", "red", "red"]
}
```

`x,y` è la cella in alto a sinistra del bus; `len` le celle occupate lungo l'asse della freccia.
Per ogni colore il numero di passeggeri deve essere `capacity ×` il numero di bus di quel colore.

## Struttura

```
App.js                      navigazione, progressi, abbonamento, interstitial
src/game/engine.js          regole (movimento, blocchi, imbarco, vittoria/sconfitta)
src/game/solver.js          solver + aiuto + stima difficoltà
src/game/generator.js       generatore di livelli risolvibili
src/screens/                Home, Livelli, Gioco
src/components/             Parcheggio animato, imbarco/fila, paywall, annunci
src/monetization/config.js  ← QUI vanno gli ID AdMob e le chiavi RevenueCat
```

## Monetizzazione

| Tipo | Dove |
|---|---|
| Native ad | Home |
| Interstitial | ogni 3 livelli completati (`interstitialEveryLevels`) |
| Rewarded | +3 mosse, +1 posto d'imbarco |
| Abbonamento | 1,99 €/settimana o 4,99 €/mese, rimuove gli annunci |

In **Expo Go e nel browser** annunci e acquisti sono **simulati** (schermata di prova), così
si può provare tutto il flusso. AdMob e RevenueCat veri funzionano solo in una
**development build o build di produzione** (EAS Build), perché usano codice nativo.

Da fare con i tuoi account:

1. **AdMob**: crea l'app Android e iOS, poi 3 unità (Interstitial, Rewarded, Native avanzato) per piattaforma.
   - App ID → `app.json` → `plugins` → `react-native-google-mobile-ads` (ora ci sono gli ID di **test** di Google).
   - ID unità → `src/monetization/config.js` (con `null` si usano gli annunci di test).
   - Prima della pubblicazione aggiungi il consenso GDPR (UMP) dove indicato in `src/monetization/ads.js`.
2. **Store**: crea gli abbonamenti (es. `noads_weekly` 1,99 €, `noads_monthly` 4,99 €) in App Store Connect e Google Play Console.
3. **RevenueCat**: entitlement `no_ads` con i due prodotti, offering `default` con i pacchetti Weekly e Monthly;
   copia le chiavi pubbliche SDK (iOS `appl_…`, Android `goog_…`) in `src/monetization/config.js`.

## Pubblicazione con l'account Expo `maxnapol17`

```bash
npx expo logout
npx expo login                 # username: maxnapol17 (non l'email se la login fallisce)
npx expo whoami                # deve stampare maxnapol17
npm install -g eas-cli
eas init                       # crea il progetto su expo.dev e scrive il projectId in app.json
```

Build (il piano gratuito ha un numero limitato di build al mese):

```bash
eas build --profile development --platform android   # APK di sviluppo: annunci/acquisti veri
eas build --profile preview --platform android       # APK da installare e far provare
eas build --profile production --platform all        # per Play Store / App Store
eas submit --platform android                        # invio allo store
```

Senza crediti EAS si può compilare in locale: `npx expo run:android` (serve Android Studio)
oppure `eas build --platform android --profile preview --local`.
Per provare subito senza build basta `npx expo start --tunnel` e aprire il QR con Expo Go.
