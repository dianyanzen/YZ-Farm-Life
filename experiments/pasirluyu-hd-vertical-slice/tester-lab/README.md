# PSL-02 Tester Lab

This package preserves the 459-file World V2 playable pilot and adds a Lab landing page and one Visual Master Reference V2. The playable environment uses the approved pilot package. The master is presented as an experimental art reference.

Source runtime baseline: `6f5648245aa960ab388d63bb03d5067c23e4a3d2`. Runtime entrypoint SHA-256: `c53a5ced4de1cec7529428fe9f817b66b190fce9db34fe8181fbda58b65dfb6a`. Master PNG SHA-256: `f45071e224cb7e4b4d5bb45e722427d8d66525a2998a1f9474ead715ee2cbab0`. The master was generated using native ImageGen from the World V2 capture and the project's V1 visual direction. Owner approval covers publication of both candidates as Tester experiments. Game release and asset-wide licensing are separate.

Serve the contents of this directory from the origin root for a local review at `/lab/`. For the existing Vercel Tester, assemble this `lab` directory with the verified legacy root, HD Rendering Lab, prototype download, and existing Tester configuration. Keep Git auto-deployment disabled. The package uses static fixtures and same-origin assets.
