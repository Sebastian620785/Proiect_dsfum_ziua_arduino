# Demo pentru Ziua Arduino

## Parcurs la stand

1. Copilul își alege porecla și avatarul pe laptop. Din meniul comun, apasă **URMĂTOR** până evidențiază jocul dorit și **SELECTEAZĂ** ca să îi vadă instrucțiunile. Aceiași pași se pot parcurge cu mouse-ul sau cu tastatura.
2. Îi dați telefonul în poziție neutră, apăsați **Calibrează** și îl lăsați să testeze mișcarea înainte să pornească runda.
3. Ecranul și panoul arată numărătoarea. LED-urile trec de la roșu la galben și apoi verde. Buzzerul activ marchează numărătoarea, iar cel pasiv dă semnalul de start.
4. Copilul joacă o rundă scurtă, cu o țintă de 30–60 de secunde pentru situațiile în care așteaptă și alți vizitatori. Jocul arată efectul comenzilor și poate valorifica panoul dacă acele intrări sunt disponibile.
5. La final, buzzerul pasiv redă semnalul de final, iar ecranul afișează rezultatul și podiumul. Operatorul poate trece direct la **Jucător nou**.

Cel mai clar moment de explicat copiilor este calibrarea. „Ține telefonul drept, apoi înclină-l și uită-te la ecran.” După rundă, le puteți arăta traseul semnalului de la telefon prin Bluetooth, apoi prin ESP32 și USB până la joc.

## Împărțirea muncii

| Responsabil | Livrabil | Verificare |
| --- | --- | --- |
| Jocuri | Aplicația de laptop cu meniu, catalog, profil, podium și intrări de la mouse, tastatură și USB | Selecția cu panoul funcționează, iar o rundă completă merge și cu tastatura. Fluxul serial poate fi simulat cu exemplele din contract. |
| ESP32 și Android | Firmware, cablare, indicații de panou și controller Android | Telefonul poate acționa axele, iar laptopul poate citi intrările și comanda separat LED-urile și sunetele. |
| Împreună | Integrarea și repetiția demo-ului | Un vizitator poate juca două runde, poate schimba profilul și poate vedea podiumul actualizat. |

## Probe înainte de eveniment

- În nRF Connect trimiteți `T,250,-400` și găsiți `x:250` și `y:-400` în Serial Monitor. După aproximativ 250 ms axele sunt zero.
- Din aplicația Android, calibrați și verificați direcțiile pe ambele axe. Opriți Bluetooth în timpul unei probe și confirmați revenirea la poziția neutră.
- În USB v2, verificați fiecare buton, cursa potențiometrului și `distanceMm:null` când nu există măsurătoare validă. Rulați o probă cu o componentă opțională dezactivată.
- Trimiteți o comandă `fx`, confirmați `ack` și efectul pe panou, apoi opriți `ping`. Verificați că luminile și sunetul se opresc după 1500 ms.
- Treceți rapid prin două profiluri, un rezultat egal și o reîncercare. Reporniți jocul și verificați că podiumul are aceleași rezultate.
- Cu telefonul deconectat și ESP32 pe USB v2, verificați că **URMĂTOR** trece de la ultimul joc la primul și **SELECTEAZĂ** deschide instrucțiunile. Țineți butonul apăsat și confirmați că nu pornește runda accidental.
- Porniți aplicația fără telefon și fără ESP32. Folosiți mouse-ul pentru profil și meniu, selectați jocul și jucați o rundă cu tastatura până în podium. Repetați selectarea din meniu cu **săgețile** și **Enter**.
