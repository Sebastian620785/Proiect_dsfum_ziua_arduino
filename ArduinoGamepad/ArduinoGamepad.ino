#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>

namespace {

constexpr char deviceName[] = "ZiuaPad";
constexpr char serviceUuid[] = "b59a43b0-e84c-4c65-919c-120dbb6fd907";
constexpr char inputUuid[] = "b59a43b1-e84c-4c65-919c-120dbb6fd907";
constexpr int axisLimit = 1000;
constexpr uint32_t sampleTimeoutMs = 250;
constexpr uint32_t serialIntervalMs = 40;

struct ControllerState {
  bool connected = false;
  bool hasSample = false;
  int x = 0;
  int y = 0;
  uint32_t receivedAt = 0;
};

portMUX_TYPE stateLock = portMUX_INITIALIZER_UNLOCKED;
ControllerState state;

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

class ConnectionCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer *) override {
    portENTER_CRITICAL(&stateLock);
    state = {};
    state.connected = true;
    portEXIT_CRITICAL(&stateLock);
  }

  void onDisconnect(BLEServer *) override {
    portENTER_CRITICAL(&stateLock);
    state = {};
    portEXIT_CRITICAL(&stateLock);
  }
};

class InputCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic *characteristic) override {
    const String packet = characteristic->getValue();
    if (packet.length() < 5 || packet.length() > 13 || !packet.startsWith("T,")) {
      return;
    }

    const char *cursor = packet.c_str() + 2;
    const char *end = packet.c_str() + packet.length();
    int x;
    int y;
    if (!readAxis(cursor, end, x) || cursor == end || *cursor++ != ',' ||
        !readAxis(cursor, end, y) || cursor != end) {
      return;
    }

    const uint32_t receivedAt = millis();
    portENTER_CRITICAL(&stateLock);
    if (state.connected) {
      state.hasSample = true;
      state.x = x;
      state.y = y;
      state.receivedAt = receivedAt;
    }
    portEXIT_CRITICAL(&stateLock);
  }
};

}  // namespace

void setup() {
  Serial.begin(115200);

  BLEDevice::init(deviceName);
  BLEServer *server = BLEDevice::createServer();
  server->setCallbacks(new ConnectionCallbacks());
  server->advertiseOnDisconnect(true);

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
  portENTER_CRITICAL(&stateLock);
  const ControllerState current = state;
  portEXIT_CRITICAL(&stateLock);

  const bool active = current.hasSample && millis() - current.receivedAt < sampleTimeoutMs;
  Serial.printf("{\"device\":\"ZiuaPad\",\"v\":1,\"connected\":%s,\"active\":%s,\"x\":%d,\"y\":%d}\n",
                current.connected ? "true" : "false", active ? "true" : "false",
                active ? current.x : 0, active ? current.y : 0);
  delay(serialIntervalMs);
}
