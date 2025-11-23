/*
    This application fetches a blockchain API to retrieve all relevant transactions. This includes :
        - Txs which have the target address as transaction output
        - Txs which were emitted during homework 2 lifetime

    The application saves collected data in out.json

    Documentation for this API usage was found here : https://www.blockcypher.com/dev/bitcoin/#introduction
*/

import * as fs from "fs";

const API_URL = "https://api.blockcypher.com/v1/btc/test3/addrs/tb1qzjce5zw7j3ugd0hvcfkm4j4y5ly7sqcjjzql2u";
const txs: Tx[] = [];
const START = new Date(2025, 9, 21).getTime(); // 21 Oct 2025
const END = new Date(2025, 10, 12).getTime(); // 12 Nov 2025

make_query();

/*
    Function that handles to make queries. If successful, response if a least of transactions that include the target address
    Then we analyze each Tx (in digest_response) to check if it's relevant.

    The received list can hold a maximum of 50 txs, so multiple queries are necessary
*/
async function make_query(block_height?: number) {
    // Build specific query. The 'before' flag means we fetch txs lower than a certain block height
    const url = block_height === undefined ? API_URL : API_URL + `?before=${block_height}`;

    const res = await fetch(url);
    if (res.ok) {
        // Successful query: we analyze it
        const body: Address = await res.json();
        digest_response(body);
    } else {
        let err = await res.text();
        console.log("Query error : " + err);
    }
}

/*
    Analyze the list of received transactions to keep only relevant ones
    This function also lauches a new query if necessary (i-e if there' more than 50 transactions to analyze). 
    In particular, if the received list is incomplete, the response will contain 'hasMore = true'
*/
function digest_response(address: Address) {
    // Relevant part here is the selection creteria x.tx_input_n < 0 (target address is in the output)
    // and timestamp_ok == true (tx was emitted before the deadline)
    address.txrefs.filter((x)=>x.tx_input_n < 0 && timestamp_ok(x)).forEach((x)=>txs.push(from_ref(x)));

    if (address.hasMore) {
        const n = address.txrefs.length;
        make_query(address.txrefs[n - 1].block_height); // make new query for txs earlier in the blockchain
    } else {
        finalize(); // save data to out.json
    }
}

// Save data to out.json
function finalize() {
    fs.writeFileSync("out.json", JSON.stringify(txs, null, 1), { flag: "r+" });
}

// Structure that highlights relevant fields of the API response.
interface Address {
    txrefs: TxRef[],
    hasMore: boolean
} 

// Structure that highlights relevant fields of a transaction
// Notice transactions info from these API calls are not complete, thus we need the tx.ts application for further details
interface TxRef {
    tx_hash: string,
    block_height: number,
    tx_input_n: number,
    confirmed: string,
    value: number
}

// Structure that only keeps info to save on out.json
interface Tx {
    tx_hash: string,
    block_height: number,
    value: number,
}

// Type conversion
function from_ref(x: TxRef): Tx {
    return {
        tx_hash: x.tx_hash,
        block_height: x.block_height,
        value: x.value
    }
}

// Ensures tx is emitted during homework lifetime
function timestamp_ok(x: TxRef): boolean {
    const date = new Date(x.confirmed).getTime();
    return date > START && date < END;
}