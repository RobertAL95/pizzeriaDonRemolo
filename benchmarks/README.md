# Frontend benchmark
Keep the local backend running and .env.local pointing at it. Stop any process on port 3200.
Run npm run build && npm run bench:frontend.
Five fresh Chromium contexts measure production page load, observed LCP and layout shifts, long-task blocking during the observation window, heap, resource transfer, add-to-cart and hard navigation. The test does not place orders.
These are unthrottled local measurements, not official Lighthouse scores or real-user Core Web Vitals. All emitted JS bytes include chunks not loaded by the measured route.
Report: benchmark-results/frontend.json.
