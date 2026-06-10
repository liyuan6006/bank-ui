import * as api from "../api/transactionApi";
import type { Transaction } from "../models/Transaction";

type Props = {
  transactions: Transaction[];
  loading?: boolean;
  onRefresh: () => void;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const formatDate = (value: string): string => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

function TransactionTable({ transactions, loading, onRefresh }: Props) {
  const deleteRow = async (id: string) => {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) {
      return;
    }

    try {
      await api.remove(id);
      onRefresh();
    } catch (error) {
      console.error("Failed to delete transaction", error);
    }
  };

  return (
    <div className="card app-card">
      <div className="card-header d-flex align-items-center justify-content-between">
        <span>Recent activity</span>
        <span className="header-hint">
          {transactions.length}{" "}
          {transactions.length === 1 ? "transaction" : "transactions"}
        </span>
      </div>

      <div className="table-wrap">
        <table className="table tx-table">
          <thead>
            <tr>
              <th className="actions-column">Actions</th>
              <th>Id</th>
              <th>Transaction ID</th>
              <th>Customer ID</th>
              <th>Account ID</th>
              <th className="text-end">Amount</th>
              <th>Merchant</th>
              <th>Category</th>
              <th>City</th>
              <th>State</th>
              <th>Timestamp</th>
              <th>Channel</th>
              <th>International</th>
              <th>Note</th>
            </tr>
          </thead>

          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={14}>
                  <div className="empty-state">
                    <div className="empty-icon">No rows</div>
                    <p className="mb-1 fw-semibold">
                      {loading ? "Loading transactions..." : "No transactions yet"}
                    </p>
                    {!loading && (
                      <p className="mb-0 small">
                        Create a transaction or adjust your search filters.
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              transactions.map((t) => (
                <tr key={t.id}>
                  <td className="actions-column">
                    <button
                      className="btn btn-sm btn-icon-danger"
                      onClick={() => deleteRow(t.id!)}
                    >
                      Delete
                    </button>
                  </td>

                  <td>
                    <span className="tx-id">{t.id || "-"}</span>
                  </td>

                  <td>
                    <span className="tx-id">{t.transactionId || "-"}</span>
                  </td>

                  <td className="cell-strong">{t.customerId || "-"}</td>

                  <td className="cell-strong">{t.accountId || "-"}</td>

                  <td className="text-end">
                    <span
                      className={`amount${t.amount >= 1000 ? " is-high" : ""}`}
                    >
                      {currency.format(t.amount || 0)}
                    </span>
                  </td>

                  <td className="cell-strong">{t.merchant || "-"}</td>

                  <td>{t.merchantCategory || "-"}</td>

                  <td>{t.city || "-"}</td>

                  <td>{t.state || "-"}</td>

                  <td className="cell-sub text-nowrap">
                    {formatDate(t.timestamp)}
                  </td>

                  <td>
                    {t.channel ? (
                      <span className="badge-soft badge-channel">{t.channel}</span>
                    ) : (
                      <span className="cell-sub">-</span>
                    )}
                  </td>

                  <td>
                    {t.isInternational ? (
                      <span className="badge-soft badge-intl">Intl</span>
                    ) : (
                      <span className="badge-soft badge-domestic">Domestic</span>
                    )}
                  </td>

                  <td className="note-cell">{t.note || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TransactionTable;
