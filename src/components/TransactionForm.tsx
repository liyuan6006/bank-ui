import { useState } from "react";

import * as api from "../api/transactionApi";
import type { Transaction } from "../models/Transaction";

type Props = {
  onSaved: () => void;
  onCancel?: () => void;
};

const sampleMerchants = [
  { merchant: "Whole Foods Market", category: "Groceries" },
  { merchant: "Amazon Marketplace", category: "Retail" },
  { merchant: "Shell Fuel", category: "Fuel" },
  { merchant: "Delta Airlines", category: "Travel" },
  { merchant: "Netflix", category: "Entertainment" },
  { merchant: "Target", category: "Retail" },
  { merchant: "Starbucks", category: "Dining" },
  { merchant: "Apple Store", category: "Electronics" },
];

const sampleLocations = [
  { city: "Phoenix", state: "AZ" },
  { city: "Seattle", state: "WA" },
  { city: "Austin", state: "TX" },
  { city: "Denver", state: "CO" },
  { city: "Chicago", state: "IL" },
  { city: "Miami", state: "FL" },
];

const sampleChannels = ["POS", "Online", "ATM", "Transfer", "Mobile"];

const randomItem = <T,>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

const randomCode = (prefix: string): string =>
  `${prefix}-${Math.floor(10000 + Math.random() * 90000)}`;

const randomAmount = (): number =>
  Number((Math.random() * 950 + 5).toFixed(2));

const randomTransaction = (): Transaction => {
  const merchant = randomItem(sampleMerchants);
  const location = randomItem(sampleLocations);

  return {
    transactionId: randomCode("TXN"),
    customerId: randomCode("CUST"),
    accountId: randomCode("ACCT"),
    amount: randomAmount(),
    merchant: merchant.merchant,
    merchantCategory: merchant.category,
    city: location.city,
    state: location.state,
    timestamp: new Date().toISOString(),
    channel: randomItem(sampleChannels),
    isInternational: Math.random() > 0.8,
    note: `Sample ${merchant.category.toLowerCase()} transaction`,
  };
};

function TransactionForm({ onSaved, onCancel }: Props) {
  const [transaction, setTransaction] = useState<Transaction>(randomTransaction());
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Transaction>(key: K, value: Transaction[K]) =>
    setTransaction((prev) => ({ ...prev, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.create({ ...transaction, timestamp: new Date().toISOString() });
      onSaved();
    } catch (error) {
      console.error("Failed to save transaction", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card app-card">
      <div className="card-header d-flex align-items-center justify-content-between">
        <span>New transaction</span>
        <span className="header-hint">Fields marked with * are required</span>
      </div>

      <div className="card-body p-4">
        <form onSubmit={save}>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Transaction ID *</label>
              <input
                className="form-control"
                placeholder="TXN-00001"
                required
                value={transaction.transactionId}
                onChange={(e) => set("transactionId", e.target.value)}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Customer ID *</label>
              <input
                className="form-control"
                placeholder="CUST-00001"
                required
                value={transaction.customerId}
                onChange={(e) => set("customerId", e.target.value)}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Account ID</label>
              <input
                className="form-control"
                placeholder="ACCT-00001"
                value={transaction.accountId}
                onChange={(e) => set("accountId", e.target.value)}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Amount *</label>
              <div className="input-affix">
                <span className="affix">$</span>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="0.00"
                  required
                  value={transaction.amount || ""}
                  onChange={(e) => set("amount", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="col-md-4">
              <label className="form-label">Channel</label>
              <select
                className="form-select"
                value={transaction.channel}
                onChange={(e) => set("channel", e.target.value)}
              >
                <option value="">Select channel…</option>
                <option value="POS">In-store (POS)</option>
                <option value="Online">Online</option>
                <option value="ATM">ATM</option>
                <option value="Transfer">Transfer</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>

            <div className="col-md-4 d-flex align-items-end">
              <div className="form-check form-switch mb-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  id="isInternational"
                  checked={transaction.isInternational}
                  onChange={(e) => set("isInternational", e.target.checked)}
                />
                <label className="form-check-label ms-1" htmlFor="isInternational">
                  International transaction
                </label>
              </div>
            </div>

            <div className="col-md-5">
              <label className="form-label">Merchant</label>
              <input
                className="form-control"
                placeholder="e.g. Whole Foods Market"
                value={transaction.merchant}
                onChange={(e) => set("merchant", e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">Category</label>
              <input
                className="form-control"
                placeholder="Groceries"
                value={transaction.merchantCategory}
                onChange={(e) => set("merchantCategory", e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <label className="form-label">City</label>
              <input
                className="form-control"
                placeholder="Seattle"
                value={transaction.city}
                onChange={(e) => set("city", e.target.value)}
              />
            </div>

            <div className="col-md-1">
              <label className="form-label">State</label>
              <input
                className="form-control"
                placeholder="WA"
                maxLength={2}
                value={transaction.state}
                onChange={(e) => set("state", e.target.value.toUpperCase())}
              />
            </div>

            <div className="col-12">
              <label className="form-label">Note</label>
              <input
                className="form-control"
                placeholder="Optional memo for this transaction"
                value={transaction.note}
                onChange={(e) => set("note", e.target.value)}
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            {onCancel && (
              <button
                type="button"
                className="btn btn-light"
                onClick={onCancel}
                disabled={saving}
              >
                Back
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setTransaction(randomTransaction())}
              disabled={saving}
            >
              Random values
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Saving…
                </>
              ) : (
                "Save transaction"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TransactionForm;
