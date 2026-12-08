"use strict";
/* =====================================================================
   ★★★  NEM_TRADE — DAILY RATE SETTINGS — EDIT ONLY THIS BLOCK  ★★★
   ---------------------------------------------------------------------
   PUBLIC SETTINGS ONLY. This file is published with the website —
   it holds only the rates and fees that customers are allowed to see.

   Every morning:
     1. Set the NEM_TRADE customer rates (nemBuy / nemSell) for the day.
     2. Update coinUsdPrice if a coin price has moved a lot.
     3. Update the gas fees in "networks" if network fees have changed.
   Save the file. That is all — the rates table, the calculator and
   the WhatsApp order message all update by themselves.

   Rates are Naira per $1 of coin value.
   Starting defaults are the worked example from 7 Dec 2026:
   USDT nemBuy 1498, nemSell 1432. The same defaults are copied to
   BTC / ETH / SOL as placeholders — set each coin's real rates
   before taking orders in that coin.
   ===================================================================== */
const CONFIG = {
  // Both numbers are HERS (confirmed 8 Dec 2026). Never use any other number.
  whatsappLines: [
    { label: "Line 1", intl: "2347051470602", display: "0705 147 0602" },
    { label: "Line 2", intl: "2347072815360", display: "0707 281 5360" }
  ],
  minimumUsd: 10,          // Minimum trade: $10
  rateLockMinutes: 10,     // Quoted rate is locked for 10 minutes

  coins: {
    USDT: {
      name: "Tether (USDT)",
      coinUsdPrice: 1,                 // Reference price of 1 USDT in dollars
      nemBuy: 1498,                    // Customer buys from NEM_TRADE at this rate (₦ per $)
      nemSell: 1432,                   // Customer sells to NEM_TRADE at this rate (₦ per $)
      networks: { "TRC20": 1500, "BEP20": 500, "ERC20": 7500, "Solana": 300 } // gas fee in Naira
    },
    BTC: {
      name: "Bitcoin (BTC)",
      coinUsdPrice: 47392,             // Reference only (7 Dec 2026 close) — confirm on WhatsApp
      nemBuy: 1498,
      nemSell: 1432,
      networks: { "Bitcoin": 4500 }
    },
    ETH: {
      name: "Ethereum (ETH)",
      coinUsdPrice: 1442,              // Reference only (7 Dec 2026 close) — confirm on WhatsApp
      nemBuy: 1498,
      nemSell: 1432,
      networks: { "ERC20": 7500, "BEP20": 500 }
    },
    SOL: {
      name: "Solana (SOL)",
      coinUsdPrice: 59.10,             // Reference only (7 Dec 2026 close) — confirm on WhatsApp
      nemBuy: 1498,
      nemSell: 1432,
      networks: { "Solana": 300 }
    }
  }
};
/* ===================  END OF EDITABLE SETTINGS  =================== */


/* ------------------------- Helpers ------------------------- */
const $ = (id) => document.getElementById(id);
const fmtNGN = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
const fmtUSD = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("en-US");
const fmtCoin = (n, sym) => {
  const v = sym === "USDT" ? Math.round(n * 100) / 100 : Math.round(n * 1000000) / 1000000;
  return v.toLocaleString("en-US") + " " + sym;
};

let mode = "buy"; // "buy" | "sell"

function currentCoin() { return CONFIG.coins[$("coinSelect").value]; }
function currentGas() {
  const c = currentCoin();
  return c.networks[$("networkSelect").value] || 0;
}
function activeRate() {
  const c = currentCoin();
  return mode === "buy" ? c.nemBuy : c.nemSell;
}

/* ------------------------- Page setup ------------------------- */
function buildRatesTable() {
  const body = $("ratesBody");
  body.innerHTML = "";
  Object.keys(CONFIG.coins).forEach((sym) => {
    const c = CONFIG.coins[sym];
    const tr = document.createElement("tr");
    tr.innerHTML = "<td>" + sym + "</td><td>" + fmtNGN(c.nemBuy) + "</td><td>" +
      fmtNGN(c.nemSell) + "</td><td>$" + c.coinUsdPrice.toLocaleString("en-US") + "</td>";
    body.appendChild(tr);
  });
}

