use std::{cmp::Ordering, fmt::Display, fs::File, io::Read};

use anyhow::Result;
use serde::{Deserialize, Serialize};

/*
    Transaction analyser -- Gives target transactions among those collected by API fetch
*/
fn main() -> Result<()> {
    // Open data file
    let mut buf = String::new();
    File::open("out_tx.json")?.read_to_string(&mut buf)?;

    // Create transaction objects from data
    let txs = serde_json::from_str::<Vec<TxCore>>(&buf)?;

    // Sort transactions (by btc value and by fee value)
    let mut txs_by_val = txs.iter().cloned().map(|tx| TxByValue {tx}).collect::<Vec<_>>();
    let mut txs_by_fee = txs.into_iter().map(|tx| TxByFee {tx}).collect::<Vec<_>>();
    txs_by_val.sort(); txs_by_fee.sort();

    // Show result
    println!("Tx by val :\n{}\n", txs_by_val.last().unwrap());
    println!("Tx by fee :\n{}\n", txs_by_fee.last().unwrap());

    Ok(())
}

// Class to sort transactions by BTC value
struct TxByValue { tx: TxCore }
impl PartialEq for TxByValue {
    fn eq(&self, other: &Self) -> bool {
        self.tx.total == other.tx.total
    }
} impl Eq for TxByValue {}
impl PartialOrd for TxByValue {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        self.tx.total.partial_cmp(&other.tx.total)
    }
} impl Ord for TxByValue {
    fn cmp(&self, other: &Self) -> Ordering {
        self.tx.total.cmp(&other.tx.total)
    }
} impl Display for TxByValue {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        self.tx.fmt(f)
    }
}

// Class to sort transactions by fee value
struct TxByFee { tx: TxCore }
impl PartialEq for TxByFee {
    fn eq(&self, other: &Self) -> bool {
        self.tx.fee_per_vbyte() == other.tx.fee_per_vbyte()
    }
} impl Eq for TxByFee {}
impl PartialOrd for TxByFee {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        self.tx.fee_per_vbyte().partial_cmp(&other.tx.fee_per_vbyte())
    }
} impl Ord for TxByFee {
    fn cmp(&self, other: &Self) -> Ordering {
        self.tx.fee_per_vbyte().total_cmp(&other.tx.fee_per_vbyte())
    }
} impl Display for TxByFee {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        self.tx.fmt(f)
    }
}

// Class to extract transaction data from file
#[derive(Deserialize, Clone)]
struct TxCore {
    block_height: usize,
    hash: String,
    addresses: Vec<String>,
    total: usize,
    fees: usize,
    #[allow(dead_code)]
    size: usize,
    vsize: usize,
    #[allow(dead_code)]
    inputs: Vec<TxIpt>,
    #[allow(dead_code)]
    outputs: Vec<TxOpt>,
    #[allow(dead_code)]
    confirmed: String
} impl TxCore {
    fn fee_per_vbyte(&self) -> f64 {
        self.fees as f64 / self.vsize as f64
    }
} impl Display for TxCore {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        writeln!(f, "hash: {}", self.hash)?;
        writeln!(f, "block: {}", self.block_height)?;
        writeln!(f, "addresses: {:?}", self.addresses)?;
        writeln!(f, "total: {}", self.total)?;
        writeln!(f, "fee: {}", self.fees)?;
        writeln!(f, "sat/vbyte: {}", self.fee_per_vbyte())?;
        writeln!(f, "date: {}", self.confirmed)?;

        Ok(())
    }
}

// To extract transaction input fields from data file
#[allow(dead_code)]
#[derive(Deserialize, Clone)]
struct TxIpt {
    prev_hash: String,
    output_index: usize,
    output_value: usize,
    addresses: Vec<String>
}

// To extract transaction output fields from data file
#[allow(dead_code)]
#[derive(Deserialize, Clone)]
struct TxOpt {
    value: usize,
    addresses: Vec<String>
}

// Was used to extract Tx data from out.json (unused in current code)
#[allow(dead_code)]
#[derive(Serialize, Deserialize)]
struct TxRef {
    tx_hash: String,
    block_height: usize,
    value: usize
}
