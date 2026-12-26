# StitchHub Smart 3D Measurement — standalone prototype

A responsive, web-first measurement workflow prototype for StitchHub.

## Run locally
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Start a local web server (camera access requires a secure context):
   - VS Code Live Server, or
   - `python -m http.server 5500`
4. Visit `http://localhost:5500`.
5. On a phone, deploy to an HTTPS host to use the camera.

## Included
- Responsive dashboard and navigation
- Tripod self-scan and helper-assisted scan flows
- Camera permission and live preview
- Capture of up to eight views, held in browser memory
- Device/browser capability summary
- Garment-specific manual tape measurement forms
- Inches/cm conversion
- Height in centimetres
- Customer confirmation step
- Local profile and scan-history persistence using localStorage
- Privacy notice and camera cleanup when leaving the page

## Important limitations
This is a functional front-end prototype, not a validated 3D body scanner. It does not yet run photogrammetry, reconstruct a metrically scaled body mesh, or calculate body circumference from captured images. Camera frames are captured into browser memory but are not uploaded or persisted. Measurements must be entered from a physical tape. Do not use scan-derived estimates for garment production.

## Production work still required
- Integrate a validated human-body reconstruction model and calibrated scale recovery.
- Benchmark reconstruction on varied devices, clothing, body types and capture conditions.
- Add server-side temporary processing, authentication, rate limiting and automatic file expiry before enabling uploads.
- Integrate Firebase Authentication, Firestore security rules and booking-specific tailor access.
- Add a privacy notice, explicit consent and deletion verification.
- Validate every circumference against independent tape measurements.

## Browser support
Camera capture requires `getUserMedia()` and HTTPS (localhost is usually treated as secure). Device motion/orientation availability and permission differ by browser and operating system. The prototype reports basic capability; it does not promise AR depth access. Native ARCore/ARKit depth APIs are not directly available to ordinary website JavaScript.
