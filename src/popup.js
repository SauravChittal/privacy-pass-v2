// import { WI } from "./index-CbYKwusL.mjs";
// import { groth16 } from 'snarkjs';
import zkeSDK from '@zk-email/sdk';
// import fs from 'fs';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("Content script got:", msg);
  sendResponse({ ok: true });
});

(async () => {
  const response = await chrome.runtime.sendMessage({ request: "GET_TOKEN" });
  console.log("Token from background:", response.token);
})();

async function getAndStoreFile() {

}

async function runFullProve() {

  let file = null;
  // File Upload (Evidently not working)
  window.addEventListener("DOMContentLoaded", () => {
    console.log("Test");
    const fileInput = document.getElementById("file");
    if (!fileInput) {
      console.log("File input not found!");
      return;
    }
    console.log("Woah");
    fileInput.addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        console.log("File contents:", reader.result);
        chrome.storage.local.set({"file": reader.result}).then(() => console.log("File Stored"));
      };
      reader.onerror = (err) => {
        console.error("Error reading file:", err);
      };
      reader.readAsText(file);
    });
  });
  console.log("-----------------------------------");

  if (chrome.storage.local.get(["file"]) != null) {
    chrome.storage.local.get(["file"]).then((result) => {
      console.log(`Value is ${result.file}`);
      file = result.file
    });
    // await new Promise(resolve => setTimeout(resolve, 5000));
    console.log(`File is ${file}`);
  }

  const sdk = zkeSDK();

  let token = 0;
  let prof, key;
  let emailProof;

  /*
  * This code below is for the attestation portion of the extension
  */

  // Getting Wasm, Zkey and into wasmint, zint
  // wasmint 2 is for witness calculation
  const filePath = chrome.runtime.getURL("/assets/prf/prf.wasm");

  let wasmint;

  await fetch(filePath)
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => {
      wasmint = new Uint8Array(arrayBuffer);
      console.log("Was, file as Uint8Array:", wasmint);
    })
    .catch(error => console.error("Error reading binary file:", error));

  let zint;

  const filePath2 = chrome.runtime.getURL("/assets/prf/prf.zkey");

  await fetch(filePath2)
  .then(response => response.arrayBuffer())
  .then(arrayBuffer => {
    zint = new Uint8Array(arrayBuffer);
    console.log("Zkey file as Uint8Array:", zint);
  })
  .catch(error => console.error("Error reading zkey file:", error));

  const { proof, publicSignals } = await snarkjs.groth16.fullProve({"time": 5, "rateKey": 2}, wasmint, zint);

  if (file == null) {
    return 1;
  }
    
  // Assume that the file itself is already presented fix that TODO
  // Assume that the actual file is stored in a variable called "file"
  const bluey = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v2");
  const prover = bluey.createProver({ isLocal: true });
  console.log("After the prover");

  if (file == null) {
    return 1;
  }
  
  // Generate the proof
  if (chrome.storage.local.get(["proof"]) == null) {
    emailProof = await prover.generateProof(file);
    chrome.storage.local.set({"proof": emailProof}).then(() => console.log("Proof Stored"));
  } else {
    console.log("Inside here?");
    await chrome.storage.local.get(["proof"]).then((result) => {
      console.log(`Value is ${result.proof}`);
       emailProof = result.proof
    });
  //   // emailProof = chrome.storage.local.get(["proof"]);
  }
    
  console.log(`Pubs is ${publicSignals[0]} and emailProof is ${emailProof}`);

  const response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer", key, emailProof, publicSignals });
  console.log(`Response is ${response}`);
  for (let i in response) {
    console.log(`${i} maps to ${response[i]}`);
    if (i === "data") {
      let k = response[i];
      for (let j in k) {
        console.log(`In data ${j} goes to ${k[j]}`);
      }
    }
  }
  prof = response["data"];

  // Computing proofs for the merkle tree thingy
  const MWasm = chrome.runtime.getURL("/assets/verify/verify_js/verify.wasm");
  const MZkey = chrome.runtime.getURL("/assets/verify/verify.zkey");

  let Mwasmint, Mzkeyint;

  await fetch(MWasm)
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => {
      Mwasmint = new Uint8Array(arrayBuffer);
      console.log("Was, file as for merkle tree:", Mwasmint);
    })
    .catch(error => console.error("Error reading binary file:", error));

  await fetch(MZkey)
  .then(response => response.arrayBuffer())
  .then(arrayBuffer => {
    Mzkeyint = new Uint8Array(arrayBuffer);
    console.log("Zkey file asfor merkle tree:", Mzkeyint);
  })
  .catch(error => console.error("Error reading zkey file:", error));

  delete prof.value;
  // Random number
  prof.ratekey = 2;
  prof.i = 1;
  prof.root = BigInt(prof.root);
  prof.key = BigInt(prof.key);
  prof.siblings = prof.siblings.map(x => BigInt(x));
  console.log(prof);



  const { proof: Mproof, publicSignals: Mpub } = await snarkjs.groth16.fullProve(prof, Mwasmint, Mzkeyint);
  console.log(`MProof is ${Mpub}`);
  const toke = Mpub[0];

  await chrome.runtime.sendMessage({ action: "POST", 'publicSignals': Mpub, 'proof': Mproof, 'token': toke });
  return 0;
}

runFullProve();