import * as fs from "fs";
import { EventEmitter } from "events";
const API_URL = "https://api.blockcypher.com/v1/btc/test3/txs/";
const DELAY = 500; //ms
class Event extends EventEmitter {
}
const finalize_event = new Event();
finalize_event.on("finalize", (txs) => {
    fs.writeFileSync("out_tx.json", JSON.stringify(txs, null, 2), { flag: "r+" });
});
finalize_event.on("failed", (err) => {
    err.then((x) => {
        console.log(`Query error: ${x} -- aborting`);
        process.exit(1);
    });
});
main();
function main() {
    const tx_refs = read_file();
    queries(tx_refs);
}
async function queries(tx_refs) {
    const n = tx_refs.length;
    const txs = Array(n);
    let done = 0;
    for (let i = 0; i < n; i++) {
        fetch(API_URL + tx_refs[i].tx_hash).then((res) => {
            if (!res.ok) {
                finalize_event.emit("failed", res.text());
            }
            res.json().then((x) => {
                txs[i] = tx_from_any(x);
                done++;
                if (done == n) {
                    finalize_event.emit("finalize", txs);
                }
            });
        });
        // Forced to wait between queries because API has rate limit for queries / sec
        await new Promise((r) => setTimeout(r, DELAY));
    }
}
function read_file() {
    const data = fs.readFileSync("out.json").toString();
    const parsed = JSON.parse(data);
    return parsed;
}
function tx_from_any(x) {
    return {
        block_height: x.block_height,
        hash: x.hash,
        addresses: x.addresses,
        total: x.total,
        fees: x.fees,
        size: x.size,
        vsize: x.vsize,
        inputs: x.inputs.map((x) => tx_ipt_from_any(x)),
        outputs: x.outputs.map((x) => tx_opt_from_any(x)),
        confirmed: x.confirmed
    };
}
function tx_ipt_from_any(x) {
    return {
        prev_hash: x.prev_hash,
        output_index: x.output_index,
        output_value: x.output_value,
        addresses: x.addresses
    };
}
function tx_opt_from_any(x) {
    return {
        value: x.value,
        addresses: x.addresses
    };
}
