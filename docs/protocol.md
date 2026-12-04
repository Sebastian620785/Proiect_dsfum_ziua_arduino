# Protocol ZiuaPad v1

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

## ESP32 → laptop prin USB serial

Portul serial funcționează la **115200 baud**. ESP32 trimite un obiect JSON pe linie, de aproximativ 25 de ori pe secundă.

```json
{"device":"ZiuaPad","v":1,"connected":true,"active":true,"x":250,"y":-400}
```

`connected` arată dacă există o conexiune BLE. `active` arată dacă ESP32 a primit un mesaj valid în ultimele 250 ms. Când datele expiră sau telefonul se deconectează, placa trimite `active:false` și readuce ambele axe la zero. După deconectare, placa redevine vizibilă pentru conectare.

```json
{"device":"ZiuaPad","v":1,"connected":true,"active":false,"x":0,"y":0}
```

Un joc poate identifica fluxul după `device` și `v`. La pornire, ignoră eventualele linii de diagnostic de pe portul serial și începe să folosească axele după primul mesaj valid.