function buildCoinSelect() {
  const sel = $("coinSelect");
  sel.innerHTML = "";
  Object.keys(CONFIG.coins).forEach((sym) => {
    const o = document.createElement("option");
    o.value = sym; o.textContent = CONFIG.coins[sym].name;
    sel.appendChild(o);
  });
}

function buildNetworkSelect() {
  const sel = $("networkSelect");
  sel.innerHTML = "";
  Object.keys(currentCoin().networks).forEach((n) => {
    const o = document.createElement("option");
    o.value = n; o.textContent = n + " (gas fee " + fmtNGN(currentCoin().networks[n]) + ")";
    sel.appendChild(o);
  });
}

/* ------------------------- Calculator ------------------------- */
function readUsd() {
  // The dollar amount is the single source of truth.
  const usd = parseFloat($("usdInput").value);
  return isNaN(usd) || usd < 0 ? 0 : usd;
}

function syncFromUsd() {
  const usd = readUsd();
  $("ngnInput").value = usd > 0 ? Math.round(usd * activeRate()) : "";
  renderSummary();
}

function syncFromNgn() {
  const ngn = parseFloat($("ngnInput").value);
  const usd = isNaN(ngn) || ngn < 0 ? 0 : ngn / activeRate();
  $("usdInput").value = usd > 0 ? Math.round(usd * 100) / 100 : "";
  renderSummary();
}

function renderSummary() {
  const sym = $("coinSelect").value;
  const c = currentCoin();
  const usd = readUsd();
  const gas = currentGas();
  const belowMin = usd > 0 && usd < CONFIG.minimumUsd;

  $("minWarning").hidden = !belowMin;
  $("sellNote").hidden = mode !== "sell";

  if (usd <= 0) {
    $("sumPrice").textContent = "—";
    $("sumGas").textContent = "—";
    $("sumTotal").textContent = "—";
    $("sumReceive").textContent = "—";
    return;
  }

  if (mode === "buy") {
    const price = usd * c.nemBuy;
    $("sumPrice").textContent = fmtCoin(usd / c.coinUsdPrice, sym) + " × " + fmtNGN(c.nemBuy) + "/$ = " + fmtNGN(price);
    $("sumGas").textContent = fmtNGN(gas) + " (" + $("networkSelect").value + ")";
    $("sumTotalLabel").textContent = "Total you pay";
    $("sumTotal").textContent = fmtNGN(price + gas);
    $("sumReceive").textContent = fmtCoin(usd / c.coinUsdPrice, sym) + " exactly";
  } else {
    const receive = usd * c.nemSell;
    $("sumPrice").textContent = fmtCoin(usd / c.coinUsdPrice, sym) + " × " + fmtNGN(c.nemSell) + "/$ = " + fmtNGN(receive);
    $("sumGas").textContent = "Paid from your own wallet when you send the coin";
    $("sumTotalLabel").textContent = "You will receive (Naira)";
    $("sumTotal").textContent = fmtNGN(receive);
    $("sumReceive").textContent = fmtNGN(receive) + " to your bank";
  }
}

/* ------------------------- Order message ------------------------- */
/* This message is written by the CUSTOMER, in the customer's own
   WhatsApp. It contains customer-facing order details only — the
   same figures the customer already saw on this page. */
function validateOrder() {
  const warnings = [];
  const usd = readUsd();
  if (usd <= 0) warnings.push("Please enter an amount first.");
  if (usd > 0 && usd < CONFIG.minimumUsd) warnings.push("Minimum trade is $10.");
  if (!$("nameInput").value.trim()) warnings.push("Please enter your name.");
  if (mode === "buy") {
    const a = $("walletInput").value.trim();
    const b = $("walletInput2").value.trim();
    if (!a) warnings.push("Please enter your wallet address.");
    if (a && a !== b) warnings.push("The two wallet addresses do not match — please check them.");
  } else {
    if (!$("bankInput").value.trim()) warnings.push("Please enter your bank details for your Naira payment.");
  }
  return warnings;
}

