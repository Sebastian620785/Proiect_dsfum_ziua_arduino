# Jocuri pentru laptop

O singură aplicație cu meniu și șase jocuri:

| Joc | Jucători | Control |
| --- | --- | --- |
| Curse | 1 | înclinare stânga–dreapta = volan, față–spate = viteză |
| Labirint | 1 | înclinarea mișcă bila |
| Salvare în spațiu | 1 | înclinarea mișcă racheta |
| Elicopter | 1 | înclinare față–spate = urcă / coboară |
| Tancuri 3D | 2, ecran împărțit | înclinarea conduce tancul, butonul FOC trage |
| Curse 3D | 2, ecran împărțit | înclinarea = volan și accelerație, butonul FOC = nitro |

## Pornire

Dublu-click pe **`index.html`**, în Chrome sau Edge (singurele care pot citi portul USB al plăcii). Merg toate jocurile, și cele 2D, și cele 3D, fără internet și fără server. `porneste.bat` rămâne ca variantă, dacă vreți să le deschideți prin `http://localhost`.

**După ce modifici ceva în `js/3d/`**, rulează `python build3d.py` din folderul `games`. Scriptul pune Three.js și jocurile 3D într-un singur fișier, `js/3d/bundle.js`, pe care îl încarcă `3d.html`. Fără pasul ăsta, modificarea nu apare în joc.

## Tastatură, fără telefon

- Jocurile 2D: săgețile sau WASD. Esc revine în meniu.
- Jocurile 3D: jucătorul 1 cu **WASD + Space**, jucătorul 2 cu **săgeți + Enter**. În ecranul de alegere, tasta **B** face din jucătorul 2 calculatorul.

## Telefon prin ESP32

**Conectarea jucătorilor:** în meniu, apasă **Scanează QR**. Pe ecran apare un cod QR spre controllerul web (`https://ziuapad.vercel.app/`). Copiii îl scanează cu camera, își scriu porecla, aleg avatarul, apasă **Conectează → ZiuaPad** și **Calibrează**. Fereastra se închide singură când se conectează un telefon. Adresa se schimbă din `CONTROLLER_URL`, în `js/qrmenu.js`. Codul QR e generat local de `js/qr.js`, fără internet.

În meniu, butonul **Conectează telefonul (ESP32)** deschide portul COM o singură dată. Conexiunea rămâne activă cât treci de la un joc 2D la altul, iar jocurile 3D o redeschid singure când intri în ele. Dacă nu, apasă **Conectează plăcile ESP32** din pagina 3D.

Cu telefonul, în meniu: înclini stânga / dreapta ca să alegi jocul și ții telefonul înainte o secundă ca să îl pornești. Bara colorată de sub card arată cât mai ai de ținut. În ecranul de alegere 3D, ținutul înainte înseamnă „gata”, la fel ca butonul FOC.

Laptopul face mișcarea mai precisă:
- zonă moartă de 6% în centru, ca tremuratul mâinii să nu miște nimic;
- curbă care dă mișcări fine la înclinări mici;
- netezire a celor 25 de mesaje pe secundă.

Dacă telefonul nu mai trimite date 250 ms, comanda trece pe tastatură. O tastă apăsată are mereu prioritate față de telefon.

Formatul pentru doi jucători și butonul FOC sunt descrise în [propunerea pentru doi jucători](../docs/propunere-2-jucatori.md). Aplicația citește și formatul v1 de acum, cu un singur telefon pe jucătorul 1.

## Probă cu telefonul prin Wi-Fi, fără ESP32

Pentru teste înainte să fie gata plăcuța și aplicația Android. Telefonul trimite înclinarea printr-o pagină web. Laptopul o primește în același format ca de la ESP32, deci se testează exact codul jocurilor.

1. Telefonul și laptopul trebuie să fie în aceeași rețea Wi-Fi. Dacă rețeaua facultății nu lasă dispozitivele să se vadă între ele, pornește hotspot pe telefon și conectează laptopul la el.
2. Pe laptop, dublu-click pe `telefon/porneste-telefon.bat`. La prima pornire, Windows întreabă de firewall: bifează **Private networks** și apasă **Allow**. Fereastra afișează o adresă de forma `http://192.168.x.x:8766`.
3. Pe telefon, în Chrome, deschide adresa afișată. Dacă pagina spune că senzorii sunt blocați:
   - deschide `chrome://flags/#unsafely-treat-insecure-origin-as-secure`;
   - scrie aceeași adresă și pune **Enabled**;
   - apasă **Relaunch**.
4. Pe telefon:
   - alege **Jucător 1**;
   - ține telefonul orizontal, ca pe un volan, și apasă **Calibrează**;
   - dacă stânga și dreapta sau față și spate ies pe dos, bifează căsuța de inversare.
5. Pe laptop, deschide `index.html` și apasă **Telefon prin Wi-Fi (test)**. Eticheta de lângă buton devine „Telefon conectat prin Wi-Fi”. Jocurile 3D folosesc aceeași conexiune. Un al doilea telefon poate intra ca **Jucător 2**.

## Structură

| Fișier | Rol |
| --- | --- |
| `index.html`, `js/main.js` | Meniul cu toate jocurile |
| `telefon/` | Serverul și pagina pentru proba cu telefonul prin Wi-Fi |
| `js/pad.js`, `js/input.js` | Citirea plăcii prin Web Serial și combinarea telefon + tastatură pentru jocurile 2D |
| `js/games/*.js` | Jocurile 2D, desenate pe canvas |
| `3d.html`, `js/3d/app.js` | Pagina jocurilor 3D și ecranul împărțit |
| `js/3d/controls.js` | Tastatura și citirea plăcilor ESP32 prin Web Serial |
| `js/3d/match.js` | Alegerea vehiculului, numărătoarea și finalul rundei |
| `js/3d/tancuri.js`, `js/3d/curse3d.js` | Cele două jocuri 3D |
| `lib/` | Three.js 0.187 (licență MIT), copiat local ca să meargă fără internet |
