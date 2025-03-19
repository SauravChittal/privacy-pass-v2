console.log("Background here");

chrome.runtime.onStartup.addListener( () => {
    console.log(`onStartup()`);
});

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// chrome.runtime.onMessage.addListener(
//     function(request, sender, sendResponse) {
//       console.log(sender.tab ?
//                   "from a content script:" + sender.tab.url :
//                   "from the extension");
//       if (request.greeting === "hello")
//         sendResponse({farewell: "goodbye"});
//     }
// );

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.enabled !== undefined) {
          console.log("Service worker received message from sender %s", sender.id, request)
          sendResponse({message: "Service worker processed the message"})
    }
    return true;
  })
  

async function f() {
    const input = { a: 3, b: 4, c: 7 };


    await sleep(2000);


    const filePath = chrome.runtime.getURL("./assets/circuit.wasm");

    let wasmint = new Uint8Array();

    fetch(filePath)
        .then(response => response.arrayBuffer())  // Read as raw binary data
        .then(arrayBuffer => {
        wasmint = new Uint8Array(arrayBuffer);
        console.log("Was, file as Uint8Array:", wasmint);
        })
        .catch(error => console.error("Error reading binary file:", error));

    const filePath2 = chrome.runtime.getURL("./assets/circuit.zkey");

    let zint = new Uint8Array();
        
    fetch(filePath2)
        .then(response => response.arrayBuffer())  // Read as raw binary data
        .then(arrayBuffer => {
        zint = new Uint8Array(arrayBuffer);
        console.log("Zkey file as Uint8Array:", zint);
        })
        .catch(error => console.error("Error reading zkey file:", error));


    await sleep(5000);



    console.log(
        wasmint, zint
    )
    const result = await snarkj.groth16.fullProve(input, wasmint, zint);
    sleep(5000);
    console.log("Proof Result:", result);
    return 1;
}

f();