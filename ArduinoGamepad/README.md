# ZiuaPad · firmware ESP32

Același firmware servește toate jocurile. Telefonul citește senzorii și trimite două axe prin Bluetooth Low Energy (BLE). ESP32 publică axele pe portul serial USB al laptopului. Jocul decide ce înseamnă fiecare axă. În curse, `x` poate controla direcția. În labirint, `x` și `y` pot înclina tabla.

## Încarcă pe placă

1. Conectează placa la laptop cu un cablu USB de date.
2. Deschide `ArduinoGamepad.ino` în Arduino IDE. Dacă pachetul ESP32 lipsește, adaugă [indexul oficial Espressif](https://espressif.github.io/arduino-esp32/package_esp32_index.json) în **Preferences → Additional Boards Manager URLs** și instalează **esp32 by Espressif Systems** din Boards Manager.
3. Pentru un ESP32 clasic generic (de exemplu, o placă cu modul ESP32-WROOM-32), selectează **ESP32 Dev Module**, apoi portul COM al plăcii și apasă **Upload**.
4. Deschide **Serial Monitor** la **115200 baud**. Ar trebui să vezi linii cu `"device":"ZiuaPad"` și `"connected":false`. Închide Serial Monitor când un joc trebuie să deschidă acel port COM.

## Test din Android

1. În **nRF Connect for Mobile** sau alt client BLE, caută `ZiuaPad` și apasă **Connect**. În Serial Monitor ar trebui să apară `"connected":true`.
2. Deschide caracteristica cu UUID-ul care începe cu `b59a43b1`, selectează **Write**, format **Text/UTF-8**, și trimite `T,250,-400`, fără newline. Poți trimite același mesaj și în format hexazecimal ca `54 2C 32 35 30 2C 2D 34 30 30` dacă aplicația afișează un editor hex.
3. Caută `"active":true,"x":250,"y":-400` în istoricul Serial Monitor. O singură scriere e vizibilă doar aproximativ un sfert de secundă. Dacă trimiți `T,0,0`, axele rămân la zero, însă `active` trece pentru scurt timp pe `true`.

Aplicația controllerului va trebui să trimită valorile senzorilor periodic. Conectarea din setările Bluetooth ale telefonului nu pornește singură trimiterea senzorilor.

Vezi [protocolul ZiuaPad](../docs/protocol.md) pentru UUID-urile complete și formatul ieșirii USB serial.

Versiunea actuală folosește ESP32 și cablul USB. Butoanele, LED-urile, potențiometrul, senzorul de distanță și cele două buzzere sunt descrise în [planul panoului](../docs/panou.md) și în contractul USB v2.

Pentru dezvoltarea panoului pe rând, folosește [probele de integrare](../docs/integrare.md). Ele conțin stările seriale așteptate și comenzi de probă pentru fiecare culoare și fiecare buzzer.
