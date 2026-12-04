# Jocuri, profil și podium

## Aplicația de pe laptop

Aplicația deschide un meniu cu toate jocurile disponibile, profilul curent și accesul la podium. Jocurile rulează în aceeași fereastră. Meniul păstrează profilul și conexiunea serială la trecerea între jocuri. Aplicația deschide portul pentru ESP32 o singură dată pe conexiune, iar jocurile primesc aceleași intrări prin ea.

Meniul arată clar jocul evidențiat și comenzile `URMĂTOR` și `SELECTEAZĂ` de pe panou. Confirmarea deschide instrucțiunile jocului ales. Jucătorul vede comenzile disponibile înainte să înceapă numărătoarea. După rundă, **Mai joacă o dată** păstrează profilul, iar **Meniu jocuri** permite alegerea altui joc.

### Selectarea jocului

| Acțiune | Breadboard | Tastatură | Mouse |
| --- | --- | --- | --- |
| Schimbă jocul evidențiat | **URMĂTOR** (`buttons.action`). Ultimul joc duce înapoi la primul. | **← / →** | Mută cursorul la jocul dorit |
| Deschide jocul evidențiat | **SELECTEAZĂ** (`buttons.start`) | **Enter** | Click pe cardul jocului |
| Pornește runda din ecranul de instrucțiuni | **SELECTEAZĂ** | **Enter** | Click pe **Start** |

Meniul răspunde la o apăsare fizică o singură dată, folosind contorul `presses`. O apăsare ținută nu schimbă repetat jocul. După o tranziție între ecrane, butonul trebuie eliberat și apăsat din nou pentru următoarea confirmare. În timpul rundei, butoanele sunt mapate de jocul activ. **Esc** și butonul vizibil **Meniu jocuri** permit revenirea la meniu. În timpul editării poreclei, tastele de navigare rămân ale câmpului de text, iar butoanele panoului nu schimbă ecranul.

### Testare fără hardware

Aplicația pornește și fără un port serial disponibil, fără telefon și fără breadboard. Mouse-ul poate parcurge ecranele de profil, meniu, instrucțiuni și podium. Tastatura poate parcurge meniurile și juca fiecare rundă. Fiecare joc documentează tastele sale înainte de start, de exemplu **săgețile** pentru direcție și **Space** pentru acțiune.

Opțiunea **Tastatură** permite testarea unei runde chiar dacă controllerul este conectat. În acel mod, jocul citește comenzile de joc de la tastatură și mouse, iar panoul poate afișa luminile și sunetele dacă este disponibil. Opțiunea **Controller** citește telefonul și panoul conform [contractului serial](protocol.md). Dacă telefonul sau USB-ul se deconectează în timpul rundei, aplicația centrează axele afectate și lasă jucătorul să treacă la tastatură. Un joc care folosește un senzor fizic definește și o comandă cu tastatura sau mouse-ul pentru aceeași acțiune.

## Catalogul jocurilor

Coechipierul responsabil de jocuri definește lista și regulile. Pentru fiecare joc, adaugă aici o fișă cu următoarele câmpuri.

| Câmp | Ce se completează |
| --- | --- |
| ID și nume | ID stabil pentru rezultate și numele afișat publicului |
| Obiectiv | Ce trebuie să facă jucătorul, într-o singură propoziție |
| Comenzi | Acțiunile mapate la telefon și panou, plus comenzile echivalente pentru testarea locală |
| Parcurs | Cum pornește runda, când se termină și cum se reia din meniul comun |
| Rezultat | Unitate, ordine de clasare și condiții de omologare |
| Panou | Efectele din contract care urmează evenimentele jocului |
| Moduri | Dificultăți sau variante cu clasament propriu, dacă există |

## Profilul jucătorului

Flux comun pentru toate jocurile: **poreclă → avatar → joc → rezultat → podium**. Copilul scrie o poreclă aleasă de el. Acceptați 2–16 caractere după eliminarea spațiilor de la capete, inclusiv litere cu diacritice, cifre, spații, cratimă și `_`. Afișați porecla ca text. Pentru invitații care vor să joace imediat, oferiți o poreclă de tipul `Pilot 07` și un avatar implicit.

Avatarul se alege dintr-o grilă de **6–8 personaje originale generate cu AI**. Pregătiți imagini pătrate, cu siluete clare și expresii prietenoase. Evitați textul în imagini și personaje recognoscibile din jocuri sau desene existente. Păstrați fișierele în `games/assets/avatars/` și dați fiecăruia un ID stabil, un nume de afișat și un text alternativ. Meniul de avatar folosește imagini locale, astfel încât standul să poată funcționa fără acces la internet. Lista de imagini este de realizat la implementarea interfeței.

Păstrați profilul când copilul alege **Mai joacă o dată**. **Jucător nou** deschide din nou ecranul de profil. Asociați intern un ID fiecărui profil ca două porecle identice să poată avea rezultate proprii. Afișați doar porecla și avatarul. La stand, folosiți porecle alese pentru eveniment și săriți peste fotografii sau alte date de identificare.

## Podiumul

- Afișați primele trei rezultate ale jocului și modului selectat, cu poziția, avatarul, porecla și rezultatul. Sub podium, arătați rezultatul curent chiar dacă jucătorul rămâne în afara primelor trei locuri.
- Fiecare joc declară ordinea clasării. Pentru un joc pe timp câștigă valoarea mai mică, iar pentru un joc pe puncte câștigă valoarea mai mare. La egalitate, păstrați în față rezultatul obținut primul.
- Salvați cel mai bun rezultat al fiecărui profil pentru fiecare joc și mod. Rundele abandonate sau încheiate cu o eroare de integrare rămân fără rezultat omologat. Reîncercarea păstrează profilul și poate îmbunătăți rezultatul.
- Păstrați clasamentul local pe laptop pentru durata evenimentului, inclusiv după repornirea aplicației. Operatorul îl poate goli înainte sau după eveniment cu confirmare.

Forma logică a unui rezultat, independent de engine sau limbaj:

```json
{"playerId":"p-17","nickname":"Pilot 07","avatarId":"robot-luna","gameId":"exemplu","modeId":"standard","value":15340,"unit":"ms","finishedAt":"2026-12-04T10:07:18Z"}
```

Ordinea de clasare și unitatea afișată vin din configurația jocului. `finishedAt` este ora UTC la terminare. La aceeași valoare și același timestamp, păstrați ordinea de înregistrare locală.
