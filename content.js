async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runFullProve() {
// Change here for testing
  const filePath = chrome.runtime.getURL("/assets/prf/prf.wasm");

  let wasmint, wasmint2;

  await fetch(filePath)
    .then(response => response.arrayBuffer())  // Read as raw binary data
    .then(arrayBuffer => {
      wasmint = new Uint8Array(arrayBuffer);
      wasmint2 = arrayBuffer;
      console.log("Was, file as Uint8Array:", wasmint);

      // let mod = await WebAssembly.compile(arrayBuffer);
      // console.log(`Mod is ${mod}`)
    })
    .catch(error => console.error("Error reading binary file:", error));


  let witness = await prf(wasmint2, 0);
  // for (let i in witness) {
  //   console.log(`In witness ${i} corresponds to ${witness[i]}`);
  //   if (i === "instance") {
  //     for (let j in i) {
  //       console.log(`In instance ${j} corresponds to ${witness[i][j]}`);
  //     }
  //   }
  // }
  
  const wt = await witness.calculateWitness({"time": 5, "rateKey": 0}); //, "hash": "19014214495641488759237505126948346942972912379615652741039992445865937985820"}, 0);
  console.log(`WT is ${wt}`);

  let zint;

  const filePath2 = chrome.runtime.getURL("/assets/prf/prf.zkey");

  await fetch(filePath2)
  .then(response => response.arrayBuffer())  // Read as raw binary data
  .then(arrayBuffer => {
    zint = new Uint8Array(arrayBuffer);
    console.log("Zkey file as Uint8Array:", zint);
  })
  .catch(error => console.error("Error reading zkey file:", error));

  const { proof, publicSignals } = await snarkjs.groth16.fullProve({"time": 5, "rateKey": 0}, wasmint, zint);

  console.log(`Proof is ${proof} and pubSig is ${publicSignals}`);

  console.log(`Host is prolly ${window.location.href} or ${window.location.host} and length is ${publicSignals.length}`);

  fetch(window.location.href, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 'proof': proof, 'input': publicSignals })
  })
  .then(r => r.json())
  .then(console.log)
  .catch(console.error);


  // const input = { a: 10, b: 16, c: 26 };

  // const randomArray = new Uint8Array(256);
  // crypto.getRandomValues(randomArray);

  // // Fix this, randomArray[5] is a random value I took which works and is random but might not be long enough
  // const input = { msg: 123, randomness: randomArray[5]};
  // console.log(randomArray);

  // const filePath = chrome.runtime.getURL("/assets/circuit.wasm");

  // let wasmint = new Uint8Array();

  // await fetch(filePath)
  //   .then(response => response.arrayBuffer())  // Read as raw binary data
  //   .then(arrayBuffer => {
  //     wasmint = new Uint8Array(arrayBuffer);
  //     console.log("Was, file as Uint8Array:", wasmint);
  //   })
  //   .catch(error => console.error("Error reading binary file:", error));

  // const filePath2 = chrome.runtime.getURL("/assets/circuit.zkey");

  // let zint = new Uint8Array();
    
  // await fetch(filePath2)
  //   .then(response => response.arrayBuffer())  // Read as raw binary data
  //   .then(arrayBuffer => {
  //     zint = new Uint8Array(arrayBuffer);
  //     console.log("Zkey file as Uint8Array:", zint);
  //   })
  //   .catch(error => console.error("Error reading zkey file:", error));

  // // console.log(`The function is are ${Object.keys(snarkjs.groth16.verify)} + the function is + ${snarkjs.groth16.verify.toString()}`);

  const filePath3 = chrome.runtime.getURL("/assets/prf/verification_key.json");

  let verint;
    
  await fetch(filePath3)
    .then(async response => await response.json())  // Read as raw binary data
    .then(arrayBuffer => {
      verint = arrayBuffer;
    })
    .catch(error => console.error("Error reading json file:", error));

    console.time("StartTime");

  // const { proof, publicSignals } = await snarkjs.groth16.fullProve(input, wasmint, zint);
  // // console.log(`Proof is ${proof} and pubSig is ${publicSignals}`);
  // // for (let key in proof) {
  // //   console.log(`Inside proof, key ${key} value ${proof[key]}`);
  // // }

  const value = await snarkjs.groth16.verify(verint, publicSignals, proof);
  console.log("Proof Result:", proof, publicSignals, " and the value is ", value);
  // console.timeEnd("StartTime");
  return 1;
}

runFullProve();
