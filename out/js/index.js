import * as fs from "fs";
const API_URL = "https://api.blockcypher.com/v1/btc/test3/addrs/tb1qzjce5zw7j3ugd0hvcfkm4j4y5ly7sqcjjzql2u";
const txs = [];
const START = new Date(2025, 9, 21).getTime();
const END = new Date(2025, 10, 12).getTime();
const MAX = 10;
let n_queries = 0;
make_query();
async function make_query(block_height) {
    n_queries++;
    const url = block_height === undefined ? API_URL : API_URL + `?before=${block_height}`;
    const res = await fetch(url);
    if (res.ok) {
        const body = await res.json();
        digest_response(body);
    }
    else {
        let err = await res.text();
        console.log("Query error : " + err);
    }
}
function digest_response(address) {
    address.txrefs.filter((x) => x.tx_input_n < 0 && timestamp_ok(x)).forEach((x) => txs.push(from_ref(x)));
    if (address.hasMore && n_queries < MAX) {
        const n = address.txrefs.length;
        make_query(address.txrefs[n - 1].block_height);
    }
    else {
        if (n_queries == MAX) {
            console.log("Reached query limit");
        }
        finalize();
    }
}
function finalize() {
    fs.writeFileSync("out.json", JSON.stringify(txs, null, 1), { flag: "r+" });
}
function from_ref(x) {
    return {
        tx_hash: x.tx_hash,
        block_height: x.block_height,
        value: x.value
    };
}
function timestamp_ok(x) {
    const date = new Date(x.confirmed).getTime();
    return date > START && date < END;
}
