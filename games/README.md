# Jocuri pentru laptop

Primul joc este cursa. Telefonul controlează direcția prin axa `x`.

Pentru dezvoltare, testează jocul cu tastatura. Când implementezi citirea de pe USB, folosește un obiect JSON pe linie la **115200 baud**, conform [protocolului ZiuaPad](../docs/protocol.md#esp32--laptop-prin-usb-serial). Transformă `x` din intervalul `[-1000, 1000]` în `[-1, 1]` și centrează direcția când controlul telefonului devine inactiv sau fluxul serial se întrerupe.
