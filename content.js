async function runFullProve() {

  let token = 0;
  let attProof;

  /*
  * This code below is for the attestation portion of the extension
  */

  // File Upload (Evidently not working)
  // try {
  //   document.getElementById("data-form").addEventListener("submit", async (e) => {
  //     e.preventDefault();
  //     // Fix for null
  //     const strData = document.getElementById("user-string").value;

  //     alert(`The data you entered was ${strData}`);

  //     // Fix for null
  //     const fileData = document.getElementById("user-file");
  //     const filesById = fileData.files[0];

  //     await chrome.storage.local.set({
  //       "string": strData,
  //       "file": filesById
  //     });
  //   })
  // } catch (e) {
  //   console.log("Thing not working")
  // }
  

  // Deal with attestation by pulling out either the string or the file
  // if (chrome.storage.local.get('string') || chrome.storage.local.get('file')) {
  //   if (chrome.storage.local.get('string') !== null) {
  //     let string = chrome.storage.local.get('string');
  //     // Assume this is attest
      
  //   }
  // }

  if (token == 0) {
    console.log("Fetching");
    const response = await chrome.runtime.sendMessage({ action: "fetchDataFromServer" });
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