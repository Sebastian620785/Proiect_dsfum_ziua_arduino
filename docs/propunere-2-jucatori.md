# Propunere · doi jucători și butonul FOC

Jocurile 3D (**Tancuri 3D** și **Curse 3D**) se joacă în doi, pe ecran împărțit. Fiecare jucător are telefonul lui: înclinarea controlează mișcarea, iar un buton pe ecranul telefonului înseamnă **FOC** la tancuri și **NITRO** la curse. Până la integrare, jocurile merg de la tastatură: jucătorul 1 cu **WASD + Space**, jucătorul 2 cu **săgeți + Enter**.

Propunerea păstrează compatibilitatea: mesajele de acum (`T,x,y` și USB v1) funcționează mai departe, iar jocurile 2D nu se schimbă.

## 1. Mesajul BLE · Android → ESP32

```
T,<x>,<y>,<b>,<p>
```

| Câmp | Valori | Dacă lipsește |
| --- | --- | --- |
| `x`, `y` | `-1000…1000`, ca acum | obligatoriu |
| `b` | `1` dacă butonul a fost apăsat **cel puțin o dată de la mesajul anterior** (sau e ținut apăsat), altfel `0` | `0` |
| `p` | jucătorul ales în aplicație: `1` sau `2` | `1` |

Exemple valide: `T,250,-400` · `T,250,-400,1` · `T,0,0,0,2`. Lungimea maximă devine 17 caractere (`T,-1000,-1000,1,2`). Firmware-ul păstrează câte o stare separată pentru fiecare `p`, cu timeout-ul de 250 ms aplicat pe fiecare jucător.

Pentru că jucătorul vine în mesaj, nu trebuie urmărit ce conexiune BLE e a cui. Rămâne de făcut un singur lucru la conexiune: **după ce se conectează primul telefon, ESP32 trebuie să rămână vizibil** (repornește advertising-ul în `onConnect`), ca să se poată conecta și al doilea. ESP32 acceptă implicit mai multe conexiuni BLE simultane.

## 2. Mesajul USB · ESP32 → laptop

Varianta recomandată, **o placă pentru ambii jucători** (`v:3`):

```json
{"device":"ZiuaPad","v":3,"players":[{"connected":true,"active":true,"x":250,"y":-400,"b":0},{"connected":true,"active":false,"x":0,"y":0,"b":0}]}
```

`players[0]` este jucătorul 1, iar `players[1]` jucătorul 2. Același ritm de ~25 mesaje pe secundă. `b` urmează regula de mai sus: rămâne `1` cel puțin într-un mesaj USB după o apăsare, ca jocul să nu o piardă.

Varianta de rezervă, **două plăci** (câte una pentru fiecare telefon): fiecare placă păstrează formatul v1, adaugă doar `"b"` și are alt nume, `ZiuaPad1` și `ZiuaPad2`. Laptopul deschide ambele porturi COM.

```json
{"device":"ZiuaPad2","v":1,"connected":true,"active":true,"x":250,"y":-400,"b":1}
```

Jocurile citesc deja ambele variante și formatul v1 de acum (fișierul `games/js/3d/controls.js`).

## 3. Aplicația Android

- Selector **Jucător 1 / Jucător 2** la pornire, cu ecranul colorat **roșu** pentru 1 și **albastru** pentru 2, ca să știe copiii al cui e telefonul.
- Telefonul se ține **orizontal**, ca un volan: `x` = înclinare stânga–dreapta, `y` = înclinare față–spate (față = accelerație).
- Un buton mare și rotund în dreapta, sub degetul mare: **FOC / NITRO**.
- Butonul **Calibrează**, ecranul care nu se stinge și reconectare automată la `ZiuaPad`.
- **Înclinare precisă cu giroscopul:** citiți `Sensor.TYPE_GAME_ROTATION_VECTOR`, care combină giroscopul cu accelerometrul. Răspunde mai repede și tremură mai puțin decât accelerometrul singur. Dacă telefonul nu îl are, folosiți `TYPE_GRAVITY`. Unghiul se transformă în axă: **±30° = ±1000**, iar peste 30° rămâne 1000. Trimiteți valoarea brută, fără zonă moartă și fără netezire: laptopul face deja ambele.

## 4. Opțional

Vibrația telefonului când tancul e lovit sau mașina se lovește. Ar cere o comandă laptop → ESP32 pe USB și o caracteristică BLE cu `notify` spre telefon. Se poate adăuga după ce merge restul.

## Test rapid

În nRF Connect, din două telefoane, trimiteți `T,600,0,1,1` și `T,-600,0,1,2`. În Serial Monitor trebuie să apară ambii jucători în `players`, fiecare cu axele lui și `b:1`.
