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

În jocurile 3D, butonul **Conectează plăcile ESP32** deschide portul COM. Formatul pentru doi jucători și butonul FOC sunt descrise în [propunerea pentru doi jucători](../docs/propunere-2-jucatori.md). Aplicația citește și formatul v1 de acum, cu un singur telefon pe jucătorul 1.

## Structură

| Fișier | Rol |
| --- | --- |
| `index.html`, `js/main.js` | Meniul cu toate jocurile |
| `js/games/*.js` | Jocurile 2D, desenate pe canvas |
| `3d.html`, `js/3d/app.js` | Pagina jocurilor 3D și ecranul împărțit |
| `js/3d/controls.js` | Tastatura și citirea plăcilor ESP32 prin Web Serial |
| `js/3d/match.js` | Alegerea vehiculului, numărătoarea și finalul rundei |
| `js/3d/tancuri.js`, `js/3d/curse3d.js` | Cele două jocuri 3D |
| `lib/` | Three.js 0.187 (licență MIT), copiat local ca să meargă fără internet |
