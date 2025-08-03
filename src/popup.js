// import { WI } from "./index-CbYKwusL.mjs";
// import { groth16 } from 'snarkjs';
import zkeSDK from '@zk-email/sdk';
// import fs from 'fs';

async function runFullProve() {

  let file;
  await fetch(chrome.runtime.getURL("/assets/residency.eml"))
  .then(response => response.text())
  .then(response => {
    file = response;
    // for (let i in response) {
    //   console.log(`In resp, ${i} maps to ${response[i]}`);
    // }
  })
  .catch(error => console.error("Error reading binary file:", error));

  const sdk = zkeSDK();

  // for (let i in sdk) {
  //   console.log(`In zke, ${i} maps to ${sdk[i]}`);
  // }

  let token = 0;
  let prof, key;
  let emailProof;

  /*
  * This code below is for the attestation portion of the extension
  */

  // File Upload (Evidently not working)
  try {
    document.getElementById("data-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      // Fix for null
      const strData = document.getElementById("user-string").value;

      alert(`The data you entered was ${strData}`);

      // Fix for null
      // const fileData = document.getElementById("user-file");
      // const filesById = fileData.files[0];

      await chrome.storage.local.set({
        "string": strData
        // "file": filesById
      });
    })
  } catch (e) {
    console.log("Thing not working")
  }
  

  // Deal with attestation by pulling out either the string or the file
  if (chrome.storage.local.get('string')) {
    console.log("Insider the chrome store get");
    key = chrome.storage.local.get('string');
  }

  // TODO: Need to modify this, the initial proof must happen here inside this if loop and not on the second server call
  if (token == 0) {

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
      
    // Assume that the file itself is already presented fix that TODO
    // Assume that the actual file is stored in a variable called "file"
    const bluey = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v3");
    const prover = bluey.createProver({ isLocal: true });
    console.log("After the prover");
    
    // Generate the proof
    emailProof = await prover.generateProof(file);
      
    console.log(`Pubs is ${publicSignals}`);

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
  }

  console.log(prof);
  // return 0;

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

  const { Mproof, Mpub } = await snarkjs.groth16.fullProve(prof, Mwasmint, Mzkeyint);
  console.log(`MProof is ${JSON.stringify(Mproof)}`);
  return 0;

  await chrome.runtime.sendMessage({ action: "POST", 'publicSignals': publicSignals, 'proof': proof, 'attProof': prof });
  return 1;
}

runFullProve();