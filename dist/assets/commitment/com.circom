pragma circom 2.0.0;

include "./poseidon.circom";

template com() {
    signal input value;
    signal output hash;

    component poseidon = Poseidon();
    poseidon.inputs[0] = value;

    hash <== poseidon.out;
}

component main = com();