package ro.ziuarduino.ziuapad;

import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.BluetoothStatusCodes;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelUuid;
import android.os.SystemClock;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.UUID;

/** BLE is opened by the activity only after Android grants the needed permissions. */
@SuppressLint("MissingPermission")
final class ZiuaPadLink {
    interface Listener {
        void onStateChanged(String status, boolean open);
    }

    private static final UUID SERVICE = UUID.fromString("b59a43b0-e84c-4c65-919c-120dbb6fd907");
    private static final UUID INPUT = UUID.fromString("b59a43b1-e84c-4c65-919c-120dbb6fd907");
    private final Context context;
    private final Listener listener;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private BluetoothLeScanner scanner;
    private ScanCallback scanCallback;
    private BluetoothGatt gatt;
    private BluetoothGattCharacteristic input;
    private long writeStarted = -1;

    private final Runnable scanTimeout = () -> stop("ZiuaPad nu apare. Verifică placa și scanarea BLE.");
    private final Runnable connectionTimeout = () -> stop("Conectarea a expirat. Încearcă din nou.");

    ZiuaPadLink(Context context, Listener listener) {
        this.context = context;
        this.listener = listener;
    }

    void start() {
        BluetoothManager manager = context.getSystemService(BluetoothManager.class);
        BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
        try {
            if (adapter == null || !adapter.isEnabled()) {
                stop("Pornește Bluetooth din setările telefonului.");
                return;
            }
            scanner = adapter.getBluetoothLeScanner();
            if (scanner == null) {
                stop("Scanarea BLE este indisponibilă.");
                return;
            }
            scanCallback = new ScanCallback() {
                @Override public void onScanResult(int callbackType, ScanResult result) {
                    handler.post(() -> {
                        if (scanCallback == this) {
                            connect(result.getDevice());
                        }
                    });
                }

                @Override public void onScanFailed(int errorCode) {
                    handler.post(() -> {
                        if (scanCallback == this) {
                            stop("Scanarea BLE a eșuat (" + errorCode + ").");
                        }
                    });
                }
            };
            ScanFilter filter = new ScanFilter.Builder().setServiceUuid(new ParcelUuid(SERVICE)).build();
            ScanSettings settings = new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build();
            scanner.startScan(Collections.singletonList(filter), settings, scanCallback);
            listener.onStateChanged("Caut ZiuaPad…", true);
            handler.postDelayed(scanTimeout, 8_000);
        } catch (IllegalStateException | SecurityException error) {
            stop("Verifică Bluetooth și permisiunea pentru dispozitive din apropiere.");
        }
    }

    private void connect(BluetoothDevice device) {
        stopScan();
        try {
            gatt = device.connectGatt(context, false, callbacks, BluetoothDevice.TRANSPORT_LE);
            if (gatt == null) {
                stop("Conectarea la ZiuaPad a eșuat.");
                return;
            }
            listener.onStateChanged("Conectez ZiuaPad…", true);
            handler.postDelayed(connectionTimeout, 12_000);
        } catch (SecurityException error) {
            stop("Permisiunea Bluetooth nu este disponibilă.");
        }
    }

    private void stopScan() {
        handler.removeCallbacks(scanTimeout);
        if (scanCallback != null && scanner != null) {
            try {
                scanner.stopScan(scanCallback);
            } catch (IllegalStateException | SecurityException ignored) {
                // Bluetooth may already be disabled.
            }
        }
        scanCallback = null;
        scanner = null;
    }

    void stop(String status) {
        stopScan();
        handler.removeCallbacks(connectionTimeout);
        BluetoothGatt oldGatt = gatt;
        gatt = null;
        input = null;
        writeStarted = -1;
        if (oldGatt != null) {
            try {
                oldGatt.close();
            } catch (SecurityException ignored) {
                // The permission may have been revoked while the link was open.
            }
        }
        listener.onStateChanged(status, false);
    }

    boolean isReady() {
        return input != null;
    }

    void send(String packet) {
        if (input == null || gatt == null) {
            return;
        }
        long now = SystemClock.uptimeMillis();
        if (writeStarted >= 0) {
            if (now - writeStarted > 750) {
                stop("ESP32 nu a confirmat scrierea. Reconectează ZiuaPad.");
            }
            return;
        }

        byte[] value = packet.getBytes(StandardCharsets.US_ASCII);
        int writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT;
        try {
            boolean accepted;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                accepted = gatt.writeCharacteristic(input, value, writeType) == BluetoothStatusCodes.SUCCESS;
            } else {
                input.setWriteType(writeType);
                accepted = input.setValue(value) && gatt.writeCharacteristic(input);
            }
            if (accepted) {
                writeStarted = now;
            } else {
                stop("Android nu a putut trimite datele. Reconectează ZiuaPad.");
            }
        } catch (SecurityException error) {
            stop("Permisiunea Bluetooth nu este disponibilă.");
        }
    }

    private final BluetoothGattCallback callbacks = new BluetoothGattCallback() {
        @Override public void onConnectionStateChange(BluetoothGatt source, int status, int newState) {
            handler.post(() -> {
                if (source != gatt) {
                    return;
                }
                if (status != BluetoothGatt.GATT_SUCCESS || newState == BluetoothProfile.STATE_DISCONNECTED) {
                    stop("ZiuaPad s-a deconectat (" + status + ").");
                } else if (newState == BluetoothProfile.STATE_CONNECTED) {
                    try {
                        if (!source.discoverServices()) {
                            stop("Serviciile BLE nu se pot citi.");
                        }
                    } catch (SecurityException error) {
                        stop("Permisiunea Bluetooth nu este disponibilă.");
                    }
                }
            });
        }

        @Override public void onServicesDiscovered(BluetoothGatt source, int status) {
            handler.post(() -> {
                if (source != gatt) {
                    return;
                }
                BluetoothGattService service = source.getService(SERVICE);
                BluetoothGattCharacteristic characteristic = service == null ? null : service.getCharacteristic(INPUT);
                if (status != BluetoothGatt.GATT_SUCCESS || characteristic == null
                        || (characteristic.getProperties() & BluetoothGattCharacteristic.PROPERTY_WRITE) == 0) {
                    stop("Caracteristica ZiuaPad nu este disponibilă.");
                    return;
                }
                handler.removeCallbacks(connectionTimeout);
                input = characteristic;
                listener.onStateChanged("Conectat la ZiuaPad", true);
            });
        }

        @Override public void onCharacteristicWrite(BluetoothGatt source, BluetoothGattCharacteristic characteristic, int status) {
            handler.post(() -> {
                if (source == gatt && INPUT.equals(characteristic.getUuid())) {
                    writeStarted = -1;
                    if (status != BluetoothGatt.GATT_SUCCESS) {
                        stop("Scrierea către ZiuaPad a eșuat (" + status + ").");
                    }
                }
            });
        }
    };
}
