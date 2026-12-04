# Jocuri, profil și podium

## Catalogul jocurilor

Coechipierul responsabil de jocuri definește lista și regulile. Pentru fiecare joc, adaugă aici o fișă cu următoarele câmpuri.

| Câmp | Ce se completează |
| --- | --- |
| ID și nume | ID stabil pentru rezultate și numele afișat publicului |
| Obiectiv | Ce trebuie să facă jucătorul, într-o singură propoziție |
| Comenzi | Acțiunile mapate la telefon, panou și tastatură |
| Parcurs | Cum pornește runda, când se termină și cum se reia |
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
