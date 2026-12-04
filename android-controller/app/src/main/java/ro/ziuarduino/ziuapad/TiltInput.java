package ro.ziuarduino.ziuapad;

/** Converts Android gravity in device coordinates into the ZiuaPad tilt axes. */
final class TiltInput {
    private static final double DEAD_ZONE = Math.toRadians(2);
    private static final double MAX_TILT = Math.toRadians(30);

    private int rotation = -1;
    private boolean hasSample;
    private boolean calibrated;
    private double roll;
    private double pitch;
    private double neutralRoll;
    private double neutralPitch;

    void reset() {
        hasSample = false;
        calibrated = false;
    }

    void update(float x, float y, float z, int displayRotation) {
        double magnitude = Math.hypot(Math.hypot(x, y), z);
        if (!Double.isFinite(magnitude) || magnitude < 1.0) {
            return;
        }
        if (rotation != displayRotation) {
            rotation = displayRotation;
            reset();
        }

        float screenX;
        float screenY;
        switch (displayRotation) {
            case 1 -> { screenX = y; screenY = -x; }
            case 2 -> { screenX = -x; screenY = -y; }
            case 3 -> { screenX = -y; screenY = x; }
            default -> { screenX = x; screenY = y; }
        }
        roll = Math.atan2(-screenX, Math.hypot(screenY, z));
        pitch = Math.atan2(-screenY, z);
        hasSample = true;
    }

    boolean canCalibrate() {
        return hasSample;
    }

    boolean isCalibrated() {
        return calibrated;
    }

    void calibrate() {
        if (hasSample) {
            neutralRoll = roll;
            neutralPitch = pitch;
            calibrated = true;
        }
    }

    int x() {
        return calibrated ? axis(roll - neutralRoll) : 0;
    }

    int y() {
        return calibrated ? axis(pitch - neutralPitch) : 0;
    }

    String packet() {
        return "T," + x() + "," + y();
    }

    private static int axis(double angle) {
        double delta = Math.IEEEremainder(angle, 2 * Math.PI);
        double scaled = (Math.abs(delta) - DEAD_ZONE) / (MAX_TILT - DEAD_ZONE);
        double magnitude = Math.max(0, Math.min(1, scaled));
        return (int) Math.round(Math.copySign(1000 * magnitude, delta));
    }
}
