# Periyar University Genuineness Portal

A React and Vite frontend prototype for the certificate genuineness application workflow.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:5173/`).

## Demo workflow

1. Register an applicant account, then submit certificate details and select a certificate file and identity document.
2. Simulate the application-fee payment. A receipt is generated for download.
3. Open **Staff review** to mark the submitted documents verified and issue an approve or decline decision.
4. Return to the applicant portal to download the final result.

Demo account and workflow state are stored in the browser's local storage. File inputs record file names only; payment, authentication, and staff review are simulated. No data or files are sent to a server, and the downloaded receipt/result are demo text files.

## Checks

```sh
npm run build
npm run lint
```