function buildOrderMessage() {
  const sym = $("coinSelect").value;
  const c = currentCoin();
  const usd = readUsd();
  const gas = currentGas();
  const network = $("networkSelect").value;
  const name = $("nameInput").value.trim();
  const coinAmt = usd / c.coinUsdPrice;
  const lines = [];

  lines.push("NEM_TRADE ORDER — " + (mode === "buy" ? "BUY" : "SELL"));
  lines.push("Name: " + name);
  lines.push("Coin: " + c.name);
  lines.push("Network: " + network);
  lines.push("Amount: " + fmtCoin(coinAmt, sym) + " (" + fmtUSD(usd) + ")");

  if (mode === "buy") {
    const price = usd * c.nemBuy;
    lines.push("Coin price: " + fmtNGN(price) + " (" + fmtNGN(c.nemBuy) + " per $)");
    lines.push("Gas / network fee: " + fmtNGN(gas));
    lines.push("TOTAL I WILL PAY: " + fmtNGN(price + gas));
    lines.push("I will receive: " + fmtCoin(coinAmt, sym) + " exactly");
    lines.push("My wallet address (" + network + "): " + $("walletInput").value.trim());
  } else {
    const receive = usd * c.nemSell;
    lines.push("Coin price: " + fmtNGN(receive) + " (" + fmtNGN(c.nemSell) + " per $)");
    lines.push("Gas / network fee: paid from my own wallet when I send the coin");
    lines.push("I will send: " + fmtCoin(coinAmt, sym));
    lines.push("I WILL RECEIVE: " + fmtNGN(receive) + " to my bank");
    lines.push("My bank details: " + $("bankInput").value.trim());
  }
  lines.push("Rate locked for " + CONFIG.rateLockMinutes + " minutes from this order.");
  return lines.join("\n");
}

function sendOrder(lineIdx) {
  const warnings = validateOrder();
  const warnBox = $("formWarning");
  if (warnings.length) {
    warnBox.textContent = "⚠ " + warnings.join(" ");
    warnBox.hidden = false;
    warnBox.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  warnBox.hidden = true;
  const url = "https://wa.me/" + CONFIG.whatsappLines[lineIdx].intl +
    "?text=" + encodeURIComponent(buildOrderMessage());
  window.open(url, "_blank");
}

/* ------------------------- Mode toggle ------------------------- */
function setMode(m) {
  mode = m;
  $("modeBuy").classList.toggle("active", m === "buy");
  $("modeSell").classList.toggle("active", m === "sell");
  $("buyFields").hidden = m !== "buy";
  $("sellFields").hidden = m !== "sell";
  syncFromUsd();
}

/* ------------------------- Wire up ------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  buildRatesTable();
  buildCoinSelect();
  buildNetworkSelect();
  renderSummary();

  $("coinSelect").addEventListener("change", () => { buildNetworkSelect(); syncFromUsd(); });
  $("networkSelect").addEventListener("change", renderSummary);
  $("usdInput").addEventListener("input", syncFromUsd);
  $("ngnInput").addEventListener("input", syncFromNgn);
  $("modeBuy").addEventListener("click", () => setMode("buy"));
  $("modeSell").addEventListener("click", () => setMode("sell"));
  $("orderBtn1").addEventListener("click", () => sendOrder(0));
  $("orderBtn2").addEventListener("click", () => sendOrder(1));

  const checkWallet = () => {
    const a = $("walletInput").value.trim();
    const b = $("walletInput2").value.trim();
    $("walletWarning").hidden = !(b && a !== b);
  };
  $("walletInput").addEventListener("input", checkWallet);
  $("walletInput2").addEventListener("input", checkWallet);
});
