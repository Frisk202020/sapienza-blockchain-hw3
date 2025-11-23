# Bitcoin Explorer

Here's what I used to solve the homework. Basiically you have :
- Two web applications that collect information on the blockchain, namely `index.ts` fetching all interesting transactions, and then `tx.ts` fetching detailed info for each transaction
- A program (main.rs) to analyze transaction data collected by web apps, namely to find the 2 target transactions

## Structure of repo

- src/ : source code (both web app and rust program)
- out/js : compile web app code -- you don't care
- out/data : data collected by web apps

## What is interesting 

- out/data : shows what data for blockchain transactions looks like
- src/ : see how to fetch huge ammount of data and analyze it. Source files have many comments so it's understandable even if you don't know the language (these explain the way to I proceeded)

Note : I included .js files so you can run the app if you have Node.js