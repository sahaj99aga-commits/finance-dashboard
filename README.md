# FinDash India 🇮🇳 — Personal Finance Dashboard

A **clean, modern, India-focused personal finance dashboard** built as a fully static website with zero backend dependencies — ready to deploy directly on **GitHub Pages**.

![Dashboard Preview](https://img.shields.io/badge/Status-Live-brightgreen) ![Tech](https://img.shields.io/badge/Stack-HTML%20%7C%20CSS%20%7C%20JS-blue) ![License](https://img.shields.io/badge/License-MIT-purple)

---

## ✨ Features

### 💰 Income & Expense Tracker
- Add transactions with category, amount, and date
- Categories: Food, Rent, Transport, Entertainment, Savings, Investment, and more
- Running net balance displayed at the top
- Full history with delete support
- Data persists via `localStorage` — survives page refresh

### 📊 Budget Health Score
- Score out of 100 based on savings rate
- Color-coded badge: **Green** (≥30% saved) / **Yellow** (10–30%) / **Red** (<10%)
- Personalized health message

### 📈 SIP / Investment Calculator
- Inputs: Monthly investment, expected annual return (%), duration (years)
- Outputs: Total invested, estimated returns, final corpus
- **Line chart** (Chart.js) showing growth year-by-year

### 🎯 Savings Goal Tracker
- Set goal name, target amount, saved amount, monthly contribution, and deadline
- Animated progress bar showing completion percentage
- ETA calculation based on current saving rate and monthly contribution

### 📡 Live Crypto / Stock Widget
- **BTC & ETH** live prices in ₹ from [CoinGecko API](https://www.coingecko.com/en/api) — refreshes every 60 seconds
- **NIFTY 50 & SENSEX** — simulated (live browser fetch blocked by CORS on free NSE APIs; integrate a backend proxy for production)
- Mini sparkline charts for each asset
- Live price flash animation on update

---

## 🚀 Getting Started

### Deploy on GitHub Pages
1. Fork or clone this repository
2. Go to **Settings → Pages** in GitHub
3. Set source to **`main` branch / root (`/`)**
4. Your dashboard is live at `https://yourusername.github.io/repo-name/`

### Run Locally
Just open `index.html` in any modern browser — no build step needed!

```bash
# With Python (optional for live-reload)
python -m http.server 8080
# Then open http://localhost:8080
```

---

## 📂 Project Structure

```
/
├── index.html    # Main HTML file (single page app structure)
├── style.css     # All styles (dark/light mode, responsive)
├── app.js        # All JavaScript logic (no frameworks)
└── README.md     # This file
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic page structure |
| Vanilla CSS | Styling, dark/light mode, animations |
| Vanilla JavaScript | All app logic, localStorage |
| [Chart.js](https://www.chartjs.org/) v4 | Charts (doughnut, bar, line, sparklines) |
| [CoinGecko API](https://api.coingecko.com/) | Live BTC/ETH prices in INR |
| [Lucide Icons](https://lucide.dev/) | Icon set |
| Google Fonts (Inter, Space Grotesk) | Typography |

---

## 🎨 Design Highlights

- 🌙 **Dark mode by default** with one-click light mode toggle
- 📱 **Fully mobile responsive** with hamburger sidebar
- ✨ Smooth card entry animations & hover effects
- 🎴 Glassmorphism-inspired cards with gradient accents
- 🇮🇳 **Indian Rupee (₹)** as default currency with `en-IN` locale formatting

---

## ⚠️ Notes

- **NIFTY 50 / SENSEX** data is currently simulated because free NSE/BSE APIs do not support direct browser fetch (CORS restriction). For production, set up a lightweight server-side proxy or use a paid financial data API.
- The CoinGecko free tier allows ~30 calls/minute — the 60-second refresh interval stays well within limits.

---

## 📄 License

MIT — free to use, modify, and deploy.
