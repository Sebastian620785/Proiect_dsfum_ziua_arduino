# Jocuri pentru laptop

Coechipierul responsabil de jocuri completează catalogul după [șablonul comun](../docs/jocuri.md). Aici intră o singură aplicație de laptop, cu un meniu de jocuri, profil și podium comune. Aplicația singură preia datele de la ESP32 și le transmite jocului activ.

Pentru dezvoltare, parcurge profilul și meniul cu mouse-ul și joacă o rundă completă cu tastatura, cu ESP32 deconectat. Verifică și exemplele din [protocolul ZiuaPad](../docs/protocol.md). Axele vin ca întregi în `[-1000, 1000]` prin USB serial la **115200 baud**. Jocul le poate normaliza împărțindu-le la `1000`. Când telefonul devine inactiv, centrează axele telefonului. Când expiră fluxul serial, tratează și panoul ca indisponibil.

Pentru butoane, potențiometru și distanță poți alimenta cititorul serial cu [stările de test](../docs/exemple/stare-v2.ndjson). [Ghidul de integrare](../docs/integrare.md) explică efectele așteptate și cum poți verifica comenzile de LED și sunet fără panoul conectat.
