pragma circom 2.0.0;

include "./smt/smtverifier.circom";
include "./poseidon.circom";
include "./comparators.circom";

template Verify(nLevels) {
	signal input enabled;
	signal input root;
	signal input siblings[nLevels];
	signal input oldKey;
	signal input oldValue;
	signal input isOld0;
	signal input key;
	signal input ratekey;
	signal input fnc;

	signal input challToken;
	signal output challTok;

	challTok <== challToken;

	signal input i;

	signal output iToken;
	
	signal token;
	
	// Doing the SMT Verifier stuff to confirm existence in merkle tree first
	component smtVerif = SMTVerifier(nLevels);
	smtVerif.enabled <== enabled;
	smtVerif.root <== root;
	var j;
	for (j=0; j<nLevels; j++) smtVerif.siblings[j] <== siblings[j];
	smtVerif.oldKey <== oldKey;
	smtVerif.oldValue <== oldValue;
	smtVerif.isOld0 <== isOld0;
	smtVerif.key <== key;
	// Instead of this, take in the rate key and hash it

	component prf = Poseidon(2);
	prf.inputs[0] <== ratekey;
	prf.inputs[1] <== challToken;
	token <== prf.out;

	smtVerif.value <== token;
	smtVerif.fnc <== fnc;

	// Now to create the token
	component le = LessThan(16);
	le.in[0] <== i;
	// 200 is a random 8 bit number less than 255
	le.in[1] <== 200;
	// Assert to ensure i < 200
	le.out === 1;
	
	// Now to create a new token
	component prf2 = Poseidon(3);
	prf2.inputs[0] <== ratekey;
	prf2.inputs[1] <== challToken;
	prf2.inputs[2] <== i;
	iToken <== prf2.out;
}

component main = Verify(10);
