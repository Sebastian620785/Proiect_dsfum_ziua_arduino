#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <stdio.h>
#include <string.h>

namespace {

constexpr char deviceName[] = "ZiuaPad";
constexpr char serviceUuid[] = "b59a43b0-e84c-4c65-919c-120dbb6fd907";
constexpr char inputUuid[] = "b59a43b1-e84c-4c65-919c-120dbb6fd907";
constexpr int axisLimit = 1000;
constexpr int maxPlayers = 2;
constexpr uint16_t invalidConnId = 0xFFFF;
constexpr uint32_t sampleTimeoutMs = 250;
constexpr uint32_t serialIntervalMs = 40;

constexpr int ledRedPin = 18;
constexpr int ledYellowPin = 19;
constexpr int ledGreenPin = 23;

enum class LedMode : uint8_t {
  Auto,
  Menu,
  Lives3,
  Lives2,
  Lives1,
  Lives0,
  Maze,
  Party,
  Off
};

struct PlayerState {
  bool connected = false;
  uint16_t connId = invalidConnId;
  bool hasSample = false;
  int x = 0;
  int y = 0;
  bool button = false;
  uint32_t receivedAt = 0;
  char name[20] = "";
  char avatar[16] = "";
  char pid[12] = "";
};

portMUX_TYPE stateLock = portMUX_INITIALIZER_UNLOCKED;
PlayerState players[maxPlayers];
BLEServer *bleServer = nullptr;
bool bleAdvertisingAllowed = true;

LedMode ledMode = LedMode::Auto;
uint32_t hitFlashUntil = 0;
uint32_t starFlashUntil = 0;
uint32_t lastSerialEmitAt = 0;

char serialLine[48];
size_t serialLineLen = 0;

bool readAxis(const char *&cursor, const char *end, int &axis) {
  const bool negative = cursor != end && *cursor == '-';
  if (negative) {
    ++cursor;
  }
  if (cursor == end || *cursor < '0' || *cursor > '9') {
    return false;
  }

  int value = 0;
  while (cursor != end && *cursor >= '0' && *cursor <= '9') {
    value = value * 10 + (*cursor++ - '0');
    if (value > axisLimit) {
      return false;
    }
  }
  axis = negative ? -value : value;
  return true;
}

void writeLeds(bool r, bool y, bool g) {
  digitalWrite(ledRedPin, r ? HIGH : LOW);
  digitalWrite(ledYellowPin, y ? HIGH : LOW);
  digitalWrite(ledGreenPin, g ? HIGH : LOW);
}

void handleLedCommand(const char *cmd, uint32_t now) {
  if (strncmp(cmd, "B:", 2) == 0) {
    const char *action = cmd + 2;
    if (strcmp(action, "OPEN") == 0) {
      bleAdvertisingAllowed = true;
      bool hasFree = false;
      portENTER_CRITICAL(&stateLock);
      for (int i = 0; i < maxPlayers; ++i) {
        if (!players[i].connected) {
          hasFree = true;
          break;
        }
      }
      portEXIT_CRITICAL(&stateLock);
      if (bleServer != nullptr && hasFree) {
        bleServer->startAdvertising();
      }
    } else if (strcmp(action, "LOCK") == 0) {
      bleAdvertisingAllowed = false;
      BLEDevice::stopAdvertising();
    } else if (strcmp(action, "KICK") == 0) {
      uint16_t ids[maxPlayers];
      int count = 0;
      portENTER_CRITICAL(&stateLock);
      for (int i = 0; i < maxPlayers; ++i) {
        if (players[i].connected && players[i].connId != invalidConnId) {
          ids[count++] = players[i].connId;
        }
        players[i] = {};
      }
      portEXIT_CRITICAL(&stateLock);
      if (bleServer != nullptr) {
        for (int i = 0; i < count; ++i) {
          bleServer->disconnect(ids[i]);
        }
        if (bleAdvertisingAllowed) {
          bleServer->startAdvertising();
        } else {
          BLEDevice::stopAdvertising();
        }
      }
    }
    return;
  }
  if (strncmp(cmd, "L:", 2) != 0) {
    return;
  }
  const char *mode = cmd + 2;
  if (strcmp(mode, "MENU") == 0) {
    ledMode = LedMode::Menu;
  } else if (strcmp(mode, "3") == 0) {
    ledMode = LedMode::Lives3;
  } else if (strcmp(mode, "2") == 0) {
    ledMode = LedMode::Lives2;
  } else if (strcmp(mode, "1") == 0) {
    ledMode = LedMode::Lives1;
  } else if (strcmp(mode, "0") == 0) {
    ledMode = LedMode::Lives0;
  } else if (strcmp(mode, "MAZE") == 0) {
    ledMode = LedMode::Maze;
  } else if (strcmp(mode, "PARTY") == 0) {
    ledMode = LedMode::Party;
  } else if (strcmp(mode, "OFF") == 0) {
    ledMode = LedMode::Off;
  } else if (strcmp(mode, "HIT") == 0) {
    hitFlashUntil = now + 420;
  } else if (strcmp(mode, "STAR") == 0) {
    starFlashUntil = now + 180;
  }
}

void pollSerialCommands(uint32_t now) {
  while (Serial.available() > 0) {
    const int ch = Serial.read();
    if (ch == '\r') {
      continue;
    }
    if (ch == '\n') {
      serialLine[serialLineLen] = '\0';
      if (serialLineLen > 0) {
        handleLedCommand(serialLine, now);
      }
      serialLineLen = 0;
    } else if (serialLineLen + 1 < sizeof(serialLine)) {
      serialLine[serialLineLen++] = static_cast<char>(ch);
    } else {
      serialLineLen = 0;
    }
  }
}

void updateLeds(uint32_t now, bool anyConnected, bool anyActive) {
  if (static_cast<int32_t>(hitFlashUntil - now) > 0) {
    const bool blink = ((now / 70) % 2) == 0;
    writeLeds(blink, false, false);
    return;
  }

  if (static_cast<int32_t>(starFlashUntil - now) > 0) {
    writeLeds(false, false, true);
    return;
  }

  switch (ledMode) {
    case LedMode::Auto:
      if (anyActive) {
        writeLeds(false, false, true);
      } else if (anyConnected) {
        writeLeds(false, true, false);
      } else {
        writeLeds(true, false, false);
      }
      break;

    case LedMode::Menu:
      if (anyConnected) {
        const uint32_t step = (now / 260) % 3;
        writeLeds(step == 0, step == 1, step == 2);
      } else {
        const bool pulse = ((now / 600) % 2) == 0;
        writeLeds(pulse, false, false);
      }
      break;

    case LedMode::Lives3:
      writeLeds(true, true, true);
      break;

    case LedMode::Lives2:
      writeLeds(true, true, false);
      break;

    case LedMode::Lives1:
      writeLeds(((now / 150) % 2) == 0, false, false);
      break;

    case LedMode::Lives0:
      writeLeds(true, false, false);
      break;

    case LedMode::Maze:
      writeLeds(false, true, false);
      break;

    case LedMode::Party: {
      const uint32_t step = (now / 110) % 4;
      if (step == 3) {
        writeLeds(true, true, true);
      } else {
        writeLeds(step == 0, step == 1, step == 2);
      }
      break;
    }

    case LedMode::Off:
      writeLeds(false, false, false);
      break;
  }
}

class ConnectionCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer *server, esp_ble_gatts_cb_param_t *param) override {
    const uint16_t connId = param->connect.conn_id;
    bool hasFreeSlot = false;
    portENTER_CRITICAL(&stateLock);
    int slot = -1;
    for (int i = 0; i < maxPlayers; ++i) {
      if (!players[i].connected) {
        slot = i;
        break;
      }
    }
    if (slot >= 0) {
      players[slot] = {};
      players[slot].connected = true;
      players[slot].connId = connId;
    }
    for (int i = 0; i < maxPlayers; ++i) {
      if (!players[i].connected) {
        hasFreeSlot = true;
        break;
      }
    }
    portEXIT_CRITICAL(&stateLock);

