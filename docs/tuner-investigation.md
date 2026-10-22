# Quiet unplugged electric guitar investigation

The user reports an iPhone 12 / Safari, an input meter around its midpoint, and an
unamplified electric guitar. This establishes that capture is receiving energy;
it does not establish how much of that energy is the guitar's fundamental.
Repeatedly lowering the amplitude gate alone did not resolve the report.

## Public GuitarTuna information

- Yousician describes microphone-based pitch recognition and noise cancellation:
  https://yousician.com/banjo-tuner
- Its browser tuner also advises reducing background noise and a steady pluck:
  https://open.yousician.com/guitartuna/

These descriptions do not disclose their DSP algorithm, thresholds, native audio
session configuration or gain strategy. This implementation is not a copy of
GuitarTuna, and equivalence with its native app has not been demonstrated.

## v0.5.1 changes

- Preserve the low 0.00002 RMS amplitude gate. A software gain multiplier alone
  would amplify noise too, without improving the signal-to-noise ratio.
- Remove DC and apply four cascaded 1.8 kHz low-pass biquads before reducing the
  sample rate to at least 24 kHz. This reduces high-frequency interference and
  the cost of the YIN search; discard the first 8 ms of filter startup.
- Use 8192-sample windows (16384 above 48 kHz), providing more low-string periods.
- Relax the normalized YIN difference threshold from 0.12 to 0.2, alongside
  filtering and repeated-pitch stabilization. Reject unpitched noise in tests.
- Accept two consistent readings and bridge one missing frame, but return no
  displayed pitch on that missing frame. Clear history after two missing frames
  or a large pitch change. This avoids erasing every short pluck at one dropout.
- Report candidate frequency, raw input dBFS and browser-reported processing
  settings in Microphone details. All audio remains local and is not recorded.

## Evidence and limits

Tests cover decaying fundamentals with stronger 6.5 kHz interference and random
noise at 44.1/48/96 kHz, pure hiss rejection, range endpoints E1/E6, very quiet
signals, silence and transient dropouts. These are generated signals, not a
recording of the user's guitar. The result still needs physical iPhone testing.

On the phone, reload online and activate the PWA update. Verify footer v0.5.1.
Pluck one string while damping the others. If still failing, report Input level,
Detected candidate and whether the displayed candidate stays near one frequency
or jumps between unrelated notes. Compare at the same distance and phone
orientation as GuitarTuna; confirm that Bluetooth is not selecting another mic.
