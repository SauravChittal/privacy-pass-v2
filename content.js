async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runFullProve() {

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
      const fileData = document.getElementById("user-file");
      const filesById = fileData.files[0];

      if (filesById.length > 0) {
        const firstFileById = filesById;
        console.log('--- Using document.getElementById (File) ---');
        console.log('File Name (by ID):', firstFileById.name);
        console.log('File Type (by ID):', firstFileById.type);
        console.log('File Size (by ID):', firstFileById.size, 'bytes');
      }

      await chrome.storage.local.set({
        "string": strData,
        "file": filesById
      });
    })
  } catch (e) {
    console.log("Thing not working")
  }
  

  // Deal with attestation by pulling out either the string or the file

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


  // let witness = await prf(wasmint2, 0);
  
  // const wt = await witness.calculateWitness({"time": 5, "rateKey": 0}); //, "hash": "19014214495641488759237505126948346942972912379615652741039992445865937985820"}, 0);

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

  // Public Signals[0] here is the hash value itself
  console.log(`Proof is ${typeof(proof)} and pubSig is ${typeof(publicSignals)}`);

  console.log(`Host is prolly ${window.location.href} or ${window.location.host} and length is ${publicSignals.length}`);

  // Actually posting the proof and input to the website, href is so that it goes to the website that the extension is currently loaded on
  fetch("http://localhost:5000/valid", {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 'publicSignals': publicSignals, 'proof': proof })
  })
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);

  // Atm getting the error on post haven't fixed it

  const filePath3 = chrome.runtime.getURL("/assets/prf/verification_key.json");

  let verint;
    
  await fetch(filePath3)
    .then(async response => await response.json()) 
    .then(arrayBuffer => {
      verint = arrayBuffer;
    })
    .catch(error => console.error("Error reading json file:", error));

  const value = await snarkjs.groth16.verify(verint, publicSignals, proof);
  console.log("Proof Result:", proof, publicSignals, " and the value is ", value);
  return 1;
}

runFullProve();
