# Ziua Arduino

Jocuri pentru laptop controlate prin mișcarea telefonului și prin componente conectate la ESP32. Telefonul trimite comenzile prin Bluetooth Low Energy, iar ESP32 le transmite jocului prin USB serial. Primul joc este o cursă cu telefonul folosit ca volan.

## Unde lucrăm

| Folder | Conținut |
| --- | --- |
| [`games/`](games/) | Jocurile pentru laptop și citirea comenzilor de la controller |
| [`ArduinoGamepad/`](ArduinoGamepad/) | Firmware-ul ESP32 și pașii de încărcare și testare |
| [`android-controller/`](android-controller/) | Aplicația Android care va trimite datele senzorilor |
| [`docs/protocol.md`](docs/protocol.md) | Formatul comun al mesajelor BLE și USB serial |

## Lucru în echipă

- **Jocuri** — implementează cursa și citirea portului serial. Poate dezvolta și testa direcția cu tastatura și cu mesajele JSON din documentație până integrează placa.
- **ESP32 și controller** — lucrează la firmware, legătura BLE, senzorii și comenzile fizice. Aplicația Android trimite aceleași axe pentru toate jocurile.

Fiecare pornește de pe `main` și lucrează pe un branch pentru sarcina lui, de exemplu `feat/cursa` sau `feat/controller-android`. Pe un remote comun, se face pull request în `main` și celălalt coleg verifică schimbările. Dacă o funcționalitate cere schimbarea unui mesaj, actualizați protocolul și verificați împreună ambele capete ale conexiunii.

## Stadiu

Firmware-ul a fost încărcat pe ESP32, iar pe Android s-au confirmat conectarea BLE și descoperirea serviciului. Testul de trimitere a axelor până la laptop, jocul de curse și aplicația Android sunt pașii următori.
