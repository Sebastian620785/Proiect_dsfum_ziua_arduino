package ro.ziuarduino.ziuapad;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Locale;

public final class MainActivity extends Activity implements SensorEventListener {
    private static final int BLUETOOTH_REQUEST = 1;
    private static final int SEND_INTERVAL_MS = 40;
    private static final int SENSOR_TIMEOUT_MS = 250;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final TiltInput tilt = new TiltInput();
    private final float[] filteredGravity = new float[3];
    private final float[] gyro = new float[3];
    private SensorManager sensors;
    private Sensor gravity;
    private Sensor gyroscope;
    private ZiuaPadLink link;
    private TextView status;
    private TextView axes;
    private TextView sensorStatus;
    private TextView gyroValues;
    private Button connectionButton;
    private Button calibrateButton;
    private long motionAt = -1;
    private boolean hasGyro;
    private boolean visible;
    private boolean linkOpen;
    private boolean tiltSensorRunning;
    private int rotation;

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (!visible) {
                return;
            }
            updateReadings();
            if (link.isReady() && tilt.isCalibrated()) {
                link.send(tilt.packet());
            }
            handler.postDelayed(this, SEND_INTERVAL_MS);
        }
    };

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        sensors = getSystemService(SensorManager.class);
        gravity = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (gravity == null) {
            gravity = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        }
        gyroscope = sensors.getDefaultSensor(Sensor.TYPE_GYROSCOPE);
        link = new ZiuaPadLink(this, (message, open) -> {
            status.setText(message);
            linkOpen = open;
            connectionButton.setText(open ? "Deconectează" : "Conectează");
        });
        buildScreen();
    }

    private void buildScreen() {
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(Color.rgb(20, 25, 30));
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int spacing = dp(24);
        content.setPadding(spacing, spacing, spacing, spacing);
        scroll.addView(content);
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 35) {
                android.graphics.Insets bars = insets.getInsetsIgnoringVisibility(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });

        TextView title = label(content, "ZiuaPad", 34);
        title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        status = label(content, "Bluetooth deconectat", 17);
        connectionButton = button(content, "Conectează", () -> {
            if (linkOpen) {
                link.stop("Bluetooth deconectat");
            } else {
                connectWithPermissions();
            }
        });
        label(content, "Ține telefonul în poziția de joc și apasă Calibrează. Coboară marginea dreaptă sau marginea de sus ca să variezi axele.", 16);
        calibrateButton = button(content, "Calibrează", tilt::calibrate);
        calibrateButton.setEnabled(false);
        axes = label(content, "X  0      Y  0", 29);
        axes.setTypeface(Typeface.MONOSPACE);
        axes.setTextColor(Color.rgb(132, 218, 204));
        sensorStatus = label(content, "Aștept prima citire.", 16);
        label(content, "Giroscop brut · rad/s", 18);
        gyroValues = label(content, "—", 16);
        gyroValues.setTypeface(Typeface.MONOSPACE);
        setContentView(scroll);
    }

    private TextView label(LinearLayout parent, String text, int sp) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(sp);
        view.setTextColor(Color.WHITE);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.bottomMargin = dp(12);
        parent.addView(view, params);
        return view;
    }

    private Button button(LinearLayout parent, String text, Runnable click) {
        Button view = new Button(this);
        view.setText(text);
        view.setAllCaps(false);
        view.setOnClickListener(v -> click.run());
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.bottomMargin = dp(14);
        parent.addView(view, params);
        return view;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override protected void onStart() {
        super.onStart();
        rotation = displayRotation();
        tiltSensorRunning = gravity != null && sensors.registerListener(this, gravity, 20_000);
        if (gyroscope != null) {
            sensors.registerListener(this, gyroscope, 40_000);
        }
        visible = true;
        handler.post(tick);
    }

    @Override protected void onStop() {
        visible = false;
        handler.removeCallbacks(tick);
        sensors.unregisterListener(this);
        link.stop("Bluetooth deconectat");
        tilt.reset();
        motionAt = -1;
        hasGyro = false;
        super.onStop();
    }

    @SuppressWarnings("deprecation")
    private int displayRotation() {
        return getWindowManager().getDefaultDisplay().getRotation();
    }

    @Override public void onSensorChanged(SensorEvent event) {
        int type = event.sensor.getType();
        if (type == Sensor.TYPE_GYROSCOPE) {
            System.arraycopy(event.values, 0, gyro, 0, 3);
            hasGyro = true;
            return;
        }
        for (int axis = 0; axis < 3; axis++) {
            if (!Float.isFinite(event.values[axis])) {
                return;
            }
        }
        float weight = type == Sensor.TYPE_ACCELEROMETER && motionAt >= 0 ? 0.18f : 1f;
        for (int axis = 0; axis < 3; axis++) {
            filteredGravity[axis] += weight * (event.values[axis] - filteredGravity[axis]);
        }
        if (Math.hypot(Math.hypot(filteredGravity[0], filteredGravity[1]), filteredGravity[2]) >= 1.0) {
            motionAt = SystemClock.uptimeMillis();
            tilt.update(filteredGravity[0], filteredGravity[1], filteredGravity[2], rotation);
        }
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) { }

    private void updateReadings() {
        int currentRotation = displayRotation();
        if (currentRotation != rotation) {
            rotation = currentRotation;
            tilt.reset();
        }
        if (motionAt >= 0 && SystemClock.uptimeMillis() - motionAt >= SENSOR_TIMEOUT_MS) {
            tilt.reset();
            motionAt = -1;
        }
        calibrateButton.setEnabled(tilt.canCalibrate());
        axes.setText(String.format(Locale.ROOT, "X %5d   Y %5d", tilt.x(), tilt.y()));
        if (!tiltSensorRunning) {
            sensorStatus.setText("Senzorul de înclinare este indisponibil.");
        } else if (!tilt.canCalibrate()) {
            sensorStatus.setText("Aștept o citire de la senzor.");
        } else if (!tilt.isCalibrated()) {
            sensorStatus.setText("Apasă Calibrează pentru poziția neutră.");
        } else {
            sensorStatus.setText(link.isReady() ? "Trimit axele către ESP32" : "Calibrat · axele se văd local");
        }
        if (hasGyro) {
            gyroValues.setText(String.format(Locale.ROOT, "X %+.2f   Y %+.2f   Z %+.2f", gyro[0], gyro[1], gyro[2]));
        } else {
            gyroValues.setText(gyroscope == null ? "Senzor indisponibil pe telefon." : "Aștept prima citire.");
        }
    }

    private String[] permissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return new String[]{Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT};
        }
        return new String[]{Manifest.permission.ACCESS_FINE_LOCATION};
    }

    private boolean hasBluetoothPermissions() {
        for (String permission : permissions()) {
            if (checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        return true;
    }

    private void connectWithPermissions() {
        if (hasBluetoothPermissions()) {
            link.start();
        } else {
            requestPermissions(permissions(), BLUETOOTH_REQUEST);
        }
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == BLUETOOTH_REQUEST) {
            if (visible && hasBluetoothPermissions()) {
                link.start();
            } else if (!hasBluetoothPermissions()) {
                status.setText("Acordă permisiunea Bluetooth ca să poți conecta ZiuaPad.");
            }
        }
    }
}
