# Integrare fără a aștepta montajul

Fișierele de mai jos sunt exemple pentru [contractul USB v2](protocol.md). Firmware-ul de pe placă rulează momentan USB v1. Exemplele descriu comportamentul așteptat pentru v2 și pot alimenta cititorul de mesaje al aplicației fără port serial.

| Cine | Ce poate face independent | Ce aduce la integrare |
| --- | --- | --- |
| Jocuri | Redă [stările simulate](exemple/stare-v2.ndjson) câte o linie la 40 ms prin cititorul NDJSON al aplicației. Verifică meniul, intrările și efectele de pe ecran. | Loghează comenzile pe care aplicația le-ar trimite pe USB și verifică forma lor cu [exemplele de comenzi](exemple/comenzi-v2.ndjson). |
| ESP32 și Android | Montează piesele pe rând folosind [inventarul panoului](panou.md). Verifică datele în monitorul serial. Pentru eșantioane BLE, poate folosi nRF Connect până e gata aplicația Android. | Citește o stare reală v2 și aplică comenzile de probă folosind `session` din acea stare. |
| Împreună | Conectează laptopul la placa cu USB v2 și testează o rundă cu telefonul și una cu mouse-ul și tastatura. | Confirmă că aceleași mesaje produc aceleași acțiuni ca în datele simulate. |

## Stări ESP32 → laptop

Deschideți testul de meniu cu selecția pe primul joc și cel puțin două opțiuni disponibile. Fișierul de stări simulează întâi un panou complet, apoi o repornire cu panoul dezactivat.

| `session` / `seq` | Ce simulează | Rezultat așteptat |
| --- | --- | --- |
| `42` / `0` | Telefon calibrat, butoane eliberate, `pot:0`, `distanceMm:500` | Axele sunt neutre. Contoarele devin reper fără să declanșeze acțiuni. |
| `42` / `1` | Telefon înclinat, **URMĂTOR** apăsat, `pot:500`, `distanceMm:250` | Axele au semnele din mesaj, iar meniul avansează cu un joc. |
| `42` / `2` | Butonul rămâne ținut, `pot:1000`, `distanceMm:130` | Se schimbă valorile senzorilor. Selecția rămâne la jocul evidențiat. |
| `42` / `3` | Buton eliberat, telefon în poziție neutră, `distanceMm:null` | Eliberarea nu schimbă selecția. Jocul tratează distanța ca indisponibilă. |
| `42` / `4` | Telefon deconectat și butonul **SELECTEAZĂ** apăsat | Axele sunt neutre, iar panoul deschide în continuare instrucțiunile jocului ales. |
| `43` / `0` | ESP32 repornit, intrări și ieșiri fizice dezactivate | Aplicația ia noua stare ca reper și nu declanșează butoane vechi. Mouse-ul și tastatura rămân disponibile. |

După ultima linie, opriți fluxul cel puțin 250 ms. Aplicația marchează conexiunea USB ca inactivă și șterge starea controllerului. După o pauză sau un `session` nou, primul mesaj fixează din nou reperul pentru butoane.

## Comenzi laptop → ESP32

Fișierul de comenzi presupune toate ieșirile configurate și folosește `session:42` ca exemplu. La testul pe placă, înlocuiți-l cu `session` real din `state`. Trimiteți `ping` la 500 ms în paralel cu comenzile. Lăsați timp să observați fiecare efect `fx` înainte de următoarea comandă. Un sunet nou îl înlocuiește pe cel curent.

| `id` | Ce trebuie observat |
| --- | --- |
| `1` | LED roșu și un bip de numărătoare pe buzzerul activ |
| `2` | LED galben. Comanda modifică doar lumina. |
| `3` | LED verde și semnalul de start pe buzzerul pasiv |
| `4` | Avertizare de două bipuri pe buzzerul activ, cu LED-ul verde menținut |
| `5` | Semnalul de final pe buzzerul pasiv |
| `6` | LED-urile și sunetul se opresc |

Pentru fiecare `fx` valid, verificați `ack.ok:true` cu același `id`. Apoi repetați comanda `5` cu ieșirea `passiveBuzzer` dezactivată și un `id` nou. Răspunsul așteptat este `ack.ok:false` cu `error:"unsupported"`. În joc, verificați că lipsa buzzerului păstrează finalul vizual și podiumul. La finalul testului, porniți o lumină și opriți mesajele `ping`. Placa o stinge după expirarea intervalului de 1500 ms.
