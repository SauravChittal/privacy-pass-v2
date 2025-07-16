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
  let attProof, key;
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

  if (token == 0) {
    console.log(`Process is ${process.browser} and ${process.version}`);
    
    // Assume that the file itself is already presented fix that TODO
    // Assume that the actual file is stored in a variable called "file"
    const bluey = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v3");
    const prover = bluey.createProver();
    
    // Generate the proof
    emailProof = await prover.generateProof(file);
    console.log(`Hopefully verif is ${JSON.stringify(emailProof.getProofData())}`);
    const verification = await bluey.verifyProof(emailProof);
    
    // console.log(`EmailProof is ${JSON.stringify(emailProof)}`);
    for (let i in emailProof) {
      if (i === "blueprint") {
        for (let j in emailProof.blueprint) {
          console.log(`In Blueprint, ${j} maps to ${emailProof.blueprint[j]}`);
        }
    
      } else if (i === "props") {
        // first‐level of props
          for (let j in emailProof.props) {
        
            // now expand props.input
            if (j === "input") {
              for (let k in emailProof.props.input) {
                console.log(`In props.input, ${k} maps to ${emailProof.props.input[k]}`);
              }
              continue;
            }
        
            // now expand props.proofData
            if (j === "proofData") {
              for (let k in emailProof.props.proofData) {
                console.log(`In props.proofData, ${k} maps to ${emailProof.props.proofData[k]}`);
              }
              continue;
            }
        
            // now expand props.publicData
            if (j === "publicData") {
              for (let k in emailProof.props.publicData) {
                console.log(`In props.publicData, ${k} maps to ${emailProof.props.publicData[k]}`);
              }
              continue;
            }

            console.log(`In props, ${j} maps to ${emailProof.props[j]}`);
          }
    
      } else {
        console.log(`in BodP, ${i} maps to ${emailProof[i]}`);
      }
    }
    
  
  
    console.log(`VERIFICATION IS ${verification}`);



    // for (let i in emailProof) {
    //   if (i === "blueprint") {
    //     for (let j in emailProof["blueprint"]) {
    //       console.log(`In blueprint ${j} maps to ${emailProof["blueprint"][j]}`);
    //     }
    //   } else if (i === "props") {
    //     for (let j in emailProof["props"]) {
    //       console.log(`In props ${j} maps to ${emailProof["props"][j]}`);
    //     }
    //   } else {
    //     console.log(`In EM Proof ${i} maps to ${emailProof[i]}`);
    //   }
    // }

    const response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer", key, emailProof });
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
    attProof = response["data"];
  }


  /*
  * This code here below is for computing the proofs
  */

  // Getting Wasm, Zkey and into wasmint, zint
  // wasmint 2 is for witness calculation
  const filePath = chrome.runtime.getURL("/assets/prf/prf.wasm");

  let wasmint, wasmint2;

  await fetch(filePath)
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => {
      wasmint = new Uint8Array(arrayBuffer);
      wasmint2 = arrayBuffer;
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

  const { proof, publicSignals } = await snarkjs.groth16.fullProve({"time": 5, "rateKey": 0}, wasmint, zint);

  await chrome.runtime.sendMessage({ action: "POST", 'publicSignals': publicSignals, 'proof': proof, 'attProof': attProof });
  return 1;
}

runFullProve();