    // Păstrăm ESP32 vizibil doar dacă sunt permise conectările și mai există un loc liber
    if (hasFreeSlot && bleAdvertisingAllowed) {
      server->startAdvertising();
    } else {
      BLEDevice::stopAdvertising();
    }
  }

  void onDisconnect(BLEServer *server, esp_ble_gatts_cb_param_t *param) override {
    const uint16_t connId = param->disconnect.conn_id;
    portENTER_CRITICAL(&stateLock);
    for (int i = 0; i < maxPlayers; ++i) {
      if (players[i].connected && players[i].connId == connId) {
        players[i] = {};
        break;
      }
    }
    portEXIT_CRITICAL(&stateLock);

    if (bleAdvertisingAllowed) {
      server->startAdvertising();
    } else {
      BLEDevice::stopAdvertising();
    }
  }
};

void sanitizeField(const char *start, const char *end, char *dst, size_t dstSize, bool allowSpace) {
  if (dstSize == 0) {
    return;
  }
  while (start < end && *start == ' ') {
    ++start;
  }
  while (end > start && *(end - 1) == ' ') {
    --end;
  }
  size_t out = 0;
  for (const char *p = start; p < end && out + 1 < dstSize; ++p) {
    const unsigned char ch = static_cast<unsigned char>(*p);
    if (ch < 0x20 || ch > 0x7E) {
      continue;
    }
    if (ch == '"' || ch == '\\' || ch == ',') {
      continue;
    }
    if (!allowSpace && ch == ' ') {
      continue;
    }
    dst[out++] = static_cast<char>(ch);
  }
  dst[out] = '\0';
}

class InputCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *characteristic, esp_ble_gatts_cb_param_t *param) override {
    const String packet = characteristic->getValue();
    const size_t len = packet.length();
    const uint16_t connId = param->write.conn_id;

    if (len >= 3 && len <= 72 && packet.startsWith("P,")) {
      const char *base = packet.c_str();
      const char *avatarStart = base + 2;
      const char *end = base + len;
      const char *comma1 = static_cast<const char *>(memchr(avatarStart, ',', end - avatarStart));
      if (comma1 == nullptr) {
        return;
      }
      const char *comma2 = static_cast<const char *>(memchr(comma1 + 1, ',', end - (comma1 + 1)));
      char avatarBuf[16];
      char pidBuf[12] = "";
      char nameBuf[20];
      sanitizeField(avatarStart, comma1, avatarBuf, sizeof(avatarBuf), false);
      if (comma2 != nullptr) {
        sanitizeField(comma1 + 1, comma2, pidBuf, sizeof(pidBuf), false);
        sanitizeField(comma2 + 1, end, nameBuf, sizeof(nameBuf), true);
      } else {
        sanitizeField(comma1 + 1, end, nameBuf, sizeof(nameBuf), true);
      }

      portENTER_CRITICAL(&stateLock);
      for (int i = 0; i < maxPlayers; ++i) {
        if (players[i].connected && players[i].connId == connId) {
          memcpy(players[i].avatar, avatarBuf, sizeof(players[i].avatar));
          memcpy(players[i].pid, pidBuf, sizeof(players[i].pid));
          memcpy(players[i].name, nameBuf, sizeof(players[i].name));
          break;
        }
      }
      portEXIT_CRITICAL(&stateLock);
      return;
    }

    if (len < 5 || len > 16 || !packet.startsWith("T,")) {
      return;
    }

    const char *cursor = packet.c_str() + 2;
    const char *end = packet.c_str() + len;
    int x = 0;
    int y = 0;
    bool btn = false;
    if (!readAxis(cursor, end, x) || cursor == end || *cursor++ != ',' ||
        !readAxis(cursor, end, y)) {
      return;
    }
    if (cursor != end) {
      if (*cursor++ != ',' || cursor == end || (*cursor != '0' && *cursor != '1')) {
        return;
      }
      btn = (*cursor++ == '1');
      if (cursor != end) {
        return;
      }
    }

    const uint32_t receivedAt = millis();
    portENTER_CRITICAL(&stateLock);
    for (int i = 0; i < maxPlayers; ++i) {
      if (players[i].connected && players[i].connId == connId) {
        players[i].hasSample = true;
        players[i].x = x;
        players[i].y = y;
        players[i].button = btn;
        players[i].receivedAt = receivedAt;
        break;
      }
    }
    portEXIT_CRITICAL(&stateLock);
  }
};

}  // namespace

