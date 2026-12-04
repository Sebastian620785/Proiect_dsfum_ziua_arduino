# Contract de comunicare ZiuaPad

| Legătură | Sens | Rol |
| --- | --- | --- |
| Bluetooth Low Energy | Android → ESP32 | Înclinarea telefonului, calibrată pe Android |
| USB serial | ESP32 → laptop | Starea telefonului și, în v2, intrările panoului |
| USB serial | Laptop → ESP32, din v2 | Comenzi luminoase și sonore și semnal de prezență |
| Pini ESP32 | Intrări și ieșiri | [Butoane, potențiometru, senzor, LED-uri și buzzere](panou.md) |

**Disponibil acum** · BLE și starea USB v1. **De implementat** · contractul USB v2. BLE păstrează aceeași caracteristică și același format în ambele versiuni USB.

## Android → ESP32 prin BLE

| Parametru | Valoare |
| --- | --- |
| Nume BLE | `ZiuaPad` |
| UUID serviciu | `b59a43b0-e84c-4c65-919c-120dbb6fd907` |
| UUID caracteristică de intrare | `b59a43b1-e84c-4c65-919c-120dbb6fd907` |
| Scriere BLE | Write sau Write Without Response |
| Mesaj BLE | Text ASCII `T,<x>,<y>`, câte un mesaj per scriere, fără newline |
| Axe | Întregi de la `-1000` la `1000`, cu `0` în centru. `x` pozitiv înseamnă dreapta. `y` pozitiv înseamnă înainte. |
| Frecvență recomandată | Un mesaj la 40 ms, inclusiv în poziția de centru |

Exemplu de mesaj valid `T,250,-400`.

Telefonul descoperă serviciul după UUID, citește senzorul de gravitație sau accelerația filtrată, adaptează axele la orientarea ecranului și memorează poziția neutră la **Calibrează**. Trimite doar ultimul eșantion la fiecare interval. Poziția neutră trimite `T,0,0`. ESP32 ignoră scrierile invalide. Începutul controlului se vede în starea USB, iar feedbackul pentru jucători apare pe ecran și pe panou.

## USB serial

Folosiți **115200 baud**, **8N1**, UTF-8. Fiecare mesaj este un obiect JSON pe o singură linie, terminată cu `LF`. Cititorul acceptă și `CRLF`, recompune liniile fragmentate și ignoră liniile de pornire sau JSON-ul invalid. În v2, o linie are cel mult 512 octeți înainte de `LF`. Dacă se depășește limita, cititorul ignoră octeții până la următorul `LF`. O singură aplicație ține portul deschis. Închideți Serial Monitor înainte să porniți jocul pe același COM.

### USB v1 · telemetrie existentă

ESP32 trimite aproximativ 25 mesaje pe secundă:

```json
{"device":"ZiuaPad","v":1,"connected":true,"active":true,"x":250,"y":-400}
```

`connected` arată dacă există o conexiune BLE. `active` arată dacă ESP32 a primit un mesaj valid în ultimele 250 ms. Când datele expiră sau telefonul se deconectează, placa trimite `active:false` și readuce ambele axe la zero. După deconectare, placa redevine vizibilă pentru conectare.

```json
{"device":"ZiuaPad","v":1,"connected":true,"active":false,"x":0,"y":0}
```

Un joc poate identifica fluxul după `device` și `v`. La pornire, ignoră eventualele linii de diagnostic de pe portul serial și începe să folosească axele după primul mesaj valid.

### USB v2 · stare ESP32 → laptop

ESP32 trimite periodic câte o stare completă, cu o țintă de 25 mesaje pe secundă. Păstrează câmpurile v1 și adaugă intrările panoului. Jocurile folosesc câmpul `v` la alegerea formatului și ignoră câmpurile suplimentare pe care nu le cunosc.

```json
{"device":"ZiuaPad","v":2,"type":"state","session":83,"seq":1480,"connected":true,"active":true,"x":250,"y":-400,"pot":650,"distanceMm":132,"buttons":{"start":{"down":false,"presses":42},"action":null},"outputs":["red","yellow","green","activeBuzzer","passiveBuzzer"]}
```

