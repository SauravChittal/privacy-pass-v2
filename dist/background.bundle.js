/******/ (() => { // webpackBootstrap
/*!***************************!*\
  !*** ./src/background.js ***!
  \***************************/
// import zkeSDE from '@zk-email/sdk';

console.log('Background script initialized and listening for messages.');

let id = -1;
async function headerUpdate(headerVal) {
  const ruleId = 1; // arbitrary ID for your rule

  // Remove any old rule
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [ruleId],
  });

  const rule = {
    id: 1,
    priority: 1,
    action: {
      type: "modifyHeaders",
      requestHeaders: [
        { header: "token", operation: "set", value: headerVal }
      ]
    },
    condition: {
      urlFilter: "*://*/*",
      resourceTypes: ["xmlhttprequest", "main_frame", "sub_frame", "script"]
    }
  };

  console.log(`Toke being sent is ${headerVal}`);

  chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [rule],
    removeRuleIds: []
  }, () => {
    if (chrome.runtime.lastError)
      console.error("Failed to add rule:", chrome.runtime.lastError);
    else
      console.log("Header rule active");
  });
}

let tokeen = -1, sendee = null;

chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    const tokenHeader = details.responseHeaders?.find(
      (h) => h.name.toLowerCase() === 'tokenreq'
    );

    if (tokenHeader) {
      console.log('Token found:', tokenHeader.value);
      // chrome.storage.local.set({"token": tokenHeader.value}).then(() => console.log("Token Stored, in webRequest"));
      // headerUpdate(tokenHeader.value);
      // alert("Please wait while Privacy Pass does its thing");
      tokeen = tokenHeader.value;
    } else {
      console.log('No token header on this response');
    }
  },
  { urls: ["<all_urls>"] },
  ["responseHeaders"]
);


chrome.runtime.onMessage.addListener(
  function(request, sender, sendResponse) {
    id++;
    // console.log('Message received in background script:', request);
    // console.log('Sender:', sender);

    if (request.action === "GET_COOKIES") {
      chrome.cookies.get({
        url: "http://localhost:5000/",
        name: "format"
      }, (cookie) => {
        if (cookie) {
          sendResponse({data: "Y"})
        } else {
          sendResponse({data: "N"})
        }
      });
      return true;
    }
    if (request.action === "GET_DSA_COOKIES") {
      chrome.cookies.get({
        url: "http://localhost:5000/",
        name: "type"
      }, (cookie) => {
        if (cookie) {
          sendResponse({data: "Y"})
        } else {
          sendResponse({data: "N"})
        }
      });
      return true;
    }
    if (request.action === "fetchDataFromServer") {
      console.log('Action "fetchDataFromServer" recognized. Initiating fetch...');
      fetch('http://10.168.2.217:4000/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 'att': request.publicSignals[0], 'id': Math.floor(Math.random() * 100), 'key': request.key, 'emailProof': request.emailProof, 'type': request.type }) // Change the att to whatever
      }).then(r => r.json()).then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
      console.log("Done");
      return true;
    }
    if (request.action === "POST") {
      fetch("http://localhost:5000/valid", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 'publicSignals': request.publicSignals, 'proof': request.proof, 'token': request.token })
      })
      .then(r => r.json()).then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
      headerUpdate(JSON.stringify({ 'publicSignals': request.publicSignals, 'proof': request.proof, 'token': request.token }));
      return true;
    }
    if (request.action === "GET_TOKEN") {
      // console.log("Popup is asking for the token...");
      // Send the stored token back
      sendee = tokeen;
      tokeen = -1;
      sendResponse({ token: sendee });
      // setTimeout(() => {
      //   sendee = tokeen;
      //   tokeen = -1;
      //   sendResponse({ token: sendee });
      // }, 1000);
      // return true;
    }

    // If the message action is not recognized, log it and don't respond
    console.log(`Unrecognized message action. No response sent from background script. Action is ${JSON.stringify(request)}`);
  }
);




// background.js

// 1. Set the idle detection threshold in seconds (minimum: 15 seconds)
const IDLE_THRESHOLD = 15; // 1 minute
chrome.idle.setDetectionInterval(IDLE_THRESHOLD);

// 2. Listen for state changes ('active', 'idle', or 'locked')
chrome.idle.onStateChanged.addListener((newState) => {
  switch (newState) {
    case "idle":
      console.log("User is idle (no mouse/keyboard input on machine).");
      // Execute idle logic: stop tracking timer, pause API syncing, etc.
      break;

    case "locked":
      console.log("User's screen is locked or screensaver activated.");
      break;

    case "active":
      console.log("User has returned and is active.");
      // Resume background tasks or log time active
      break;
  }
});

/******/ })()
;
//# sourceMappingURL=background.bundle.js.map