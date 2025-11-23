/*
    This application fetches a blockchain API to retrieve all relevant information about
    transactions stored in out.json by index.tx application.

    The application saves collected data in out_tx.json
    Documentation for this API usage was found here : https://www.blockcypher.com/dev/bitcoin/#introduction
*/

import * as fs from "fs";
import { EventEmitter } from "events";

const API_URL = "https://api.blockcypher.com/v1/btc/test3/txs/";
const DELAY = 500; // delay between queries (API have rate limit)

// You don't care  about this block of code. Basically it's just to save collected data when we're done with the queries
class Event extends EventEmitter {}
const finalize_event = new Event();
finalize_event.on("finalize", (txs: Tx[])=>{
    fs.writeFileSync("out_tx.json", JSON.stringify(txs, null, 2), { flag: "r+" });
});
finalize_event.on("failed", (err: Promise<string>)=>{
    err.then((x)=>{
        console.log(`Query error: ${x} -- aborting`);
        process.exit(1);
    })
})

main();
function main() {
    const tx_refs = read_file();
    queries(tx_refs);
}

// Where we do queries for information about each tx (goes as in index.ts basically)
async function queries(tx_refs: TxRef[]) {
    const n = tx_refs.length;
    const txs: Tx[] = Array(n);
    let done = 0;

    for (let i = 0; i < n; i++) {
        fetch(API_URL + tx_refs[i].tx_hash).then((res)=>{
            if (!res.ok) {
                finalize_event.emit("failed", res.text())
            }

            res.json().then((x)=>{
                txs[i] = tx_from_any(x);
                done++;
                if (done == n) { finalize_event.emit("finalize", txs); }
            });
        });

        // Forced to wait between queries because API has rate limit for queries / sec
        await new Promise((r)=>setTimeout(r, DELAY));
    }
}

// Read saved data from  out.json
function read_file(): TxRef[] {
    const data = fs.readFileSync("out.json").toString();
    const parsed: TxRef[] = JSON.parse(data);
    return parsed;
}

// Type conversion
function tx_from_any(x: any): Tx {
    return {
        block_height: x.block_height,
        hash: x.hash,
        addresses: x.addresses,
        total: x.total,
        fees: x.fees,
        size: x.size,
        vsize: x.vsize,
        inputs: (x.inputs as any[]).map((x)=>tx_ipt_from_any(x)),
        outputs: (x.outputs as any[]).map((x)=>tx_opt_from_any(x)),
        confirmed: x.confirmed
    }
}

// Type conversion
function tx_ipt_from_any(x: any): TxInput {
    return {
        prev_hash: x.prev_hash,
        output_index: x.output_index,
        output_value: x.output_value,
        addresses: x.addresses
    }
}

// Type conversion
function tx_opt_from_any(x: any): TxOutput {
    return {
        value: x.value,
        addresses: x.addresses
    }
}

// Transaction data from out.json (input for this application)
interface TxRef {
    tx_hash: string,
    block_height: number,
    value: number
}

// Transaction data to save on out_tx.json (output for this app)
interface Tx {
    block_height: number,
    hash: string,
    addresses: string[],
    total: number,
    fees: number,
    size: number,
    vsize: number,
    inputs: TxInput[],
    outputs: TxOutput[],
    confirmed: boolean
}
interface TxInput {
    prev_hash: string,
    output_index: number,
    output_value: number,
    addresses: string[]
}
interface TxOutput {
    value: number,
    addresses: string[]
}