| Câmp | Contract |
| --- | --- |
| `device`, `v`, `type` | `ZiuaPad`, `2`, `state` |
| `session` | ID de pornire `uint32`, generat din nou de ESP32 la fiecare boot |
| `seq` | Contor de mesaje `state` de la `0`, incrementat modulo 2³² |
| `connected`, `active`, `x`, `y` | Ca în v1. Dacă `active` este `false`, `x` și `y` sunt `0`. Intrările panoului rămân valabile. |
| `pot` | Întreg de la `0` la `1000`, crescător la rotirea spre dreapta. `null` dacă intrarea este dezactivată. |
| `distanceMm` | Milimetri, întreg pozitiv. `null` la lipsă de ecou, măsurare expirată, valoare în afara plajei senzorului sau intrare dezactivată. |
| `buttons.start`, `buttons.action` | `null` pentru buton neconfigurat sau `{ "down": boolean, "presses": uint32 }`. `presses` începe la `0` și crește modulo 2³² la fiecare apăsare confirmată. |
| `outputs` | Listă cu ieșirile configurate, folosind numai `red`, `yellow`, `green`, `activeBuzzer`, `passiveBuzzer`. Lista goală înseamnă că panoul de feedback este dezactivat. |

Jocul folosește primul mesaj valid ca reper pentru contoarele butoanelor, inclusiv după reconectare, repornire sau expirarea stării. La mesajele următoare, un contor modificat declanșează cel mult o acțiune pentru butonul respectiv pe actualizare. O apăsare ținută se citește separat din `down`. Dacă nu sosește o stare validă timp de **250 ms**, jocul centrează axele, eliberează butoanele și tratează senzorii ca indisponibili până la o stare nouă. Jocul poate păstra comanda din tastatură disponibilă.

În [meniul comun](jocuri.md#selectarea-jocului), aplicația mapează `buttons.action` la următorul joc și `buttons.start` la confirmare. Meniul funcționează cu panoul pe USB v2 chiar și când `connected:false` pentru telefon.

### USB v2 · comenzi laptop → ESP32

După prima stare v2, jocul trimite imediat `ping` cu `session` curent, apoi repetă la fiecare **500 ms**. `ping` menține ieșirile disponibile și nu primește răspuns individual.

```json
{"v":2,"type":"ping","session":83}
```

Jocul trimite `fx` când se schimbă o lumină sau trebuie redat un sunet. `id` este un întreg pozitiv de maximum `2147483647`, unic pentru comenzile din conexiunea curentă. `led` și `sound` sunt opționale. O cheie omisă lasă efectul curent să continue. Cel puțin una dintre ele trebuie să fie prezentă.

```json
{"v":2,"type":"fx","session":83,"id":9,"led":"green","sound":"go"}
{"v":2,"type":"fx","session":83,"id":10,"led":"off","sound":"off"}
```

| Câmp | Valori și comportament |
| --- | --- |
| `led` | `off`, `red`, `yellow`, `green`. Culoarea aleasă stinge celelalte LED-uri și rămâne activă până la o altă comandă sau expirarea conexiunii. |
| `sound` | `off`, `tick`, `warning`, `go`, `finish`. Un sunet nou îl înlocuiește pe cel curent. Efectele sunt [definite în documentația panoului](panou.md#sunete). |

Pentru `fx` cu `id` valid și `session` curent, ESP32 răspunde cu `ack`. Dacă oricare dintre efectele cerute este invalid sau lipsește, comanda se respinge în întregime. Jocul poate evita acest caz citind `outputs` și omițând ieșirile indisponibile.

```json
{"device":"ZiuaPad","v":2,"type":"ack","session":83,"id":9,"ok":true}
{"device":"ZiuaPad","v":2,"type":"ack","session":83,"id":11,"ok":false,"error":"unsupported"}
```

| Cod | Situație |
| --- | --- |
| `bad_payload` | Lipsește o cheie necesară sau o valoare are tip sau format invalid |
| `unsupported` | Culoarea sau buzzerul cerut lipsește din `outputs` |
| `no_heartbeat` | ESP32 nu a primit un `ping` valid în ultimele 1500 ms |

Se ignoră mesajele cu altă versiune, alt `session`, tip necunoscut sau, pentru `fx`, fără `id` valid. După **1500 ms** fără `ping`, ESP32 stinge LED-urile și oprește ambele buzzere. La reconectare, jocul retrimite starea vizuală curentă fără să reia sunete vechi. Jocul nu așteaptă `ack` pentru a continua runda și nu retransmite automat efectele sonore la lipsa lui.

### Compatibilitate la integrare

1. Cu USB v1, jocul folosește axele, ține panoul dezactivat și omite comenzile seriale.
2. Cu USB v2, jocul folosește tot ce este disponibil în `state`. Câmpurile `null` și lista `outputs` permit ca panoul să fie montat treptat.
3. Jocul tratează evenimentele de joc și starea serială separat. Animația numărătorii inverse pornește după ceasul jocului, iar LED-urile și sunetele o urmează când placa este disponibilă.

[Ghidul de integrare](integrare.md) conține secvențe NDJSON de intrare și ieșire pentru testarea acestui contract.