void setup() {
  Serial.begin(115200);

  pinMode(ledRedPin, OUTPUT);
  pinMode(ledYellowPin, OUTPUT);
  pinMode(ledGreenPin, OUTPUT);
  writeLeds(true, false, false);
  delay(120);
  writeLeds(false, true, false);
  delay(120);
  writeLeds(false, false, true);
  delay(120);
  writeLeds(false, false, false);

  BLEDevice::init(deviceName);
  BLEDevice::setMTU(128);
  BLEServer *server = BLEDevice::createServer();
  bleServer = server;
  server->setCallbacks(new ConnectionCallbacks());
  server->advertiseOnDisconnect(false);

  BLEService *service = server->createService(serviceUuid);
  BLECharacteristic *input = service->createCharacteristic(
      inputUuid, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  input->setCallbacks(new InputCallbacks());
  service->start();

  BLEAdvertising *advertising = server->getAdvertising();
  advertising->addServiceUUID(serviceUuid);
  advertising->setScanResponse(true);
  advertising->start();
}

void loop() {
  const uint32_t now = millis();
  pollSerialCommands(now);

  PlayerState snap[maxPlayers];
  portENTER_CRITICAL(&stateLock);
  for (int i = 0; i < maxPlayers; ++i) {
    snap[i] = players[i];
  }
  portEXIT_CRITICAL(&stateLock);

  bool active[maxPlayers];
  for (int i = 0; i < maxPlayers; ++i) {
    active[i] = snap[i].connected && snap[i].hasSample && (now - snap[i].receivedAt < sampleTimeoutMs);
  }

  const bool anyConnected = snap[0].connected || snap[1].connected;
  const bool anyActive = active[0] || active[1];
  updateLeds(now, anyConnected, anyActive);

  if (now - lastSerialEmitAt >= serialIntervalMs) {
    lastSerialEmitAt = now;
    char outBuf[512];
    const int written = snprintf(
        outBuf, sizeof(outBuf),
        "{\"device\":\"ZiuaPad\",\"v\":1,\"connected\":%s,\"active\":%s,\"x\":%d,\"y\":%d,\"b\":%d,"
        "\"name\":\"%s\",\"avatar\":\"%s\",\"pid\":\"%s\","
        "\"players\":["
        "{\"connected\":%s,\"active\":%s,\"x\":%d,\"y\":%d,\"b\":%d,\"name\":\"%s\",\"avatar\":\"%s\",\"pid\":\"%s\"},"
        "{\"connected\":%s,\"active\":%s,\"x\":%d,\"y\":%d,\"b\":%d,\"name\":\"%s\",\"avatar\":\"%s\",\"pid\":\"%s\"}"
        "]}\n",
        anyConnected ? "true" : "false",
        active[0] ? "true" : "false",
        active[0] ? snap[0].x : 0,
        active[0] ? snap[0].y : 0,
        active[0] && snap[0].button ? 1 : 0,
        snap[0].connected ? snap[0].name : "",
        snap[0].connected ? snap[0].avatar : "",
        snap[0].connected ? snap[0].pid : "",
        snap[0].connected ? "true" : "false",
        active[0] ? "true" : "false",
        active[0] ? snap[0].x : 0,
        active[0] ? snap[0].y : 0,
        active[0] && snap[0].button ? 1 : 0,
        snap[0].connected ? snap[0].name : "",
        snap[0].connected ? snap[0].avatar : "",
        snap[0].connected ? snap[0].pid : "",
        snap[1].connected ? "true" : "false",
        active[1] ? "true" : "false",
        active[1] ? snap[1].x : 0,
        active[1] ? snap[1].y : 0,
        active[1] && snap[1].button ? 1 : 0,
        snap[1].connected ? snap[1].name : "",
        snap[1].connected ? snap[1].avatar : "",
        snap[1].connected ? snap[1].pid : "");
    if (written > 0 && static_cast<size_t>(written) < sizeof(outBuf)) {
      Serial.write(reinterpret_cast<const uint8_t *>(outBuf), static_cast<size_t>(written));
    }
  }
}
