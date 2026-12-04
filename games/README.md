# Jocuri pentru laptop

Coechipierul responsabil de jocuri completează catalogul după [șablonul comun](../docs/jocuri.md). Aici vor intra implementările pentru laptop și interfața comună de profil și podium.

Pentru dezvoltare, testează jocul cu tastatura și cu exemplele din [protocolul ZiuaPad](../docs/protocol.md). Axele vin ca întregi în `[-1000, 1000]` prin USB serial la **115200 baud**. Jocul le poate normaliza împărțindu-le la `1000`. Când telefonul devine inactiv, centrează doar axele telefonului. Când expiră fluxul serial, tratează și panoul ca indisponibil.
