// pages/Ledger.jsx - FINAL: Debit = Dispatched Value, Credit = Paid, Outstanding = Invoiced - Paid
import React, { useState } from "react";
import axios from "axios";
import Sidebar from "../Sidebar/Sidebar";
import Logout from "../../Admin/Logout";
import { FaSearch, FaFilePdf } from "react-icons/fa";

export default function Ledger() {
  const [customerName, setCustomerName] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchLedger = async () => {
    if (!customerName.trim()) {
      setMessage({ type: "error", text: "Please enter customer name" });
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });
    setLedgerData(null);

    try {
      const params = { customer_name: customerName.trim() };
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      const { data } = await axios.get(`${API_BASE_URL}/api/ledger`, { params });
      setLedgerData(data);
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.error || "Failed to load ledger",
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!ledgerData) return;

    const { customer_name, period, summary, transactions } = ledgerData;

    // Totals for grand total row
    const totalDispatched = transactions.reduce((sum, t) => sum + (t.event_type === "DISPATCH" ? Number(t.amount || 0) : 0), 0);
    const totalPaid = summary.total_paid || 0;
    const finalBalance = summary.total_invoiced - totalPaid;

    let runningBalance = 0;
    const rowsHtml = transactions
      .map((t) => {
        const isDebit = t.event_type === "DISPATCH";
        const amount = isDebit ? Number(t.amount || 0) : Number(t.paid_amount || 0);
        runningBalance += isDebit ? amount : -amount;

        return `
          <tr style="border-bottom: 1px solid #ddd;">
            <td style="padding: 8px; text-align: left;">${new Date(t.event_date).toLocaleDateString("en-IN")}</td>
            <td style="padding: 8px;">${t.event_type}</td>
            <td style="padding: 8px;">${t.ref || "—"}</td>
            <td style="padding: 8px; text-align: left;">
              ${t.event_type === "PAYMENT" 
                ? `${t.payment_method} ${t.bank_name ? `(${t.bank_name})` : ""} by ${t.admin_username || "—"}` 
                : t.product_name || "Dispatch"}
            </td>
            <td style="padding: 8px; text-align: right; color: #dc2626; font-weight: bold;">
              ${isDebit ? `₹${amount.toFixed(2)}` : ""}
            </td>
            <td style="padding: 8px; text-align: right; color: #16a34a; font-weight: bold;">
              ${!isDebit ? `₹${amount.toFixed(2)}` : ""}
            </td>
            <td style="padding: 8px; text-align: right; font-weight: bold;">
              ₹${runningBalance.toFixed(2)}
            </td>
          </tr>
        `;
      })
      .join("");

    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html>
        <head>
          <title>Ledger - ${customer_name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 30px; line-height: 1.5; }
            h1 { text-align: center; color: #1e40af; margin-bottom: 10px; }
            h3 { color: #1e40af; margin-top: 30px; }
            p { margin: 8px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: center; }
            th { background: #1e40af; color: white; font-weight: bold; }
            .debit { color: #dc2626; font-weight: bold; }
            .credit { color: #16a34a; font-weight: bold; }
            .summary { margin: 20px 0; padding: 15px; background: #f3f4f6; border-radius: 8px; }
            .outstanding { font-size: 1.4em; font-weight: bold; color: ${finalBalance > 0 ? '#dc2626' : '#16a34a'}; }
            .grand-total { font-weight: bold; background: #e5e7eb; }
            .footer { margin-top: 40px; text-align: center; font-size: 0.9em; color: #666; }
          </style>
        </head>
        <body>
          <h1>Customer Ledger</h1>
          <p><strong>Customer:</strong> ${customer_name}</p>
          <p><strong>Period:</strong> ${period.from} — ${period.to}</p>

          <div class="summary">
            <h3>Summary</h3>
            <p>Total Invoiced (incl. GST): ₹${summary.total_invoiced.toFixed(2)}</p>
            <p>Total Dispatched Value (Debit): ₹${summary.total_dispatched.toFixed(2)}</p>
            <p>Total Paid (Credit): ₹${summary.total_paid.toFixed(2)}</p>
            <p class="outstanding">
              Total Due / Outstanding: ₹${Math.abs(finalBalance).toFixed(2)}
              ${finalBalance > 0 ? "(Amount Due)" : "(Advance/Overpaid)"}
            </p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Ref</th>
                <th>Description</th>
                <th>Debit (Dispatched)</th>
                <th>Credit (Paid)</th>
                <th>Running Balance</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot>
              <tr class="grand-total">
                <td colspan="4" style="text-align: right; font-weight: bold;">Grand Total</td>
                <td style="text-align: right; color: #dc2626;">₹${totalDispatched.toFixed(2)}</td>
                <td style="text-align: right; color: #16a34a;">₹${totalPaid.toFixed(2)}</td>
                <td style="text-align: right;">₹${finalBalance.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>

          <div class="footer">
            Computer generated ledger • Subject to Sivakasi jurisdiction
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  };

  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-gray-900">
      <Sidebar />
      <Logout />
      <div className="flex-1 p-6 md:ml-64">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-900 dark:text-white">
          Customer Ledger
        </h1>

        <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">
                Customer Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name..."
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">
                From Date (optional)
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-gray-300">
                To Date (optional)
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={fetchLedger}
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium disabled:opacity-60 transition"
            >
              {loading ? "Loading..." : "Generate Ledger"}
            </button>
            {ledgerData && (
              <button
                onClick={downloadPDF}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition"
              >
                <FaFilePdf /> Print / PDF
              </button>
            )}
          </div>
        </div>

        {message.text && (
          <div
            className={`max-w-4xl mx-auto p-4 mt-6 rounded text-center ${
              message.type === "error" ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
            }`}
          >
            {message.text}
          </div>
        )}

        {ledgerData && (
          <div className="max-w-5xl mx-auto mt-10 bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="p-6 border-b dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {ledgerData.customer_name}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                Period: {ledgerData.period.from} — {ledgerData.period.to}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300">Total Invoiced (incl. GST)</p>
                  <p className="text-xl font-bold text-blue-700">
                    ₹{ledgerData.summary.total_invoiced.toFixed(2)}
                  </p>
                </div>
                <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300">Total Dispatched Value (Debit)</p>
                  <p className="text-xl font-bold text-green-700">
                    ₹{ledgerData.summary.total_dispatched.toFixed(2)}
                  </p>
                </div>
                <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-300">Total Paid (Credit)</p>
                  <p className="text-xl font-bold text-purple-700">
                    ₹{ledgerData.summary.total_paid.toFixed(2)}
                  </p>
                </div>
                <div
                  className="p-4 rounded-lg"
                  style={{
                    backgroundColor: ledgerData.summary.current_outstanding > 0 ? "#fee2e2" : "#ecfccb",
                  }}
                >
                  <p className="text-sm text-gray-600 dark:text-red-400">Total Due / Outstanding</p>
                  <p
                    className="text-xl font-bold"
                    style={{
                      color: ledgerData.summary.current_outstanding > 0 ? "#dc2626" : "#16a34a",
                    }}
                  >
                    ₹{Math.abs(ledgerData.summary.total_invoiced - ledgerData.summary.total_paid).toFixed(2)}
                    {ledgerData.summary.total_invoiced - ledgerData.summary.total_paid > 0 
                      ? " (Amount Due)" 
                      : " (Advance/Overpaid)"}
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="p-4 text-left">Date</th>
                    <th className="p-4 text-left">Type</th>
                    <th className="p-4 text-left">Ref</th>
                    <th className="p-4 text-left">Description</th>
                    <th className="p-4 text-right">Debit (Dispatched)</th>
                    <th className="p-4 text-right">Credit (Paid)</th>
                    <th className="p-4 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerData.transactions.map((t, i) => {
                    const isDebit = t.event_type === "DISPATCH";
                    return (
                      <tr
                        key={i}
                        className="border-t dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <td className="p-4">{new Date(t.event_date).toLocaleDateString("en-IN")}</td>
                        <td className="p-4 font-medium">{t.event_type}</td>
                        <td className="p-4">{t.ref || "—"}</td>
                        <td className="p-4">
                          {t.event_type === "PAYMENT"
                            ? `${t.payment_method} ${t.bank_name ? `(${t.bank_name})` : ""} by ${t.admin_username || "—"}`
                            : t.product_name || "Dispatched Product"}
                        </td>
                        <td className="p-4 text-right text-red-600 font-medium">
                          {isDebit ? `₹${Number(t.amount || 0).toFixed(2)}` : ""}
                        </td>
                        <td className="p-4 text-right text-green-600 font-medium">
                          {!isDebit ? `₹${Number(t.paid_amount || 0).toFixed(2)}` : ""}
                        </td>
                        <td className="p-4 text-right font-bold">
                          ₹{Number(t.running_balance || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-200 dark:bg-gray-700 font-bold">
                    <td colSpan="4" className="p-4 text-right">Grand Total</td>
                    <td className="p-4 text-right text-red-600">
                      ₹{ledgerData.transactions.reduce((sum, t) => sum + (t.event_type === "DISPATCH" ? Number(t.amount || 0) : 0), 0).toFixed(2)}
                    </td>
                    <td className="p-4 text-right text-green-600">
                      ₹{ledgerData.summary.total_paid.toFixed(2)}
                    </td>
                    <td className="p-4 text-right">
                      ₹{(ledgerData.summary.total_invoiced - ledgerData.summary.total_paid).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}