// pages/Admin.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import Sidebar from "../Sidebar/Sidebar";
import Logout from "../../Admin/Logout";

export default function Admin() {
  const [username, setUsername] = useState("");
  const [admins, setAdmins] = useState([]);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [newBankName, setNewBankName] = useState("");
  const [showAddBank, setShowAddBank] = useState(false);
  const [targetAdminForBank, setTargetAdminForBank] = useState(null);
  const [filterType, setFilterType] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const loggedIn = localStorage.getItem("username");
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const fetchAdmins = async () => {
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/admins`);
      setAdmins(data);
    } catch {
      setMessage({ type: "error", text: "Failed to load admins" });
    }
  };

  const createAdmin = async (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    try {
      await axios.post(`${API_BASE_URL}/api/admins`, { username: username.trim() });
      setMessage({ type: "success", text: "Admin created successfully" });
      setUsername("");
      fetchAdmins();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Error creating admin" });
    }
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  const selectAdmin = async (admin) => {
    setSelectedAdmin(admin);
    try {
      const [txRes, bankRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/admins/${admin.id}/transactions`),
        axios.get(`${API_BASE_URL}/api/admins/${admin.username}/banks`),
      ]);
      setTransactions(txRes.data);
      setBankAccounts(bankRes.data);
    } catch {
      setMessage({ type: "error", text: "Failed to load transactions/banks" });
    }
    setShowModal(true);
  };

  const addBank = async (e) => {
    e.preventDefault();
    if (!newBankName.trim()) return;
    try {
      await axios.post(`${API_BASE_URL}/api/admins/banks`, {
        username: targetAdminForBank.username,
        bank_name: newBankName.trim(),
      });
      setMessage({ type: "success", text: "Bank added" });
      setNewBankName("");
      setShowAddBank(false);
      if (selectedAdmin?.username === targetAdminForBank.username) {
        const { data } = await axios.get(`${API_BASE_URL}/api/admins/${targetAdminForBank.username}/banks`);
        setBankAccounts(data);
      }
      fetchAdmins();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to add bank" });
    }
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const filteredTx = filterType
    ? transactions.filter(t => t.bank_name === filterType || (filterType === "cash" && t.payment_method === "cash"))
    : transactions;

  return (
    <div className="flex min-h-screen bg-gray-100 dark:bg-gray-900">
      <Sidebar />
      <Logout />
      <div className="flex-1 p-6 md:ml-64">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-900 dark:text-white">Admin & Collection Management</h1>

        {message.text && (
          <div className={`max-w-md mx-auto p-4 rounded mb-6 text-center ${message.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            {message.text}
          </div>
        )}

        {/* Create Admin Form */}
        <div className="max-w-md mx-auto bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-10">
          <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Create New Admin</h2>
          <form onSubmit={createAdmin} className="space-y-4">
            <input
              type="text"
              placeholder="Username (e.g. GOKUL, RAMESH)"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition">
              Create Admin
            </button>
          </form>
        </div>

        {/* Admin Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {admins.map(admin => (
            <div key={admin.id} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow hover:shadow-xl transition">
              <div className="flex justify-between items-start">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{admin.username}</h3>
                {admin.username === loggedIn && (
                  <span className="text-xs bg-green-600 text-white px-2 py-1 rounded-full">YOU</span>
                )}
              </div>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                Banks: {admin.bank_names?.join(", ") || "None"}
              </p>
              <p className="mt-1 text-sm font-medium text-gray-900 dark:text-white">
                Collected: ₹{admin.total_collected?.toFixed(2) || "0.00"}
              </p>

              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => { setTargetAdminForBank(admin); setNewBankName(""); setShowAddBank(true); }}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm"
                >
                  + Bank
                </button>
                <button
                  onClick={() => selectAdmin(admin)}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm"
                >
                  Transactions
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Bank Modal */}
        {showAddBank && targetAdminForBank && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl w-full max-w-md">
              <h3 className="text-xl font-bold mb-4 dark:text-white">
                Add Bank for <span className="text-blue-600">{targetAdminForBank.username}</span>
              </h3>
              <form onSubmit={addBank} className="space-y-4">
                <input
                  type="text"
                  placeholder="Bank Name (SBI, HDFC, ICICI...)"
                  value={newBankName}
                  onChange={e => setNewBankName(e.target.value)}
                  className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  required
                />
                <div className="flex gap-3">
                  <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg">
                    Save
                  </button>
                  <button type="button" onClick={() => setShowAddBank(false)} className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 rounded-lg">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Transactions Modal */}
        {showModal && selectedAdmin && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-auto p-6">
              <div className="flex justify-between items-center mb-6 sticky top-0 bg-white dark:bg-gray-800 z-10 pb-4 border-b">
                <h2 className="text-2xl font-bold dark:text-white">
                  Transactions – {selectedAdmin.username}
                </h2>
                <button onClick={() => setShowModal(false)} className="text-3xl text-gray-500 hover:text-red-600">
                  ×
                </button>
              </div>

              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="w-full md:w-64 p-2 mb-6 border rounded-lg dark:bg-gray-700 dark:text-white"
              >
                <option value="">All Payments</option>
                <option value="cash">Cash Only</option>
                {bankAccounts.map(b => (
                  <option key={b} value={b}>Bank: {b}</option>
                ))}
              </select>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 dark:bg-gray-700">
                    <tr>
                      <th className="p-3 text-left">Bill #</th>
                      <th className="p-3 text-left">Customer</th>
                      <th className="p-3 text-right">Amount</th>
                      <th className="p-3 text-left">Method</th>
                      <th className="p-3 text-left">Bank</th>
                      <th className="p-3 text-left">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTx.length === 0 ? (
                      <tr><td colSpan={6} className="p-6 text-center text-gray-500">No transactions found</td></tr>
                    ) : (
                      filteredTx.map(t => (
                        <tr key={t.id} className="border-t hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="p-3">{t.bill_number}</td>
                          <td className="p-3">{t.customer_name}</td>
                          <td className="p-3 text-right font-medium">₹{parseFloat(t.amount_paid).toFixed(2)}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded text-xs ${t.payment_method === 'cash' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>
                              {t.payment_method.toUpperCase()}
                            </span>
                          </td>
                          <td className="p-3">{t.bank_name || '—'}</td>
                          <td className="p-3">{new Date(t.transaction_date).toLocaleDateString('en-IN')}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}