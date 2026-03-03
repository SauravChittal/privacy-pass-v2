// import { WI } from "./index-CbYKwusL.mjs";
// import { groth16 } from 'snarkjs';
import zkeSDK from '@zk-email/sdk';
import { Buffer } from 'buffer';
import { buildPoseidon } from 'circomlibjs';
// import fs from 'fs';

/**
 * TODO
 */

let type = "ZKEMAIL";
const randRateKey = Math.floor(Math.random() * 100);

// Initial token collection, needs to wait for it from the background script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("Content script got:", msg);
  sendResponse({ ok: true });
});

window.addEventListener("DOMContentLoaded", () => {
  const settingsButton = document.getElementById("go-to-options");

  // Check if it exists before adding the listener to avoid the error
  if (settingsButton) {
    settingsButton.addEventListener("click", () => {
      chrome.runtime.openOptionsPage();
    });
  } else {
    console.error("Could not find the button! Check your HTML IDs.");
  }
});

/**
 * @returns The file that has been stored. Else -1
 * This function mainly retrives the file stored by the user in the options tab, returns -1 otherwise
*/
async function getAndStoreFile() {
  let filee = null;

  const result = await chrome.storage.local.get(["file"]);
  if (result.hasOwnProperty("file")) {
    filee = result.file;
  } else {
    alert("No file has been enabled");
    return -1;
  }
  // const filePath = chrome.runtime.getURL("/assets/residency.eml");

  // await fetch(filePath)
  //   .then(async response => {
  //     filee = await response.text();
  //   })
  //   .catch(error => console.error("Error reading binary file:", error));

  console.log(`Filee is ${filee}`);
  return filee;
}

/**
 * 
 * @param {Takes the token provided initially by the website} tokeen 
 * @returns Merkle Tree proof or -1 if the above function returned -1
 * This function is reponsible for creating proof that you have DSA key or email and sending it to Attestation and Issuance server.
 * This function is split into 2 based on which "mode" you choose
 * This function then takes the output of the server and modifies it to be more feasible here.
 */
async function attestAndIssue(tokeen) {
  let file = await getAndStoreFile();
  if (file == -1) {
    return file;
  }

  const sdk = zkeSDK();

  let prof, key;
  let emailProof;
  let response;

  let poseidon = await buildPoseidon();
  console.log(`Posei is ${poseidon.F.toString(poseidon([1, 2]))}`);

  // Getting Wasm, Zkey and into wasmint, zint
  // wasmint 2 is for witness calculation
  // const filePath = chrome.runtime.getURL("/assets/prf/prf.wasm");

  // let wasmint;

  // await fetch(filePath)
  //   .then(response => response.arrayBuffer())
  //   .then(arrayBuffer => {
  //     wasmint = new Uint8Array(arrayBuffer);
  //   })
  //   .catch(error => console.error("Error reading binary file:", error));

  // let zint;

  // const filePath2 = chrome.runtime.getURL("/assets/prf/prf.zkey");

  // await fetch(filePath2)
  //   .then(response => response.arrayBuffer())
  //   .then(arrayBuffer => {
  //     zint = new Uint8Array(arrayBuffer);
  //   })
  //   .catch(error => console.error("Error reading zkey file:", error));

  // console.log(`Troken is ${tokeen}`);

  // const { proof, publicSignals } = await snarkjs.groth16.fullProve({ "time": 5, "rateKey": randRateKey, "challToken": tokeen }, wasmint, zint);
  const publicSignals = [poseidon.F.toString(poseidon([randRateKey, tokeen]))];

  if (type === "ZKEMAIL") {
    console.log(`In here and file is ${file}`);
    if (file == null) {
      return 1;
    }

    // Assume that the file itself is already presented fix that TODO
    // Assume that the actual file is stored in a variable called "file"
    const bluey = await sdk.getBlueprint("Bisht13/SuccinctZKResidencyInvite@v2");
    const prover = bluey.createProver();
    // const prover = bluey.createProver();

    if (file == null) {
      return 1;
    }

    // Generate the proof
    const result = await chrome.storage.local.get(["file"]);
    if (result.hasOwnProperty("proof")) {
      await chrome.storage.local.get(["proof"]).then((result) => {
        console.log(`Value is ${result.proof}`);
        emailProof = result.proof
      });
    } else {
      console.log(`file is ${file}`);
      emailProof = await prover.generateProof(file);
      console.log(`Email proof is ${emailProof}`);
      chrome.storage.local.set({ "proof": emailProof }).then(() => console.log("Proof Stored"));
    }

    console.log(`Pubs is ${publicSignals[0]} and emailProof is ${emailProof}`);

    response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer", key, emailProof, publicSignals });
    console.log(`Response is ${response}`);
  } else if (type === "EDDSA") {
    // Need to first read eddsaPoseidon zk and wasm files
    const filePathEP = chrome.runtime.getURL("/assets/eddsa/eddsaposeidon.wasm");

    let wasmintEP;

    await fetch(filePathEP)
      .then(response => response.arrayBuffer())
      .then(arrayBuffer => {
        wasmintEP = new Uint8Array(arrayBuffer);
      })
      .catch(error => console.error("Error reading binary file:", error));

    let zintEP;

    const filePath2EP = chrome.runtime.getURL("/assets/eddsa/eddsaposeidon.zkey");

    await fetch(filePath2EP)
      .then(response => response.arrayBuffer())
      .then(arrayBuffer => {
        zintEP = new Uint8Array(arrayBuffer);
      })
      .catch(error => console.error("Error reading zkey file:", error));

    const input = {
      "enabled": "1", "Ax": "15944627324083773346390189001500210680939402028015651549526524193195473201952",
      "Ay": "17251889856797524237981285661279357764562574766148660962999867467495459148286",
      "S": "719423466960100536815219984091461547618047721989819848960065284130969424009",
      "R8x": "14021219264176114698656285200925183015004950119566700345808626607587007258652",
      "R8y": "722845713210012403245093368934831287436133400350912012728600696178479669333",
      "M": "42"
    }

    // Now to run the proof
    const poof = await snarkjs.groth16.fullProve(input, wasmintEP, zintEP);
    console.log(`Out here and proof is ${poof.proof} and ${poof.publicSignals}`);
    emailProof = poof.proof
    response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer", key, emailProof, publicSignals, type });
  }

  response["data"].challToken = tokeen;
  response["data"].ratekey = randRateKey;

  console.log("The token is " + tokeen);

  chrome.storage.local.set({ "mTree": JSON.stringify(response["data"]) }).then(() => console.log("old mTree stringyfied Stored"));
  chrome.storage.local.set({ "mTreeI": 0 }).then(() => console.log("mTree i Stored"));


  prof = response["data"];

  delete prof.value;
  prof.i = 1;
  prof.root = BigInt(prof.root);
  prof.key = BigInt(prof.key);
  prof.siblings = prof.siblings.map(x => BigInt(x));
  console.log(prof);


  return prof;
}

