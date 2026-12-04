# ZiuaPad pentru Android

Pentru demo, [controllerul web](../docs/index.html) oferă legătura BLE și calibrarea direct în Chrome pe Android.

## Publicare pe Vercel

După ce `docs/index.html` ajunge pe branch-ul de producție, importați repo-ul în Vercel cu aceste setări.

| Setare | Valoare |
| --- | --- |
| Framework Preset | `Other` |
| Root Directory | `docs` |
| Build Command | Gol |
| Output Directory | Implicit (`.`) |

Vercel va servi `index.html` la adresa HTTPS a proiectului. Deschideți linkul în Chrome pe Android, apăsați **Conectează → ZiuaPad → Calibrează** și țineți pagina în prim-plan cât folosiți controllerul. La prima conectare, Chrome afișează selectorul Bluetooth.

## Aplicație nativă

Controllerul afișează pe telefon giroscopul brut, în rad/s, dacă senzorul este disponibil. Pentru joc, Android calculează înclinarea din senzorul de gravitație sau din accelerometrul filtrat. După calibrare, transmite axele `x` și `y` la `ZiuaPad` prin BLE, conform [protocolului existent](../docs/protocol.md).

## Construire

Proiectul folosește Android SDK 35, Gradle 8.9 și JDK 17. Aplicația rulează pe Android 8 (API 26) sau mai nou. Deschide folderul `android-controller` în Android Studio, sincronizează proiectul cu Gradle Wrapper și instalează SDK 35 dacă lipsește. Rulează modulul `app` pe telefon sau construiește pachetul debug din acest folder cu `./gradlew.bat :app:assembleDebug` în PowerShell ori `sh ./gradlew :app:assembleDebug` pe Linux și macOS. Rezultatul este în `app/build/outputs/apk/debug/app-debug.apk`.

## Test pe telefon și ESP32

1. Deconectează ZiuaPad din nRF Connect. Lasă ESP32 conectat la laptop prin USB și deschide **Serial Monitor** la **115200 baud**.
2. Deschide aplicația **ZiuaPad**, apasă **Conectează** și acordă permisiunea. Pe Android 12 sau mai nou este **Dispozitive din apropiere**, iar pe versiunile mai vechi scanarea BLE poate cere acces la locație.
3. Ține telefonul cu ecranul în sus, în poziția confortabilă de start, apoi apasă **Calibrează**. În monitor ar trebui să apară continuu `active:true`, cu axele aproape de zero în centru.
4. Coboară marginea dreaptă, apoi marginea de sus. Prima mișcare produce `x > 0`, a doua produce `y > 0`. Giroscopul brut indică viteza de rotație în timpul mișcării. Axele de control pot rămâne diferite de zero cât timp ții telefonul înclinat.
5. Apasă **Deconectează**. ESP32 revine la `active:false`, iar axele se centrează. Dacă schimbi orientarea ecranului, calibrează din nou.

Aplicația trimite ultima poziție la un interval țintă de 40 ms după calibrare, inclusiv în centru. Controlul se oprește când aplicația intră în fundal. Pentru test manual prin nRF Connect rămân valabile [instrucțiunile firmware-ului](../ArduinoGamepad/README.md).
