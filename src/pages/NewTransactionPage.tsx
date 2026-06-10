import TransactionForm from "../components/TransactionForm";

type Props = {
  onBack: () => void;
  onSaved: () => void;
};

function NewTransactionPage({ onBack, onSaved }: Props) {
  return (
    <>
      <header className="app-bar">
        <div className="container d-flex align-items-center justify-content-between">
          <div className="brand">
            <span className="brand-mark">YL</span>
            <span>
              Yuan Li Bank
              <small>Transaction Console</small>
            </span>
          </div>
        </div>
      </header>

      <main className="container py-4">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h1 className="page-title h3">New transaction</h1>
            <p className="page-subtitle">
              Start with generated sample data, adjust anything, then save.
            </p>
          </div>

          <button className="btn btn-outline-secondary" onClick={onBack}>
            Back to transactions
          </button>
        </div>

        <TransactionForm onSaved={onSaved} onCancel={onBack} />
      </main>
    </>
  );
}

export default NewTransactionPage;
