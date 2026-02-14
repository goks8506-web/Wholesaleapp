// pages/PendingPayments.jsx - FINAL WORKING VERSION
import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Sidebar from "../Sidebar/Sidebar";
import Logout from "../../Admin/Logout";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { FaRupeeSign, FaHistory } from "react-icons/fa";
import Modal from "react-modal";

Modal.setAppElement("#root");

export default function PendingPayments() {
  const [pending, setPending] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [paymentBill, setPaymentBill] = useState(null);
  const [historyBill, setHistoryBill] = useState(null);
  const [historyPayments, setHistoryPayments] = useState([]);
  const [form, setForm] = useState({
    amount_paid: "",
    payment_method: "cash",
    transaction_date: new Date(),
    admin_id: "",
    bank_name: "",
  });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 12;

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  // Fetch pending + admins
  const fetchData = useCallback(async () => {
    try {
      const [pendingRes, adminsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/pendingpay`),      // ← THIS is your correct route!
        axios.get(`${API_BASE_URL}/api/admins`),
      ]);

      setPending(pendingRes.data);
      setFiltered(pendingRes.data);
      setAdmins(adminsRes.data);
    } catch (err) {
      console.error("Fetch failed:", err);
      setMessage({ type: "error", text: "Failed to load data" });
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Search
  useEffect(() => {
    const term = search.toLowerCase();
    const results = pending.filter(
      b =>
        b.customer_name?.toLowerCase().includes(term) ||
        b.bill_number?.toLowerCase().includes(term)
    );
    setFiltered(results);
    setPage(1);
  }, [search, pending]);

  const openPayment = (bill) => {
    setPaymentBill(bill);
    setForm({
      amount_paid: (Number(bill.balance) || 0).toFixed(2),
      payment_method: "cash",
      transaction_date: new Date(),
      admin_id: "",
      bank_name: "",
    });
    setMessage({ type: "", text: "" });
  };

  const submitPayment = async () => {
    if (!form.admin_id || Number(form.amount_paid) <= 0) {
      setMessage({ type: "error", text: "Select admin and enter valid amount" });
      return;
    }

    try {
      await axios.post(`${API_BASE_URL}/api/payments`, {
        booking_id: paymentBill.id,
        amount_paid: Number(form.amount_paid),
        payment_method: form.payment_method,
        transaction_date: form.transaction_date.toISOString().split('T')[0],
        bank_name: form.payment_method === "bank" ? form.bank_name.trim() : null,
        admin_id: Number(form.admin_id),
      });

      setMessage({ type: "success", text: "Payment recorded!" });
      setTimeout(() => setMessage({ type: "", text: "" }), 4000);

      fetchData(); // refresh list
      setPaymentBill(null);
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Payment failed" });
    }
  };

  const openHistory = async (bill) => {
    setHistoryBill(bill);
    setHistoryPayments([]);

    // Fetch payments for this booking
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/payments/${bill.id}`);
      setHistoryPayments(data);
    } catch (err) {
      console.error("History fetch failed:", err);
      setHistoryPayments([]);
      setMessage({ type: "error", text: "Failed to load history" });
    }
  };

  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-gray-900">
      <Sidebar />
      <Logout />
      <div className="flex-1 p-6 md:ml-64">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-900 dark:text-white">
          Pending Payments & Collection
        </h1>

        <input
          type="text"
          placeholder="Search by customer or bill number..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-lg mx-auto block p-3 mb-8 border rounded-lg dark:bg-gray-800 dark:text-white"
        />

        {message.text && (
          <div className={`max-w-2xl mx-auto p-4 mb-6 rounded text-center ${message.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            {message.text}
          </div>
        )}

        {paginated.length === 0 ? (
          <p className="text-center text-gray-500 py-10">
            No pending payments found.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {paginated.map((b) => (
              <div key={b.id} className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow hover:shadow-lg transition">
                <div className="flex justify-between mb-3">
                  <h3 className="font-bold text-lg text-blue-600">#{b.bill_number}</h3>
                  <span className="text-sm text-gray-500">
                    {new Date(b.bill_date).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="font-medium mb-1">{b.customer_name}</p>
                <p className="text-xl font-bold text-red-600 mb-4">
                  Outstanding: ₹{parseFloat(b.balance || 0).toFixed(2)}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => openPayment(b)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm"
                  >
                    Record Payment
                  </button>
                  <button
                    onClick={() => openHistory(b)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm flex items-center justify-center gap-1"
                  >
                    <FaHistory /> History
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-10">
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setPage(i + 1)}
                className={`px-4 py-2 rounded ${page === i + 1 ? "bg-blue-600 text-white" : "bg-gray-200 dark:bg-gray-700"}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}

        {/* Payment Modal */}
        {paymentBill && (
          <Modal
            isOpen={!!paymentBill}
            onRequestClose={() => setPaymentBill(null)}
            className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md mx-auto my-10 outline-none"
            overlayClassName="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
          >
            <h2 className="text-2xl font-bold mb-6 text-center">
              Pay Bill #{paymentBill.bill_number}
            </h2>

            <div className="space-y-4">
              <select
                value={form.admin_id}
                onChange={(e) => setForm({ ...form, admin_id: e.target.value })}
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:text-white"
              >
                <option value="">Select Collection Person</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.username}{" "}
                    {a.bank_names?.length ? `(${a.bank_names.join(", ")})` : ""}
                  </option>
                ))}
              </select>

              <select
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value, bank_name: "" })}
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:text-white"
              >
                <option value="cash">Cash</option>
                <option value="bank">Bank / UPI / Cheque</option>
              </select>

              <input
                type="number"
                step="0.01"
                placeholder="Amount"
                value={form.amount_paid}
                onChange={(e) => setForm({ ...form, amount_paid: e.target.value })}
                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:text-white"
              />

              {form.payment_method === "bank" && (
                <input
                  type="text"
                  placeholder="Bank Name / UPI Ref / Cheque No"
                  value={form.bank_name}
                  onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:text-white"
                />
              )}

              <div>
                <label className="block text-sm mb-1 dark:text-gray-300">Date</label>
                <DatePicker
                  selected={form.transaction_date}
                  onChange={(date) => setForm({ ...form, transaction_date: date })}
                  dateFormat="dd/MM/yyyy"
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  onClick={() => setPaymentBill(null)}
                  className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={submitPayment}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-medium"
                >
                  Record Payment
                </button>
              </div>
            </div>
          </Modal>
        )}

        {/* History Modal */}
        {historyBill && (
          <Modal
            isOpen={!!historyBill}
            onRequestClose={() => setHistoryBill(null)}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-lg mx-auto my-10 outline-none max-h-[80vh] overflow-y-auto"
            overlayClassName="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
          >
            <h2 className="text-xl font-bold mb-4 text-center">
              Payment History - #{historyBill.bill_number}
            </h2>

            {historyPayments.length === 0 ? (
              <p className="text-center text-gray-500 py-6">No payments recorded yet</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3 text-center">Method</th>
                    <th className="p-3 text-center">Bank</th>
                    <th className="p-3 text-center">Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {historyPayments.map((p) => (
                    <tr key={p.id} className="border-t dark:border-gray-700">
                      <td className="p-3">
                        {new Date(p.transaction_date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-3 text-right font-medium">
                        ₹{parseFloat(p.amount_paid).toFixed(2)}
                      </td>
                      <td className="p-3 text-center">{p.payment_method.toUpperCase()}</td>
                      <td className="p-3 text-center">{p.bank_name || "—"}</td>
                      <td className="p-3 text-center">{p.admin_username || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <button
              onClick={() => setHistoryBill(null)}
              className="mt-6 w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg"
            >
              Close
            </button>
          </Modal>
        )}
      </div>
    </div>
  );
}