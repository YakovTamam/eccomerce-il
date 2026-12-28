# The-Cover car collection (draft)

Ten real cars modelled by us from their known proportions and features, next to the Bolide. Not deployed.

- `kit.py`: shared body, canopy, doors, wheels, lamps. One file per car. `cabin.py`: shared cabin.
- `bash go.sh "one11 terzo" ABs`: preview pictures. `bash exp.sh "one11 terzo"`: compressed web models (about 1.2 MB each).
- `index.html`, `app.js`, `cars.json`: the page that shows them (needs `cars/*.glb` and `thumbs/*.jpg` from the scripts).
- Accuracy: built without reference photos, so details differ from the real cars. The founder's photos are for measuring only and never published.
- Next: refine each car from photos, then the showroom hall. Test drive comes later.
