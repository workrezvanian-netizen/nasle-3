# Offline Persian speech assets

The bundle contains unmodified binaries from [dkaraush/tinyasr at c2e03f2](https://github.com/dkaraush/tinyasr/tree/c2e03f26442ab2e4b9e14c3919a85eede2f86d84). TinyASR and its Persian model are distributed under [Apache 2.0](LICENSE). The included [Silero VAD](https://github.com/snakers4/silero-vad) uses the [MIT license](LICENSE-Silero). See [upstream credits](https://github.com/dkaraush/tinyasr/blob/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/README.md#license) for training data and attribution.

The generated `fa.data.js` is a local script so opening `index.html` directly works without fetching sibling files through the Fetch API. It packages the single-threaded SIMD and relaxed SIMD WebAssembly modules, Persian `fa.tzf.gz` and `silero_vad.onnx.gz`. The app chooses a compatible module at runtime. The recognition worker runs the streaming API with one new session per recording. The audio worklet supplies mono 16 kHz floating point samples in 32 ms blocks.

To rebuild from a local checkout of the pinned revision use `python assets/tinyasr/pack.py PATH_TO_TINYASR` from the project directory. The script verifies each input's SHA-256 digest before repackaging. Neither Python nor the upstream repository is needed to run the app.
