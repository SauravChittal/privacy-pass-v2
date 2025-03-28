async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runFullProve() {
  const input = { a: 10, b: 16, c: 26 };

  // const randomArray = new Uint8Array(256);
  // crypto.getRandomValues(randomArray);

  // const input = { msg: "Hello this is Saurav", randomness: randomArray}
  // console.log(randomArray);

  console.time("StartTime");

  const filePath = chrome.runtime.getURL("/assets/circuit.wasm");

  let wasmint = new Uint8Array();

  await fetch(filePath)
    .then(response => response.arrayBuffer())  // Read as raw binary data
    .then(arrayBuffer => {
      wasmint = new Uint8Array(arrayBuffer);
      console.log("Was, file as Uint8Array:", wasmint);
    })
    .catch(error => console.error("Error reading binary file:", error));

  const filePath2 = chrome.runtime.getURL("/assets/circuit.zkey");

  let zint = new Uint8Array();
    
  await fetch(filePath2)
    .then(response => response.arrayBuffer())  // Read as raw binary data
    .then(arrayBuffer => {
      zint = new Uint8Array(arrayBuffer);
      console.log("Zkey file as Uint8Array:", zint);
    })
    .catch(error => console.error("Error reading zkey file:", error));

  // console.log(`The function is are ${Object.keys(snarkjs.groth16.verify)} + the function is + ${snarkjs.groth16.verify.toString()}`);

  const filePath3 = chrome.runtime.getURL("/assets/verification_key.json");

  let verint;
    
  await fetch(filePath3)
    .then(async response => await response.json())  // Read as raw binary data
    .then(arrayBuffer => {
      verint = arrayBuffer;
    })
    .catch(error => console.error("Error reading zkey file:", error));

  const { proof, publicSignals } = await snarkjs.groth16.fullProve(input, wasmint, zint);
  console.log("Proof is ${proof} and pubSig is ", publicSignals);

  const value = await snarkjs.groth16.verify(verint, publicSignals, proof);
  console.log("Proof Result:", proof, publicSignals, " and the value is ", value);
  console.timeEnd("StartTime");
  return 1;
}

runFullProve();
