/******/ (() => { // webpackBootstrap
/*!***************************!*\
  !*** ./src/background.js ***!
  \***************************/
// import zkeSDE from '@zk-email/sdk';

console.log('Background script initialized and listening for messages.');

let id = -1;

chrome.runtime.onMessage.addListener(
  function(request, sender, sendResponse) {
    id++;
    // console.log('Message received in background script:', request);
    // console.log('Sender:', sender);

    if (request.action === "fetchDataFromServer") {
      console.log('Action "fetchDataFromServer" recognized. Initiating fetch...');
      fetch('http://localhost:4000/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 'att': request.publicSignals[0], 'id': Math.floor(Math.random() * 100), 'key': request.key, 'emailProof': request.emailProof }) // Change the att to whatever
      }).then(r => r.json()).then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
      console.log("Done");
      return true;
    }
    if (request.action === "POST") {
      fetch("http://localhost:5000/valid", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 'publicSignals': request.publicSignals, 'proof': request.proof, 'iproof': request.attProof })
      })
      .then(r => r.json())
      .then(console.log)
      .catch(console.error);
      return true;
    }

    // If the message action is not recognized, log it and don't respond
    console.log('Unrecognized message action. No response sent from background script.');
  }
);
/******/ })()
;
//# sourceMappingURL=background.bundle.js.map