# Privacy Pass V2

### Code Explanation {#custom-id}

The code is broken into 2 parts, the background worker and the main popup.js.

When a website is loaded, it will send a token back with it's reponse to the get request which the `background.js` will accept and pass off too popup.

The `popup.js` then noticing that it'll need to accept and start the attestation process, first checks if it has the specific file or not, then trying the attesting and then creates the final proof itself.
