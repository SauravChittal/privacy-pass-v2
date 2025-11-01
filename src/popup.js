// import { WI } from "./index-CbYKwusL.mjs";
// import { groth16 } from 'snarkjs';
import zkeSDK from '@zk-email/sdk';
// import fs from 'fs';

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("Content script got:", msg);
  sendResponse({ ok: true });
});

async function getAndStoreFile() {
  let filee = null;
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
      const fileto = event.target.files[0];
      if (!fileto) return;

      const reader = new FileReader();
      reader.onload = () => {
        console.log("File contents:", reader.result);
        chrome.storage.local.set({"file": reader.result}).then(() => console.log("File Stored"));
      };
      reader.onerror = (err) => {
        console.error("Error reading file:", err);
      };
      reader.readAsText(fileto);
    });
  });
  console.log("-----------------------------------");

  if (chrome.storage.local.get(["file"]) != null) {
    chrome.storage.local.get(["file"]).then((result) => {
      console.log(`Value is ${result.file}`);
      filee = result.file
    });
    // await new Promise(resolve => setTimeout(resolve, 5000));
    console.log(`Filee is ${filee}`);
  }
  return filee;
}

async function attestAndIssue(tokeen) {
  let file = getAndStoreFile();

  const sdk = zkeSDK();

  let token = 0;
  let prof, key, toStore;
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

  const { proof, publicSignals } = await snarkjs.groth16.fullProve({"time": 5, "rateKey": 2, "challToken": tokeen}, wasmint, zint);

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
  }
    
  console.log(`Pubs is ${publicSignals[0]} and emailProof is ${emailProof}`);

  const response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer", key, emailProof, publicSignals });
  console.log(`Response is ${response}`);
  for (let i in response) {
    console.log(`${i} maps to ${response[i]}`);
    if (i === "data") {
      let k = response[i];
      for (let j in k) {
        console.log(`In data ${j} goes to ${k[j]} and ${typeof(j)} maps to ${typeof(k[j])}`);
        if (j === "siblings") {
          console.log(`For siblings, type is ${typeof(k[j][0])}`);
        }
      }
    }
  }
  toStore = response["data"];

  response["data"].challToken = tokeen;
  chrome.storage.local.set({"mTree": JSON.stringify(response["data"])}).then(() => console.log("old mTree stringyfied Stored"));
  chrome.storage.local.set({"mTreeI": 0}).then(() => console.log("mTree i Stored"));


  prof = response["data"];

  delete prof.value;
  // Random number
  prof.ratekey = 2;
  prof.i = 1;
  prof.root = BigInt(prof.root);
  prof.key = BigInt(prof.key);
  prof.siblings = prof.siblings.map(x => BigInt(x));
  console.log(prof);


  return prof;
}

async function getInfoFromBackground() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: "GET_TOKEN" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(response.token);
      }
    });
  });
}

async function runFullProve() {

  console.log("Attest again try, before promise");
  const start = Date.now();
  const myToken = await getInfoFromBackground();
  console.log(`Token gotten is ${myToken} and start is ${start}`);
  
  let prof = null;
  const result = await chrome.storage.local.get(["mTree"]);
  if (result.hasOwnProperty("mTree")) {
    let offset;
    await chrome.storage.local.get(["mTreeI"]).then(async (result) => {
      offset = result.mTreeI;
      console.log("In the i thingy and offset is " + offset);
      chrome.storage.local.set({"mTreeI": offset + 1}).then(() => console.log(`mTree i Updated as ${offset + 1}`));
    });
    console.log(`By down here, offset is ${offset} and ${offset + 1 >= 4}`);
    await chrome.storage.local.get(["mTree"]).then(async (result) => {
      console.log(`Tree is ${JSON.parse(result.mTree)}`);
      prof = JSON.parse(result.mTree)
      delete prof.value;
      prof.ratekey = 2;
      prof.i = offset + 3;
      prof.root = BigInt(prof.root);
      prof.key = BigInt(prof.key);
      prof.siblings = prof.siblings.map(x => BigInt(x));
    });
    if (offset + 1 >= 199) {
      await chrome.storage.local.remove(["mTree"]).then(() => console.log("Had to flush the mTree storage"));
      // await chrome.storage.local.remove(["mTreeI"]).then(() => console.log("Had to flush the mTreeI storage"));
    }
  } else {
    prof = await attestAndIssue(myToken);
  }

  console.log(`Prof i is ${prof.i}`);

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

  const { proof: Mproof, publicSignals: Mpub } = await snarkjs.groth16.fullProve(prof, Mwasmint, Mzkeyint);
  console.log(`MProof is ${Mpub}`);
  const toke = Mpub[1];

  await chrome.runtime.sendMessage({ action: "POST", 'publicSignals': Mpub, 'proof': Mproof, 'token': toke });
  const end = Date.now();
  console.log(`Finally it took ${end - start} ms to run`);
  return 0;
}

runFullProve();