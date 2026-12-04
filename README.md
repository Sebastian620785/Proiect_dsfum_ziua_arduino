# Ziua Arduino

Proiect pentru Ziua Arduino de la Facultatea de Informatică. Copiii își aleg o poreclă și un avatar, joacă folosind mișcarea telefonului și își văd rezultatul pe podium. ESP32 leagă jocul de telefon și de panoul fizic cu lumini, butoane și sunet.

## Unde lucrăm

| Folder | Conținut |
| --- | --- |
| [`games/`](games/) | Jocurile pentru laptop și citirea comenzilor de la controller |
| [`ArduinoGamepad/`](ArduinoGamepad/) | Firmware-ul ESP32 și pașii de încărcare și testare |
| [`android-controller/`](android-controller/) | Aplicația Android care va trimite datele senzorilor |
| [`docs/protocol.md`](docs/protocol.md) | Contractul BLE, USB serial și comenzile pentru panou |
| [`docs/panou.md`](docs/panou.md) | Componentele, semnalele și pinii propuși |
| [`docs/jocuri.md`](docs/jocuri.md) | Profilul jucătorului, podiumul și șablonul pentru catalogul coechipierului |
| [`docs/demo.md`](docs/demo.md) | Parcursul la stand, împărțirea muncii și verificările |

## Lucru în echipă

- **Jocuri** — stabilește catalogul și regulile, apoi implementează profilul, podiumul și integrarea serială. Poate începe cu tastatura și cu mesajele JSON de exemplu din contract.
- **ESP32 și controller** — lucrează la firmware, legătura BLE, senzorii și comenzile fizice. Aplicația Android trimite aceleași axe pentru toate jocurile.

Fiecare pornește de pe `main` și lucrează pe un branch pentru sarcina lui, de exemplu `feat/jocuri` sau `feat/controller-android`. Pe un remote comun, se face pull request în `main` și celălalt coleg verifică schimbările. Dacă o funcționalitate cere schimbarea unui mesaj, actualizați protocolul și verificați împreună ambele capete ale conexiunii.

## Stadiu

Firmware-ul USB v1 a fost încărcat pe ESP32. În nRF Connect s-au confirmat conectarea BLE și descoperirea serviciului. Documentația v2 descrie implementarea comună pentru jocuri și panou. Testul de trimitere a axelor până la laptop rămâne de confirmat.
