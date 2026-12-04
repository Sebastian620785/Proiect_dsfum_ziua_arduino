# Panoul fizic ZiuaPad

## Inventar și interfață pentru jocuri

Inventarul folosește componentele enumerate pentru proiect. Două roluri de buton și trei roluri de LED sunt alocarea propusă pentru demo. Confirmați culorile și numărul pieselor de pe panou și publicați doar ieșirile configurate.

| Componentă | Direcție | Ce citește sau trimite aplicația |
| --- | --- | --- |
| Senzor de mișcare al telefonului Android | Telefon → ESP32 → laptop | BLE `T,x,y`. Aplicația citește `x` și `y` între `-1000` și `1000`. Android folosește gravitația sau accelerația filtrată, în funcție de telefon. |
| Buton **SELECTEAZĂ / START** | Panou → ESP32 → laptop | `buttons.start.down` și `buttons.start.presses`. Confirmă jocul din meniu și pornește runda din ecranul cu instrucțiuni. |
| Buton **URMĂTOR / ACȚIUNE** | Panou → ESP32 → laptop | `buttons.action.down` și `buttons.action.presses`. Mută selecția din meniu, iar în rundă acțiunea este definită de joc. |
| Potențiometru | Panou → ESP32 → laptop | `pot` de la `0` la `1000`. Jocul poate folosi valoarea ca reglaj analogic. `null` înseamnă că intrarea este dezactivată. |
| Senzor de distanță, model de confirmat | Panou → ESP32 → laptop | `distanceMm` în milimetri. `null` înseamnă că nu există o măsurătoare utilizabilă. Poți testa interacțiunea cu valori precum `500`, `250`, `130` și `null`. |
| LED de rol roșu | Laptop → ESP32 → panou | `fx.led="red"`, disponibil când `outputs` conține `red`. În demo poate indica așteptarea. |
| LED de rol galben | Laptop → ESP32 → panou | `fx.led="yellow"`, disponibil când `outputs` conține `yellow`. În demo poate indica pregătirea. |
| LED de rol verde | Laptop → ESP32 → panou | `fx.led="green"`, disponibil când `outputs` conține `green`. În demo marchează startul. |
| Buzzer activ | Laptop → ESP32 → panou | `fx.sound="tick"` sau `"warning"`, dacă `outputs` conține `activeBuzzer`. |
| Buzzer pasiv | Laptop → ESP32 → panou | `fx.sound="go"` sau `"finish"`, dacă `outputs` conține `passiveBuzzer`. |

ESP32 este puntea dintre Bluetooth, USB și panou. Breadboard-ul și conexiunile țin de montaj. O intrare fizică dezactivată se publică drept `null`, iar o ieșire neconfigurată se omite din `outputs`. Starea `connected` se referă la telefon. O stare USB recentă confirmă legătura cu placa, iar `active` arată dacă axele telefonului sunt disponibile.

## Cablare propusă

Alocare propusă pentru un ESP32 clasic, după pinout-ul ESP32-DevKitC V4. Verificați ce pini aduce placa voastră la conector și ce modele de senzor și buzzere aveți înainte de cablare. Alimentați placa prin USB și conectați masele componentelor la GND-ul ei.

| Componentă | Semnal | GPIO propus | Comportament |
| --- | --- | --- | --- |
| Buton **SELECTEAZĂ / START** | Intrare digitală `buttons.start`, activă la `LOW` | `32` | `INPUT_PULLUP`, buton spre GND și filtrare de 25 ms |
| Buton **URMĂTOR / ACȚIUNE** | Intrare digitală `buttons.action`, activă la `LOW` | `33` | `INPUT_PULLUP`, buton spre GND și filtrare de 25 ms |
| Potențiometru | Intrare analogică ADC1 | `34` | Capete la 3V3 și GND, cursor la GPIO34. Calibrați capetele cursei, apoi scalați la `0…1000`. |
| LED roșu, galben, verde | Ieșiri digitale | `25`, `26`, `27` | Rezistor de limitare separat pentru fiecare LED. `330 Ω` este o valoare de pornire pentru LED-uri indicatoare. |
| Senzor de distanță cu TRIG/ECHO | Impuls digital la TRIG și măsurarea duratei ECHO | `18` TRIG, `19` ECHO | Atribuirea este pentru un senzor de tip ultrasonic cu acești pini. Un model I²C va avea altă cablare, dar păstrează `distanceMm`. |
| Buzzer activ | Comandă digitală pornit/oprit | `21` | Bip la tonul propriu, cu polaritatea și driverul potrivite modulului |
| Buzzer pasiv | PWM la frecvența notei, prin LEDC | `22` | Redă note diferite, cu driverul potrivit componentei |

GPIO-urile lucrează cu niveluri de 3,3 V. Dacă ECHO iese la 5 V, folosiți un adaptor de nivel sau un divizor dimensionat pentru GPIO înainte de a-l conecta. Pentru buzzere, verificați tensiunea și curentul nominal. Când componenta cere mai mult curent decât poate furniza GPIO-ul, folosiți un tranzistor sau driver, iar pentru o sarcină inductivă folosiți și protecția cerută de fișa componentei.

Aplicația decide acțiunea butonului în funcție de ecran. Pe [meniul de jocuri](jocuri.md#selectarea-jocului), `buttons.action` mută selecția și `buttons.start` o confirmă. ESP32 continuă să trimită aceleași câmpuri de stare pe toate ecranele.

Firmware-ul citește intrările și redă ieșirile fără să blocheze fluxul serial. Filtrați potențiometrul înainte de scalare și măsurați distanța la intervalul recomandat de fișa senzorului. Folosiți un timeout pentru ecou. Dacă ultima măsurătoare validă are peste 250 ms sau măsurarea curentă eșuează, publicați `null`. Programați secvențele sonore în afara callback-ului BLE.

## Sunete

| `sound` | Dispozitiv | Secvență de referință |
| --- | --- | --- |
| `tick` | Activ | Un bip de 80 ms, pentru numărătoare |
| `warning` | Activ | Două bipuri de 80 ms, separate de 80 ms |
| `go` | Pasiv | `660 Hz` pentru 100 ms, apoi `880 Hz` pentru 140 ms |
| `finish` | Pasiv | `523 Hz` pentru 100 ms, `659 Hz` pentru 100 ms și `784 Hz` pentru 180 ms |
| `off` | Ambele | Oprire imediată |

Redați maximum un efect sonor la un moment dat. Un efect nou înlocuiește efectul curent, iar absența unui buzzer păstrează indicatoarele vizuale din joc. Când pornește placa sau expiră semnalul `ping`, stingeți LED-urile și opriți buzzerele. Pentru stand, fixați panoul și acoperiți zona firelor, lăsând accesibile doar butoanele, potențiometrul și zona de măsurare.

Exemplele de mesaje și rezultatele așteptate pentru fiecare piesă sunt în [testele de integrare](integrare.md).

Referințe hardware · [Pinout Espressif](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) · [LEDC și tonuri](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ledc.html) · [Fișă HC-SR04, dacă acesta este modulul](https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf)