// I believe this is also to get the token from the website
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

/**
 * 
 * @returns 0
 * This is the main function, that takes the merkle tree commitment proof gotten from earlier (or from storage)
 * and uses that to create a general proof for the origin website
 */
async function runFullProve() {

  const myToken = await getInfoFromBackground();
  const cookResp = await chrome.runtime.sendMessage({ action: "GET_COOKIES" });
  const typeResp = await chrome.runtime.sendMessage({ action: "GET_DSA_COOKIES" });
  console.log(`TypeResp data is ${typeResp.data}`);
  if (typeResp.data === "Y") {
    type = "EDDSA";
  }

  let prof = null;
  const result = await chrome.storage.local.get(["mTree"]);
  if (result.hasOwnProperty("mTree") && cookResp.data === "Y") {
    const start = Date.now();
    let offset;
    await chrome.storage.local.get(["mTreeI"]).then(async (result) => {
      offset = result.mTreeI;
      // console.log("In the i thingy and offset is " + offset);
      chrome.storage.local.set({ "mTreeI": offset + 1 }).then(() => console.log(`mTree i Updated as ${offset + 1}`));
    });
    console.log(`By down here, offset is ${offset} and ${offset + 1 >= 4}`);
    await chrome.storage.local.get(["mTree"]).then(async (result) => {
      console.log(`Tree is ${JSON.parse(result.mTree)}`);
      prof = JSON.parse(result.mTree);
      console.log(`The prof ratekey is ${prof.ratekey} and rand is ${randRateKey} and token is ${prof.challToken}`);
      delete prof.value;
      // prof.ratekey = randRateKey;
      prof.i = offset + 3;
      prof.root = BigInt(prof.root);
      prof.key = BigInt(prof.key);
      prof.siblings = prof.siblings.map(x => BigInt(x));
    });
    if (offset + 1 >= 199) {
      await chrome.storage.local.remove(["mTree"]).then(() => console.log("Had to flush the mTree storage"));
      // await chrome.storage.local.remove(["mTreeI"]).then(() => console.log("Had to flush the mTreeI storage"));
    }
    const end = Date.now();
    console.log(`${end - start} ms to run ${type}, for which attest and issue cached`);
  } else {
    const start = Date.now();
    prof = await attestAndIssue(myToken);
    if (prof == -1) {
      return;
    }
    const end = Date.now();
    console.log(`${end - start} ms to run ${type} for which, attest and issue was not cached`);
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
      // console.log("Was, file as for merkle tree:", Mwasmint);
    })
    .catch(error => console.error("Error reading binary file:", error));

  await fetch(MZkey)
    .then(response => response.arrayBuffer())
    .then(arrayBuffer => {
      Mzkeyint = new Uint8Array(arrayBuffer);
      // console.log("Zkey file asfor merkle tree:", Mzkeyint);
    })
    .catch(error => console.error("Error reading zkey file:", error));

  const { proof: Mproof, publicSignals: Mpub } = await snarkjs.groth16.fullProve(prof, Mwasmint, Mzkeyint);
  console.log(`MProof is ${Mpub}`);
  const toke = Mpub[1];

  const respo = await chrome.runtime.sendMessage({ action: "POST", 'publicSignals': Mpub, 'proof': Mproof, 'token': toke });
  console.log(`respo is ${JSON.stringify(respo)} and ${prof.challToken}`);
  if (respo["data"]["value"] === "The proof was correct!") {
    console.log("The token was successfully verified");
  } else {
    console.log("The token didn't verify");
  }

  return 0;
}

runFullProve();