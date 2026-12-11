# QualiPea application revision checklist

From **Home**, tap **Dashboard**, the bar-chart icon immediately left of **Settings**. **Reference market price** appears above **Scan Distribution**. Tap the location name to switch areas or the refresh icon to synchronize. On a first launch without internet, the card displays “No saved price yet.”

![Dashboard with the PSA reference market price above scan analytics](assets/readme/pricing-dashboard.png)

## Requested and implemented

- [x] **Preserve the app architecture and offline grading.** Kept Expo, the existing theme and navigation, Demo Mode, YOLO26n grading, scan history and native image persistence. Pricing uses the existing AsyncStorage dependency.
- [x] **Repair the scanner animation.** The line runs during active preview when animations are enabled, hides during review, and restarts after retake, foreground restoration and another scan. The camera keeps its own reconnect lifecycle.
- [x] **Integrate PSA OpenSTAT.** Fetch metadata and query the supplied commodity and seven locations. Select the latest positive published observation independently for each location. Validate JSON-stat2 dimensions and fall back to PX. Display the published unit and reporting period.
- [x] **Support offline price synchronization.** Load the saved dataset at startup, refresh stale data on foreground, and allow manual refresh. Failed or malformed responses leave the saved dataset available.
- [x] **Put pricing on Dashboard.** Added the location selector, reporting period, source, sync timestamp, refresh action and loading, cached, unavailable and missing-location states above the existing analytics.
- [x] **Use the supplied post-harvest guide.** Added Sorting, Storage, Packaging, Transport and Market guidance for all four classes, with expandable cards, general practices and references. Preserved the below-13% moisture threshold, the internal Defect identifier, and the distinction between suitable broken kernels and unsafe rejects.
- [x] **Centralize the Pi endpoint.** Kept the default at `http://10.42.0.1:8000`, preserved custom Settings endpoints and legacy migration, and resolved returned image URLs against the configured chamber.
- [x] **Separate service diagnostics.** Settings reports Pi health, camera stream events, inference status, PSA, price cache and local storage independently. Run Diagnostics checks storage with a dedicated key and collects health information without submitting a grading sample.

## Verification

- [x] Live PSA Dashboard sync, location selection, failed refresh with saved data, and price persistence after a browser reload. Repeated against the rebuilt `dist` export.
- [x] Four automated parsing and cache tests passed, covering missing or malformed data, latest period selection, offline startup, duplicate refresh prevention, restart and storage errors.
- [x] Browser checks at 360 px covered light and dark Dashboard layouts, consecutive demo grading sessions, capture review, retake and foreground restoration.
- [x] A simulated chamber exercised stream reconnect, two HTTP grading sessions, multi-class recommendations, the configured image origin and persisted history.
- [x] Expo exported Android, iOS and web bundles. The repository has no configured lint or type-check script.
- [ ] **Physical phone and Pi.** Confirm native WebView orientation and reconnect, run the actual camera and YOLO26n inference, and reopen saved scan photos after disconnecting the chamber. The browser and simulated-chamber checks do not establish these hardware results.
