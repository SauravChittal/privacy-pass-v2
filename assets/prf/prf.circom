pragma circom 2.0.0;

include "./poseidon.circom";

template PRF() {
        // time is for future use, the other 2 are for right now
        signal input time;

        signal input rateKey;
        // signal input hash;
        signal output token;

        component poseidon = Poseidon(1);
        poseidon.inputs[0] <== rateKey;

        token <== poseidon.out;
        // hash === token;
}

component main = PRF();
