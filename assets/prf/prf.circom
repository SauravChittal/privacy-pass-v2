pragma circom 2.0.0;

include "./poseidon.circom";

template PRF() {
        signal input time;

        signal input rateKey;
	signal input challToken;
        signal output token;

        component poseidon = Poseidon(2);
        poseidon.inputs[0] <== rateKey;
	poseidon.inputs[1] <== challToken;

        token <== poseidon.out;
        // hash === token;
}

component main = PRF();
