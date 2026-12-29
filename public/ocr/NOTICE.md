# OCR assets and licenses

This folder redistributes the following third-party OCR assets so the app can
recognise receipts and order screenshots locally, without sending images to a
server.

- `worker.min.js` — from **tesseract.js** 7.0.0, Apache License 2.0
  (license text in `LICENSE-tesseract.js.txt`).
- `core/` — from **tesseract.js-core** 7.0.0, Apache License 2.0
  (license text in `LICENSE-tesseract.js-core.txt`).
- `tessdata/chi_sim.traineddata.gz` and `eng.traineddata.gz` — from
  `@tesseract.js-data/chi_sim` and `@tesseract.js-data/eng` (MIT; built from
  the Tesseract language data, <https://github.com/naptha/tessdata>).
- Additional third-party notices bundled into the worker are listed in
  `worker.min.js.LICENSE.txt`.

Sources:
- <https://github.com/naptha/tesseract.js>
- <https://github.com/naptha/tesseract.js-core>
- <https://github.com/naptha/tessdata>
